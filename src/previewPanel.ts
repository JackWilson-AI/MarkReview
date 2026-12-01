import crypto from "node:crypto";
import path from "node:path";
import * as vscode from "vscode";
import {
  buildAiHandoffPrompt,
  buildAiReviewerPrompt,
  buildFormalVerifyPrompt,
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
  VERIFY_STATUS_META,
  VERIFY_TOOL_PRESETS,
  VerifyStatus,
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
        const verifyTool =
          typeof msg.verifyTool === "string" ? msg.verifyTool : undefined;
        const verifyStatus =
          (msg.verifyStatus as VerifyStatus | undefined) ?? undefined;
        if (!text || !Number.isFinite(afterLineEnd)) return;

        const syntax = getPreviewConfig().syntax;
        const formatted = formatAnnotation(tag, text, syntax, {
          verifyTool,
          verifyStatus,
        });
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
        const verifyTool =
          typeof msg.verifyTool === "string" ? msg.verifyTool : undefined;
        const verifyStatus =
          (msg.verifyStatus as VerifyStatus | undefined) ?? undefined;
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
        const formatted = formatAnnotation(tag, text, syntax, {
          verifyTool,
          verifyStatus,
        });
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
        const verifyTool =
          typeof msg.verifyTool === "string" ? msg.verifyTool : undefined;
        const currentVerifyStatus =
          (msg.verifyStatus as VerifyStatus | undefined) ?? "pending";
        if (
          !Number.isFinite(lineStart) ||
          !Number.isFinite(lineEnd) ||
          lineStart < 0 ||
          lineEnd <= lineStart ||
          lineEnd > this.document.lineCount
        ) {
          return;
        }
        const syntax = getPreviewConfig().syntax;
        let formatted: string;
        if (currentTag === "verify") {
          const nextStatus: VerifyStatus =
            currentVerifyStatus === "verified" ? "pending" : "verified";
          formatted = formatAnnotation("verify", text, syntax, {
            verifyTool: verifyTool ?? "SymPy+NumPy",
            verifyStatus: nextStatus,
          });
        } else {
          const nextTag: AnnotationTagId =
            currentTag === "approved" ? "note" : "approved";
          formatted = formatAnnotation(nextTag, text, syntax);
        }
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

      case "copyFormalVerifyPrompt": {
        await MarkReviewPanel.copyFormalVerifyPromptForDocument(this.document);
        break;
      }

      case "copyAiReviewerPrompt": {
        await MarkReviewPanel.copyAiReviewerPromptForDocument(this.document);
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
      `MarkReview：已复制 ${count} 条待处理批注/验算的双签 Prompt，可直接粘贴给 Claude Code / Antigravity / Cursor / Codex！`
    );
  }

  public static async copyFormalVerifyPromptForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    const fileName = path.basename(document.fileName);
    const syntax = getPreviewConfig().syntax;
    const { prompt, count, mode } = buildFormalVerifyPrompt(
      document.getText(),
      fileName,
      syntax
    );
    await vscode.env.clipboard.writeText(prompt);
    if (mode === "targeted") {
      void vscode.window.showInformationMessage(
        `MarkReview：已复制 ${count} 条「🔬 形式化验证」Prompt（强制调用 SymPy / Z3 / Lean 4 实测并回写），请直接粘贴给终端 AI Agent！`
      );
    } else {
      void vscode.window.showInformationMessage(
        `MarkReview：当前暂无待验卡片，已复制「🔬 全文公式形式化验算」Prompt，粘贴给 AI Agent 即可通扫并回写验算卡片！`
      );
    }
  }

  public static async copyAiReviewerPromptForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    const fileName = path.basename(document.fileName);
    const syntax = getPreviewConfig().syntax;
    const { prompt } = buildAiReviewerPrompt(
      document.getText(),
      fileName,
      syntax
    );
    await vscode.env.clipboard.writeText(prompt);
    void vscode.window.showInformationMessage(
      `MarkReview：已复制「🟣 AI 审稿人通读」Prompt，粘贴给 Claude Code / Antigravity / Cursor / Codex 即可自动在薄弱段落下方写入紫色审稿卡片！`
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
    const verifyToolsJson = JSON.stringify(VERIFY_TOOL_PRESETS).replace(/</g, "\\u003c");
    const verifyStatusJson = JSON.stringify(VERIFY_STATUS_META).replace(/</g, "\\u003c");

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
        <button class="mr-pill-btn mr-badge-btn" id="mr-badge-btn" title="查看并跳转至所有批注与验算卡片">
          待处理 <strong id="mr-open-count">0</strong>
        </button>
        <div class="mr-dropdown-menu" id="mr-ann-menu" hidden></div>
      </div>
    </div>
    <div class="mr-toolbar-right">
      <select class="mr-select" id="mr-syntax-select" title="批注写入源码的格式（彩色 span 兼容 Markdown Preview Enhanced / GitHub）">
        <option value="span">span (MPE 兼容)</option>
        <option value="blockquote">纯 Markdown 引用</option>
        <option value="criticmarkup">CriticMarkup {>><<}</option>
      </select>
      <div class="mr-dropdown-wrap mr-prompt-wrap">
        <button class="mr-tool-btn mr-prompt-btn" id="mr-prompt-menu-btn" title="一键复制面向 Claude Code / Antigravity / Cursor / Codex 的结构化协作 Prompt">📋 AI Prompt ▾</button>
        <div class="mr-dropdown-menu mr-prompt-menu" id="mr-prompt-menu" hidden>
          <button type="button" class="mr-menu-item" id="mr-copy-prompt-item">
            <div class="mr-menu-item-top"><span class="mr-menu-tag">📋 双签批注处理 Prompt</span></div>
            <div class="mr-menu-snippet">汇总全文待处理批注与待验公式，交由 AI 逐条处理</div>
          </button>
          <button type="button" class="mr-menu-item" id="mr-copy-verify-item">
            <div class="mr-menu-item-top"><span class="mr-menu-tag">🔬 公式形式化验算 Prompt</span></div>
            <div class="mr-menu-snippet">约束 AI 调本地 SymPy / Z3 / Lean 4 实测并回写验算卡片</div>
          </button>
          <button type="button" class="mr-menu-item" id="mr-copy-reviewer-item">
            <div class="mr-menu-item-top"><span class="mr-menu-tag">🟣 AI 审稿人通读 Prompt</span></div>
            <div class="mr-menu-snippet">让 AI 扮演顶刊审稿人通读全文，直接写入紫色审稿卡片</div>
          </button>
        </div>
      </div>
      <button class="mr-tool-btn" id="mr-export-clean-btn" title="剥离全部批注与验算卡片导出纯净稿件">🧹 导出纯净稿</button>
      <button class="mr-tool-btn mr-icon-btn" id="mr-theme-btn" title="切换论文白纸 / 跟随深色">☀️</button>
    </div>
  </header>

  <main class="mr-scroll-root" id="mr-scroll-root">
    <article class="mr-article" id="mr-article"></article>
    <footer class="mr-footer-hint" id="mr-footer-hint">
      💡 双击任意段落添加批注（<code>Alt+1~5</code> 切换标签，<code>Ctrl+Enter</code> 保存，<code>Ctrl+Z</code> 撤回）· 公式块悬停可一键发起 <code>🔬 验算</code>
    </footer>
  </main>

  <script nonce="${nonce}">window.__MR_TAG_PRESETS__ = ${presetsJson}; window.__MR_VERIFY_TOOLS__ = ${verifyToolsJson}; window.__MR_VERIFY_STATUS__ = ${verifyStatusJson};</script>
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
