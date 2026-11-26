import crypto from "node:crypto";
import path from "node:path";
import * as vscode from "vscode";
import {
  buildAiHandoffPrompt,
  buildInsertionSnippet,
  formatAnnotation,
  stripAllAnnotations,
} from "./annotationCodec";
import { renderDocumentToBlocks } from "./markdownBlocks";
import {
  AnnotationSyntax,
  AnnotationTagId,
  DocumentRenderPayload,
  PreviewConfig,
  PreviewTheme,
  TAG_PRESETS,
} from "./types";

function getPreviewConfig(): PreviewConfig {
  const cfg = vscode.workspace.getConfiguration("markreview");
  const syntax = cfg.get<AnnotationSyntax>("syntax", "span");
  const previewTheme = cfg.get<PreviewTheme>("previewTheme", "paper");
  const fontSize = cfg.get<number>("fontSize", 15.5);
  const syncScroll = cfg.get<boolean>("syncScroll", true);
  return { syntax, previewTheme, fontSize, syncScroll };
}

export class MarkReviewPanel {
  public static currentPanel: MarkReviewPanel | undefined;

  private readonly panel: vscode.WebviewPanel;
  private readonly extensionUri: vscode.Uri;
  private document: vscode.TextDocument;
  private disposables: vscode.Disposable[] = [];
  private renderTimer: ReturnType<typeof setTimeout> | undefined;
  private suppressEditorScrollUntil = 0;
  private suppressWebviewScrollUntil = 0;
  private webviewReady = false;

  public static createOrShow(
    extensionUri: vscode.Uri,
    document: vscode.TextDocument
  ): MarkReviewPanel {
    if (MarkReviewPanel.currentPanel) {
      MarkReviewPanel.currentPanel.bindDocument(document);
      MarkReviewPanel.currentPanel.panel.reveal(vscode.ViewColumn.Beside, true);
      return MarkReviewPanel.currentPanel;
    }

    const localRoots = MarkReviewPanel.computeLocalResourceRoots(
      extensionUri,
      document
    );

    const panel = vscode.window.createWebviewPanel(
      "markreview.preview",
      `MarkReview · ${path.basename(document.fileName)}`,
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: localRoots,
      }
    );

    panel.iconPath = vscode.Uri.joinPath(extensionUri, "media", "icon.svg");
    const instance = new MarkReviewPanel(panel, extensionUri, document);
    MarkReviewPanel.currentPanel = instance;
    return instance;
  }

  private static computeLocalResourceRoots(
    extensionUri: vscode.Uri,
    document: vscode.TextDocument
  ): vscode.Uri[] {
    const roots: vscode.Uri[] = [
      vscode.Uri.joinPath(extensionUri, "dist"),
      vscode.Uri.joinPath(extensionUri, "media"),
    ];
    const docDir = vscode.Uri.joinPath(document.uri, "..");
    roots.push(docDir);
    for (const wf of vscode.workspace.workspaceFolders ?? []) {
      roots.push(wf.uri);
    }
    return roots;
  }

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    document: vscode.TextDocument
  ) {
    this.panel = panel;
    this.extensionUri = extensionUri;
    this.document = document;

    this.panel.webview.html = this.buildHtmlShell();

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);

    this.panel.webview.onDidReceiveMessage(
      (msg) => {
        void this.handleMessage(msg);
      },
      null,
      this.disposables
    );

    // Debounced live document edits (110ms)
    vscode.workspace.onDidChangeTextDocument(
      (ev) => {
        if (ev.document.uri.toString() === this.document.uri.toString()) {
          this.scheduleRender(110);
        }
      },
      null,
      this.disposables
    );

    // Follow active Markdown editor switches seamlessly
    vscode.window.onDidChangeActiveTextEditor(
      (editor) => {
        if (editor && editor.document.languageId === "markdown") {
          this.bindDocument(editor.document);
        }
      },
      null,
      this.disposables
    );

    // Sync scroll from source editor -> preview
    vscode.window.onDidChangeTextEditorVisibleRanges(
      (ev) => {
        if (ev.textEditor.document.uri.toString() !== this.document.uri.toString()) {
          return;
        }
        if (!getPreviewConfig().syncScroll) return;
        if (Date.now() < this.suppressEditorScrollUntil) return;
        const firstRange = ev.visibleRanges[0];
        if (!firstRange) return;
        this.suppressWebviewScrollUntil = Date.now() + 260;
        void this.panel.webview.postMessage({
          type: "syncScrollToLine",
          line: firstRange.start.line,
        });
      },
      null,
      this.disposables
    );

    // Re-push config immediately on VS Code settings change
    vscode.workspace.onDidChangeConfiguration(
      (ev) => {
        if (ev.affectsConfiguration("markreview")) {
          this.scheduleRender(20);
        }
      },
      null,
      this.disposables
    );
  }

  public bindDocument(document: vscode.TextDocument): void {
    const changed = document.uri.toString() !== this.document.uri.toString();
    this.document = document;
    this.panel.title = `MarkReview · ${path.basename(document.fileName)}`;
    if (changed) {
      this.panel.webview.options = {
        enableScripts: true,
        localResourceRoots: MarkReviewPanel.computeLocalResourceRoots(
          this.extensionUri,
          document
        ),
      };
      this.pushRenderNow();
    }
  }

  public getCurrentDocument(): vscode.TextDocument {
    return this.document;
  }

  private scheduleRender(delayMs: number): void {
    if (this.renderTimer) {
      clearTimeout(this.renderTimer);
    }
    this.renderTimer = setTimeout(() => {
      this.renderTimer = undefined;
      this.pushRenderNow();
    }, delayMs);
  }

  private rewriteRelativeImages(html: string): string {
    const docDir = vscode.Uri.joinPath(this.document.uri, "..");
    return html.replace(
      /(<img\b[^>]*?\bsrc=["'])([^"']+)(["'])/gi,
      (full, prefix: string, src: string, suffix: string) => {
        if (
          /^(https?:|data:|vscode-webview-resource:|blob:)/i.test(src.trim())
        ) {
          return full;
        }
        try {
          const clean = src.replace(/^\.\//, "");
          const targetUri = vscode.Uri.joinPath(docDir, clean);
          const webUri = this.panel.webview.asWebviewUri(targetUri);
          return `${prefix}${webUri.toString()}${suffix}`;
        } catch {
          return full;
        }
      }
    );
  }

  public pushRenderNow(): void {
    if (!this.webviewReady) return;
    const text = this.document.getText();
    const { blocks, annotations, renderMs } = renderDocumentToBlocks(text);

    // Rewrite relative image paths safely for local & Remote-SSH workspaces
    const resolvedBlocks = blocks.map((b) =>
      b.html.includes("<img")
        ? { ...b, html: this.rewriteRelativeImages(b.html) }
        : b
    );

    const payload: DocumentRenderPayload = {
      fileName: path.basename(this.document.fileName),
      docUri: this.document.uri.toString(),
      version: this.document.version,
      blocks: resolvedBlocks,
      annotations,
      config: getPreviewConfig(),
      renderMs,
    };

    void this.panel.webview.postMessage({
      type: "renderDocument",
      payload,
    });
  }

  private async maybeAutoSave(): Promise<void> {
    const autoSave = vscode.workspace
      .getConfiguration("markreview")
      .get<boolean>("autoSaveOnAnnotate", false);
    if (autoSave) {
      await this.document.save();
    }
  }

  private async handleMessage(msg: any): Promise<void> {
    if (!msg || typeof msg !== "object") return;

    switch (msg.type) {
      case "ready": {
        this.webviewReady = true;
        this.pushRenderNow();
        break;
      }

      case "addAnnotation": {
        const afterLineEnd = Number(msg.afterLineEnd);
        const tag = (msg.tag as AnnotationTagId) || "note";
        const text = String(msg.text ?? "").trim();
        if (!text || !Number.isFinite(afterLineEnd)) return;

        const syntax = getPreviewConfig().syntax;
        const formatted = formatAnnotation(tag, text, syntax);
        const lines = this.document.getText().replace(/\r\n/g, "\n").split("\n");
        const ins = buildInsertionSnippet(lines, afterLineEnd, formatted);

        const edit = new vscode.WorkspaceEdit();
        edit.insert(
          this.document.uri,
          new vscode.Position(ins.line, ins.col),
          ins.text
        );
        const applied = await vscode.workspace.applyEdit(edit);
        if (applied) {
          await this.maybeAutoSave();
          this.pushRenderNow();
        }
        break;
      }

      case "updateAnnotation": {
        const lineStart = Number(msg.lineStart);
        const lineEnd = Number(msg.lineEnd);
        const tag = (msg.tag as AnnotationTagId) || "note";
        const text = String(msg.text ?? "").trim();
        if (
          !text ||
          !Number.isFinite(lineStart) ||
          !Number.isFinite(lineEnd) ||
          lineStart < 0 ||
          lineEnd <= lineStart ||
          lineEnd > this.document.lineCount
        ) {
          return;
        }

        const syntax = getPreviewConfig().syntax;
        const formatted = formatAnnotation(tag, text, syntax);
        const endLineText = this.document.lineAt(lineEnd - 1).text;
        const range = new vscode.Range(
          new vscode.Position(lineStart, 0),
          new vscode.Position(lineEnd - 1, endLineText.length)
        );

        const edit = new vscode.WorkspaceEdit();
        edit.replace(this.document.uri, range, formatted);
        const applied = await vscode.workspace.applyEdit(edit);
        if (applied) {
          await this.maybeAutoSave();
          this.pushRenderNow();
        }
        break;
      }

      case "toggleResolve": {
        const lineStart = Number(msg.lineStart);
        const lineEnd = Number(msg.lineEnd);
        const currentTag = (msg.currentTag as AnnotationTagId) || "note";
        const text = String(msg.text ?? "").trim();
        if (
          !Number.isFinite(lineStart) ||
          !Number.isFinite(lineEnd) ||
          lineStart < 0 ||
          lineEnd <= lineStart ||
          lineEnd > this.document.lineCount
        ) {
          return;
        }
        const nextTag: AnnotationTagId =
          currentTag === "approved" ? "note" : "approved";
        const syntax = getPreviewConfig().syntax;
        const formatted = formatAnnotation(nextTag, text, syntax);
        const endLineText = this.document.lineAt(lineEnd - 1).text;
        const range = new vscode.Range(
          new vscode.Position(lineStart, 0),
          new vscode.Position(lineEnd - 1, endLineText.length)
        );
        const edit = new vscode.WorkspaceEdit();
        edit.replace(this.document.uri, range, formatted);
        const applied = await vscode.workspace.applyEdit(edit);
        if (applied) {
          await this.maybeAutoSave();
          this.pushRenderNow();
        }
        break;
      }

      case "deleteAnnotation": {
        const lineStart = Number(msg.lineStart);
        const lineEnd = Number(msg.lineEnd);
        if (
          !Number.isFinite(lineStart) ||
          !Number.isFinite(lineEnd) ||
          lineStart < 0 ||
          lineEnd <= lineStart ||
          lineEnd > this.document.lineCount
        ) {
          return;
        }

        let delStart = new vscode.Position(lineStart, 0);
        let delEnd: vscode.Position;
        if (lineEnd < this.document.lineCount) {
          // Include trailing newline; also collapse duplicate blank line if both sides are empty
          const prevBlank =
            lineStart > 0 && this.document.lineAt(lineStart - 1).text.trim() === "";
          const nextBlank =
            this.document.lineAt(lineEnd).text.trim() === "";
          const extraLine = prevBlank && nextBlank && lineEnd + 1 <= this.document.lineCount ? 1 : 0;
          delEnd = new vscode.Position(lineEnd + extraLine, 0);
        } else if (lineStart > 0) {
          const prevLen = this.document.lineAt(lineStart - 1).text.length;
          delStart = new vscode.Position(lineStart - 1, prevLen);
          delEnd = new vscode.Position(
            lineEnd - 1,
            this.document.lineAt(lineEnd - 1).text.length
          );
        } else {
          delEnd = new vscode.Position(
            lineEnd - 1,
            this.document.lineAt(lineEnd - 1).text.length
          );
        }

        const edit = new vscode.WorkspaceEdit();
        edit.delete(this.document.uri, new vscode.Range(delStart, delEnd));
        const applied = await vscode.workspace.applyEdit(edit);
        if (applied) {
          await this.maybeAutoSave();
          this.pushRenderNow();
        }
        break;
      }

      case "revealSourceLine": {
        const line = Math.max(
          0,
          Math.min(Number(msg.line) || 0, this.document.lineCount - 1)
        );
        const editor = vscode.window.visibleTextEditors.find(
          (e) => e.document.uri.toString() === this.document.uri.toString()
        );
        if (editor) {
          this.suppressEditorScrollUntil = Date.now() + 300;
          const pos = new vscode.Position(line, 0);
          editor.selection = new vscode.Selection(pos, pos);
          editor.revealRange(
            new vscode.Range(pos, pos),
            vscode.TextEditorRevealType.InCenterIfOutsideViewport
          );
        }
        break;
      }

      case "syncScrollFromWebview": {
        if (!getPreviewConfig().syncScroll) return;
        if (Date.now() < this.suppressWebviewScrollUntil) return;
        const line = Math.max(
          0,
          Math.min(Number(msg.line) || 0, this.document.lineCount - 1)
        );
        const editor = vscode.window.visibleTextEditors.find(
          (e) => e.document.uri.toString() === this.document.uri.toString()
        );
        if (editor) {
          this.suppressEditorScrollUntil = Date.now() + 260;
          const pos = new vscode.Position(line, 0);
          editor.revealRange(
            new vscode.Range(pos, pos),
            vscode.TextEditorRevealType.AtTop
          );
        }
        break;
      }

      case "copyAiPrompt": {
        await MarkReviewPanel.copyAiPromptForDocument(this.document);
        break;
      }

      case "exportCleanCopy": {
        await MarkReviewPanel.exportCleanCopyForDocument(this.document);
        break;
      }

      case "setPreviewTheme": {
        const next: PreviewTheme = msg.theme === "vscode" ? "vscode" : "paper";
        await vscode.workspace
          .getConfiguration("markreview")
          .update("previewTheme", next, vscode.ConfigurationTarget.Global);
        break;
      }

      case "setSyntax": {
        const allowed: AnnotationSyntax[] = ["span", "blockquote", "criticmarkup"];
        if (allowed.includes(msg.syntax)) {
          await vscode.workspace
            .getConfiguration("markreview")
            .update("syntax", msg.syntax, vscode.ConfigurationTarget.Global);
        }
        break;
      }
    }
  }

  public static async copyAiPromptForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    const fileName = path.basename(document.fileName);
    const { prompt, count } = buildAiHandoffPrompt(document.getText(), fileName);
    if (count === 0) {
      void vscode.window.showInformationMessage(
        `MarkReview：当前文档「${fileName}」没有未处理的批注。`
      );
      return;
    }
    await vscode.env.clipboard.writeText(prompt);
    void vscode.window.showInformationMessage(
      `MarkReview：已复制 ${count} 条待处理批注的双签审稿 Prompt，可直接粘贴给 Claude Code / Antigravity！`
    );
  }

  public static async exportCleanCopyForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    const cleanText = stripAllAnnotations(document.getText());
    const origName = path.basename(document.fileName);
    const ext = path.extname(origName) || ".md";
    const stem = origName.slice(0, origName.length - ext.length);
    const suggestedUri = vscode.Uri.joinPath(
      document.uri,
      "..",
      `${stem}_clean${ext}`
    );

    const saveUri = await vscode.window.showSaveDialog({
      defaultUri: suggestedUri,
      filters: { Markdown: ["md", "markdown"] },
      saveLabel: "导出纯净稿",
      title: "MarkReview · 导出无批注纯净稿",
    });

    if (!saveUri) return;
    await vscode.workspace.fs.writeFile(
      saveUri,
      Buffer.from(cleanText, "utf-8")
    );
    const openChoice = await vscode.window.showInformationMessage(
      `MarkReview：已成功导出无批注纯净稿至 ${path.basename(saveUri.fsPath)}`,
      "打开查看"
    );
    if (openChoice === "打开查看") {
      const doc = await vscode.workspace.openTextDocument(saveUri);
      await vscode.window.showTextDocument(doc, vscode.ViewColumn.Active);
    }
  }

  private buildHtmlShell(): string {
    const webview = this.panel.webview;
    const nonce = crypto.randomBytes(16).toString("base64");
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, "dist", "webview", "style.css")
    );
    const katexCssUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, "dist", "katex", "katex.min.css")
    );
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, "dist", "webview", "main.js")
    );

    const presetsJson = JSON.stringify(TAG_PRESETS).replace(/</g, "\\u003c");

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https: data:; font-src ${webview.cspSource} data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';" />
  <title>MarkReview</title>
  <link rel="stylesheet" href="${katexCssUri}" />
  <link rel="stylesheet" href="${styleUri}" />
</head>
<body class="theme-paper">
  <header class="mr-toolbar" id="mr-toolbar">
    <div class="mr-toolbar-left">
      <span class="mr-brand" title="双击任意段落添加批注">MarkReview</span>
      <span class="mr-filename" id="mr-filename"></span>
      <div class="mr-dropdown-wrap">
        <button class="mr-pill-btn mr-badge-btn" id="mr-badge-btn" title="查看并跳转至所有批注">
          待处理 <strong id="mr-open-count">0</strong>
        </button>
        <div class="mr-dropdown-menu" id="mr-ann-menu" hidden></div>
      </div>
    </div>
    <div class="mr-toolbar-right">
      <select class="mr-select" id="mr-syntax-select" title="批注写入源码的格式">
        <option value="span">彩色 span (MPE 兼容)</option>
        <option value="blockquote">纯 Markdown 引用</option>
        <option value="criticmarkup">CriticMarkup {>><<}</option>
      </select>
      <button class="mr-tool-btn" id="mr-copy-prompt-btn" title="复制全部未处理批注为双 AI 审稿交接 Prompt">📋 双签 Prompt</button>
      <button class="mr-tool-btn" id="mr-export-clean-btn" title="剥离全部批注导出纯净稿件（防漏进 IEEE LaTeX）">🧹 导出纯净稿</button>
      <button class="mr-tool-btn mr-icon-btn" id="mr-theme-btn" title="切换论文白纸 / 跟随深色">☀️</button>
    </div>
  </header>

  <main class="mr-scroll-root" id="mr-scroll-root">
    <article class="mr-article" id="mr-article"></article>
    <footer class="mr-footer-hint" id="mr-footer-hint">
      💡 双击任意段落即可在段末插入彩色批注（<code>Ctrl+Enter</code> 保存，<code>Ctrl+Z</code> 可撤回）
    </footer>
  </main>

  <script nonce="${nonce}">window.__MR_TAG_PRESETS__ = ${presetsJson};</script>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }

  public dispose(): void {
    MarkReviewPanel.currentPanel = undefined;
    if (this.renderTimer) {
      clearTimeout(this.renderTimer);
    }
    this.panel.dispose();
    while (this.disposables.length > 0) {
      const d = this.disposables.pop();
      d?.dispose();
    }
  }
}
