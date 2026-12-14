import * as crypto from "crypto";
import * as path from "path";
import * as vscode from "vscode";
import {
  buildAiHandoffPrompt,
  buildAiReviewerPrompt,
  buildFormalVerifyPrompt,
  buildInsertionSnippet,
  formatAnnotation,
  stripAllAnnotations,
} from "./annotationCodec";
import { getUiStrings, resolveLocale } from "./i18n";
import { renderDocumentToBlocks } from "./markdownBlocks";
import {
  AnnotationSyntax,
  AnnotationTagId,
  DocumentRenderPayload,
  LocaleMode,
  PreviewConfig,
  PreviewTheme,
  TAG_PRESETS,
  VERIFY_STATUS_META,
  VERIFY_TOOL_PRESETS,
  VerifyStatus,
} from "./types";

export function getPreviewConfig(): PreviewConfig {
  const cfg = vscode.workspace.getConfiguration("markreview");
  const syntax = cfg.get<AnnotationSyntax>("syntax", "span");
  const previewTheme = cfg.get<PreviewTheme>("previewTheme", "paper");
  const fontSize = cfg.get<number>("fontSize", 15.5);
  const syncScroll = cfg.get<boolean>("syncScroll", true);
  const localeSetting = cfg.get<LocaleMode>("locale", "auto");
  const locale = resolveLocale(localeSetting, vscode.env.language);
  return { syntax, previewTheme, fontSize, syncScroll, locale };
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
    const config = getPreviewConfig();
    const text = this.document.getText();
    const { blocks, annotations, renderMs } = renderDocumentToBlocks(
      text,
      config.locale
    );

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
      config,
      renderMs,
    };

    void this.panel.webview.postMessage({
      type: "renderDocument",
      payload,
    });
  }

  private async maybeAutoSave(): Promise<void> {
    if (this.document.isUntitled) return;
    const autoSave = vscode.workspace
      .getConfiguration("markreview")
      .get<boolean>("autoSaveOnAnnotate", true);
    if (autoSave) {
      try {
        await this.document.save();
      } catch {
        // Best-effort save
      }
    }
  }

  private static async ensureSavedBeforeAiHandoff(
    document: vscode.TextDocument
  ): Promise<void> {
    if (!document.isUntitled && document.isDirty) {
      try {
        await document.save();
      } catch {
        // Best-effort save so external AI agents read up-to-date annotations
      }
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

        const { syntax, locale } = getPreviewConfig();
        const formatted = formatAnnotation(tag, text, syntax, {
          verifyTool,
          verifyStatus,
          locale,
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

        const { syntax, locale } = getPreviewConfig();
        const formatted = formatAnnotation(tag, text, syntax, {
          verifyTool,
          verifyStatus,
          locale,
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
        const { syntax, locale } = getPreviewConfig();
        let formatted: string;
        if (currentTag === "verify") {
          const nextStatus: VerifyStatus =
            currentVerifyStatus === "verified" ? "pending" : "verified";
          formatted = formatAnnotation("verify", text, syntax, {
            verifyTool: verifyTool ?? "SymPy+NumPy",
            verifyStatus: nextStatus,
            locale,
          });
        } else {
          const nextTag: AnnotationTagId =
            currentTag === "approved" ? "note" : "approved";
          formatted = formatAnnotation(nextTag, text, syntax, { locale });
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

      case "setLocale": {
        const allowed: LocaleMode[] = ["auto", "zh-CN", "en"];
        if (allowed.includes(msg.locale)) {
          await vscode.workspace
            .getConfiguration("markreview")
            .update("locale", msg.locale, vscode.ConfigurationTarget.Global);
          this.pushRenderNow();
        }
        break;
      }

      case "setFontSize": {
        const raw = Number(msg.fontSize);
        if (Number.isFinite(raw)) {
          const clamped = Math.round(Math.min(28, Math.max(10, raw)) * 10) / 10;
          await vscode.workspace
            .getConfiguration("markreview")
            .update("fontSize", clamped, vscode.ConfigurationTarget.Global);
        }
        break;
      }
    }
  }

  public static async copyAiPromptForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    await MarkReviewPanel.ensureSavedBeforeAiHandoff(document);
    const { locale } = getPreviewConfig();
    const ui = getUiStrings(locale);
    const fileName = path.basename(document.fileName);
    const { prompt, count } = buildAiHandoffPrompt(
      document.getText(),
      fileName,
      false,
      locale
    );
    if (count === 0) {
      void vscode.window.showInformationMessage(
        ui.msgNoOpenAnnotations.replace("{file}", fileName)
      );
      return;
    }
    await vscode.env.clipboard.writeText(prompt);
    void vscode.window.showInformationMessage(
      ui.msgCopiedHandoff.replace("{count}", String(count))
    );
  }

  public static async copyFormalVerifyPromptForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    await MarkReviewPanel.ensureSavedBeforeAiHandoff(document);
    const fileName = path.basename(document.fileName);
    const { syntax, locale } = getPreviewConfig();
    const ui = getUiStrings(locale);
    const { prompt, count, mode } = buildFormalVerifyPrompt(
      document.getText(),
      fileName,
      syntax,
      locale
    );
    await vscode.env.clipboard.writeText(prompt);
    if (mode === "targeted") {
      void vscode.window.showInformationMessage(
        ui.msgCopiedVerifyTargeted.replace("{count}", String(count))
      );
    } else {
      void vscode.window.showInformationMessage(ui.msgCopiedVerifyFullScan);
    }
  }

  public static async copyAiReviewerPromptForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    await MarkReviewPanel.ensureSavedBeforeAiHandoff(document);
    const fileName = path.basename(document.fileName);
    const { syntax, locale } = getPreviewConfig();
    const ui = getUiStrings(locale);
    const { prompt } = buildAiReviewerPrompt(
      document.getText(),
      fileName,
      syntax,
      locale
    );
    await vscode.env.clipboard.writeText(prompt);
    void vscode.window.showInformationMessage(ui.msgCopiedReviewer);
  }

  public static async exportCleanCopyForDocument(
    document: vscode.TextDocument
  ): Promise<void> {
    const { locale } = getPreviewConfig();
    const ui = getUiStrings(locale);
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
      saveLabel: ui.saveCleanLabel,
      title: ui.saveCleanTitle,
    });

    if (!saveUri) return;
    await vscode.workspace.fs.writeFile(
      saveUri,
      Buffer.from(cleanText, "utf-8")
    );
    const openChoice = await vscode.window.showInformationMessage(
      ui.msgExportedClean.replace("{file}", path.basename(saveUri.fsPath)),
      ui.msgOpenExported
    );
    if (openChoice === ui.msgOpenExported) {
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
    const initLocale = getPreviewConfig().locale;
    const ui = getUiStrings(initLocale);

    return `<!DOCTYPE html>
<html lang="${initLocale}">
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
      <span class="mr-brand" id="mr-brand" title="${ui.brandTitle}">MarkReview</span>
      <span class="mr-filename" id="mr-filename"></span>
      <div class="mr-dropdown-wrap">
        <button class="mr-pill-btn mr-badge-btn" id="mr-badge-btn" title="${ui.openBadgeTitle}">
          <span id="mr-open-label">${ui.openBadgePrefix}</span> <strong id="mr-open-count">0</strong>
        </button>
        <div class="mr-dropdown-menu" id="mr-ann-menu" hidden></div>
      </div>
      <div class="mr-toolbar-utils">
        <div class="mr-zoom-group" id="mr-zoom-group" role="group" aria-label="Zoom">
          <button type="button" class="mr-zoom-btn" id="mr-zoom-out" title="${ui.zoomOutTitle}" aria-label="${ui.zoomOutTitle}">−</button>
          <button type="button" class="mr-zoom-val" id="mr-zoom-reset" title="${ui.zoomResetTitle}">100%</button>
          <button type="button" class="mr-zoom-btn" id="mr-zoom-in" title="${ui.zoomInTitle}" aria-label="${ui.zoomInTitle}">+</button>
        </div>
        <div class="mr-lang-switch" id="mr-lang-switch" role="group" aria-label="Language" title="${ui.langSwitchTitle}">
          <button type="button" class="mr-lang-opt${initLocale === "zh-CN" ? " is-active" : ""}" id="mr-lang-zh" data-locale="zh-CN" title="${ui.langZhTitle}" aria-pressed="${initLocale === "zh-CN"}">中</button>
          <button type="button" class="mr-lang-opt${initLocale === "en" ? " is-active" : ""}" id="mr-lang-en" data-locale="en" title="${ui.langEnTitle}" aria-pressed="${initLocale === "en"}">EN</button>
        </div>
      </div>
    </div>
    <div class="mr-toolbar-right">
      <select class="mr-select" id="mr-syntax-select" title="${ui.syntaxTitle}">
        <option value="span" id="mr-opt-span">${ui.syntaxSpan}</option>
        <option value="blockquote" id="mr-opt-blockquote">${ui.syntaxBlockquote}</option>
        <option value="criticmarkup" id="mr-opt-critic">${ui.syntaxCritic}</option>
      </select>
      <div class="mr-dropdown-wrap mr-prompt-wrap">
        <button class="mr-tool-btn mr-prompt-btn" id="mr-prompt-menu-btn" title="${ui.promptBtnTitle}">${ui.promptBtnLabel}</button>
        <div class="mr-dropdown-menu mr-prompt-menu" id="mr-prompt-menu" hidden>
          <button type="button" class="mr-menu-item" id="mr-copy-prompt-item">
            <div class="mr-menu-item-top"><span class="mr-menu-tag" id="mr-pm-handoff-title">${ui.promptHandoffTitle}</span></div>
            <div class="mr-menu-snippet" id="mr-pm-handoff-desc">${ui.promptHandoffDesc}</div>
          </button>
          <button type="button" class="mr-menu-item" id="mr-copy-verify-item">
            <div class="mr-menu-item-top"><span class="mr-menu-tag" id="mr-pm-verify-title">${ui.promptVerifyTitle}</span></div>
            <div class="mr-menu-snippet" id="mr-pm-verify-desc">${ui.promptVerifyDesc}</div>
          </button>
          <button type="button" class="mr-menu-item" id="mr-copy-reviewer-item">
            <div class="mr-menu-item-top"><span class="mr-menu-tag" id="mr-pm-reviewer-title">${ui.promptReviewerTitle}</span></div>
            <div class="mr-menu-snippet" id="mr-pm-reviewer-desc">${ui.promptReviewerDesc}</div>
          </button>
        </div>
      </div>
      <button class="mr-tool-btn" id="mr-export-clean-btn" title="${ui.exportCleanTitle}">${ui.exportCleanLabel}</button>
      <button class="mr-tool-btn mr-icon-btn" id="mr-theme-btn" title="${ui.themeToggleTitle}">${ui.themePaperLabel}</button>
    </div>
  </header>

  <main class="mr-scroll-root" id="mr-scroll-root">
    <article class="mr-article" id="mr-article"></article>
    <footer class="mr-footer-hint" id="mr-footer-hint">
      ${ui.footerHintHtml}
    </footer>
  </main>
  <div class="mr-zoom-hud" id="mr-zoom-hud" aria-live="polite" hidden>100%</div>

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
