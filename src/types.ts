export type AnnotationTagId = "note" | "fix" | "reviewer" | "approved" | "verify";

export type AnnotationSyntax = "span" | "blockquote" | "criticmarkup";

export type PreviewTheme = "paper" | "vscode";

export type LocaleMode =
  | "auto"
  | "zh-CN"
  | "zh-TW"
  | "en"
  | "ja"
  | "de"
  | "fr"
  | "ko";

export type ResolvedLocale =
  | "zh-CN"
  | "zh-TW"
  | "en"
  | "ja"
  | "de"
  | "fr"
  | "ko";

export type VerifyStatus = "pending" | "verified" | "failed";

export interface VerifyToolPreset {
  id: string;
  label: string;
  hint: string;
  enHint: string;
}

export const VERIFY_TOOL_PRESETS: readonly VerifyToolPreset[] = [
  {
    id: "SymPy+NumPy",
    label: "SymPy+NumPy",
    hint: "符号推导化简 + 数值采样/算例验算（默认推荐）",
    enHint: "Symbolic simplification + numerical sampling & worked examples (Recommended)",
  },
  {
    id: "SymPy",
    label: "SymPy",
    hint: "纯符号微积分、矩阵与代数等价性验证",
    enHint: "Pure symbolic calculus, matrix & algebraic equivalence checks",
  },
  {
    id: "Z3",
    label: "Z3",
    hint: "SMT 求解器：不等式恒成立证明、边界条件与反例搜索",
    enHint: "SMT solver for universal inequalities, bounds & counterexample search",
  },
  {
    id: "Lean 4",
    label: "Lean 4",
    hint: "形式化定理证明（严格零 sorry、核对命题等价）",
    enHint: "Machine-checked theorem proving (zero sorry, statement fidelity check)",
  },
  {
    id: "Auto",
    label: "Auto",
    hint: "由 AI 按公式类型自动选用最佳本地验算工具组合",
    enHint: "Let the AI agent choose the best local verifier(s) automatically",
  },
] as const;

export const VERIFY_STATUS_META: Record<
  VerifyStatus,
  { label: string; enLabel: string; icon: string }
> = {
  pending: { label: "待验", enLabel: "Pending", icon: "⏳" },
  verified: { label: "已通过", enLabel: "Verified", icon: "✅" },
  failed: { label: "存疑", enLabel: "Failed", icon: "❌" },
};

export interface AnnotationFormatOptions {
  verifyTool?: string;
  verifyStatus?: VerifyStatus;
  locale?: ResolvedLocale;
}

export interface TagPreset {
  id: AnnotationTagId;
  hotkey: string;
  label: string;
  enLabel: string;
  icon: string;
  color: string;
  bg: string;
  border: string;
  darkColor: string;
  darkBg: string;
  resolved: boolean;
  hint: string;
  enHint: string;
}

export const TAG_PRESETS: readonly TagPreset[] = [
  {
    id: "note",
    hotkey: "1",
    label: "作者批注",
    enLabel: "Author Note",
    icon: "🔵",
    color: "#1a73e8",
    bg: "#eef5ff",
    border: "#1a73e8",
    darkColor: "#60a5fa",
    darkBg: "rgba(59, 130, 246, 0.14)",
    resolved: false,
    hint: "疑问 / 提醒 AI 注意，不强制直接改写",
    enHint: "Question or tradeoff note — ask AI to analyze before rewriting",
  },
  {
    id: "fix",
    hotkey: "2",
    label: "必须修改",
    enLabel: "Must Fix",
    icon: "🔴",
    color: "#d93025",
    bg: "#fef2f2",
    border: "#d93025",
    darkColor: "#f87171",
    darkBg: "rgba(239, 68, 68, 0.14)",
    resolved: false,
    hint: "硬性修改指令（如删 AI 腔、修正表述或公式）",
    enHint: "Mandatory revision instruction (fix logic, wording, or equations)",
  },
  {
    id: "reviewer",
    hotkey: "3",
    label: "审稿人视角",
    enLabel: "Reviewer Critique",
    icon: "🟣",
    color: "#7c3aed",
    bg: "#f5f3ff",
    border: "#7c3aed",
    darkColor: "#a78bfa",
    darkBg: "rgba(139, 92, 246, 0.14)",
    resolved: false,
    hint: "模拟审稿人质疑 / 需补充理论或实验证据",
    enHint: "Adversarial peer-review critique / missing evidence or edge cases",
  },
  {
    id: "approved",
    hotkey: "4",
    label: "已双签确认",
    enLabel: "Co-Signed",
    icon: "🟢",
    color: "#15803d",
    bg: "#f0fdf4",
    border: "#16a34a",
    darkColor: "#4ade80",
    darkBg: "rgba(34, 197, 94, 0.14)",
    resolved: true,
    hint: "双 AI + 人类总主编审定通过",
    enHint: "Reviewed and signed off (excluded from open queue)",
  },
  {
    id: "verify",
    hotkey: "5",
    label: "形式化验证",
    enLabel: "Formal Verify",
    icon: "🔬",
    color: "#0f766e",
    bg: "#f0fdfa",
    border: "#0d9488",
    darkColor: "#2dd4bf",
    darkBg: "rgba(20, 184, 166, 0.14)",
    resolved: false,
    hint: "调用 SymPy / Z3 / Lean 4 等工具校验公式推导与数值算例",
    enHint: "Verify equations & derivations with SymPy / Z3 / Lean 4",
  },
] as const;

export const TAG_MAP: Record<AnnotationTagId, TagPreset> = {
  note: TAG_PRESETS[0],
  fix: TAG_PRESETS[1],
  reviewer: TAG_PRESETS[2],
  approved: TAG_PRESETS[3],
  verify: TAG_PRESETS[4],
};

export interface ParsedAnnotation {
  id: string;
  tag: AnnotationTagId;
  label: string;
  text: string;
  syntax: AnnotationSyntax;
  lineStart: number; // 0-based inclusive
  lineEnd: number;   // 0-based exclusive
  resolved: boolean;
  anchor?: string;
  heading?: string;
  targetExcerpt?: string;
  verifyTool?: string;
  verifyStatus?: VerifyStatus;
}

export interface RenderedBlock {
  key: string;
  hash: string;
  kind: "content" | "annotation" | "hr";
  lineStart: number; // 0-based inclusive
  lineEnd: number;   // 0-based exclusive
  html: string;
  anchor?: string;
  hasMath?: boolean;
  annotation?: ParsedAnnotation;
}

export interface PreviewConfig {
  syntax: AnnotationSyntax;
  previewTheme: PreviewTheme;
  fontSize: number;
  syncScroll: boolean;
  locale: ResolvedLocale;
}

export interface DocumentRenderPayload {
  fileName: string;
  docUri: string;
  version: number;
  blocks: RenderedBlock[];
  annotations: ParsedAnnotation[];
  config: PreviewConfig;
  renderMs: number;
}
