import {
  AnnotationTagId,
  LocaleMode,
  ResolvedLocale,
  TAG_MAP,
  VERIFY_STATUS_META,
  VerifyStatus,
  VerifyToolPreset,
} from "./types";

export const SUPPORTED_LOCALES: readonly ResolvedLocale[] = [
  "zh-CN",
  "zh-TW",
  "en",
  "ja",
  "de",
  "fr",
  "ko",
] as const;

export const LOCALE_DISPLAY_NAMES: Record<ResolvedLocale, string> = {
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文",
  en: "English",
  ja: "日本語",
  de: "Deutsch",
  fr: "Français",
  ko: "한국어",
};

export function isChineseLocale(locale: ResolvedLocale): boolean {
  return locale === "zh-CN" || locale === "zh-TW";
}

function matchLocaleCode(raw?: string): ResolvedLocale | undefined {
  const s = (raw || "").trim().toLowerCase().replace(/_/g, "-");
  if (!s || s === "auto") return undefined;
  if (
    s === "zh-tw" ||
    s === "zh-hk" ||
    s === "zh-mo" ||
    s === "zh-hant" ||
    s.startsWith("zh-hant-")
  ) {
    return "zh-TW";
  }
  if (s === "zh" || s.startsWith("zh-")) return "zh-CN";
  if (s === "en" || s.startsWith("en-")) return "en";
  if (s === "ja" || s.startsWith("ja-")) return "ja";
  if (s === "de" || s.startsWith("de-")) return "de";
  if (s === "fr" || s.startsWith("fr-")) return "fr";
  if (s === "ko" || s.startsWith("ko-")) return "ko";
  return undefined;
}

export function resolveLocale(
  setting: LocaleMode | string | undefined,
  envLanguage?: string
): ResolvedLocale {
  const fromSetting = matchLocaleCode(setting);
  if (fromSetting) return fromSetting;
  return matchLocaleCode(envLanguage) ?? "en";
}

const TAG_LABELS_BY_LOCALE: Record<
  ResolvedLocale,
  Record<AnnotationTagId, string>
> = {
  "zh-CN": {
    note: TAG_MAP.note.label,
    fix: TAG_MAP.fix.label,
    reviewer: TAG_MAP.reviewer.label,
    approved: TAG_MAP.approved.label,
    verify: TAG_MAP.verify.label,
  },
  "zh-TW": {
    note: "作者批註",
    fix: "必須修改",
    reviewer: "審稿人視角",
    approved: "已雙簽確認",
    verify: "形式化驗證",
  },
  en: {
    note: TAG_MAP.note.enLabel,
    fix: TAG_MAP.fix.enLabel,
    reviewer: TAG_MAP.reviewer.enLabel,
    approved: TAG_MAP.approved.enLabel,
    verify: TAG_MAP.verify.enLabel,
  },
  ja: {
    note: "著者メモ",
    fix: "必須修正",
    reviewer: "査読コメント",
    approved: "承認済み",
    verify: "形式検証",
  },
  de: {
    note: "Autorennotiz",
    fix: "Pflichtkorrektur",
    reviewer: "Gutachterkritik",
    approved: "Freigegeben",
    verify: "Formale Prüfung",
  },
  fr: {
    note: "Note d'auteur",
    fix: "Correction requise",
    reviewer: "Critique relecteur",
    approved: "Co-signé",
    verify: "Vérification formelle",
  },
  ko: {
    note: "저자 메모",
    fix: "필수 수정",
    reviewer: "심사자 의견",
    approved: "승인 완료",
    verify: "형식 검증",
  },
};

const TAG_HINTS_BY_LOCALE: Record<
  ResolvedLocale,
  Record<AnnotationTagId, string>
> = {
  "zh-CN": {
    note: TAG_MAP.note.hint,
    fix: TAG_MAP.fix.hint,
    reviewer: TAG_MAP.reviewer.hint,
    approved: TAG_MAP.approved.hint,
    verify: TAG_MAP.verify.hint,
  },
  "zh-TW": {
    note: "疑問或權衡備註——提醒 AI 先分析再改寫",
    fix: "強制修改指令（修正邏輯、措辭、介面或公式）",
    reviewer: "模擬頂刊審稿人質疑／補充理論或實驗證據",
    approved: "雙 AI 與人類作者審定通過（不計入待處理）",
    verify: "呼叫 SymPy / Z3 / Lean 4 等工具校驗公式推導與數值算例",
  },
  en: {
    note: TAG_MAP.note.enHint,
    fix: TAG_MAP.fix.enHint,
    reviewer: TAG_MAP.reviewer.enHint,
    approved: TAG_MAP.approved.enHint,
    verify: TAG_MAP.verify.enHint,
  },
  ja: {
    note: "疑問・検討メモ（書き換え前に AI に分析を求める）",
    fix: "必須の修正指示（論理・表現・数式の修正）",
    reviewer: "厳格な査読者視点の指摘・不足する根拠の確認",
    approved: "確認・承認済み（未解決キューから除外）",
    verify: "SymPy / Z3 / Lean 4 で数式導出と数値例を検証",
  },
  de: {
    note: "Frage oder Abwägung — KI vor dem Umschreiben um Analyse bitten",
    fix: "Verbindliche Korrekturanweisung (Logik, Formulierung oder Formeln)",
    reviewer: "Kritische Gutachterprüfung / fehlende Belege oder Grenzfälle",
    approved: "Geprüft und freigegeben (aus der offenen Liste entfernt)",
    verify: "Formeln & Herleitungen mit SymPy / Z3 / Lean 4 prüfen",
  },
  fr: {
    note: "Question ou compromis — demander à l'IA d'analyser avant de réécrire",
    fix: "Correction obligatoire (logique, formulation ou équations)",
    reviewer: "Critique rigoureuse de relecteur / preuves ou cas limites manquants",
    approved: "Relu et validé (exclu de la file ouverte)",
    verify: "Vérifier les équations et dérivations avec SymPy / Z3 / Lean 4",
  },
  ko: {
    note: "질문 또는 트레이드오프 메모 — 수정 전 AI 분석 요청",
    fix: "필수 수정 지시 (논리, 문구, 수식 오류 수정)",
    reviewer: "엄격한 심사자 관점 비평 / 부족한 근거 및 경계 조건 지적",
    approved: "검토 및 승인 완료 (미해결 목록에서 제외)",
    verify: "SymPy / Z3 / Lean 4로 수식 유도 및 수치 예제 검증",
  },
};

const VERIFY_STATUS_BY_LOCALE: Record<
  ResolvedLocale,
  Record<VerifyStatus, string>
> = {
  "zh-CN": {
    pending: VERIFY_STATUS_META.pending.label,
    verified: VERIFY_STATUS_META.verified.label,
    failed: VERIFY_STATUS_META.failed.label,
  },
  "zh-TW": {
    pending: "待驗",
    verified: "已通過",
    failed: "存疑",
  },
  en: {
    pending: VERIFY_STATUS_META.pending.enLabel,
    verified: VERIFY_STATUS_META.verified.enLabel,
    failed: VERIFY_STATUS_META.failed.enLabel,
  },
  ja: {
    pending: "保留",
    verified: "検証済み",
    failed: "失敗",
  },
  de: {
    pending: "Ausstehend",
    verified: "Verifiziert",
    failed: "Fehlgeschlagen",
  },
  fr: {
    pending: "En attente",
    verified: "Vérifié",
    failed: "Échec",
  },
  ko: {
    pending: "대기",
    verified: "검증됨",
    failed: "실패",
  },
};

export function getTagLabel(
  tag: AnnotationTagId,
  locale: ResolvedLocale
): string {
  const byLoc = TAG_LABELS_BY_LOCALE[locale] ?? TAG_LABELS_BY_LOCALE.en;
  return byLoc[tag] ?? byLoc.note;
}

export function getTagHint(
  tag: AnnotationTagId,
  locale: ResolvedLocale
): string {
  const byLoc = TAG_HINTS_BY_LOCALE[locale] ?? TAG_HINTS_BY_LOCALE.en;
  return byLoc[tag] ?? byLoc.note;
}

export function getVerifyStatusLabel(
  status: VerifyStatus,
  locale: ResolvedLocale
): string {
  const byLoc = VERIFY_STATUS_BY_LOCALE[locale] ?? VERIFY_STATUS_BY_LOCALE.en;
  return byLoc[status] ?? byLoc.pending;
}

export function getVerifyToolHint(
  tool: VerifyToolPreset,
  locale: ResolvedLocale
): string {
  return locale === "zh-CN" ? tool.hint : tool.enHint;
}

export function getAllTagLabels(): Array<{ tag: AnnotationTagId; label: string }> {
  const entries: Array<{ tag: AnnotationTagId; label: string }> = [];
  for (const loc of SUPPORTED_LOCALES) {
    const map = TAG_LABELS_BY_LOCALE[loc];
    for (const tag of Object.keys(map) as AnnotationTagId[]) {
      entries.push({ tag, label: map[tag] });
    }
  }
  return entries;
}

export function getAllVerifyStatusLabels(): Array<{
  status: VerifyStatus;
  label: string;
}> {
  const entries: Array<{ status: VerifyStatus; label: string }> = [];
  for (const loc of SUPPORTED_LOCALES) {
    const map = VERIFY_STATUS_BY_LOCALE[loc];
    for (const status of Object.keys(map) as VerifyStatus[]) {
      entries.push({ status, label: map[status] });
    }
  }
  return entries;
}

export function isBuiltinTagLabel(
  tag: AnnotationTagId,
  rawLabel: string
): boolean {
  const norm = rawLabel.trim().toLowerCase();
  for (const loc of SUPPORTED_LOCALES) {
    if (TAG_LABELS_BY_LOCALE[loc][tag].toLowerCase() === norm) {
      return true;
    }
  }
  return false;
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
  statusBarVerifyExtra: string;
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
  langSwitchTitle: "切换界面、标签与 AI Prompt 语言",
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
  statusBarVerifyExtra: "（含 {count} 条公式待验/存疑）",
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
  langSwitchTitle: "Switch interface, tags & AI Prompt language",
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
  statusBarVerifyExtra: " (incl. {count} pending/failed verify)",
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

const ZH_TW_UI: UiStrings = {
  brandTitle: "雙擊任意段落新增批註",
  openBadgePrefix: "待處理",
  openBadgeTitle: "瀏覽並跳轉至所有批註與驗證卡片",
  syntaxTitle: "批註寫入原始碼的格式（彩色 span 相容 Markdown Preview Enhanced / GitHub）",
  syntaxSpan: "span (MPE 相容)",
  syntaxBlockquote: "純 Markdown 引用",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 AI Prompt ▾",
  promptBtnTitle: "一鍵複製適用於 Claude Code / Antigravity / Cursor / Codex 的結構化協作 Prompt",
  promptHandoffTitle: "📋 審閱批註交接 Prompt",
  promptHandoffDesc: "彙總全文待處理批註與待驗公式，交由 AI 逐條處理",
  promptVerifyTitle: "🔬 公式形式化驗證 Prompt",
  promptVerifyDesc: "要求 AI 呼叫本機 SymPy / Z3 / Lean 4 實測並回寫驗證卡片",
  promptReviewerTitle: "🟣 AI 審稿人通讀 Prompt",
  promptReviewerDesc: "讓 AI 扮演頂刊審稿人通讀全文，直接寫入紫色審稿卡片",
  exportCleanLabel: "🧹 匯出純淨稿",
  exportCleanTitle: "剝離全部批註與驗證卡片，匯出純淨稿件",
  themePaperLabel: "☀️ 白紙",
  themeDarkLabel: "🌙 深色",
  themeToggleTitle: "切換論文白紙 / 跟隨深色主題",
  langSwitchTitle: "切換介面、標籤與 AI Prompt 語言",
  langZhTitle: "切換為簡體中文（即時生效）",
  langEnTitle: "切換為 English（即時生效）",
  zoomOutTitle: "縮小預覽（Ctrl + 滾輪向下 / Ctrl + -）",
  zoomResetTitle: "點擊重設縮放至 100%（Ctrl + 0 · 亦支援 Ctrl + 滾輪）",
  zoomInTitle: "放大預覽（Ctrl + 滾輪向上 / Ctrl + +）",
  footerHintHtml:
    "💡 雙擊任意段落新增批註（<code>Alt+1~5</code> 切換標籤，<code>Ctrl+Enter</code> 儲存，<code>Ctrl+Z</code> 復原）· 游標停駐公式區塊即可 <code>🔬 驗證</code> · <code>Ctrl+滾輪</code> 縮放預覽",
  hoverVerifyLabel: "🔬 驗證",
  hoverVerifyTitle: "對此公式發起形式化驗證（SymPy / Z3 / Lean 4）",
  hoverAddLabel: "✎ 批註",
  hoverAddTitle: "在此段落下方新增彩色批註（亦可直接雙擊段落）",
  emptyMenu: "尚無批註 — 雙擊任意段落或點擊公式「🔬 驗證」即可新增",
  defaultVerifyText: "驗證上述公式推導、邊界條件與數值算例",
  composerVerifyToolLabel: "驗證工具：",
  composerVerifyStatusLabel: "驗證狀態：",
  composerCustomToolHint: "目前卡片所使用的自訂驗證工具組合",
  composerVerifyPlaceholder:
    "描述需驗證的推導、不等式或邊界條件…（直接按 Ctrl+Enter 將寫入預設指令）",
  composerNotePlaceholder:
    "輸入批註內容…（Ctrl+Enter 寫入左側原始碼，Esc 取消，Alt+1~5 切換標籤）",
  composerCancel: "取消 (Esc)",
  composerSaveEdit: "儲存變更 (Ctrl+Enter)",
  composerWriteSource: "寫入原始碼 (Ctrl+Enter)",
  hotkeyPrefix: "快速鍵 Alt+",
  renderMsLabel: "渲染耗時",
  cardAnchorTitle: "段落錨點",
  cardVerifyToolTitle: "形式化驗證工具",
  cardVerifyStatusTitle: "驗證狀態",
  cardEdit: "編輯",
  cardEditTitle: "編輯批註",
  cardDelete: "刪除",
  cardDeleteTitle: "刪除批註",
  cardVerifyMarkPassed: "已通過",
  cardVerifyMarkPassedTitle: "標記為已通過",
  cardVerifyReopen: "重驗",
  cardVerifyReopenTitle: "重設為待驗證",
  cardApprove: "已確認",
  cardApproveTitle: "標記為已雙簽確認",
  cardReopen: "重開",
  cardReopenTitle: "重新開啟批註",
  statusBarOpen: "{count} 待處理",
  statusBarVerifyExtra: "（含 {count} 條公式待驗/存疑）",
  statusBarTooltipOpen:
    "目前文件有 {open} 條未解決批註{verifyExtra}（共 {total} 條），點擊開啟 MarkReview 審閱預覽",
  statusBarTooltipIdle: "點擊開啟 MarkReview 審閱預覽（Ctrl+Alt+R）",
  warnOpenMarkdown: "MarkReview：請先開啟一個 Markdown (.md) 檔案。",
  msgNoOpenAnnotations: "MarkReview：目前文件「{file}」沒有未處理的批註。",
  msgCopiedHandoff:
    "MarkReview：已複製 {count} 條待處理批註／驗證的交接 Prompt，可直接貼給 Claude Code / Antigravity / Cursor / Codex！",
  msgCopiedVerifyTargeted:
    "MarkReview：已複製 {count} 條「🔬 形式化驗證」Prompt（強制執行 SymPy / Z3 / Lean 4 實測並回寫）！",
  msgCopiedVerifyFullScan:
    "MarkReview：目前尚無待驗卡片，已複製「🔬 全文公式形式化驗證」Prompt，貼給 AI Agent 即可通掃並回寫驗證卡片！",
  msgCopiedReviewer:
    "MarkReview：已複製「🟣 AI 審稿人通讀」Prompt，貼給 Claude Code / Antigravity / Cursor / Codex 即可自動寫入紫色審稿卡片！",
  saveCleanLabel: "匯出純淨稿",
  saveCleanTitle: "MarkReview · 匯出無批註純淨稿",
  msgExportedClean: "MarkReview：已成功匯出無批註純淨稿至 {file}",
  msgOpenExported: "開啟檢視",
};

const JA_UI: UiStrings = {
  brandTitle: "任意の段落をダブルクリックして注釈を追加",
  openBadgePrefix: "未解決",
  openBadgeTitle: "すべての注釈・検証カード一覧を表示して移動",
  syntaxTitle:
    "Markdown ソースに書き込む形式（色付き span は MPE / GitHub 互換）",
  syntaxSpan: "span (MPE 互換)",
  syntaxBlockquote: "Markdown 引用",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 AI プロンプト ▾",
  promptBtnTitle:
    "Claude Code / Antigravity / Cursor / Codex 向けの構造化プロンプトをコピー",
  promptHandoffTitle: "📋 レビュー引き継ぎプロンプト",
  promptHandoffDesc: "未解決の注釈と未検証の数式をまとめて AI に渡す",
  promptVerifyTitle: "🔬 形式数学検証プロンプト",
  promptVerifyDesc:
    "SymPy / Z3 / Lean 4 の実機実行（暗算禁止）と検証カードの書き戻しを指示",
  promptReviewerTitle: "🟣 AI レビュアー査読プロンプト",
  promptReviewerDesc:
    "AI に査読者として全文を精査させ、紫色の査読カードを本文下に追記",
  exportCleanLabel: "🧹 クリーン出力",
  exportCleanTitle: "すべての注釈と検証カードを取り除いたクリーン版を書き出す",
  themePaperLabel: "☀️ ペーパー",
  themeDarkLabel: "🌙 ダーク",
  themeToggleTitle: "ペーパー白背景 / VS Code テーマを切り替え",
  langSwitchTitle: "UI・ラベル・AI プロンプトの言語を切り替え",
  langZhTitle: "簡体字中国語に切り替え（即時反映）",
  langEnTitle: "英語に切り替え（即時反映）",
  zoomOutTitle: "プレビューを縮小 (Ctrl + ホイール下 / Ctrl + -)",
  zoomResetTitle: "クリックで 100% にリセット (Ctrl + 0 · Ctrl + ホイール対応)",
  zoomInTitle: "プレビューを拡大 (Ctrl + ホイール上 / Ctrl + +)",
  footerHintHtml:
    "💡 段落をダブルクリックで注釈追加（<code>Alt+1~5</code> タグ切替、<code>Ctrl+Enter</code> 保存、<code>Ctrl+Z</code> 元に戻す）· 数式ブロックにホバーして <code>🔬 検証</code> · <code>Ctrl+ホイール</code> でズーム",
  hoverVerifyLabel: "🔬 検証",
  hoverVerifyTitle: "この数式の形式検証を開始 (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ 注釈",
  hoverAddTitle: "この段落の下に色付き注釈を追加（段落のダブルクリックも可）",
  emptyMenu:
    "注釈はまだありません — 段落をダブルクリックするか、数式の「🔬 検証」をクリックしてください",
  defaultVerifyText: "上記の導出・定義域の前提・境界条件・数値例を検証する",
  composerVerifyToolLabel: "検証ツール:",
  composerVerifyStatusLabel: "ステータス:",
  composerCustomToolHint: "このカードで使用中のカスタム検証ツール組み合わせ",
  composerVerifyPlaceholder:
    "検証したい導出・不等式・数値表を記述…（空のまま Ctrl+Enter で既定文を使用）",
  composerNotePlaceholder:
    "注釈を入力…（Ctrl+Enter でソースへ書込、Esc でキャンセル、Alt+1~5 でタグ切替）",
  composerCancel: "キャンセル (Esc)",
  composerSaveEdit: "変更を保存 (Ctrl+Enter)",
  composerWriteSource: "ソースへ書込 (Ctrl+Enter)",
  hotkeyPrefix: "ショートカット Alt+",
  renderMsLabel: "描画時間",
  cardAnchorTitle: "段落アンカー",
  cardVerifyToolTitle: "形式検証ツール",
  cardVerifyStatusTitle: "検証ステータス",
  cardEdit: "編集",
  cardEditTitle: "注釈を編集",
  cardDelete: "削除",
  cardDeleteTitle: "注釈を削除",
  cardVerifyMarkPassed: "検証済み",
  cardVerifyMarkPassedTitle: "検証済みとしてマーク",
  cardVerifyReopen: "再検証",
  cardVerifyReopenTitle: "保留状態に戻す",
  cardApprove: "承認",
  cardApproveTitle: "承認済みとしてマーク",
  cardReopen: "再オープン",
  cardReopenTitle: "注釈を未解決に戻す",
  statusBarOpen: "{count} 件未解決",
  statusBarVerifyExtra: "（数式検証 {count} 件含む）",
  statusBarTooltipOpen:
    "未解決の注釈 {open} 件{verifyExtra}（全 {total} 件）— クリックして MarkReview プレビューを開く",
  statusBarTooltipIdle: "クリックして MarkReview プレビューを開く (Ctrl+Alt+R)",
  warnOpenMarkdown: "MarkReview: 先に Markdown (.md) ファイルを開いてください。",
  msgNoOpenAnnotations: "MarkReview: 「{file}」に未解決の注釈はありません。",
  msgCopiedHandoff:
    "MarkReview: 未解決の注釈 {count} 件を AI ハンドオフプロンプトとしてコピーしました — Claude Code / Antigravity / Cursor / Codex に貼り付けてください。",
  msgCopiedVerifyTargeted:
    "MarkReview: 未検証カード {count} 件の形式数学検証プロンプトをコピーしました（SymPy / Z3 / Lean 4 の実機実行を強制）。",
  msgCopiedVerifyFullScan:
    "MarkReview: 未検証カードがないため、文書全体の形式数学検証プロンプトをコピーしました。",
  msgCopiedReviewer:
    "MarkReview: AI レビュアー査読プロンプトをコピーしました — AI エージェントに貼り付けると紫色の査読カードを本文下に直接追記します。",
  saveCleanLabel: "クリーンコピーを保存",
  saveCleanTitle: "MarkReview · クリーンコピーをエクスポート（全注釈を削除）",
  msgExportedClean: "MarkReview: クリーンコピーを {file} に出力しました",
  msgOpenExported: "ファイルを開く",
};

const DE_UI: UiStrings = {
  brandTitle: "Beliebigen Absatz doppelklicken, um eine Anmerkung hinzuzufügen",
  openBadgePrefix: "Offen",
  openBadgeTitle: "Alle Anmerkungen & Verifikationskarten durchsuchen und anspringen",
  syntaxTitle:
    "Quellformat für Markdown (farbiges span ist kompatibel mit MPE & GitHub)",
  syntaxSpan: "span (MPE)",
  syntaxBlockquote: "Markdown-Zitat",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 KI-Prompt ▾",
  promptBtnTitle:
    "Strukturierte Prompts für Claude Code / Antigravity / Cursor / Codex kopieren",
  promptHandoffTitle: "📋 Review-Übergabe-Prompt",
  promptHandoffDesc:
    "Alle offenen Anmerkungen & ausstehenden Formelprüfungen für den KI-Agenten bündeln",
  promptVerifyTitle: "🔬 Formales Mathematik-Verifikations-Prompt",
  promptVerifyDesc:
    "Echte SymPy / Z3 / Lean 4-Ausführung (kein Kopfrechnen) und Karten-Rückschreibung erzwingen",
  promptReviewerTitle: "🟣 KI-Gutachter-Prüf-Prompt",
  promptReviewerDesc:
    "Den Entwurf kritisch prüfen lassen und violette Gutachterkarten direkt im Text einfügen",
  exportCleanLabel: "🧹 Bereinigte Kopie",
  exportCleanTitle:
    "Alle Anmerkungen & Verifikationskarten in einer bereinigten Kopie entfernen",
  themePaperLabel: "☀️ Papier",
  themeDarkLabel: "🌙 Dunkel",
  themeToggleTitle: "Papier- / VS Code-Design umschalten",
  langSwitchTitle: "Sprache für Oberfläche, Labels & KI-Prompts wechseln",
  langZhTitle: "Zu Vereinfachtem Chinesisch wechseln (sofort)",
  langEnTitle: "Zu Englisch wechseln (sofort)",
  zoomOutTitle: "Vorschau verkleinern (Strg + Mausrad runter / Strg + -)",
  zoomResetTitle: "Klicken zum Zurücksetzen auf 100 % (Strg + 0 · Strg + Mausrad)",
  zoomInTitle: "Vorschau vergrößern (Strg + Mausrad hoch / Strg + +)",
  footerHintHtml:
    "💡 Absatz doppelklicken zum Kommentieren (<code>Alt+1~5</code> Typ, <code>Strg+Enter</code> speichern, <code>Strg+Z</code> rückgängig) · Über Formeln fahren für <code>🔬 Prüfen</code> · <code>Strg+Mausrad</code> Zoom",
  hoverVerifyLabel: "🔬 Prüfen",
  hoverVerifyTitle: "Formale Mathematik-Prüfung starten (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ Notiz",
  hoverAddTitle:
    "Farbcodierte Anmerkung darunter einfügen (oder Absatz doppelklicken)",
  emptyMenu:
    "Noch keine Anmerkungen — Absatz doppelklicken oder bei einer Formel auf 🔬 Prüfen klicken",
  defaultVerifyText:
    "Herleitung, Definitionsannahmen, Grenzfälle und Zahlenbeispiele oben überprüfen",
  composerVerifyToolLabel: "Prüftool:",
  composerVerifyStatusLabel: "Status:",
  composerCustomToolHint: "Benutzerdefinierte Prüftool-Kombination dieser Karte",
  composerVerifyPlaceholder:
    "Zu prüfende Herleitung, Ungleichung oder Wertetabelle beschreiben… (Strg+Enter nutzt Standardtext)",
  composerNotePlaceholder:
    "Anmerkung eingeben… (Strg+Enter schreibt in die Quelle, Esc bricht ab, Alt+1~5 wechselt Tag)",
  composerCancel: "Abbrechen (Esc)",
  composerSaveEdit: "Änderungen speichern (Strg+Enter)",
  composerWriteSource: "In Quelle schreiben (Strg+Enter)",
  hotkeyPrefix: "Kurzbefehl Alt+",
  renderMsLabel: "Gerendert in",
  cardAnchorTitle: "Absatzanker",
  cardVerifyToolTitle: "Formales Verifikationstool",
  cardVerifyStatusTitle: "Verifikationsstatus",
  cardEdit: "Bearbeiten",
  cardEditTitle: "Anmerkung bearbeiten",
  cardDelete: "Löschen",
  cardDeleteTitle: "Anmerkung löschen",
  cardVerifyMarkPassed: "Verifiziert",
  cardVerifyMarkPassedTitle: "Als verifiziert markieren",
  cardVerifyReopen: "Neu prüfen",
  cardVerifyReopenTitle: "Auf ausstehend zurücksetzen",
  cardApprove: "Freigeben",
  cardApproveTitle: "Als freigegeben markieren",
  cardReopen: "Wieder öffnen",
  cardReopenTitle: "Anmerkung wieder öffnen",
  statusBarOpen: "{count} offen",
  statusBarVerifyExtra: " (inkl. {count} offener Formelprüfungen)",
  statusBarTooltipOpen:
    "{open} offene Anmerkung(en){verifyExtra} ({total} gesamt) — klicken für MarkReview-Vorschau",
  statusBarTooltipIdle: "Klicken, um die MarkReview-Vorschau zu öffnen (Strg+Alt+R)",
  warnOpenMarkdown: "MarkReview: Bitte zuerst eine Markdown-Datei (.md) öffnen.",
  msgNoOpenAnnotations: "MarkReview: Keine offenen Anmerkungen in „{file}“.",
  msgCopiedHandoff:
    "MarkReview: {count} offene Anmerkung(en) als KI-Übergabe-Prompt kopiert — in Claude Code / Antigravity / Cursor / Codex einfügen!",
  msgCopiedVerifyTargeted:
    "MarkReview: Formales Verifikations-Prompt für {count} ausstehende Prüfung(en) kopiert (erzwingt SymPy / Z3 / Lean 4)!",
  msgCopiedVerifyFullScan:
    "MarkReview: Keine offenen Prüfkarten — Gesamt-Dokument-Verifikations-Prompt für Ihren KI-Agenten kopiert!",
  msgCopiedReviewer:
    "MarkReview: KI-Gutachter-Prompt kopiert — in Ihren KI-Agenten einfügen, um violette Kritikkarten direkt einzufügen!",
  saveCleanLabel: "Bereinigte Kopie speichern",
  saveCleanTitle: "MarkReview · Bereinigte Kopie exportieren (alle Anmerkungen entfernen)",
  msgExportedClean: "MarkReview: Bereinigte Kopie nach {file} exportiert",
  msgOpenExported: "Datei öffnen",
};

const FR_UI: UiStrings = {
  brandTitle: "Double-cliquez sur un paragraphe pour l'annoter",
  openBadgePrefix: "Ouvertes",
  openBadgeTitle: "Parcourir et atteindre toutes les annotations et cartes de vérification",
  syntaxTitle:
    "Format source écrit en Markdown (la balise span colorée est compatible MPE et GitHub)",
  syntaxSpan: "span (MPE)",
  syntaxBlockquote: "Citation Markdown",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 Prompt IA ▾",
  promptBtnTitle:
    "Copier des prompts structurés pour Claude Code / Antigravity / Cursor / Codex",
  promptHandoffTitle: "📋 Prompt de transfert de relecture",
  promptHandoffDesc:
    "Regrouper toutes les annotations ouvertes et formules à vérifier pour votre agent IA",
  promptVerifyTitle: "🔬 Prompt de vérification mathématique formelle",
  promptVerifyDesc:
    "Exiger une exécution réelle SymPy / Z3 / Lean 4 (sans calcul mental) et la mise à jour des cartes",
  promptReviewerTitle: "🟣 Prompt d'audit de relecteur IA",
  promptReviewerDesc:
    "Demander à l'agent IA d'auditer le texte et d'insérer des cartes de critique violettes",
  exportCleanLabel: "🧹 Copie propre",
  exportCleanTitle:
    "Supprimer toutes les annotations et cartes de vérification dans une copie propre",
  themePaperLabel: "☀️ Papier",
  themeDarkLabel: "🌙 Sombre",
  themeToggleTitle: "Basculer entre le thème Papier et le thème VS Code",
  langSwitchTitle: "Changer la langue de l'interface, des étiquettes et des prompts IA",
  langZhTitle: "Passer au chinois simplifié (instantané)",
  langEnTitle: "Passer à l'anglais (instantané)",
  zoomOutTitle: "Dézoomer l'aperçu (Ctrl + Molette bas / Ctrl + -)",
  zoomResetTitle: "Cliquer pour réinitialiser à 100 % (Ctrl + 0 · Ctrl + Molette)",
  zoomInTitle: "Zoomer l'aperçu (Ctrl + Molette haut / Ctrl + +)",
  footerHintHtml:
    "💡 Double-cliquez sur un paragraphe pour annoter (<code>Alt+1~5</code> type, <code>Ctrl+Entrée</code> enregistrer, <code>Ctrl+Z</code> annuler) · Survolez une formule pour <code>🔬 Vérifier</code> · <code>Ctrl+Molette</code> pour zoomer",
  hoverVerifyLabel: "🔬 Vérifier",
  hoverVerifyTitle: "Lancer une vérification mathématique formelle (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ Note",
  hoverAddTitle:
    "Ajouter une annotation colorée ci-dessous (ou double-cliquer sur le paragraphe)",
  emptyMenu:
    "Aucune annotation — double-cliquez sur un paragraphe ou cliquez sur 🔬 Vérifier sur une formule",
  defaultVerifyText:
    "Vérifier la dérivation, les hypothèses de domaine, les cas limites et les exemples numériques ci-dessus",
  composerVerifyToolLabel: "Vérificateur :",
  composerVerifyStatusLabel: "Statut :",
  composerCustomToolHint: "Combinaison de vérificateurs personnalisée sur cette carte",
  composerVerifyPlaceholder:
    "Décrivez la dérivation, l'inégalité ou le tableau numérique à vérifier… (Ctrl+Entrée utilise la consigne par défaut)",
  composerNotePlaceholder:
    "Saisissez votre annotation… (Ctrl+Entrée écrit dans la source, Échap annule, Alt+1~5 change de type)",
  composerCancel: "Annuler (Échap)",
  composerSaveEdit: "Enregistrer (Ctrl+Entrée)",
  composerWriteSource: "Écrire dans la source (Ctrl+Entrée)",
  hotkeyPrefix: "Raccourci Alt+",
  renderMsLabel: "Rendu en",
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
  cardVerifyReopenTitle: "Remettre en attente",
  cardApprove: "Valider",
  cardApproveTitle: "Marquer comme co-signé",
  cardReopen: "Rouvrir",
  cardReopenTitle: "Rouvrir l'annotation",
  statusBarOpen: "{count} ouverte(s)",
  statusBarVerifyExtra: " (dont {count} vérif. en attente/échec)",
  statusBarTooltipOpen:
    "{open} annotation(s) non résolue(s){verifyExtra} ({total} au total) — cliquer pour ouvrir MarkReview",
  statusBarTooltipIdle: "Cliquer pour ouvrir l'aperçu MarkReview (Ctrl+Alt+R)",
  warnOpenMarkdown: "MarkReview : veuillez d'abord ouvrir un fichier Markdown (.md).",
  msgNoOpenAnnotations: 'MarkReview : aucune annotation ouverte dans « {file} ».',
  msgCopiedHandoff:
    "MarkReview : {count} annotation(s) ouverte(s) copiée(s) en prompt IA — collez-le dans Claude Code / Antigravity / Cursor / Codex !",
  msgCopiedVerifyTargeted:
    "MarkReview : prompt de vérification formelle copié pour {count} carte(s) en attente (exécution SymPy / Z3 / Lean 4 exigée) !",
  msgCopiedVerifyFullScan:
    "MarkReview : aucune carte en attente — prompt d'audit mathématique complet copié pour votre agent IA !",
  msgCopiedReviewer:
    "MarkReview : prompt d'audit de relecteur IA copié — collez-le dans votre agent IA pour insérer des cartes violettes en ligne !",
  saveCleanLabel: "Exporter une copie propre",
  saveCleanTitle: "MarkReview · Exporter une copie propre (supprimer toutes les annotations)",
  msgExportedClean: "MarkReview : copie propre exportée vers {file}",
  msgOpenExported: "Ouvrir le fichier",
};

const KO_UI: UiStrings = {
  brandTitle: "문단을 더블클릭하여 주석 추가",
  openBadgePrefix: "미해결",
  openBadgeTitle: "모든 주석 및 검증 카드 목록 보기 및 이동",
  syntaxTitle:
    "Markdown 소스에 기록할 형식 (색상 span은 MPE 및 GitHub와 호환)",
  syntaxSpan: "span (MPE 호환)",
  syntaxBlockquote: "Markdown 인용구",
  syntaxCritic: "CriticMarkup {>><<}",
  promptBtnLabel: "📋 AI 프롬프트 ▾",
  promptBtnTitle:
    "Claude Code / Antigravity / Cursor / Codex용 구조화 협업 프롬프트 복사",
  promptHandoffTitle: "📋 리뷰 전달 프롬프트",
  promptHandoffDesc:
    "문서의 모든 미해결 주석과 대기 중인 수식 검증을 모아 AI 에이전트에 전달",
  promptVerifyTitle: "🔬 형식 수학 검증 프롬프트",
  promptVerifyDesc:
    "암산 금지 — 실제 SymPy / Z3 / Lean 4 실행 후 검증 카드에 결과 기록 지시",
  promptReviewerTitle: "🟣 AI 심사자 검토 프롬프트",
  promptReviewerDesc:
    "AI 에이전트가 엄격한 심사자 관점으로 초안을 검토해 보라색 카드를 본문에 삽입",
  exportCleanLabel: "🧹 클린 내보내기",
  exportCleanTitle: "모든 주석과 검증 카드를 제거한 클린 복사본 내보내기",
  themePaperLabel: "☀️ 페이퍼",
  themeDarkLabel: "🌙 다크",
  themeToggleTitle: "페이퍼 / VS Code 테마 전환",
  langSwitchTitle: "UI, 라벨 및 AI 프롬프트 언어 전환",
  langZhTitle: "중국어 간체로 전환 (즉시 적용)",
  langEnTitle: "영어로 전환 (즉시 적용)",
  zoomOutTitle: "미리보기 축소 (Ctrl + 휠 아래 / Ctrl + -)",
  zoomResetTitle: "클릭하여 100%로 재설정 (Ctrl + 0 · Ctrl + 휠 지원)",
  zoomInTitle: "미리보기 확대 (Ctrl + 휠 위 / Ctrl + +)",
  footerHintHtml:
    "💡 문단 더블클릭으로 주석 추가 (<code>Alt+1~5</code> 태그, <code>Ctrl+Enter</code> 저장, <code>Ctrl+Z</code> 실행 취소) · 수식에 마우스를 올려 <code>🔬 검증</code> · <code>Ctrl+휠</code> 확대/축소",
  hoverVerifyLabel: "🔬 검증",
  hoverVerifyTitle: "형식 수학 검증 시작 (SymPy / Z3 / Lean 4)",
  hoverAddLabel: "✎ 메모",
  hoverAddTitle: "이 문단 아래에 색상 주석 추가 (문단 더블클릭도 가능)",
  emptyMenu:
    "아직 주석이 없습니다 — 문단을 더블클릭하거나 수식의 🔬 검증을 클릭하세요",
  defaultVerifyText: "위 수식의 유도 과정, 정의역 가정, 경계 조건 및 수치 예제를 검증",
  composerVerifyToolLabel: "검증 도구:",
  composerVerifyStatusLabel: "상태:",
  composerCustomToolHint: "이 카드에 사용된 사용자 지정 검증 도구 조합",
  composerVerifyPlaceholder:
    "검증할 유도·부등식·수치표를 입력하세요… (빈 상태로 Ctrl+Enter 시 기본 문구 사용)",
  composerNotePlaceholder:
    "주석 내용을 입력하세요… (Ctrl+Enter 소스에 기록, Esc 취소, Alt+1~5 태그 전환)",
  composerCancel: "취소 (Esc)",
  composerSaveEdit: "변경 저장 (Ctrl+Enter)",
  composerWriteSource: "소스에 기록 (Ctrl+Enter)",
  hotkeyPrefix: "단축키 Alt+",
  renderMsLabel: "렌더링 시간",
  cardAnchorTitle: "문단 앵커",
  cardVerifyToolTitle: "형식 검증 도구",
  cardVerifyStatusTitle: "검증 상태",
  cardEdit: "편집",
  cardEditTitle: "주석 편집",
  cardDelete: "삭제",
  cardDeleteTitle: "주석 삭제",
  cardVerifyMarkPassed: "검증됨",
  cardVerifyMarkPassedTitle: "검증 완료로 표시",
  cardVerifyReopen: "재검증",
  cardVerifyReopenTitle: "대기 상태로 재설정",
  cardApprove: "승인",
  cardApproveTitle: "승인 완료로 표시",
  cardReopen: "다시 열기",
  cardReopenTitle: "주석 다시 열기",
  statusBarOpen: "{count}개 미해결",
  statusBarVerifyExtra: " (수식 검증 {count}개 포함)",
  statusBarTooltipOpen:
    "미해결 주석 {open}개{verifyExtra} (전체 {total}개) — 클릭하여 MarkReview 미리보기 열기",
  statusBarTooltipIdle: "클릭하여 MarkReview 미리보기 열기 (Ctrl+Alt+R)",
  warnOpenMarkdown: "MarkReview: 먼저 Markdown (.md) 파일을 열어주세요.",
  msgNoOpenAnnotations: 'MarkReview: "{file}"에 미해결 주석이 없습니다.',
  msgCopiedHandoff:
    "MarkReview: 미해결 주석 {count}개를 AI 전달 프롬프트로 복사했습니다 — Claude Code / Antigravity / Cursor / Codex에 붙여넣으세요!",
  msgCopiedVerifyTargeted:
    "MarkReview: 대기 중인 검증 카드 {count}개의 형식 수학 검증 프롬프트를 복사했습니다 (SymPy / Z3 / Lean 4 실행 필수)!",
  msgCopiedVerifyFullScan:
    "MarkReview: 대기 중인 검증 카드가 없어 전체 문서 형식 수학 검증 프롬프트를 복사했습니다!",
  msgCopiedReviewer:
    "MarkReview: AI 심사자 검토 프롬프트를 복사했습니다 — AI 에이전트에 붙여넣으면 보라색 심사 카드를 본문에 직접 작성합니다!",
  saveCleanLabel: "클린 복사본 저장",
  saveCleanTitle: "MarkReview · 클린 복사본 내보내기 (모든 주석 제거)",
  msgExportedClean: "MarkReview: 클린 복사본을 {file}에 내보냈습니다",
  msgOpenExported: "파일 열기",
};

const UI_BY_LOCALE: Record<ResolvedLocale, UiStrings> = {
  "zh-CN": ZH_UI,
  "zh-TW": ZH_TW_UI,
  en: EN_UI,
  ja: JA_UI,
  de: DE_UI,
  fr: FR_UI,
  ko: KO_UI,
};

export function getUiStrings(locale: ResolvedLocale): UiStrings {
  return UI_BY_LOCALE[locale] ?? EN_UI;
}

export type CalloutKind = "note" | "tip" | "important" | "warning" | "caution";

const CALLOUT_TITLES_BY_LOCALE: Record<
  ResolvedLocale,
  Record<CalloutKind, string>
> = {
  "zh-CN": {
    note: "注意",
    tip: "提示",
    important: "重要",
    warning: "警告",
    caution: "警示",
  },
  "zh-TW": {
    note: "注意",
    tip: "提示",
    important: "重要",
    warning: "警告",
    caution: "警示",
  },
  en: {
    note: "Note",
    tip: "Tip",
    important: "Important",
    warning: "Warning",
    caution: "Caution",
  },
  ja: {
    note: "注記",
    tip: "ヒント",
    important: "重要",
    warning: "警告",
    caution: "注意",
  },
  de: {
    note: "Hinweis",
    tip: "Tipp",
    important: "Wichtig",
    warning: "Warnung",
    caution: "Vorsicht",
  },
  fr: {
    note: "Remarque",
    tip: "Astuce",
    important: "Important",
    warning: "Avertissement",
    caution: "Attention",
  },
  ko: {
    note: "참고",
    tip: "팁",
    important: "중요",
    warning: "경고",
    caution: "주의",
  },
};

export function getCalloutTitle(
  kind: CalloutKind,
  locale: ResolvedLocale
): string {
  const byLoc = CALLOUT_TITLES_BY_LOCALE[locale] ?? CALLOUT_TITLES_BY_LOCALE.en;
  return byLoc[kind] ?? CALLOUT_TITLES_BY_LOCALE.en[kind];
}

export interface FootnoteStrings {
  refTitle: string;
  backrefTitle: string;
}

const FOOTNOTE_STRINGS_BY_LOCALE: Record<ResolvedLocale, FootnoteStrings> = {
  "zh-CN": { refTitle: "脚注 {num}", backrefTitle: "返回正文引用" },
  "zh-TW": { refTitle: "腳註 {num}", backrefTitle: "返回內文引用" },
  en: { refTitle: "Footnote {num}", backrefTitle: "Back to reference" },
  ja: { refTitle: "脚注 {num}", backrefTitle: "本文の参照へ戻る" },
  de: { refTitle: "Fußnote {num}", backrefTitle: "Zurück zur Referenz" },
  fr: { refTitle: "Note de bas de page {num}", backrefTitle: "Retour à la référence" },
  ko: { refTitle: "각주 {num}", backrefTitle: "본문 참조로 돌아가기" },
};

export function getFootnoteStrings(locale: ResolvedLocale): FootnoteStrings {
  return FOOTNOTE_STRINGS_BY_LOCALE[locale] ?? FOOTNOTE_STRINGS_BY_LOCALE.en;
}
