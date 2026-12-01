import * as vscode from "vscode";
import { extractAnnotations } from "./annotationCodec";
import { getUiStrings } from "./i18n";
import { getPreviewConfig, MarkReviewPanel } from "./previewPanel";

let statusBarItem: vscode.StatusBarItem | undefined;

function getTargetMarkdownDocument(): vscode.TextDocument | undefined {
  const active = vscode.window.activeTextEditor?.document;
  if (active && active.languageId === "markdown") {
    return active;
  }
  return MarkReviewPanel.currentPanel?.getCurrentDocument();
}

function updateStatusBar(): void {
  if (!statusBarItem) return;
  const doc = getTargetMarkdownDocument();
  if (!doc) {
    statusBarItem.hide();
    return;
  }
  const { locale } = getPreviewConfig();
  const ui = getUiStrings(locale);
  const all = extractAnnotations(doc.getText());
  const openCount = all.filter((a) => !a.resolved).length;
  const openVerifyCount = all.filter(
    (a) => a.tag === "verify" && !a.resolved
  ).length;
  const verifyExtra =
    openVerifyCount > 0
      ? locale === "en"
        ? ` (incl. ${openVerifyCount} pending/failed verify)`
        : `（含 ${openVerifyCount} 条公式待验/存疑）`
      : "";

  statusBarItem.text =
    openCount > 0
      ? `$(comment-discussion) MarkReview: ${ui.statusBarOpen.replace("{count}", String(openCount))}`
      : `$(comment-discussion) MarkReview`;
  statusBarItem.tooltip =
    openCount > 0
      ? ui.statusBarTooltipOpen
          .replace("{open}", String(openCount))
          .replace("{verifyExtra}", verifyExtra)
          .replace("{total}", String(all.length))
      : ui.statusBarTooltipIdle;
  statusBarItem.show();
}

export function activate(context: vscode.ExtensionContext): void {
  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    95
  );
  statusBarItem.command = "markreview.openPreviewToSide";
  context.subscriptions.push(statusBarItem);

  const requireDoc = (): vscode.TextDocument | undefined => {
    const doc = getTargetMarkdownDocument();
    if (!doc) {
      const { locale } = getPreviewConfig();
      void vscode.window.showWarningMessage(
        getUiStrings(locale).warnOpenMarkdown
      );
      return undefined;
    }
    return doc;
  };

  const openCmd = vscode.commands.registerCommand(
    "markreview.openPreviewToSide",
    () => {
      const doc = requireDoc();
      if (doc) {
        MarkReviewPanel.createOrShow(context.extensionUri, doc);
      }
    }
  );

  const copyPromptCmd = vscode.commands.registerCommand(
    "markreview.copyAiPrompt",
    async () => {
      const doc = requireDoc();
      if (doc) {
        await MarkReviewPanel.copyAiPromptForDocument(doc);
      }
    }
  );

  const copyVerifyPromptCmd = vscode.commands.registerCommand(
    "markreview.copyFormalVerifyPrompt",
    async () => {
      const doc = requireDoc();
      if (doc) {
        await MarkReviewPanel.copyFormalVerifyPromptForDocument(doc);
      }
    }
  );

  const copyReviewerPromptCmd = vscode.commands.registerCommand(
    "markreview.copyAiReviewerPrompt",
    async () => {
      const doc = requireDoc();
      if (doc) {
        await MarkReviewPanel.copyAiReviewerPromptForDocument(doc);
      }
    }
  );

  const exportCleanCmd = vscode.commands.registerCommand(
    "markreview.exportCleanCopy",
    async () => {
      const doc = requireDoc();
      if (doc) {
        await MarkReviewPanel.exportCleanCopyForDocument(doc);
      }
    }
  );

  let statusTimer: ReturnType<typeof setTimeout> | undefined;
  const scheduleStatusUpdate = () => {
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(updateStatusBar, 250);
  };

  context.subscriptions.push(
    openCmd,
    copyPromptCmd,
    copyVerifyPromptCmd,
    copyReviewerPromptCmd,
    exportCleanCmd,
    vscode.window.onDidChangeActiveTextEditor(() => updateStatusBar()),
    vscode.workspace.onDidChangeConfiguration((ev) => {
      if (ev.affectsConfiguration("markreview.locale")) {
        updateStatusBar();
      }
    }),
    vscode.workspace.onDidChangeTextDocument((ev) => {
      if (ev.document.languageId === "markdown") {
        scheduleStatusUpdate();
      }
    }),
    {
      dispose: () => {
        if (statusTimer) clearTimeout(statusTimer);
      },
    }
  );

  updateStatusBar();
}

export function deactivate(): void {
  MarkReviewPanel.currentPanel?.dispose();
}
