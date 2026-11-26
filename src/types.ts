export type AnnotationTagId = "note" | "fix" | "reviewer" | "approved";

export type AnnotationSyntax = "span" | "blockquote" | "criticmarkup";

export type PreviewTheme = "paper" | "vscode";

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
  },
] as const;

export const TAG_MAP: Record<AnnotationTagId, TagPreset> = {
  note: TAG_PRESETS[0],
  fix: TAG_PRESETS[1],
  reviewer: TAG_PRESETS[2],
  approved: TAG_PRESETS[3],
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
}

export interface RenderedBlock {
  key: string;
  hash: string;
  kind: "content" | "annotation" | "hr";
  lineStart: number; // 0-based inclusive
  lineEnd: number;   // 0-based exclusive
  html: string;
  anchor?: string;
  annotation?: ParsedAnnotation;
}

export interface PreviewConfig {
  syntax: AnnotationSyntax;
  previewTheme: PreviewTheme;
  fontSize: number;
  syncScroll: boolean;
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
