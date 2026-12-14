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

export function getUiStrings(locale: ResolvedLocale): UiStrings {
  return locale === "en" ? EN_UI : ZH_UI;
}
