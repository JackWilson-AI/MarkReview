import * as vscode from "vscode";
import { extractAnnotations } from "./annotationCodec";
import { MarkReviewPanel } from "./previewPanel";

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
  const all = extractAnnotations(doc.getText());
  const openCount = all.filter((a) => !a.resolved).length;
  statusBarItem.text =
    openCount > 0
      ? `$(comment-discussion) MarkReview: ${openCount} 待处理`
      : `$(comment-discussion) MarkReview`;
  statusBarItem.tooltip =
    openCount > 0
      ? `当前文档有 ${openCount} 条未解决批注（共 ${all.length} 条），点击打开 MarkReview 审阅预览`
      : `点击打开 MarkReview 审阅预览（Ctrl+Alt+R）`;
  statusBarItem.show();
}

export function activate(context: vscode.ExtensionContext): void {
  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    95
  );
  statusBarItem.command = "markreview.openPreviewToSide";
  context.subscriptions.push(statusBarItem);

  const openCmd = vscode.commands.registerCommand(
    "markreview.openPreviewToSide",
    () => {
      const doc = getTargetMarkdownDocument();
      if (!doc) {
        void vscode.window.showWarningMessage(
          "MarkReview：请先打开一个 Markdown (.md) 文件。"
        );
        return;
      }
      MarkReviewPanel.createOrShow(context.extensionUri, doc);
    }
  );

  const copyPromptCmd = vscode.commands.registerCommand(
    "markreview.copyAiPrompt",
    async () => {
      const doc = getTargetMarkdownDocument();
      if (!doc) {
        void vscode.window.showWarningMessage(
          "MarkReview：请先打开一个 Markdown (.md) 文件。"
        );
        return;
      }
      await MarkReviewPanel.copyAiPromptForDocument(doc);
    }
  );

  const exportCleanCmd = vscode.commands.registerCommand(
    "markreview.exportCleanCopy",
    async () => {
      const doc = getTargetMarkdownDocument();
      if (!doc) {
        void vscode.window.showWarningMessage(
          "MarkReview：请先打开一个 Markdown (.md) 文件。"
        );
        return;
      }
      await MarkReviewPanel.exportCleanCopyForDocument(doc);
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
    exportCleanCmd,
    vscode.window.onDidChangeActiveTextEditor(() => updateStatusBar()),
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
