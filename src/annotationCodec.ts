import {
  getAllTagLabels,
  getAllVerifyStatusLabels,
  getTagLabel,
  getVerifyStatusLabel,
  isChineseLocale,
} from "./i18n";
import {
  AnnotationFormatOptions,
  AnnotationSyntax,
  AnnotationTagId,
  ParsedAnnotation,
  ResolvedLocale,
  TAG_MAP,
  TAG_PRESETS,
  VERIFY_STATUS_META,
  VerifyStatus,
} from "./types";

const LABEL_TO_TAG = new Map<string, AnnotationTagId>();
for (const preset of TAG_PRESETS) {
  LABEL_TO_TAG.set(preset.label.toLowerCase(), preset.id);
  LABEL_TO_TAG.set(preset.enLabel.toLowerCase(), preset.id);
  LABEL_TO_TAG.set(preset.id.toLowerCase(), preset.id);
}
for (const { tag, label } of getAllTagLabels()) {
  LABEL_TO_TAG.set(label.toLowerCase(), tag);
}
// Extra common aliases (Chinese & English)
LABEL_TO_TAG.set("批注", "note");
LABEL_TO_TAG.set("comment", "note");
LABEL_TO_TAG.set("author", "note");
LABEL_TO_TAG.set("修改", "fix");
LABEL_TO_TAG.set("todo", "fix");
LABEL_TO_TAG.set("revision", "fix");
LABEL_TO_TAG.set("审稿人", "reviewer");
LABEL_TO_TAG.set("审稿意见", "reviewer");
LABEL_TO_TAG.set("critique", "reviewer");
LABEL_TO_TAG.set("review", "reviewer");
LABEL_TO_TAG.set("已解决", "approved");
LABEL_TO_TAG.set("已确认", "approved");
LABEL_TO_TAG.set("已定稿", "approved");
LABEL_TO_TAG.set("resolved", "approved");
LABEL_TO_TAG.set("signed off", "approved");
LABEL_TO_TAG.set("公式验证", "verify");
LABEL_TO_TAG.set("公式验算", "verify");
LABEL_TO_TAG.set("公式待验", "verify");
LABEL_TO_TAG.set("验算", "verify");
LABEL_TO_TAG.set("已验证", "verify");
LABEL_TO_TAG.set("已形式化验证", "verify");
LABEL_TO_TAG.set("公式存疑", "verify");
LABEL_TO_TAG.set("verify", "verify");
LABEL_TO_TAG.set("math verify", "verify");
LABEL_TO_TAG.set("formal verification", "verify");
LABEL_TO_TAG.set("verified", "verify");

const STATUS_ALIASES = new Map<string, VerifyStatus>([
  ["pending", "pending"],
  ["todo", "pending"],
  ["open", "pending"],
  ["unverified", "pending"],
  ["待验", "pending"],
  ["待验证", "pending"],
  ["未验", "pending"],
  ["验算中", "pending"],
  ["⏳", "pending"],
  ["verified", "verified"],
  ["pass", "verified"],
  ["passed", "verified"],
  ["proved", "verified"],
  ["proven", "verified"],
  ["ok", "verified"],
  ["已通过", "verified"],
  ["通过", "verified"],
  ["已验证", "verified"],
  ["验证通过", "verified"],
  ["已证明", "verified"],
  ["成立", "verified"],
  ["✅", "verified"],
  ["failed", "failed"],
  ["fail", "failed"],
  ["error", "failed"],
  ["disproved", "failed"],
  ["counterexample", "failed"],
  ["invalid", "failed"],
  ["存疑", "failed"],
  ["失败", "failed"],
  ["反例", "failed"],
  ["发现反例", "failed"],
  ["未通过", "failed"],
  ["有误", "failed"],
  ["错误", "failed"],
  ["❌", "failed"],
]);
for (const { status, label } of getAllVerifyStatusLabels()) {
  STATUS_ALIASES.set(label.replace(/[⏳✅❌🔬\s]/g, "").toLowerCase(), status);
}

export function normalizeVerifyStatus(raw?: string): VerifyStatus | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[⏳✅❌🔬\s]/g, "").toLowerCase();
  if (!cleaned) return undefined;
  return STATUS_ALIASES.get(cleaned);
}

export function sanitizeVerifyTool(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[\r\n|｜[\]<>"]/g, "").trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, 32);
}

export function resolveTagFromLabel(rawLabel: string): AnnotationTagId {
  const norm = rawLabel.trim().toLowerCase();
  return LABEL_TO_TAG.get(norm) ?? "note";
}

interface ParsedHeader {
  tag?: AnnotationTagId;
  baseLabel: string;
  verifyTool?: string;
  verifyStatus?: VerifyStatus;
}

/**
 * Parse annotation header such as:
 *  - "作者批注"
 *  - "形式化验证｜SymPy+NumPy｜待验"
 *  - "形式化验证|Z3|已通过"
 *  - "形式化验证(Lean 4)"
 *  - "已形式化验证(SymPy+Z3)"
 *  - "公式存疑(Z3)"
 */
function parseLabelHeader(rawHeader: string): ParsedHeader {
  const trimmed = rawHeader.trim();
  if (!trimmed) {
    return { baseLabel: "" };
  }

  // Case 1: Pipe-delimited form "形式化验证｜SymPy+Z3｜已通过"
  if (/[｜|]/.test(trimmed)) {
    const parts = trimmed
      .split(/[｜|]/)
      .map((p) => p.trim())
      .filter(Boolean);
    const first = parts[0] ?? "";
    const tag = LABEL_TO_TAG.get(first.toLowerCase());
    if (tag === "verify") {
      let verifyTool: string | undefined;
      let verifyStatus: VerifyStatus | undefined;
      for (const seg of parts.slice(1)) {
        const st = normalizeVerifyStatus(seg);
        if (st && !verifyStatus) {
          verifyStatus = st;
        } else if (!verifyTool) {
          verifyTool = sanitizeVerifyTool(seg);
        }
      }
      if (!verifyStatus) {
        if (first.includes("已验证") || first.includes("已形式化")) {
          verifyStatus = "verified";
        } else if (first.includes("存疑")) {
          verifyStatus = "failed";
        }
      }
      return {
        tag: "verify",
        baseLabel: TAG_MAP.verify.label,
        verifyTool,
        verifyStatus,
      };
    }
  }

  // Case 2: Parenthesized form "形式化验证(SymPy+Z3)" or "形式化验证（Lean 4, 已通过）"
  const parenMatch = /^([^()（）]+?)\s*[（(]([^()（）]+)[)）]$/.exec(trimmed);
  if (parenMatch) {
    const head = parenMatch[1].trim();
    const inside = parenMatch[2].trim();
    const tag = LABEL_TO_TAG.get(head.toLowerCase());
    if (tag === "verify") {
      const segs = inside
        .split(/[,，/｜|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      let verifyTool: string | undefined;
      let verifyStatus: VerifyStatus | undefined;
      for (const seg of segs) {
        const st = normalizeVerifyStatus(seg);
        if (st && !verifyStatus) {
          verifyStatus = st;
        } else if (!verifyTool) {
          verifyTool = sanitizeVerifyTool(seg);
        }
      }
      if (!verifyStatus) {
        if (head.includes("已验证") || head.includes("已形式化")) {
          verifyStatus = "verified";
        } else if (head.includes("存疑")) {
          verifyStatus = "failed";
        }
      }
      return {
        tag: "verify",
        baseLabel: TAG_MAP.verify.label,
        verifyTool,
        verifyStatus,
      };
    }
  }

  // Case 3: Plain label
  const directTag = LABEL_TO_TAG.get(trimmed.toLowerCase());
  if (directTag === "verify") {
    let verifyStatus: VerifyStatus | undefined;
    if (trimmed.includes("已验证") || trimmed.includes("已形式化") || trimmed.toLowerCase() === "verified") {
      verifyStatus = "verified";
    } else if (trimmed.includes("存疑")) {
      verifyStatus = "failed";
    }
    return {
      tag: "verify",
      baseLabel: TAG_MAP.verify.label,
      verifyStatus,
    };
  }

  return {
    tag: directTag,
    baseLabel: trimmed,
  };
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlAttr(text: string): string {
  return escapeHtmlText(text).replace(/"/g, "&quot;");
}

function unescapeHtmlText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function buildVerifyHeaderText(
  tool: string,
  status: VerifyStatus,
  locale: ResolvedLocale
): string {
  const baseLabel = getTagLabel("verify", locale);
  const statusLabel = getVerifyStatusLabel(status, locale);
  return isChineseLocale(locale)
    ? `${baseLabel}｜${tool}｜${statusLabel}`
    : `${baseLabel} | ${tool} | ${statusLabel}`;
}

/**
 * Format an annotation into the configured Markdown representation.
 */
export function formatAnnotation(
  tag: AnnotationTagId,
  rawText: string,
  syntax: AnnotationSyntax,
  options?: AnnotationFormatOptions
): string {
  const preset = TAG_MAP[tag] ?? TAG_MAP.note;
  const locale: ResolvedLocale = options?.locale ?? "zh-CN";
  const labelText = getTagLabel(tag, locale);
  const colon = isChineseLocale(locale) ? "：" : ": ";
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();

  if (tag === "verify") {
    const tool = sanitizeVerifyTool(options?.verifyTool) ?? "SymPy+NumPy";
    const status: VerifyStatus = options?.verifyStatus ?? "pending";
    const headerText = buildVerifyHeaderText(tool, status, locale);

    if (syntax === "blockquote") {
      const lines = cleaned.split("\n");
      const first = `> **[${headerText}]**${colon}${lines[0] ?? ""}`;
      if (lines.length === 1) {
        return first;
      }
      return [first, ...lines.slice(1).map((l) => `> ${l}`)].join("\n");
    }

    if (syntax === "criticmarkup") {
      const safe = cleaned.replace(/<<\}/g, "< <}").replace(/\n/g, " ");
      return `{>>${headerText}${colon}${safe}<<}`;
    }

    const spanColor =
      status === "failed"
        ? TAG_MAP.fix.color
        : status === "verified"
          ? TAG_MAP.approved.color
          : preset.color;
    const htmlBody = escapeHtmlText(cleaned).replace(/\n/g, "<br>");
    return (
      `<span class="mr-ann mr-verify mr-verify-${status}" data-mr="verify" ` +
      `data-mr-tool="${escapeHtmlAttr(tool)}" data-mr-status="${status}" ` +
      `style="color: ${spanColor}; font-weight: bold;">[${escapeHtmlText(headerText)}${colon}${htmlBody}]</span>`
    );
  }

  if (syntax === "blockquote") {
    const lines = cleaned.split("\n");
    const first = `> **[${labelText}]**${colon}${lines[0] ?? ""}`;
    if (lines.length === 1) {
      return first;
    }
    return [first, ...lines.slice(1).map((l) => `> ${l}`)].join("\n");
  }

  if (syntax === "criticmarkup") {
    const safe = cleaned.replace(/<<\}/g, "< <}").replace(/\n/g, " ");
    return `{>>${labelText}${colon}${safe}<<}`;
  }

  // Default: "span" — 100% compatible with Markdown Preview Enhanced & GitHub,
  // plus semantic class/data attributes for reliable AI grepping & clean export.
  const htmlBody = escapeHtmlText(cleaned).replace(/\n/g, "<br>");
  const prefix = `[${labelText}${colon}`;
  return `<span class="mr-ann mr-${preset.id}" data-mr="${preset.id}" style="color: ${preset.color}; font-weight: bold;">${prefix}${htmlBody}]</span>`;
}

// Match <span ...>...</span> spanning one or more lines when the line begins with <span
const SPAN_OPEN_RE = /^<span\b([^>]*)>/i;
const SPAN_CLOSE_RE = /<\/span>\s*$/i;
const ATTR_DATA_MR_RE = /data-mr\s*=\s*["']([a-z]+)["']/i;
const ATTR_DATA_TOOL_RE = /data-mr-tool\s*=\s*["']([^"']+)["']/i;
const ATTR_DATA_STATUS_RE = /data-mr-status\s*=\s*["']([^"']+)["']/i;
const ATTR_CLASS_MR_RE = /class\s*=\s*["'][^"']*\bmr-(note|fix|reviewer|approved|verify)\b/i;
const ATTR_STYLE_COLOR_RE = /style\s*=\s*["'][^"']*color\s*:\s*([^;"']+)/i;
const BRACKET_BODY_RE = /^\[([^\]：:]{1,64})\s*[：:]\s*([\s\S]*)\]$/;

// Blockquote annotation: > **[作者批注]**：... or > **[形式化验证｜SymPy+NumPy｜待验]**：...
const BQ_START_RE = /^>\s*\*\*\[([^\]：:]{1,64})\]\*\*\s*[：:]\s*(.*)$/;

// Standalone CriticMarkup comment: {>>...<<}
const CRITIC_RE = /^\{\>\>([\s\S]+?)\<\<\}$/;

// HTML anchor comment such as <!-- [S2.3-P2] -->
const ANCHOR_COMMENT_RE = /^<!--\s*(\[[^\]]+\]|S\d[^\s>]*)\s*-->$/;

function inferTagFromColor(colorStr: string): AnnotationTagId {
  const c = colorStr.trim().toLowerCase();
  if (c.includes("d93025") || c.includes("ef4444") || c.includes("dc2626") || c === "red") {
    return "fix";
  }
  if (c.includes("7c3aed") || c.includes("8b5cf6") || c.includes("9333ea") || c === "purple") {
    return "reviewer";
  }
  if (c.includes("0f766e") || c.includes("0d9488") || c.includes("14b8a6") || c === "teal") {
    return "verify";
  }
  if (c.includes("15803d") || c.includes("16a34a") || c.includes("22c55e") || c === "green") {
    return "approved";
  }
  return "note";
}

interface RawMatch {
  tag: AnnotationTagId;
  label: string;
  text: string;
  syntax: AnnotationSyntax;
  lineStart: number;
  lineEnd: number;
  verifyTool?: string;
  verifyStatus?: VerifyStatus;
}

function tryParseAnnotationAt(lines: string[], startIdx: number): RawMatch | null {
  const firstTrim = lines[startIdx].trim();
  if (!firstTrim) return null;

  // 1. HTML <span> annotation (supports both new MarkReview spans & existing user legacy spans)
  const openMatch = SPAN_OPEN_RE.exec(firstTrim);
  if (openMatch) {
    let endIdx = startIdx;
    let combined = firstTrim;
    while (!SPAN_CLOSE_RE.test(combined) && endIdx + 1 < lines.length && endIdx - startIdx < 30) {
      endIdx++;
      const nextLine = lines[endIdx].trim();
      if (!nextLine) break;
      combined += "\n" + nextLine;
    }
    if (SPAN_CLOSE_RE.test(combined)) {
      const attrs = openMatch[1] ?? "";
      const innerRaw = combined
        .slice(openMatch[0].length)
        .replace(SPAN_CLOSE_RE, "")
        .trim();

      const explicitData = ATTR_DATA_MR_RE.exec(attrs)?.[1] as AnnotationTagId | undefined;
      const explicitClass = ATTR_CLASS_MR_RE.exec(attrs)?.[1] as AnnotationTagId | undefined;
      const attrTool = sanitizeVerifyTool(ATTR_DATA_TOOL_RE.exec(attrs)?.[1]);
      const attrStatus = normalizeVerifyStatus(ATTR_DATA_STATUS_RE.exec(attrs)?.[1]);
      const styleColor = ATTR_STYLE_COLOR_RE.exec(attrs)?.[1] ?? "";
      const bracketMatch = BRACKET_BODY_RE.exec(innerRaw);

      // Recognize either explicit MarkReview attributes OR legacy colored [标签：...] spans
      if (explicitData || explicitClass || (styleColor && bracketMatch)) {
        const rawHeader = bracketMatch ? bracketMatch[1].trim() : "";
        const parsedHeader = parseLabelHeader(rawHeader);
        const bodyHtml = bracketMatch ? bracketMatch[2] : innerRaw;

        const tag: AnnotationTagId =
          explicitData && explicitData in TAG_MAP
            ? explicitData
            : explicitClass && explicitClass in TAG_MAP
              ? explicitClass
              : parsedHeader.tag
                ? parsedHeader.tag
                : rawHeader
                  ? resolveTagFromLabel(rawHeader)
                  : inferTagFromColor(styleColor);

        const label =
          tag === "verify"
            ? TAG_MAP.verify.label
            : parsedHeader.baseLabel || TAG_MAP[tag].label;

        // Visible text header takes precedence over data-mr-* if AI updated only the visible Chinese text
        const verifyTool =
          tag === "verify" ? parsedHeader.verifyTool ?? attrTool ?? "Auto" : undefined;
        const verifyStatus =
          tag === "verify" ? parsedHeader.verifyStatus ?? attrStatus ?? "pending" : undefined;

        return {
          tag,
          label,
          text: unescapeHtmlText(bodyHtml).trim(),
          syntax: "span",
          lineStart: startIdx,
          lineEnd: endIdx + 1,
          verifyTool,
          verifyStatus,
        };
      }
    }
  }

  // 2. Pure Markdown Blockquote annotation: > **[作者批注]**：...
  const bqMatch = BQ_START_RE.exec(firstTrim);
  if (bqMatch) {
    const parsedHeader = parseLabelHeader(bqMatch[1].trim());
    if (parsedHeader.tag) {
      const bodyLines = [bqMatch[2]];
      let endIdx = startIdx + 1;
      while (endIdx < lines.length) {
        const nextTrim = lines[endIdx].trim();
        if (!nextTrim.startsWith(">")) break;
        // Stop if a second blockquote annotation begins right underneath
        if (BQ_START_RE.test(nextTrim)) break;
        bodyLines.push(nextTrim.replace(/^>\s?/, ""));
        endIdx++;
      }
      return {
        tag: parsedHeader.tag,
        label: parsedHeader.baseLabel || TAG_MAP[parsedHeader.tag].label,
        text: bodyLines.join("\n").trim(),
        syntax: "blockquote",
        lineStart: startIdx,
        lineEnd: endIdx,
        verifyTool:
          parsedHeader.tag === "verify" ? parsedHeader.verifyTool ?? "Auto" : undefined,
        verifyStatus:
          parsedHeader.tag === "verify" ? parsedHeader.verifyStatus ?? "pending" : undefined,
      };
    }
  }

  // 3. Standalone CriticMarkup comment: {>>作者批注：...<<}
  if (firstTrim.startsWith("{>>")) {
    let endIdx = startIdx;
    let combined = firstTrim;
    while (!combined.endsWith("<<}") && endIdx + 1 < lines.length && endIdx - startIdx < 20) {
      endIdx++;
      const nextLine = lines[endIdx].trim();
      if (!nextLine) break;
      combined += "\n" + nextLine;
    }
    const cmMatch = CRITIC_RE.exec(combined);
    if (cmMatch) {
      const inner = cmMatch[1].trim();
      const splitMatch = /^([^：:\n]{1,64})\s*[：:]\s*([\s\S]*)$/.exec(inner);
      if (splitMatch) {
        const parsedHeader = parseLabelHeader(splitMatch[1].trim());
        if (parsedHeader.tag) {
          return {
            tag: parsedHeader.tag,
            label: parsedHeader.baseLabel || TAG_MAP[parsedHeader.tag].label,
            text: splitMatch[2].trim(),
            syntax: "criticmarkup",
            lineStart: startIdx,
            lineEnd: endIdx + 1,
            verifyTool:
              parsedHeader.tag === "verify" ? parsedHeader.verifyTool ?? "Auto" : undefined,
            verifyStatus:
              parsedHeader.tag === "verify" ? parsedHeader.verifyStatus ?? "pending" : undefined,
          };
        }
      }
      return {
        tag: "note",
        label: TAG_MAP.note.label,
        text: inner,
        syntax: "criticmarkup",
        lineStart: startIdx,
        lineEnd: endIdx + 1,
      };
    }
  }

  return null;
}

export function extractAnchorFromLine(line: string): string | undefined {
  const m = ANCHOR_COMMENT_RE.exec(line.trim());
  return m ? m[1].trim() : undefined;
}

/**
 * Scan the entire Markdown document and return every recognized annotation
 * with exact line boundaries, nearest heading, nearest anchor comment, and paragraph/formula excerpt.
 */
export function extractAnnotations(markdown: string): ParsedAnnotation[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const results: ParsedAnnotation[] = [];

  let inFence = false;
  let fenceChar = "";
  let inDisplayMath = false;
  let mathBuf: string[] = [];

  let currentHeading: string | undefined;
  let currentAnchor: string | undefined;
  let lastParaLines: string[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Track fenced code blocks (``` or ~~~)
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fenceMatch && !inDisplayMath) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (trimmed[0] === fenceChar && trimmed.replace(new RegExp(`^${fenceChar}+`), "").trim() === "") {
        inFence = false;
        fenceChar = "";
      }
      i++;
      continue;
    }
    if (inFence) {
      i++;
      continue;
    }

    // Track single-line display math: $$ ... $$
    if (!inDisplayMath && trimmed.startsWith("$$") && trimmed.endsWith("$$") && trimmed.length > 4) {
      lastParaLines = [trimmed];
      i++;
      continue;
    }

    // Track multi-line display math blocks ($$ ... $$)
    if (trimmed === "$$") {
      if (!inDisplayMath) {
        inDisplayMath = true;
        mathBuf = [];
      } else {
        inDisplayMath = false;
        const body = mathBuf.join(" ").replace(/\s+/g, " ").trim();
        if (body) {
          lastParaLines = [`$$ ${body} $$`];
        }
        mathBuf = [];
      }
      i++;
      continue;
    }
    if (inDisplayMath) {
      if (trimmed) mathBuf.push(trimmed);
      i++;
      continue;
    }

    // Track Markdown headings
    const hMatch = /^(#{1,6})\s+(.+?)\s*#*$/.exec(trimmed);
    if (hMatch) {
      currentHeading = hMatch[2].trim();
      currentAnchor = undefined;
      lastParaLines = [];
      i++;
      continue;
    }

    // Track HTML anchor comments like <!-- [S2.3-P2] -->
    const anchor = extractAnchorFromLine(trimmed);
    if (anchor) {
      currentAnchor = anchor;
      lastParaLines = [];
      i++;
      continue;
    }

    // Check if this line starts an annotation block
    const parsed = tryParseAnnotationAt(lines, i);
    if (parsed) {
      const excerptRaw = lastParaLines.join(" ").replace(/\s+/g, " ").trim();
      const targetExcerpt =
        excerptRaw.length > 140 ? excerptRaw.slice(0, 138) + "…" : excerptRaw || undefined;
      const preset = TAG_MAP[parsed.tag];
      const resolved =
        parsed.tag === "verify"
          ? parsed.verifyStatus === "verified"
          : preset.resolved;

      results.push({
        id: `ann-L${parsed.lineStart}`,
        tag: parsed.tag,
        label: parsed.label,
        text: parsed.text,
        syntax: parsed.syntax,
        lineStart: parsed.lineStart,
        lineEnd: parsed.lineEnd,
        resolved,
        anchor: currentAnchor,
        heading: currentHeading,
        targetExcerpt,
        verifyTool: parsed.verifyTool,
        verifyStatus: parsed.verifyStatus,
      });
      i = parsed.lineEnd;
      continue;
    }

    // Track regular paragraph lines for excerpt context
    if (!trimmed || /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      if (lastParaLines.length > 0 && !trimmed) {
        // Keep lastParaLines across a single blank line right before an annotation
      }
    } else if (!trimmed.startsWith("<!--")) {
      // If previous line was blank, start a fresh paragraph excerpt
      if (i > 0 && lines[i - 1].trim() === "") {
        lastParaLines = [trimmed];
      } else {
        lastParaLines.push(trimmed);
      }
    }

    i++;
  }

  return results;
}

/**
 * Strip all MarkReview annotations from the Markdown document cleanly,
 * preserving all headings, anchors, math formulas, and prose.
 */
export function stripAllAnnotations(markdown: string): string {
  const eol = markdown.includes("\r\n") ? "\r\n" : "\n";
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const annotations = extractAnnotations(markdown);
  if (annotations.length === 0) {
    return markdown;
  }

  const removeSet = new Set<number>();
  for (const ann of annotations) {
    for (let l = ann.lineStart; l < ann.lineEnd; l++) {
      removeSet.add(l);
    }
    // Also remove one adjacent blank line if both sides are blank to prevent double gaps
    const prevBlank = ann.lineStart > 0 && lines[ann.lineStart - 1].trim() === "";
    const nextBlank = ann.lineEnd < lines.length && lines[ann.lineEnd].trim() === "";
    if (prevBlank && nextBlank) {
      removeSet.add(ann.lineEnd);
    } else if (ann.lineStart === 0 && nextBlank) {
      removeSet.add(ann.lineEnd);
    }
  }

  const kept: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!removeSet.has(i)) {
      kept.push(lines[i]);
    }
  }

  // Collapse 3+ consecutive blank lines into at most 2
  const normalized = kept.join("\n").replace(/\n{3,}/g, "\n\n");
  return eol === "\r\n" ? normalized.replace(/\n/g, "\r\n") : normalized;
}

/**
 * Compute clean text insertion right after block [lineStart, lineEnd)
 * guaranteeing single blank line separation without ugly triple gaps.
 */
export function buildInsertionSnippet(
  lines: string[],
  insertAfterLineEnd: number,
  formattedAnnotation: string
): { line: number; col: number; text: string } {
  const total = lines.length;
  const targetIdx = Math.min(Math.max(0, insertAfterLineEnd - 1), Math.max(0, total - 1));
  const lineText = lines[targetIdx] ?? "";
  const nextLine = insertAfterLineEnd < total ? lines[insertAfterLineEnd] : undefined;

  const prefix = "\n\n";
  const suffix = nextLine === undefined ? "\n" : nextLine.trim() === "" ? "" : "\n";

  return {
    line: targetIdx,
    col: lineText.length,
    text: `${prefix}${formattedAnnotation}${suffix}`,
  };
}

/**
 * Generate a structured multi-AI review handoff prompt from all unresolved annotations.
 */
export function buildAiHandoffPrompt(
  markdown: string,
  fileName: string,
  includeResolved = false,
  locale: ResolvedLocale = "zh-CN"
): { prompt: string; count: number } {
  const all = extractAnnotations(markdown);
  const items = includeResolved ? all : all.filter((a) => !a.resolved);

  if (items.length === 0) {
    return { prompt: "", count: 0 };
  }

  const fixes = items.filter((a) => a.tag === "fix");
  const verifications = items.filter((a) => a.tag === "verify");
  const notes = items.filter((a) => a.tag === "note");
  const critiques = items.filter((a) => a.tag === "reviewer");
  const approved = items.filter((a) => a.tag === "approved");

  if (locale !== "zh-CN") {
    const out: string[] = [
      `Please review the following **${items.length} annotation / verification item(s)** in \`${fileName}\` and process each according to its tag semantics:`,
      "",
      "**Handling Rules:**",
      "- 🔴 **Must Fix**: Revise the corresponding section directly and summarize your edits;",
      "- 🔬 **Formal Verify**: **NEVER verify by mental math alone.** Run real terminal checks with the specified verifier (`SymPy` / `NumPy` / `Z3` / `Lean 4`) and update the verification card directly (`Verified` if proven, or `Failed` with a concrete counterexample/error step);",
      "- 🔵 **Author Note**: Analyze the author's question or tradeoff carefully and provide grounded advice before making invasive edits;",
      "- 🟣 **Reviewer Critique**: Audit rigor from a top-venue reviewer / staff architect perspective and propose concrete proofs, edge-case coverage, or experimental evidence;",
      "- Preserve all existing paragraph anchor comments (e.g., `<!-- [S2.3-P2] -->`) for clean diff-based co-signing.",
      "",
    ];

    const emitEnSection = (title: string, list: ParsedAnnotation[]) => {
      if (list.length === 0) return;
      out.push(`### ${title} (${list.length})`);
      list.forEach((ann, idx) => {
        const locParts: string[] = [];
        if (ann.heading) locParts.push(`Section: ${ann.heading}`);
        if (ann.anchor) locParts.push(`Anchor: \`${ann.anchor}\``);
        locParts.push(`Line ${ann.lineStart + 1}`);
        if (ann.tag === "verify") {
          const stKey = ann.verifyStatus ?? "pending";
          const stMeta = VERIFY_STATUS_META[stKey];
          locParts.push(`Tool: \`${ann.verifyTool ?? "Auto"}\``);
          locParts.push(`Status: ${stMeta.icon} ${stMeta.enLabel}`);
        }
        out.push(`${idx + 1}. **${locParts.join(" | ")}**`);
        if (ann.targetExcerpt) {
          out.push(`   - Context / Formula: > ${ann.targetExcerpt}`);
        }
        out.push(
          `   - **${getTagLabel(ann.tag, "en")}**: ${ann.text.replace(/\n/g, " ")}`
        );
      });
      out.push("");
    };

    emitEnSection("🔴 Must Fix", fixes);
    emitEnSection("🔬 Formal Verify (Tool Execution Required)", verifications);
    emitEnSection("🔵 Author Notes (Analyze & Respond)", notes);
    emitEnSection("🟣 Reviewer Critiques", critiques);
    if (includeResolved) {
      emitEnSection("🟢 Co-Signed", approved);
    }

    return { prompt: out.join("\n").trim() + "\n", count: items.length };
  }

  const out: string[] = [
    `请审阅文档 \`${fileName}\` 中的以下 **${items.length} 条批注 / 验算任务**，并按标签语义逐条处理：`,
    "",
    "**处理规则：**",
    "- 🔴 **必须修改**：直接按要求修改对应段落，完成后告知改动摘要；",
    "- 🔬 **形式化验证**：**严禁纯口算蒙混**，必须调用本机终端实际运行指定工具（`SymPy` / `NumPy` / `Z3` / `Lean 4` 等）校验公式推导、不等式与数值算例，并将实测结论直接回写更新该验证卡片（通过标 `已通过` / 发现反例或漏洞标 `存疑`）；",
    "- 🔵 **作者批注**：先认真分析作者的疑问或顾虑并给出专业判断/建议，不要在未说明理由的情况下盲目删除或强改；",
    "- 🟣 **审稿人视角**：站在顶刊审稿人 / 资深架构师角度检查论证严密性，提出补充证据、公式推导或实验验证方案；",
    "- 请保留原有的段落锚点注释（如 `<!-- [S2.3-P2] -->`），便于后续双 AI 逐段对账。",
    "",
  ];

  const emitSection = (title: string, list: ParsedAnnotation[]) => {
    if (list.length === 0) return;
    out.push(`### ${title}（${list.length} 条）`);
    list.forEach((ann, idx) => {
      const locParts: string[] = [];
      if (ann.heading) locParts.push(`章节：${ann.heading}`);
      if (ann.anchor) locParts.push(`锚点：\`${ann.anchor}\``);
      locParts.push(`第 ${ann.lineStart + 1} 行`);
      if (ann.tag === "verify") {
        const stMeta = VERIFY_STATUS_META[ann.verifyStatus ?? "pending"];
        locParts.push(`工具：\`${ann.verifyTool ?? "Auto"}\``);
        locParts.push(`状态：${stMeta.icon} ${stMeta.label}`);
      }
      out.push(`${idx + 1}. **${locParts.join(" ｜ ")}**`);
      if (ann.targetExcerpt) {
        out.push(`   - 对应原文/公式：> ${ann.targetExcerpt}`);
      }
      out.push(`   - **${ann.label}**：${ann.text.replace(/\n/g, " ")}`);
    });
    out.push("");
  };

  emitSection("🔴 必须修改", fixes);
  emitSection("🔬 形式化验证（必须调工具实测）", verifications);
  emitSection("🔵 作者批注（需讨论与回应）", notes);
  emitSection("🟣 审稿人视角质疑", critiques);
  if (includeResolved) {
    emitSection("🟢 已双签确认", approved);
  }

  return { prompt: out.join("\n").trim() + "\n", count: items.length };
}

/**
 * Generate a disciplined formal verification Prompt instructing a tool-using AI Agent
 * (Claude Code / Antigravity / Cursor / Codex) to verify formulas using SymPy / NumPy / Z3 / Lean 4
 * and write real evidence back into MarkReview cards.
 */
export function buildFormalVerifyPrompt(
  markdown: string,
  fileName: string,
  preferredSyntax: AnnotationSyntax = "span",
  locale: ResolvedLocale = "zh-CN"
): { prompt: string; count: number; mode: "targeted" | "full-scan" } {
  const all = extractAnnotations(markdown);
  const pendingVerifies = all.filter((a) => a.tag === "verify" && !a.resolved);
  const mode: "targeted" | "full-scan" =
    pendingVerifies.length > 0 ? "targeted" : "full-scan";

  if (locale !== "zh-CN") {
    const passExample = formatAnnotation(
      "verify",
      "Briefly summarize verifier, checked domain/tolerance, and proof result (e.g., Z3 proved ∀t_i>0 W̄ ≥ t̄/2; SymPy verified worked table 2.5/3.0 with zero error)",
      preferredSyntax,
      { verifyTool: "SymPy+Z3", verifyStatus: "verified", locale: "en" }
    );
    const failExample = formatAnnotation(
      "verify",
      "Provide concrete counterexample values or exact failing derivation step (e.g., counterexample t=[1,3] gives LHS=1.25 != RHS=1.00, missing factor 1/2)",
      preferredSyntax,
      { verifyTool: "Z3", verifyStatus: "failed", locale: "en" }
    );

    const out: string[] = [];
    if (mode === "targeted") {
      out.push(
        `Please formally verify the following **${pendingVerifies.length} "🔬 Formal Verify" item(s)** in \`${fileName}\` using real local tools, and write the evidence directly back into each MarkReview card:`
      );
    } else {
      out.push(
        `Please audit **all key mathematical formulas, derivations, inequalities, and worked numerical tables** in \`${fileName}\` using real local verification tools, and insert a MarkReview "🔬 Formal Verify" card directly below each key equation:`
      );
    }

    out.push(
      "",
      "### Anti-Hallucination Verification Protocol",
      "1. **NEVER verify by mental math alone**: You MUST execute verification scripts in the terminal and ground every conclusion in actual command output. If a tool (e.g. `z3-solver` or `lean`) is missing, report it honestly and fall back to an installed verifier with the real tool badge.",
      "2. **Tiered Tool Strategy**:",
      "   - **`SymPy+NumPy` (Recommended default)**: Use `SymPy` for symbolic simplification, calculus, matrix identities, and limits; test ≥ 100 random + boundary valid inputs with `NumPy` (`err < 1e-10`) and recompute all worked numerical tables;",
      "   - **`Z3` (SMT Solver)**: Encode inequalities, domain constraints, or discrete protocol invariants; verify `unsat` (no counterexample) or extract a concrete counterexample;",
      "   - **`Lean 4` (Theorem Prover)**: Must compile cleanly with `lean` / `lake build`, **zero `sorry`, zero `admit`, zero custom `axiom`**, and explicitly confirm the formalized statement matches the prose assumptions without weakening (prevent formalization drift).",
      "3. **Do not silently alter prose/equations**: Preserve all original formulas and `<!-- [...] -->` anchors. Report bugs by marking the card `Failed` with exact counterexamples.",
      "",
      "### MarkReview Card Write-Back Format",
      "- **Verified example** (replace tool badge with the actual verifier executed):",
      "```markdown",
      passExample,
      "```",
      "- **Failed / Counterexample example**:",
      "```markdown",
      failExample,
      "```",
      ""
    );

    if (mode === "targeted") {
      out.push(`### Verification Queue (${pendingVerifies.length})`);
      pendingVerifies.forEach((ann, idx) => {
        const locParts: string[] = [];
        if (ann.heading) locParts.push(`Section: ${ann.heading}`);
        if (ann.anchor) locParts.push(`Anchor: \`${ann.anchor}\``);
        locParts.push(`Line ${ann.lineStart + 1}`);
        locParts.push(`Requested Tool: \`${ann.verifyTool ?? "Auto"}\``);
        out.push(`${idx + 1}. **${locParts.join(" | ")}**`);
        if (ann.targetExcerpt) {
          out.push(`   - Target Formula / Context: > ${ann.targetExcerpt}`);
        }
        out.push(`   - Check: ${ann.text.replace(/\n/g, " ")}`);
      });
      out.push("");
    }

    out.push(
      "After updating the file, summarize the commands actually executed, key verification outcomes, and any counterexamples requiring author fixes."
    );
    return { prompt: out.join("\n").trim() + "\n", count: pendingVerifies.length, mode };
  }

  const passExample = formatAnnotation(
    "verify",
    "简要写明验证方法、参数范围/精度与关键结论（如：Z3 证明 ∀t_i>0 恒有 W̄ ≥ t̄/2；SymPy 复核算例 2.5/3.0 完全一致）",
    preferredSyntax,
    { verifyTool: "SymPy+Z3", verifyStatus: "verified", locale: "zh-CN" }
  );
  const failExample = formatAnnotation(
    "verify",
    "明确写明反例数值或出错推导步骤（如：反例 t=[1,3] 时左侧=1.25 ≠ 右侧=1.00，漏掉系数 1/2）",
    preferredSyntax,
    { verifyTool: "Z3", verifyStatus: "failed", locale: "zh-CN" }
  );

  const out: string[] = [];
  if (mode === "targeted") {
    out.push(
      `请对文档 \`${fileName}\` 中以下 **${pendingVerifies.length} 处「🔬 形式化验证」任务** 执行真实工具验算，并将验证结果直接回写到对应卡片：`
    );
  } else {
    out.push(
      `请通读文档 \`${fileName}\` 中的**全部核心数学公式、推导步骤、不等式约束与数值算例**，调用本机形式化/符号计算工具逐一实测验证，并在每处关键公式正下方直接写入 MarkReview「🔬 形式化验证」卡片：`
    );
  }

  out.push(
    "",
    "### 硬性验算纪律（Anti-Hallucination Protocol）",
    "1. **严禁纯口算或凭直觉下结论**：必须通过终端实际运行验证代码，并基于真实程序输出给出结论；若本机缺少某个依赖库（如 `z3-solver` 或 `lean`），须如实说明并改用可用工具或给出安装命令，绝不允许伪造执行结果。",
    "2. **按公式类型分层选用工具**：",
    "   - **`SymPy+NumPy`（工科/理科/算法默认推荐）**：先用 `SymPy` 验证符号等价化简、求导/积分/矩阵/极限推导，再用 `NumPy` 生成 ≥ 100 组随机与边界合法参数检验数值误差（`< 1e-10`），并重算文中全部算例与表格数字；",
    "   - **`Z3`（SMT 求解）**：对不等式恒成立、边界条件、离散协议/调度性质建立 SMT 约束，验证 `unsat`（无反例即恒成立）或直接提取反例；",
    "   - **`Lean 4`（严格定理证明）**：必须调用真实的 `lean` / `lake build` 编译器零报错通过，**严禁使用 `sorry`、`admit` 或新增自定义 `axiom`**，并显式核对形式化命题的前提假设与原文完全等价（防止“形式化失真”）。",
    "3. **防篡改保护**：验算阶段**不要擅自修改正文公式或删除 `<!-- [...] -->` 段落锚点**；发现公式或推导有误时，标红写入具体反例/出错步骤供作者定夺。",
    "",
    "### MarkReview 卡片回写格式（请严格遵循，支持一键识别徽章）",
    "- **验证通过回写示例**（将工具名替换为实际使用的工具，如 `SymPy+NumPy` / `SymPy+Z3` / `Lean 4`）：",
    "```markdown",
    passExample,
    "```",
    "- **发现错误或反例回写示例**：",
    "```markdown",
    failExample,
    "```",
    ""
  );

  if (mode === "targeted") {
    out.push(`### 待验算清单（${pendingVerifies.length} 项）`);
    pendingVerifies.forEach((ann, idx) => {
      const locParts: string[] = [];
      if (ann.heading) locParts.push(`章节：${ann.heading}`);
      if (ann.anchor) locParts.push(`锚点：\`${ann.anchor}\``);
      locParts.push(`第 ${ann.lineStart + 1} 行`);
      locParts.push(`指定工具：\`${ann.verifyTool ?? "Auto"}\``);
      out.push(`${idx + 1}. **${locParts.join(" ｜ ")}**`);
      if (ann.targetExcerpt) {
        out.push(`   - 目标公式/段落：> ${ann.targetExcerpt}`);
      }
      out.push(`   - 验算要求：${ann.text.replace(/\n/g, " ")}`);
    });
    out.push("");
  }

  out.push("完成后请一并简要列出：实际运行的命令、核心验证结论汇总，以及任何需要作者修正的存疑点。");

  return { prompt: out.join("\n").trim() + "\n", count: pendingVerifies.length, mode };
}

/**
 * Generate an adversarial Reviewer Critique Prompt instructing an AI Agent
 * to audit the manuscript and write purple [审稿人视角] / [Reviewer Critique] cards directly below weak paragraphs.
 */
export function buildAiReviewerPrompt(
  markdown: string,
  fileName: string,
  preferredSyntax: AnnotationSyntax = "span",
  locale: ResolvedLocale = "zh-CN"
): { prompt: string } {
  const existingCount = extractAnnotations(markdown).filter(
    (a) => a.tag === "reviewer" && !a.resolved
  ).length;

  if (locale !== "zh-CN") {
    const cardExample = formatAnnotation(
      "reviewer",
      "Point out logical gaps, unstated assumptions, missing edge cases, weak baselines, or imprecise phrasing, and propose an actionable fix",
      preferredSyntax,
      { locale: "en" }
    );

    const out: string[] = [
      `Act as a **rigorous top-venue peer reviewer / staff technical architect** and audit \`${fileName}\` paragraph by paragraph for logical soundness, theoretical assumptions, formula/data consistency, edge cases, and technical clarity.`,
      "",
      "### Audit & Inline Annotation Rules",
      "1. **Write directly into the file**: Do not only summarize in chat. Edit \`" +
        fileName +
        "\` directly by inserting purple MarkReview Reviewer Critique cards (separated by a blank line) immediately below weak paragraphs or equations;",
      "2. **Do not rewrite the original prose**: Keep all original text, equations, and `<!-- [...] -->` paragraph anchors untouched so the human author decides what to revise;",
      "3. **High-signal critiques only**: Focus on the top 5–12 most impactful issues (logical leaps, hidden assumptions, insufficient baselines/data, notation conflicts, missing failure modes, AI-sounding filler);",
      existingCount > 0
        ? `4. There are already ${existingCount} open purple reviewer cards in this document — avoid repeating issues already covered.`
        : "4. If any derivation or numerical example looks suspicious, flag it for a follow-up `🔬 Formal Verify` check.",
      "",
      "### MarkReview Card Format (Follow Strictly)",
      "```markdown",
      cardExample,
      "```",
      "",
      "When finished, reply with a concise high-level review summary grouped by severity (Major / Minor).",
    ];

    return { prompt: out.join("\n").trim() + "\n" };
  }

  const cardExample = formatAnnotation(
    "reviewer",
    "此处明确指出论证漏洞、隐含假设、边界条件缺失、对比基线不足或表述不严谨之处，并给出可落地的补强建议",
    preferredSyntax,
    { locale: "zh-CN" }
  );

  const out: string[] = [
    `请你扮演**严苛的顶刊审稿人 / 资深技术架构评审专家**，通读文档 \`${fileName}\`，逐段审查其逻辑严密性、理论假设、公式与数据一致性、边界条件与表述专业度。`,
    "",
    "### 审稿与批注规则",
    "1. **直接写入原文**：不要只在聊天框里空谈总结；请直接编辑文档，在发现问题的段落或公式**正下方空一行处**插入 MarkReview 紫色「审稿人视角」卡片；",
    "2. **严禁擅自改动正文**：本次仅做评审挑刺与查漏，保留全部原有正文、公式与 `<!-- [...] -->` 段落锚点注释，修改权交由人类作者审阅决定；",
    "3. **重质不重量**：聚焦最致命的 5～12 处高价值问题（逻辑跳步、假设未声明、实验/算例说服力不足、符号冲突、工程边界遗漏、AI 腔过重等），每条意见须具体可落地；",
    existingCount > 0
      ? `4. 文档中已有 ${existingCount} 条紫色审稿意见，请避免重复提出已覆盖的问题。`
      : "4. 如有数学推导或数值算例疑似可疑，可顺便提示作者对该公式发起「🔬 形式化验证」。",
    "",
    "### MarkReview 审稿卡片写入格式（请严格遵循）",
    "```markdown",
    cardExample,
    "```",
    "",
    "写入完成后，请给出简明的整体评审摘要（主要风险分级：Major / Minor）即可。",
  ];

  return { prompt: out.join("\n").trim() + "\n" };
}
