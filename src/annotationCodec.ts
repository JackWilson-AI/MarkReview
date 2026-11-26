import {
  AnnotationSyntax,
  AnnotationTagId,
  ParsedAnnotation,
  TAG_MAP,
  TAG_PRESETS,
} from "./types";

const LABEL_TO_TAG = new Map<string, AnnotationTagId>();
for (const preset of TAG_PRESETS) {
  LABEL_TO_TAG.set(preset.label.toLowerCase(), preset.id);
  LABEL_TO_TAG.set(preset.enLabel.toLowerCase(), preset.id);
  LABEL_TO_TAG.set(preset.id.toLowerCase(), preset.id);
}
// Extra common aliases
LABEL_TO_TAG.set("批注", "note");
LABEL_TO_TAG.set("修改", "fix");
LABEL_TO_TAG.set("审稿人", "reviewer");
LABEL_TO_TAG.set("审稿意见", "reviewer");
LABEL_TO_TAG.set("已解决", "approved");
LABEL_TO_TAG.set("已确认", "approved");
LABEL_TO_TAG.set("已定稿", "approved");
LABEL_TO_TAG.set("resolved", "approved");

export function resolveTagFromLabel(rawLabel: string): AnnotationTagId {
  const norm = rawLabel.trim().toLowerCase();
  return LABEL_TO_TAG.get(norm) ?? "note";
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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

/**
 * Format an annotation into the configured Markdown representation.
 */
export function formatAnnotation(
  tag: AnnotationTagId,
  rawText: string,
  syntax: AnnotationSyntax
): string {
  const preset = TAG_MAP[tag] ?? TAG_MAP.note;
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();

  if (syntax === "blockquote") {
    const lines = cleaned.split("\n");
    const first = `> **[${preset.label}]**：${lines[0] ?? ""}`;
    if (lines.length === 1) {
      return first;
    }
    return [first, ...lines.slice(1).map((l) => `> ${l}`)].join("\n");
  }

  if (syntax === "criticmarkup") {
    const safe = cleaned.replace(/<<\}/g, "< <}").replace(/\n/g, " ");
    return `{>>${preset.label}：${safe}<<}`;
  }

  // Default: "span" — 100% compatible with Markdown Preview Enhanced & GitHub,
  // plus semantic class/data attributes for reliable AI grepping & clean export.
  const htmlBody = escapeHtmlText(cleaned).replace(/\n/g, "<br>");
  const prefix = `[${preset.label}：`;
  return `<span class="mr-ann mr-${preset.id}" data-mr="${preset.id}" style="color: ${preset.color}; font-weight: bold;">${prefix}${htmlBody}]</span>`;
}

// Match <span ...>...</span> spanning one or more lines when the line begins with <span
const SPAN_OPEN_RE = /^<span\b([^>]*)>/i;
const SPAN_CLOSE_RE = /<\/span>\s*$/i;
const ATTR_DATA_MR_RE = /data-mr\s*=\s*["']([a-z]+)["']/i;
const ATTR_CLASS_MR_RE = /class\s*=\s*["'][^"']*\bmr-(note|fix|reviewer|approved)\b/i;
const ATTR_STYLE_COLOR_RE = /style\s*=\s*["'][^"']*color\s*:\s*([^;"']+)/i;
const BRACKET_BODY_RE = /^\[([^\]：:]{1,20})\s*[：:]\s*([\s\S]*)\]$/;

// Blockquote annotation: > **[作者批注]**：...
const BQ_START_RE = /^>\s*\*\*\[([^\]：:]{1,20})\]\*\*\s*[：:]\s*(.*)$/;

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
      const styleColor = ATTR_STYLE_COLOR_RE.exec(attrs)?.[1] ?? "";
      const bracketMatch = BRACKET_BODY_RE.exec(innerRaw);

      // Recognize either explicit MarkReview attributes OR legacy colored [标签：...] spans
      if (explicitData || explicitClass || (styleColor && bracketMatch)) {
        let label = bracketMatch ? bracketMatch[1].trim() : "";
        const bodyHtml = bracketMatch ? bracketMatch[2] : innerRaw;
        let tag: AnnotationTagId =
          explicitData && explicitData in TAG_MAP
            ? explicitData
            : explicitClass && explicitClass in TAG_MAP
              ? explicitClass
              : label
                ? resolveTagFromLabel(label)
                : inferTagFromColor(styleColor);

        if (!label) {
          label = TAG_MAP[tag].label;
        }
        return {
          tag,
          label,
          text: unescapeHtmlText(bodyHtml).trim(),
          syntax: "span",
          lineStart: startIdx,
          lineEnd: endIdx + 1,
        };
      }
    }
  }

  // 2. Pure Markdown Blockquote annotation: > **[作者批注]**：...
  const bqMatch = BQ_START_RE.exec(firstTrim);
  if (bqMatch) {
    const label = bqMatch[1].trim();
    const norm = label.toLowerCase();
    if (LABEL_TO_TAG.has(norm)) {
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
        tag: resolveTagFromLabel(label),
        label,
        text: bodyLines.join("\n").trim(),
        syntax: "blockquote",
        lineStart: startIdx,
        lineEnd: endIdx,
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
      const splitMatch = /^([^：:\n]{1,20})\s*[：:]\s*([\s\S]*)$/.exec(inner);
      if (splitMatch && LABEL_TO_TAG.has(splitMatch[1].trim().toLowerCase())) {
        const label = splitMatch[1].trim();
        return {
          tag: resolveTagFromLabel(label),
          label,
          text: splitMatch[2].trim(),
          syntax: "criticmarkup",
          lineStart: startIdx,
          lineEnd: endIdx + 1,
        };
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
 * with exact line boundaries, nearest heading, nearest anchor comment, and paragraph excerpt.
 */
export function extractAnnotations(markdown: string): ParsedAnnotation[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const results: ParsedAnnotation[] = [];

  let inFence = false;
  let fenceChar = "";
  let inDisplayMath = false;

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

    // Track multi-line display math blocks ($$ ... $$)
    if (trimmed === "$$") {
      inDisplayMath = !inDisplayMath;
      i++;
      continue;
    }
    if (inDisplayMath) {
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
        excerptRaw.length > 100 ? excerptRaw.slice(0, 98) + "…" : excerptRaw || undefined;
      const preset = TAG_MAP[parsed.tag];
      results.push({
        id: `ann-L${parsed.lineStart}`,
        tag: parsed.tag,
        label: parsed.label,
        text: parsed.text,
        syntax: parsed.syntax,
        lineStart: parsed.lineStart,
        lineEnd: parsed.lineEnd,
        resolved: preset.resolved,
        anchor: currentAnchor,
        heading: currentHeading,
        targetExcerpt,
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
  includeResolved = false
): { prompt: string; count: number } {
  const all = extractAnnotations(markdown);
  const items = includeResolved ? all : all.filter((a) => !a.resolved);

  if (items.length === 0) {
    return { prompt: "", count: 0 };
  }

  const fixes = items.filter((a) => a.tag === "fix");
  const notes = items.filter((a) => a.tag === "note");
  const critiques = items.filter((a) => a.tag === "reviewer");
  const approved = items.filter((a) => a.tag === "approved");

  const out: string[] = [
    `请审阅文档 \`${fileName}\` 中的以下 **${items.length} 条人类批注**，并按标签语义逐条处理：`,
    "",
    "**处理规则：**",
    "- 🔴 **必须修改**：直接按要求修改对应段落，完成后告知改动摘要；",
    "- 🔵 **作者批注**：先认真分析作者的疑问或顾虑并给出专业判断/建议，不要在未说明理由的情况下盲目删除或强改；",
    "- 🟣 **审稿人视角**：站在顶刊审稿人角度检查论证严密性，提出补充证据、公式推导或实验验证方案。",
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
      out.push(`${idx + 1}. **${locParts.join(" ｜ ")}**`);
      if (ann.targetExcerpt) {
        out.push(`   - 对应段落摘录：> ${ann.targetExcerpt}`);
      }
      out.push(`   - **${ann.label}**：${ann.text.replace(/\n/g, " ")}`);
    });
    out.push("");
  };

  emitSection("🔴 必须修改", fixes);
  emitSection("🔵 作者批注（需讨论与回应）", notes);
  emitSection("🟣 审稿人视角质疑", critiques);
  if (includeResolved) {
    emitSection("🟢 已双签确认", approved);
  }

  return { prompt: out.join("\n").trim() + "\n", count: items.length };
}
