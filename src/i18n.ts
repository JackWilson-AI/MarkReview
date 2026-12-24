import {
  AnnotationTagId,
  LocaleMode,
  ResolvedLocale,
  TAG_MAP,
  VERIFY_STATUS_META,
  VerifyStatus,
  VerifyToolPreset,
} from "./types";

export function resolveLocale(
  setting: LocaleMode | string | undefined,
  envLanguage?: string
): ResolvedLocale {
  if (setting === "zh-CN") return "zh-CN";
  if (setting === "en") return "en";
  const lang = (envLanguage || "").toLowerCase();
  return lang.startsWith("zh") ? "zh-CN" : "en";
}

export function getTagLabel(tag: AnnotationTagId, locale: ResolvedLocale): string {
  const preset = TAG_MAP[tag] ?? TAG_MAP.note;
  return locale === "en" ? preset.enLabel : preset.label;
}

export function getTagHint(tag: AnnotationTagId, locale: ResolvedLocale): string {
  const preset = TAG_MAP[tag] ?? TAG_MAP.note;
  return locale === "en" ? preset.enHint : preset.hint;
}

export function getVerifyStatusLabel(
  status: VerifyStatus,
  locale: ResolvedLocale
): string {
  const meta = VERIFY_STATUS_META[status] ?? VERIFY_STATUS_META.pending;
  return locale === "en" ? meta.enLabel : meta.label;
}

export function getVerifyToolHint(
  tool: VerifyToolPreset,
  locale: ResolvedLocale
): string {
  return locale === "en" ? tool.enHint : tool.hint;
}

export interface UiStrings {
  brandTitle: string;
  openBadgePrefix: string;
  openBadgeTitle: string;
  syntaxTitle: string;
  syntaxSpan: string;
  syntaxBlockquote: string;
  syntaxCritic: string;
  promptBtnLabel: string;
  promptBtnTitle: string;
  promptHandoffTitle: string;
  promptHandoffDesc: string;
  promptVerifyTitle: string;
  promptVerifyDesc: string;
  promptReviewerTitle: string;
  promptReviewerDesc: string;
  exportCleanLabel: string;
  exportCleanTitle: string;
  themePaperLabel: string;
  themeDarkLabel: string;
  themeToggleTitle: string;
  langSwitchTitle: string;
  langZhTitle: string;
  langEnTitle: string;
  zoomOutTitle: string;
  zoomResetTitle: string;
  zoomInTitle: string;
  footerHintHtml: string;
  hoverVerifyLabel: string;
  hoverVerifyTitle: string;
  hoverAddLabel: string;
  hoverAddTitle: string;
  emptyMenu: string;
  defaultVerifyText: string;
  composerVerifyToolLabel: string;
  composerVerifyStatusLabel: string;
  composerCustomToolHint: string;
  composerVerifyPlaceholder: string;
  composerNotePlaceholder: string;
  composerCancel: string;
  composerSaveEdit: string;
  composerWriteSource: string;
  hotkeyPrefix: string;
  renderMsLabel: string;
  cardAnchorTitle: string;
  cardVerifyToolTitle: string;
  cardVerifyStatusTitle: string;
  cardEdit: string;
  cardEditTitle: string;
  cardDelete: string;
  cardDeleteTitle: string;
  cardVerifyMarkPassed: string;
  cardVerifyMarkPassedTitle: string;
  cardVerifyReopen: string;
  cardVerifyReopenTitle: string;
  cardApprove: string;
  cardApproveTitle: string;
  cardReopen: string;
  cardReopenTitle: string;
  statusBarOpen: string;
  statusBarTooltipOpen: string;
  statusBarTooltipIdle: string;
  warnOpenMarkdown: string;
  msgNoOpenAnnotations: string;
  msgCopiedHandoff: string;
  msgCopiedVerifyTargeted: string;
  msgCopiedVerifyFullScan: string;
  msgCopiedReviewer: string;
  saveCleanLabel: string;
  saveCleanTitle: string;
  msgExportedClean: string;
  msgOpenExported: string;
}

const ZH_UI: UiStrings = {
  brandTitle: "双击任意段落添加批注",
  openBadgePrefix: "待处理",
  openBadgeTitle: "查看并跳转至所有批注与验算卡片",
  syntaxTitle: "批注写入源码的格式（彩色 span 兼容 Markdown Preview Enhanced / GitHub）",
  syntaxSpan: "span (MPE 兼容)",
  syntaxBlockquote: "纯 Markdown 引用",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 AI Prompt ▾",
  promptBtnTitle: "一键复制面向 Claude Code / Antigravity / Cursor / Codex 的结构化协作 Prompt",
  promptHandoffTitle: "📋 双签批注处理 Prompt",
  promptHandoffDesc: "汇总全文待处理批注与待验公式，交由 AI 逐条处理",
  promptVerifyTitle: "🔬 公式形式化验算 Prompt",
  promptVerifyDesc: "约束 AI 调本地 SymPy / Z3 / Lean 4 实测并回写验算卡片",
  promptReviewerTitle: "🟣 AI 审稿人通读 Prompt",
  promptReviewerDesc: "让 AI 扮演顶刊审稿人通读全文，直接写入紫色审稿卡片",
  exportCleanLabel: "🧹 导出纯净稿",
  exportCleanTitle: "剥离全部批注与验算卡片导出纯净稿件",
  themePaperLabel: "☀️ 白纸",
  themeDarkLabel: "🌙 深色",
  themeToggleTitle: "切换论文白纸 / 跟随深色",
  langSwitchTitle: "一键切换界面、标签与 AI Prompt 语言（中 / EN）",
  langZhTitle: "切换为简体中文（即时生效）",
  langEnTitle: "切换为 English（即时生效）",
  zoomOutTitle: "缩小预览（Ctrl + 滚轮向下 / Ctrl + -）",
  zoomResetTitle: "点击重置缩放至 100%（Ctrl + 0 · 也支持 Ctrl + 滚轮）",
  zoomInTitle: "放大预览（Ctrl + 滚轮向上 / Ctrl + +）",
  footerHintHtml:
    "💡 双击任意段落添加批注（<code>Alt+1~5</code> 切换标签，<code>Ctrl+Enter</code> 保存，<code>Ctrl+Z</code> 撤回）· 公式块悬停一键 <code>🔬 验算</code> · <code>Ctrl+滚轮</code> 缩放预览",
  hoverVerifyLabel: "🔬 验算",
  hoverVerifyTitle: "对该公式发起形式化验证（SymPy / Z3 / Lean 4）",
  hoverAddLabel: "✎ 批注",
  hoverAddTitle: "在此段落下方添加彩色批注（也可直接双击段落）",
  emptyMenu: "暂无批注 — 双击任意段落或点击公式「🔬 验算」即可添加",
  defaultVerifyText: "验证上述公式推导、边界条件与数值算例",
  composerVerifyToolLabel: "验算工具：",
  composerVerifyStatusLabel: "验证状态：",
  composerCustomToolHint: "当前卡片使用的自定义验算工具组合",
  composerVerifyPlaceholder:
    "描述需验证的推导/不等式/边界条件…（直接按 Ctrl+Enter 将写入默认指令）",
  composerNotePlaceholder:
    "输入批注内容…（Ctrl+Enter 写入左侧源码，Esc 取消，Alt+1~5 切换颜色标签）",
  composerCancel: "取消 (Esc)",
  composerSaveEdit: "保存修改 (Ctrl+Enter)",
  composerWriteSource: "写入源码 (Ctrl+Enter)",
  hotkeyPrefix: "快捷键 Alt+",
  renderMsLabel: "渲染耗时",
  cardAnchorTitle: "段落锚点",
  cardVerifyToolTitle: "形式化验证工具",
  cardVerifyStatusTitle: "验证状态",
  cardEdit: "编辑",
  cardEditTitle: "编辑批注",
  cardDelete: "删除",
  cardDeleteTitle: "删除批注",
  cardVerifyMarkPassed: "已通过",
  cardVerifyMarkPassedTitle: "标记为已通过",
  cardVerifyReopen: "重验",
  cardVerifyReopenTitle: "重置为待验证",
  cardApprove: "已确认",
  cardApproveTitle: "标记已双签确认",
  cardReopen: "重开",
  cardReopenTitle: "重新打开",
  statusBarOpen: "{count} 待处理",
  statusBarTooltipOpen:
    "当前文档有 {open} 条未解决批注{verifyExtra}（共 {total} 条），点击打开 MarkReview 审阅预览",
  statusBarTooltipIdle: "点击打开 MarkReview 审阅预览（Ctrl+Alt+R）",
  warnOpenMarkdown: "MarkReview：请先打开一个 Markdown (.md) 文件。",
  msgNoOpenAnnotations: "MarkReview：当前文档「{file}」没有未处理的批注。",
  msgCopiedHandoff:
    "MarkReview：已复制 {count} 条待处理批注/验算的双签 Prompt，可直接粘贴给 Claude Code / Antigravity / Cursor / Codex！",
  msgCopiedVerifyTargeted:
    "MarkReview：已复制 {count} 条「🔬 形式化验证」Prompt（强制调用 SymPy / Z3 / Lean 4 实测并回写），请直接粘贴给终端 AI Agent！",
  msgCopiedVerifyFullScan:
    "MarkReview：当前暂无待验卡片，已复制「🔬 全文公式形式化验算」Prompt，粘贴给 AI Agent 即可通扫并回写验算卡片！",
  msgCopiedReviewer:
    "MarkReview：已复制「🟣 AI 审稿人通读」Prompt，粘贴给 Claude Code / Antigravity / Cursor / Codex 即可自动写入紫色审稿卡片！",
  saveCleanLabel: "导出纯净稿",
  saveCleanTitle: "MarkReview · 导出无批注纯净稿",
  msgExportedClean: "MarkReview：已成功导出无批注纯净稿至 {file}",
  msgOpenExported: "打开查看",
};

const EN_UI: UiStrings = {
  brandTitle: "Double-click any paragraph to annotate",
  openBadgePrefix: "Open",
  openBadgeTitle: "Browse and jump to all annotations & verification cards",
  syntaxTitle:
    "Source format written to Markdown (colored span is compatible with MPE & GitHub)",
  syntaxSpan: "span (MPE)",
  syntaxBlockquote: "Markdown Quote",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 AI Prompt ▾",
  promptBtnTitle:
    "Copy structured collaboration prompts for Claude Code / Antigravity / Cursor / Codex",
  promptHandoffTitle: "📋 Review Handoff Prompt",
  promptHandoffDesc:
    "Group all unresolved annotations & pending formula checks for your AI agent",
  promptVerifyTitle: "🔬 Formal Math Verification Prompt",
  promptVerifyDesc:
    "Require real SymPy / Z3 / Lean 4 execution (no mental math) and card write-back",
  promptReviewerTitle: "🟣 AI Reviewer Audit Prompt",
  promptReviewerDesc:
    "Have your AI agent audit the draft and write purple critique cards inline",
  exportCleanLabel: "🧹 Clean Copy",
  exportCleanTitle: "Strip all annotations & verification cards into a clean copy",
  themePaperLabel: "☀️ Paper",
  themeDarkLabel: "🌙 Dark",
  themeToggleTitle: "Toggle Paper / VS Code Theme",
  langSwitchTitle: "Switch interface, tags & AI Prompt language (中文 / EN)",
  langZhTitle: "Switch to Simplified Chinese (instant)",
  langEnTitle: "Switch to English (instant)",
  zoomOutTitle: "Zoom out preview (Ctrl + Wheel Down / Ctrl + -)",
  zoomResetTitle: "Click to reset zoom to 100% (Ctrl + 0 · Ctrl + Wheel supported)",
  zoomInTitle: "Zoom in preview (Ctrl + Wheel Up / Ctrl + +)",
  footerHintHtml:
    "💡 Double-click any paragraph to annotate (<code>Alt+1~5</code> tags, <code>Ctrl+Enter</code> save, <code>Ctrl+Z</code> undo) · Hover math for <code>🔬 Verify</code> · <code>Ctrl+Wheel</code> to zoom",
  hoverVerifyLabel: "🔬 Verify",
  hoverVerifyTitle: "Start formal math verification (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ Note",
  hoverAddTitle: "Add color-coded annotation below (or double-click paragraph)",
  emptyMenu: "No annotations yet — double-click a paragraph or click 🔬 Verify on math",
  defaultVerifyText:
    "Verify the derivation, domain assumptions, boundary cases, and numerical examples above",
  composerVerifyToolLabel: "Verifier:",
  composerVerifyStatusLabel: "Status:",
  composerCustomToolHint: "Custom verifier combination used on this card",
  composerVerifyPlaceholder:
    "Describe derivation, inequality, or numerical table to verify… (Ctrl+Enter uses default check)",
  composerNotePlaceholder:
    "Write annotation… (Ctrl+Enter writes to source, Esc cancels, Alt+1~5 switches tag)",
  composerCancel: "Cancel (Esc)",
  composerSaveEdit: "Save Changes (Ctrl+Enter)",
  composerWriteSource: "Write to Source (Ctrl+Enter)",
  hotkeyPrefix: "Shortcut Alt+",
  renderMsLabel: "Rendered in",
  cardAnchorTitle: "Paragraph anchor",
  cardVerifyToolTitle: "Formal verification tool",
  cardVerifyStatusTitle: "Verification status",
  cardEdit: "Edit",
  cardEditTitle: "Edit annotation",
  cardDelete: "Delete",
  cardDeleteTitle: "Delete annotation",
  cardVerifyMarkPassed: "Verified",
  cardVerifyMarkPassedTitle: "Mark as verified",
  cardVerifyReopen: "Re-verify",
  cardVerifyReopenTitle: "Reset to pending",
  cardApprove: "Approve",
  cardApproveTitle: "Mark as co-signed",
  cardReopen: "Reopen",
  cardReopenTitle: "Reopen annotation",
  statusBarOpen: "{count} open",
  statusBarTooltipOpen:
    "{open} unresolved annotation(s){verifyExtra} ({total} total) — click to open MarkReview preview",
  statusBarTooltipIdle: "Click to open MarkReview preview (Ctrl+Alt+R)",
  warnOpenMarkdown: "MarkReview: Please open a Markdown (.md) file first.",
  msgNoOpenAnnotations: 'MarkReview: No unresolved annotations in "{file}".',
  msgCopiedHandoff:
    "MarkReview: Copied {count} open annotation(s) as AI Handoff Prompt — paste into Claude Code / Antigravity / Cursor / Codex!",
  msgCopiedVerifyTargeted:
    "MarkReview: Copied Formal Verification Prompt for {count} pending check(s) (enforces SymPy / Z3 / Lean 4 execution)!",
  msgCopiedVerifyFullScan:
    "MarkReview: No pending verify cards — copied Full-Document Formal Math Verification Prompt for your AI agent!",
  msgCopiedReviewer:
    "MarkReview: Copied AI Reviewer Audit Prompt — paste into your AI agent to write purple critique cards inline!",
  saveCleanLabel: "Export Clean Copy",
  saveCleanTitle: "MarkReview · Export Clean Copy (Strip All Annotations)",
  msgExportedClean: "MarkReview: Exported clean copy to {file}",
  msgOpenExported: "Open File",
};

const JA_UI: UiStrings = {
  brandTitle: "注釈を付ける段落をダブルクリックします",
  openBadgePrefix: "開ける",
  openBadgeTitle: "すべての注釈と検証カードを参照してジャンプします",
  syntaxTitle:
    "Markdown に書き込まれたソース形式 (色付きのスパンは MPE および GitHub と互換性があります)",
  syntaxSpan: "スパン(MPE)",
  syntaxBlockquote: "マークダウンの見積もり",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 AI プロンプト ▾",
  promptBtnTitle:
    "Claude Code / Antigravity / Cursor / Codex の構造化されたコラボレーション プロンプトをコピーする",
  promptHandoffTitle: "📋 ハンドオフプロンプトを確認する",
  promptHandoffDesc:
    "AI エージェントのすべての未解決の注釈と保留中の数式チェックをグループ化します。",
  promptVerifyTitle: "🔬 正式な数学的検証プロンプト",
  promptVerifyDesc:
    "実際の SymPy / Z3 / Lean 4 の実行 (暗算なし) とカードの書き戻しが必要",
  promptReviewerTitle: "🟣 AI レビューアー監査プロンプト",
  promptReviewerDesc:
    "AI エージェントにドラフトを監査してもらい、紫色の批評カードをインラインで書いてもらいます",
  exportCleanLabel: "🧹 クリーンコピー",
  exportCleanTitle:
    "すべての注釈と検証カードを剥がしてクリーンなコピーにします",
  themePaperLabel: "☀️紙",
  themeDarkLabel: "🌙 ダーク",
  themeToggleTitle: "Toggle Paper / VS Codeテーマ",
  langSwitchTitle: "インターフェイス、タグ、AI プロンプト言語の切り替え (中文 / EN)",
  langZhTitle: "簡体字中国語に切り替える (インスタント)",
  langEnTitle: "英語に切り替える (インスタント)",
  footerHintHtml:
    "💡 注釈を付ける段落をダブルクリックします (<code>Alt+1~5</code> タグ、<code>Ctrl+Enter</code> 保存、<code>Ctrl+Z</code> 元に戻す) · <code> の計算ブロックにカーソルを合わせます🔬 Verify</code>",
  hoverVerifyLabel: "🔬確認する",
  hoverVerifyTitle: "正式な数学的検証を開始する (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ 注意",
  hoverAddTitle:
    "以下に色分けされた注釈を追加します (または段落をダブルクリックします)。",
  emptyMenu:
    "注釈はまだありません — 段落をダブルクリックするか、🔬 数学を検証するをクリックしてください",
  defaultVerifyText:
    "上記の導出、領域の仮定、境界ケース、および数値例を検証します。",
  composerVerifyToolLabel: "検証者:",
  composerVerifyStatusLabel: "状態：",
  composerCustomToolHint: "このカードで使用されているカスタム検証子の組み合わせ",
  composerVerifyPlaceholder:
    "導出、不等式、数表を記述して検証…(Ctrl+Enterでデフォルトチェックを使用)",
  composerNotePlaceholder:
    "注釈の書き込み… (Ctrl+Enter でソースに書き込み、Esc でキャンセル、Alt+1~5 でタグを切り替え)",
  composerCancel: "キャンセル (Esc)",
  composerSaveEdit: "変更を保存 (Ctrl+Enter)",
  composerWriteSource: "ソースに書き込む (Ctrl+Enter)",
  hotkeyPrefix: "ショートカット Alt+",
  renderMsLabel: "でレンダリング",
  cardAnchorTitle: "段落アンカー",
  cardVerifyToolTitle: "正式な検証ツール",
  cardVerifyStatusTitle: "検証状況",
  cardEdit: "編集",
  cardEditTitle: "注釈の編集",
  cardDelete: "消去",
  cardDeleteTitle: "注釈の削除",
  cardVerifyMarkPassed: "確認済み",
  cardVerifyMarkPassedTitle: "確認済みとしてマークする",
  cardVerifyReopen: "再検証",
  cardVerifyReopenTitle: "保留状態にリセット",
  cardApprove: "承認する",
  cardApproveTitle: "共同署名としてマークする",
  cardReopen: "再開",
  cardReopenTitle: "注釈を再度開く",
  statusBarOpen: "{count} 開ける",
  statusBarTooltipOpen:
    "{open} 個の未解決の注釈{verifyExtra} (合計 {total}) — クリックして MarkReview プレビューを開きます",
  statusBarTooltipIdle: "クリックして MarkReview プレビューを開きます (Ctrl+Alt+R)",
  warnOpenMarkdown: "MarkReview: まず、Markdown (.md) ファイルを開いてください。",
  msgNoOpenAnnotations: "MarkReview: 「{file}」に未解決の注釈はありません。",
  msgCopiedHandoff:
    "MarkReview: {count} 個のオープン アノテーションを AI ハンドオフ プロンプトとしてコピーしました — クロード コード / 反重力 / カーソル / コーデックスに貼り付けてください!",
  msgCopiedVerifyTargeted:
    "MarkReview: {count} 保留中のチェックに対する正式な検証プロンプトをコピーしました (SymPy / Z3 / Lean 4 の実行を強制します)!",
  msgCopiedVerifyFullScan:
    "MarkReview: 保留中の検証カードはありません - AI エージェント用のフルドキュメント形式数学検証プロンプトをコピーしました。",
  msgCopiedReviewer:
    "MarkReview: コピーされた AI レビューアー監査プロンプト — AI エージェントに貼り付けて、紫色の批評カードをインラインで書き込みます。",
  saveCleanLabel: "クリーンコピーをエクスポート",
  saveCleanTitle:
    "MarkReview · クリーン コピーのエクスポート (すべての注釈を削除)",
  msgExportedClean: "MarkReview: クリーン コピーを {file} にエクスポートしました",
  msgOpenExported: "ファイルを開く",
};

const ZH_TW_UI: UiStrings = {
  brandTitle: "雙擊任意段落進行註釋",
  openBadgePrefix: "打開",
  openBadgeTitle: "瀏覽並跳到所有註釋和驗證卡",
  syntaxTitle: "寫入 Markdown 的來源格式（彩色範圍與 MPE 和 GitHub 相容）",
  syntaxSpan: "跨度（MPE）",
  syntaxBlockquote: "降價報價",
  syntaxCritic: "評論家標記 {>><<}",
  promptBtnLabel: "📋人工智慧提示▾",
  promptBtnTitle: "複製 Claude Code / Antigravity / Cursor / Codex 的結構化協作提示",
  promptHandoffTitle: "📋 查看移交提示",
  promptHandoffDesc: "將您的 AI 代理程式的所有未解決的註釋和待處理的公式檢查分組",
  promptVerifyTitle: "🔬 形式數學驗證提示",
  promptVerifyDesc: "需要真正的 SymPy / Z3 / Lean 4 執行（無需心算）和卡片寫回",
  promptReviewerTitle: "🟣AI Reviewer審核提示",
  promptReviewerDesc: "讓你的人工智慧代理審核草稿並內嵌紫色批評卡",
  exportCleanLabel: "🧹 乾淨的副本",
  exportCleanTitle: "將所有註釋和驗證卡剝離成乾淨的副本",
  themePaperLabel: "☀️ 紙",
  themeDarkLabel: "🌙 黑暗",
  themeToggleTitle: "切換 Paper / VS Code 主題",
  langSwitchTitle: "切換介面、標籤及AI提示語言（中文/EN）",
  langZhTitle: "切換到簡體中文（即時）",
  langEnTitle: "切換到英文（即時）",
  footerHintHtml: "💡 雙擊任意段落進行註解（<code>Alt+1~5</code> 標籤、<code>Ctrl+Enter</code> 儲存、<code>Ctrl+Z</code> 撤銷） · 將滑鼠停留在數學區塊上進行 <code>🔬 驗證</code>",
  hoverVerifyLabel: "🔬 驗證",
  hoverVerifyTitle: "開始正式數學驗證（SymPy / Z3 / Lean 4）",
  hoverAddLabel: "✎ 注意",
  hoverAddTitle: "在下面添加顏色編碼註釋（或雙擊段落）",
  emptyMenu: "尚無註釋 - 雙擊段落或按 🔬 驗證數學",
  defaultVerifyText: "驗證上面的推導、域假設、邊界情況和數值範例",
  composerVerifyToolLabel: "驗證者：",
  composerVerifyStatusLabel: "地位：",
  composerCustomToolHint: "此卡上使用的自訂驗證器組合",
  composerVerifyPlaceholder: "描述求導、不等式或數值表來驗證...（Ctrl+Enter 使用預設檢查）",
  composerNotePlaceholder: "寫入註解...（Ctrl+Enter寫入來源，Esc取消，Alt+1~5切換標籤）",
  composerCancel: "取消 (Esc)",
  composerSaveEdit: "儲存變更（Ctrl+Enter）",
  composerWriteSource: "寫入來源（Ctrl+Enter）",
  hotkeyPrefix: "快速鍵 Alt+",
  renderMsLabel: "渲染於",
  cardAnchorTitle: "段落錨",
  cardVerifyToolTitle: "形式化驗證工具",
  cardVerifyStatusTitle: "驗證狀態",
  cardEdit: "編輯",
  cardEditTitle: "編輯註釋",
  cardDelete: "刪除",
  cardDeleteTitle: "刪除註釋",
  cardVerifyMarkPassed: "已驗證",
  cardVerifyMarkPassedTitle: "標記為已驗證",
  cardVerifyReopen: "重新驗證",
  cardVerifyReopenTitle: "重置為待處理",
  cardApprove: "核准",
  cardApproveTitle: "標記為共同簽署",
  cardReopen: "重新開放",
  cardReopenTitle: "重新開啟註釋",
  statusBarOpen: "{count} 打開",
  statusBarTooltipOpen: "{open} 個未解析的註解{verifyExtra}（總共 {total} 個）— 按一下以開啟 MarkReview 預覽",
  statusBarTooltipIdle: "點選開啟 MarkReview 預覽 (Ctrl+Alt+R)",
  warnOpenMarkdown: "MarkReview：請先開啟 Markdown (.md) 檔案。",
  msgNoOpenAnnotations: "MarkReview：「{file}」中沒有未解析的註解。",
  msgCopiedHandoff: "MarkReview：複製 {count} 開啟註解作為 AI 切換提示 — 貼上到 Claude Code / Antigravity / Cursor / Codex 中！",
  msgCopiedVerifyTargeted: "MarkReview：複製 {count} 待檢查的正式驗證提示（強制 SymPy / Z3 / Lean 4 執行）！",
  msgCopiedVerifyFullScan: "MarkReview：沒有待處理的驗證卡 - 為您的 AI 代理複製完整文件的正式數學驗證提示！",
  msgCopiedReviewer: "MarkReview：複製的 AI 審查者審核提示 — 貼上到您的 AI 代理中以內聯編寫紫色批評卡！",
  saveCleanLabel: "匯出乾淨副本",
  saveCleanTitle: "MarkReview·匯出乾淨副本（刪除所有註釋）",
  msgExportedClean: "MarkReview：已將乾淨副本匯出至 {file}",
  msgOpenExported: "開啟文件",
};

const DE_UI: UiStrings = {
  brandTitle:
    "Doppelklicken Sie auf einen beliebigen Absatz, um ihn mit Anmerkungen zu versehen",
  openBadgePrefix: "Offen",
  openBadgeTitle:
    "Durchsuchen Sie alle Anmerkungen und Verifizierungskarten und springen Sie zu ihnen",
  syntaxTitle:
    "In Markdown geschriebenes Quellformat (farbiger Bereich ist kompatibel mit MPE und GitHub)",
  syntaxSpan: "Spanne (MPE)",
  syntaxBlockquote: "Markdown-Angebot",
  syntaxCritic: "KritikerMarkup {>><<}",
  promptBtnLabel: "📋 KI-Eingabeaufforderung ▾",
  promptBtnTitle:
    "Kopieren Sie strukturierte Eingabeaufforderungen zur Zusammenarbeit für Claude Code / Antigravity / Cursor / Codex",
  promptHandoffTitle: "📋 Überprüfen Sie die Übergabeaufforderung",
  promptHandoffDesc:
    "Gruppieren Sie alle ungelösten Anmerkungen und ausstehenden Formelprüfungen für Ihren KI-Agenten",
  promptVerifyTitle: "🔬 Formale Aufforderung zur mathematischen Überprüfung",
  promptVerifyDesc:
    "Erfordert eine echte SymPy-/Z3-/Lean-4-Ausführung (keine Kopfrechnung) und ein Zurückschreiben der Karte",
  promptReviewerTitle: "🟣 AI Reviewer Audit-Eingabeaufforderung",
  promptReviewerDesc:
    "Lassen Sie Ihren KI-Agenten den Entwurf prüfen und inline lila Kritikkarten schreiben",
  exportCleanLabel: "🧹 Saubere Kopie",
  exportCleanTitle:
    "Entfernen Sie alle Anmerkungen und Verifizierungskarten in einer sauberen Kopie",
  themePaperLabel: "☀️ Papier",
  themeDarkLabel: "🌙 Dunkel",
  themeToggleTitle: "Papier-/VS-Code-Design umschalten",
  langSwitchTitle:
    "Schnittstelle, Tags und KI-Eingabeaufforderungssprache wechseln (中文 / EN)",
  langZhTitle: "Wechseln Sie zu vereinfachtem Chinesisch (sofort)",
  langEnTitle: "Wechseln Sie zu Englisch (sofort)",
  footerHintHtml:
    "💡 Doppelklicken Sie auf einen beliebigen Absatz, um ihn mit Anmerkungen zu versehen (<code>Alt+1~5</code>-Tags, <code>Strg+Enter</code> Speichern, <code>Strg+Z</code> rückgängig machen). · Bewegen Sie den Mauszeiger über die mathematischen Blöcke für <code>🔬 Überprüfen</code>",
  hoverVerifyLabel: "🔬 Überprüfen",
  hoverVerifyTitle:
    "Starten Sie die formale mathematische Überprüfung (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ Hinweis",
  hoverAddTitle:
    "Fügen Sie unten eine farbcodierte Anmerkung hinzu (oder doppelklicken Sie auf den Absatz).",
  emptyMenu:
    "Noch keine Anmerkungen – doppelklicken Sie auf einen Absatz oder klicken Sie auf 🔬 Bei Mathematik überprüfen",
  defaultVerifyText:
    "Überprüfen Sie die Ableitung, Domänenannahmen, Grenzfälle und numerischen Beispiele oben",
  composerVerifyToolLabel: "Prüfer:",
  composerVerifyStatusLabel: "Status:",
  composerCustomToolHint:
    "Benutzerdefinierte Verifiziererkombination, die auf dieser Karte verwendet wird",
  composerVerifyPlaceholder:
    "Beschreiben Sie die zu überprüfende Ableitung, Ungleichung oder numerische Tabelle ... (Strg+Eingabe verwendet Standardprüfung)",
  composerNotePlaceholder:
    "Anmerkung schreiben… (Strg+Enter schreibt in die Quelle, Esc bricht ab, Alt+1~5 wechselt Tag)",
  composerCancel: "Abbrechen (Esc)",
  composerSaveEdit: "Änderungen speichern (Strg+Eingabetaste)",
  composerWriteSource: "In Quelle schreiben (Strg+Eingabe)",
  hotkeyPrefix: "Tastenkombination Alt+",
  renderMsLabel: "Eingerendert in",
  cardAnchorTitle: "Absatzanker",
  cardVerifyToolTitle: "Formales Verifizierungstool",
  cardVerifyStatusTitle: "Verifizierungsstatus",
  cardEdit: "Bearbeiten",
  cardEditTitle: "Anmerkung bearbeiten",
  cardDelete: "Löschen",
  cardDeleteTitle: "Anmerkung löschen",
  cardVerifyMarkPassed: "Verifiziert",
  cardVerifyMarkPassedTitle: "Als verifiziert markieren",
  cardVerifyReopen: "Überprüfen Sie es erneut",
  cardVerifyReopenTitle: "Zurücksetzen auf ausstehend",
  cardApprove: "Genehmigen",
  cardApproveTitle: "Als Mitunterzeichner markieren",
  cardReopen: "Wieder öffnen",
  cardReopenTitle: "Anmerkung erneut öffnen",
  statusBarOpen: "{count} offen",
  statusBarTooltipOpen:
    "{open} ungelöste Anmerkung(en){verifyExtra} ({total} insgesamt) – klicken Sie, um die MarkReview-Vorschau zu öffnen",
  statusBarTooltipIdle:
    "Klicken Sie hier, um die MarkReview-Vorschau zu öffnen (Strg+Alt+R)",
  warnOpenMarkdown: "MarkReview: Bitte öffnen Sie zuerst eine Markdown-Datei (.md).",
  msgNoOpenAnnotations: "MarkReview: Keine ungelösten Anmerkungen in „{file}“.",
  msgCopiedHandoff:
    "MarkReview: {count} offene Anmerkung(en) als KI-Übergabeaufforderung kopiert – in Claude Code / Antigravity / Cursor / Codex einfügen!",
  msgCopiedVerifyTargeted:
    "MarkReview: Formale Verifizierungsaufforderung für {count} ausstehende Prüfung(en) kopiert (erzwingt die Ausführung von SymPy / Z3 / Lean 4)!",
  msgCopiedVerifyFullScan:
    "MarkReview: Keine ausstehenden Verifizierungskarten – vollständige formale mathematische Verifizierungsaufforderung für Ihren KI-Agenten kopiert!",
  msgCopiedReviewer:
    "MarkReview: Kopierte AI-Reviewer-Audit-Eingabeaufforderung – fügen Sie sie in Ihren AI-Agenten ein, um lila Kritikkarten inline zu schreiben!",
  saveCleanLabel: "Saubere Kopie exportieren",
  saveCleanTitle:
    "MarkReview · Saubere Kopie exportieren (alle Anmerkungen entfernen)",
  msgExportedClean: "MarkReview: Saubere Kopie nach {file} exportiert",
  msgOpenExported: "Datei öffnen",
};

const FR_UI: UiStrings = {
  brandTitle: "Double-cliquez sur n’importe quel paragraphe pour l’annoter",
  openBadgePrefix: "Ouvrir",
  openBadgeTitle:
    "Parcourez et accédez à toutes les annotations et cartes de vérification",
  syntaxTitle:
    "Format source écrit en Markdown (l'étendue colorée est compatible avec MPE et GitHub)",
  syntaxSpan: "portée (MPE)",
  syntaxBlockquote: "Devis de démarque",
  syntaxCritic: "Balisage critique {>><<}",
  promptBtnLabel: "📋 Invite IA ▾",
  promptBtnTitle:
    "Copier les invites de collaboration structurées pour Claude Code/Antigravity/Cursor/Codex",
  promptHandoffTitle: "📋 Examiner l'invite de transfert",
  promptHandoffDesc:
    "Regroupez toutes les annotations non résolues et les vérifications de formule en attente pour votre agent IA",
  promptVerifyTitle: "🔬 Invite de vérification formelle des mathématiques",
  promptVerifyDesc:
    "Nécessite une véritable exécution SymPy / Z3 / Lean 4 (pas de calcul mental) et une réécriture de la carte",
  promptReviewerTitle: "🟣 Invite d'audit de l'évaluateur AI",
  promptReviewerDesc:
    "Demandez à votre agent IA d'auditer le brouillon et de rédiger des cartes de critique violettes en ligne.",
  exportCleanLabel: "🧹 Copie propre",
  exportCleanTitle:
    "Supprimez toutes les annotations et cartes de vérification dans une copie vierge",
  themePaperLabel: "☀️ Papier",
  themeDarkLabel: "🌙 Sombre",
  themeToggleTitle: "Toggle Thème Papier / VS Code",
  langSwitchTitle:
    "Interface de commutation, balises et langage d'invite AI (中文 / EN)",
  langZhTitle: "Passer au chinois simplifié (instantané)",
  langEnTitle: "Passer à l'anglais (instantané)",
  footerHintHtml:
    "💡 Double-cliquez sur n'importe quel paragraphe à annoter (balises <code>Alt+1~5</code>, <code>Ctrl+Entrée</code> enregistrer, <code>Ctrl+Z</code> annuler) · Survolez les blocs mathématiques pour <code>🔬 Vérifier</code>",
  hoverVerifyLabel: "🔬 Vérifier",
  hoverVerifyTitle:
    "Démarrer la vérification mathématique formelle (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ Remarque",
  hoverAddTitle:
    "Ajoutez une annotation à code couleur ci-dessous (ou double-cliquez sur le paragraphe)",
  emptyMenu:
    "Aucune annotation pour l'instant — double-cliquez sur un paragraphe ou cliquez sur 🔬 Vérifier les mathématiques",
  defaultVerifyText:
    "Vérifiez la dérivation, les hypothèses de domaine, les cas limites et les exemples numériques ci-dessus",
  composerVerifyToolLabel: "Vérificateur :",
  composerVerifyStatusLabel: "Statut:",
  composerCustomToolHint:
    "Combinaison de vérificateur personnalisée utilisée sur cette carte",
  composerVerifyPlaceholder:
    "Décrivez la dérivation, l'inégalité ou le tableau numérique à vérifier… (Ctrl+Entrée utilise la vérification par défaut)",
  composerNotePlaceholder:
    "Écrire l'annotation… (Ctrl+Entrée écrit dans la source, Esc annule, Alt+1~5 change de balise)",
  composerCancel: "Annuler (Échap)",
  composerSaveEdit: "Enregistrer les modifications (Ctrl+Entrée)",
  composerWriteSource: "Écrire dans la source (Ctrl+Entrée)",
  hotkeyPrefix: "Raccourci Alt+",
  renderMsLabel: "Rendu dans",
  cardAnchorTitle: "Ancre de paragraphe",
  cardVerifyToolTitle: "Outil de vérification formelle",
  cardVerifyStatusTitle: "Statut de vérification",
  cardEdit: "Modifier",
  cardEditTitle: "Modifier l'annotation",
  cardDelete: "Supprimer",
  cardDeleteTitle: "Supprimer l'annotation",
  cardVerifyMarkPassed: "Vérifié",
  cardVerifyMarkPassedTitle: "Marquer comme vérifié",
  cardVerifyReopen: "Revérifier",
  cardVerifyReopenTitle: "Réinitialiser en attente",
  cardApprove: "Approuver",
  cardApproveTitle: "Marquer comme co-signé",
  cardReopen: "Rouvrir",
  cardReopenTitle: "Rouvrir l'annotation",
  statusBarOpen: "{count} ouvrir",
  statusBarTooltipOpen:
    "{open} annotation(s) non résolue(s){verifyExtra} ({total} total) — cliquez pour ouvrir l'aperçu de MarkReview",
  statusBarTooltipIdle:
    "Cliquez pour ouvrir l'aperçu de MarkReview (Ctrl+Alt+R)",
  warnOpenMarkdown:
    "MarkReview : veuillez d'abord ouvrir un fichier Markdown (.md).",
  msgNoOpenAnnotations:
    'MarkReview : aucune annotation non résolue dans "{file}".',
  msgCopiedHandoff:
    "MarkReview : {count} annotation(s) ouverte(s) copiée(s) en tant qu'invite de transfert d'IA — collez-les dans Claude Code/Antigravity/Cursor/Codex !",
  msgCopiedVerifyTargeted:
    "MarkReview : invite de vérification formelle copiée pour {count} vérification(s) en attente (applique l'exécution de SymPy / Z3 / Lean 4) !",
  msgCopiedVerifyFullScan:
    "MarkReview : aucune carte de vérification en attente – invite de vérification mathématique formelle du document complet copiée pour votre agent IA !",
  msgCopiedReviewer:
    "MarkReview : invite d'audit de l'évaluateur d'IA copiée – collez-la dans votre agent d'IA pour rédiger des cartes de critique violettes en ligne !",
  saveCleanLabel: "Exporter une copie propre",
  saveCleanTitle:
    "MarkReview · Exporter une copie propre (supprimer toutes les annotations)",
  msgExportedClean: "MarkReview : copie propre exportée vers {file}",
  msgOpenExported: "Ouvrir le fichier",
};

const KO_UI: UiStrings = {
  brandTitle: "주석을 달려면 단락을 두 번 클릭하세요.",
  openBadgePrefix: "열려 있는",
  openBadgeTitle: "모든 주석 및 인증 카드를 찾아보고 이동하세요.",
  syntaxTitle:
    "Markdown에 작성된 소스 형식(색상 범위는 MPE 및 GitHub와 호환됨)",
  syntaxSpan: "스팬(MPE)",
  syntaxBlockquote: "마크다운 인용문",
  syntaxCritic: "비평가마크업 {>><<}",
  promptBtnLabel: "📋 AI 프롬프트 ▾",
  promptBtnTitle:
    "Claude Code / Antigravity / Cursor / Codex에 대한 구조화된 협업 프롬프트 복사",
  promptHandoffTitle: "📋 핸드오프 프롬프트 검토",
  promptHandoffDesc:
    "AI 에이전트에 대해 해결되지 않은 모든 주석 및 보류 중인 수식 검사를 그룹화합니다.",
  promptVerifyTitle: "🔬 공식 수학 확인 프롬프트",
  promptVerifyDesc:
    "실제 SymPy/Z3/Lean 4 실행(암산 없음) 및 카드 쓰기 저장 필요",
  promptReviewerTitle: "🟣 AI 검토자 감사 프롬프트",
  promptReviewerDesc:
    "AI 에이전트가 초안을 감사하고 보라색 비평 카드를 인라인으로 작성하도록 하세요.",
  exportCleanLabel: "🧹 깨끗한 사본",
  exportCleanTitle:
    "모든 주석 및 확인 카드를 깨끗한 사본으로 제거하십시오.",
  themePaperLabel: "☀️ 종이",
  themeDarkLabel: "🌙 다크",
  themeToggleTitle: "Paper / VS Code 테마 전환",
  langSwitchTitle: "스위치 인터페이스, 태그 및 AI 프롬프트 언어(中文/EN)",
  langZhTitle: "중국어 간체로 전환(인스턴트)",
  langEnTitle: "영어로 전환(인스턴트)",
  footerHintHtml:
    "💡 주석을 달려면 단락을 두 번 클릭하세요(<code>Alt+1~5</code> 태그, <code>Ctrl+Enter</code> 저장, <code>Ctrl+Z</code> 실행 취소) · <code>🔬 확인</code>에 대한 수학 블록 마우스 오버",
  hoverVerifyLabel: "🔬 확인",
  hoverVerifyTitle: "공식 수학 검증 시작(SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ 참고",
  hoverAddTitle:
    "아래에 색상으로 구분된 주석을 추가하세요(또는 단락을 두 번 클릭).",
  emptyMenu:
    "아직 주석이 없습니다. 단락을 두 번 클릭하거나 🔬 수학 확인을 클릭하세요.",
  defaultVerifyText:
    "위의 파생, 도메인 가정, 경계 사례 및 수치 예를 확인합니다.",
  composerVerifyToolLabel: "검증자:",
  composerVerifyStatusLabel: "상태:",
  composerCustomToolHint: "이 카드에 사용된 맞춤 검증 도구 조합",
  composerVerifyPlaceholder:
    "검증할 파생, 부등식 또는 수치표 설명… (Ctrl+Enter는 기본 확인을 사용함)",
  composerNotePlaceholder:
    "주석 쓰기... (Ctrl+Enter는 소스에 쓰기, Esc는 취소, Alt+1~5는 태그 전환)",
  composerCancel: "취소(Esc)",
  composerSaveEdit: "변경 사항 저장(Ctrl+Enter)",
  composerWriteSource: "소스에 쓰기(Ctrl+Enter)",
  hotkeyPrefix: "바로가기 Alt+",
  renderMsLabel: "렌더링됨",
  cardAnchorTitle: "단락 앵커",
  cardVerifyToolTitle: "공식 검증 도구",
  cardVerifyStatusTitle: "확인 상태",
  cardEdit: "편집하다",
  cardEditTitle: "주석 수정",
  cardDelete: "삭제",
  cardDeleteTitle: "주석 삭제",
  cardVerifyMarkPassed: "확인됨",
  cardVerifyMarkPassedTitle: "확인됨으로 표시",
  cardVerifyReopen: "재인증",
  cardVerifyReopenTitle: "보류 중으로 재설정",
  cardApprove: "승인하다",
  cardApproveTitle: "공동 서명자로 표시",
  cardReopen: "다시 열다",
  cardReopenTitle: "주석 다시 열기",
  statusBarOpen: "{count} 열려 있는",
  statusBarTooltipOpen:
    "{open} 해결되지 않은 주석{verifyExtra} ({total} 총) - MarkReview 미리 보기를 열려면 클릭하세요.",
  statusBarTooltipIdle:
    "MarkReview 미리 보기를 열려면 클릭하세요(Ctrl+Alt+R).",
  warnOpenMarkdown: "MarkReview: 먼저 Markdown(.md) 파일을 열어주세요.",
  msgNoOpenAnnotations:
    'MarkReview: "{file}"에 해결되지 않은 주석이 없습니다.',
  msgCopiedHandoff:
    "MarkReview: {count}개의 열린 주석을 AI Handoff 프롬프트로 복사했습니다. Claude Code / Antigravity / Cursor / Codex에 붙여넣으세요!",
  msgCopiedVerifyTargeted:
    "MarkReview: {count} 보류 중인 검사에 대한 공식 확인 프롬프트가 복사되었습니다(SymPy / Z3 / Lean 4 실행 시행)!",
  msgCopiedVerifyFullScan:
    "MarkReview: 보류 중인 확인 카드가 없습니다. AI 에이전트에 대한 전체 문서 형식 수학 확인 프롬프트가 복사되었습니다!",
  msgCopiedReviewer:
    "MarkReview: 복사된 AI 검토자 감사 프롬프트 — 보라색 비평 카드를 인라인으로 작성하려면 AI 에이전트에 붙여넣으세요!",
  saveCleanLabel: "깨끗한 사본 내보내기",
  saveCleanTitle: "MarkReview · 깨끗한 사본 내보내기(모든 주석 제거)",
  msgExportedClean:
    "MarkReview: 깨끗한 사본을 {file}(으)로 내보냈습니다.",
  msgOpenExported: "파일 열기",
};

const UI_BY_LOCALE: Record<ResolvedLocale, UiStrings> = {
  "zh-CN": ZH_UI,
  en: EN_UI,
  ja: JA_UI,
  "zh-TW": ZH_TW_UI,
  de: DE_UI,
  fr: FR_UI,
  ko: KO_UI,
};

export function getUiStrings(locale: ResolvedLocale): UiStrings {
  return UI_BY_LOCALE[locale] ?? ZH_UI;
}
