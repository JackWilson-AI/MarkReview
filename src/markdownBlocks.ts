import MarkdownIt from "markdown-it";
import type StateBlock from "markdown-it/lib/rules_block/state_block.mjs";
import type StateInline from "markdown-it/lib/rules_inline/state_inline.mjs";
import type Token from "markdown-it/lib/token.mjs";
import katex from "katex";
import {
  extractAnchorFromLine,
  extractAnnotations,
} from "./annotationCodec";
import {
  getTagLabel,
  getUiStrings,
  getVerifyStatusLabel,
} from "./i18n";
import {
  ParsedAnnotation,
  RenderedBlock,
  ResolvedLocale,
  TAG_MAP,
  VERIFY_STATUS_META,
} from "./types";

// Bounded KaTeX memoization cache for 60fps re-renders on formula-heavy academic manuscripts
const KATEX_CACHE_MAX = 2500;
const katexCache = new Map<string, string>();

export function getKatexCacheSize(): number {
  return katexCache.size;
}

export function clearKatexCache(): void {
  katexCache.clear();
}

function renderKatexCached(tex: string, displayMode: boolean): string {
  const key = (displayMode ? "D:" : "I:") + tex;
  const hit = katexCache.get(key);
  if (hit !== undefined) {
    return hit;
  }
  let rendered: string;
  try {
    rendered = katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    rendered = escapeHtml(tex);
  }
  if (katexCache.size >= KATEX_CACHE_MAX) {
    // Evict oldest entry (FIFO/LRU approximation)
    const firstKey = katexCache.keys().next().value;
    if (firstKey !== undefined) {
      katexCache.delete(firstKey);
    }
  }
  katexCache.set(key, rendered);
  return rendered;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fnv1aHash(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * Clean KaTeX plugin for markdown-it supporting:
 *  - Display blocks: $$ ... $$ (single-line or multi-line)
 *  - Inline math: $...$ (safe against currency signs like "$100" and escaped "\$")
 */
function mathBlockRule(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean
): boolean {
  const startPos = state.bMarks[startLine] + state.tShift[startLine];
  const maxPos = state.eMarks[startLine];
  if (startPos + 2 > maxPos) return false;
  if (state.src.charCodeAt(startPos) !== 0x24 || state.src.charCodeAt(startPos + 1) !== 0x24) {
    return false;
  }

  const firstLineRest = state.src.slice(startPos + 2, maxPos).trim();

  // Single-line display math: $$ E = mc^2 $$
  if (firstLineRest.length > 0 && firstLineRest.endsWith("$$")) {
    if (silent) return true;
    const tex = firstLineRest.slice(0, -2).trim();
    const token = state.push("math_block", "div", 0);
    token.block = true;
    token.content = tex;
    token.map = [startLine, startLine + 1];
    token.markup = "$$";
    state.line = startLine + 1;
    return true;
  }

  // Multi-line display math:
  // $$
  //   ...
  // $$
  let nextLine = startLine;
  let foundClose = false;
  const contentLines: string[] = [];
  if (firstLineRest.length > 0) {
    contentLines.push(firstLineRest);
  }

  while (nextLine + 1 < endLine) {
    nextLine++;
    const pStart = state.bMarks[nextLine] + state.tShift[nextLine];
    const pEnd = state.eMarks[nextLine];
    const lineStr = state.src.slice(pStart, pEnd);
    const trimmed = lineStr.trim();
    if (trimmed === "$$") {
      foundClose = true;
      break;
    }
    if (trimmed.endsWith("$$") && !trimmed.endsWith("\\$$")) {
      contentLines.push(trimmed.slice(0, -2));
      foundClose = true;
      break;
    }
    contentLines.push(lineStr);
  }

  if (!foundClose) return false;
  if (silent) return true;

  const token = state.push("math_block", "div", 0);
  token.block = true;
  token.content = contentLines.join("\n").trim();
  token.map = [startLine, nextLine + 1];
  token.markup = "$$";
  state.line = nextLine + 1;
  return true;
}

function isValidInlineMathDelimiter(src: string, pos: number, max: number): {
  canOpen: boolean;
  canClose: boolean;
} {
  const prevChar = pos > 0 ? src.charCodeAt(pos - 1) : -1;
  const nextChar = pos + 1 < max ? src.charCodeAt(pos + 1) : -1;

  // Escaped \$ is never a math delimiter
  if (prevChar === 0x5c) {
    return { canOpen: false, canClose: false };
  }

  const isSpace = (ch: number) => ch === 0x20 || ch === 0x09 || ch === 0x0a || ch === 0x0d;
  const canOpen = nextChar !== -1 && !isSpace(nextChar);
  // Closing $ cannot follow whitespace, nor be immediately followed by a digit ($100 $200)
  const nextIsDigit = nextChar >= 0x30 && nextChar <= 0x39;
  const canClose = prevChar !== -1 && !isSpace(prevChar) && !nextIsDigit;
  return { canOpen, canClose };
}

function mathInlineRule(state: StateInline, silent: boolean): boolean {
  const src = state.src;
  const start = state.pos;
  const max = state.posMax;

  if (src.charCodeAt(start) !== 0x24 /* $ */) return false;

  // Handle inline $$...$$ as display math if present mid-line
  const isDouble = start + 1 < max && src.charCodeAt(start + 1) === 0x24;
  if (isDouble) {
    const closeIdx = src.indexOf("$$", start + 2);
    if (closeIdx === -1 || closeIdx >= max) return false;
    const tex = src.slice(start + 2, closeIdx).trim();
    if (!tex) return false;
    if (!silent) {
      const token = state.push("math_inline_display", "span", 0);
      token.markup = "$$";
      token.content = tex;
    }
    state.pos = closeIdx + 2;
    return true;
  }

  const openCheck = isValidInlineMathDelimiter(src, start, max);
  if (!openCheck.canOpen) return false;

  let match = start + 1;
  while (match < max) {
    const ch = src.charCodeAt(match);
    if (ch === 0x5c /* \ */) {
      match += 2;
      continue;
    }
    if (ch === 0x0a /* \n */) {
      // Allow inline math across at most soft single line breaks, stop on blank line
      if (match + 1 < max && src.charCodeAt(match + 1) === 0x0a) return false;
    }
    if (ch === 0x24 /* $ */) {
      const closeCheck = isValidInlineMathDelimiter(src, match, max);
      if (closeCheck.canClose) {
        const tex = src.slice(start + 1, match);
        if (tex.trim().length === 0) return false;
        if (!silent) {
          const token = state.push("math_inline", "span", 0);
          token.markup = "$";
          token.content = tex;
        }
        state.pos = match + 1;
        return true;
      }
    }
    match++;
  }

  return false;
}

function createMarkdownRenderer(): MarkdownIt {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: false,
    breaks: false,
  });

  md.block.ruler.before("fence", "math_block", mathBlockRule, {
    alt: ["paragraph", "reference", "blockquote", "list"],
  });
  md.inline.ruler.after("escape", "math_inline", mathInlineRule);

  md.renderer.rules.math_block = (tokens: Token[], idx: number) => {
    const html = renderKatexCached(tokens[idx].content, true);
    return `<div class="mr-math-block">${html}</div>\n`;
  };
  md.renderer.rules.math_inline = (tokens: Token[], idx: number) => {
    return renderKatexCached(tokens[idx].content, false);
  };
  md.renderer.rules.math_inline_display = (tokens: Token[], idx: number) => {
    const html = renderKatexCached(tokens[idx].content, true);
    return `<span class="mr-math-block">${html}</span>`;
  };

  return md;
}

const mdEngine = createMarkdownRenderer();

function renderAnnotationCardHtml(
  ann: ParsedAnnotation,
  locale: ResolvedLocale
): string {
  const preset = TAG_MAP[ann.tag] ?? TAG_MAP.note;
  const ui = getUiStrings(locale);
  // Render inline Markdown + KaTeX inside the annotation body so math like $R_s$ looks crisp!
  const bodyHtml = mdEngine
    .renderInline(ann.text.replace(/\n/g, "  \n"))
    .replace(/\n/g, "<br>");

  const resolvedClass = ann.resolved ? " is-resolved" : "";
  const verifyStatus = ann.tag === "verify" ? ann.verifyStatus ?? "pending" : undefined;
  const verifyStatusClass = verifyStatus ? ` mr-verify-${verifyStatus}` : "";
  const anchorPill = ann.anchor
    ? `<span class="mr-ann-anchor" title="${escapeHtml(ui.cardAnchorTitle)}">${escapeHtml(ann.anchor)}</span>`
    : "";

  const displayLabel =
    ann.tag === "verify" ||
    ann.label === preset.label ||
    ann.label.toLowerCase() === preset.enLabel.toLowerCase()
      ? getTagLabel(ann.tag, locale)
      : ann.label;

  let verifyBadges = "";
  if (ann.tag === "verify") {
    const toolLabel = ann.verifyTool || "Auto";
    const statusKey = verifyStatus ?? "pending";
    const statusMeta = VERIFY_STATUS_META[statusKey];
    const statusText = getVerifyStatusLabel(statusKey, locale);
    verifyBadges =
      `<span class="mr-verify-tool" title="${escapeHtml(ui.cardVerifyToolTitle)}">${escapeHtml(toolLabel)}</span>` +
      `<span class="mr-verify-status mr-vs-${statusKey}" title="${escapeHtml(ui.cardVerifyStatusTitle)}">${statusMeta.icon} ${escapeHtml(statusText)}</span>`;
  }

  const toggleTitle =
    ann.tag === "verify"
      ? ann.resolved
        ? ui.cardVerifyReopenTitle
        : ui.cardVerifyMarkPassedTitle
      : ann.resolved
        ? ui.cardReopenTitle
        : ui.cardApproveTitle;
  const toggleText =
    ann.tag === "verify"
      ? ann.resolved
        ? ui.cardVerifyReopen
        : ui.cardVerifyMarkPassed
      : ann.resolved
        ? ui.cardReopen
        : ui.cardApprove;

  return (
    `<div class="mr-ann-card mr-tag-${preset.id}${verifyStatusClass}${resolvedClass}" data-ann-id="${escapeHtml(ann.id)}" data-tag="${preset.id}">` +
    `<div class="mr-ann-header">` +
    `<span class="mr-ann-badge">${preset.icon} ${escapeHtml(displayLabel)}</span>` +
    verifyBadges +
    anchorPill +
    `<span class="mr-ann-line">L${ann.lineStart + 1}</span>` +
    `<div class="mr-ann-actions">` +
    `<button class="mr-act-btn" data-action="edit" title="${escapeHtml(ui.cardEditTitle)}">${escapeHtml(ui.cardEdit)}</button>` +
    `<button class="mr-act-btn" data-action="toggle-resolve" title="${escapeHtml(toggleTitle)}">${escapeHtml(toggleText)}</button>` +
    `<button class="mr-act-btn mr-act-danger" data-action="delete" title="${escapeHtml(ui.cardDeleteTitle)}">${escapeHtml(ui.cardDelete)}</button>` +
    `</div>` +
    `</div>` +
    `<div class="mr-ann-body">${bodyHtml}</div>` +
    `</div>`
  );
}

/**
 * Parse a non-annotation Markdown segment into individual top-level diffable blocks
 * with exact document line numbers and attached anchor metadata.
 */
function renderMarkdownSegment(
  segmentText: string,
  baseLine: number,
  pendingAnchorIn?: string
): { blocks: RenderedBlock[]; trailingAnchor?: string } {
  const blocks: RenderedBlock[] = [];
  if (!segmentText.trim()) {
    return { blocks, trailingAnchor: pendingAnchorIn };
  }

  const env: Record<string, unknown> = {};
  const tokens = mdEngine.parse(segmentText, env);

  // Group top-level token runs (nesting depth returns to 0)
  let pendingAnchor = pendingAnchorIn;
  let i = 0;
  while (i < tokens.length) {
    const startTok = tokens[i];
    const group: Token[] = [startTok];
    let depth = startTok.nesting;
    i++;
    while (i < tokens.length && depth > 0) {
      const t = tokens[i];
      depth += t.nesting;
      group.push(t);
      i++;
    }

    // Determine exact line span from token.map
    let relStart = startTok.map ? startTok.map[0] : 0;
    let relEnd = startTok.map ? startTok.map[1] : relStart + 1;
    for (const t of group) {
      if (t.map) {
        relStart = Math.min(relStart, t.map[0]);
        relEnd = Math.max(relEnd, t.map[1]);
      }
    }

    // Check if this html_block is purely an anchor comment like <!-- [S2.3-P2] -->
    if (group.length === 1 && startTok.type === "html_block") {
      const trimmedHtml = startTok.content.trim();
      const anchor = extractAnchorFromLine(trimmedHtml);
      if (anchor) {
        pendingAnchor = anchor;
        continue;
      }
      if (/^<!--[\s\S]*-->$/.test(trimmedHtml)) {
        // Pure invisible HTML comment — skip rendering an empty clickable block
        continue;
      }
    }

    const lineStart = baseLine + relStart;
    const lineEnd = baseLine + relEnd;

    if (group.length === 1 && startTok.type === "hr") {
      const html = "<hr />";
      blocks.push({
        key: `hr-${blocks.length}-${lineStart}`,
        hash: fnv1aHash(`hr|${html}`),
        kind: "hr",
        lineStart,
        lineEnd,
        html,
      });
      continue;
    }

    const html = mdEngine.renderer.render(group, mdEngine.options, env);
    if (!html.trim()) continue;

    const attachedAnchor = pendingAnchor;
    pendingAnchor = undefined;
    const hasMath =
      html.includes("mr-math-block") || html.includes('class="katex"');

    blocks.push({
      key: `blk-${lineStart}`,
      hash: fnv1aHash(`c|${attachedAnchor ?? ""}|${hasMath ? "m" : ""}|${html}`),
      kind: "content",
      lineStart,
      lineEnd,
      html,
      anchor: attachedAnchor,
      hasMath,
    });
  }

  return { blocks, trailingAnchor: pendingAnchor };
}

/**
 * Render an entire Markdown document into incremental-diffable blocks + parsed annotations.
 */
export function renderDocumentToBlocks(
  markdown: string,
  locale: ResolvedLocale = "zh-CN"
): {
  blocks: RenderedBlock[];
  annotations: ParsedAnnotation[];
  renderMs: number;
} {
  const nowMs = () =>
    typeof performance !== "undefined" ? performance.now() : Date.now();
  const t0 = nowMs();
  const normalized = markdown.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const annotations = extractAnnotations(normalized);

  const blocks: RenderedBlock[] = [];
  let cursor = 0;
  let pendingAnchor: string | undefined;

  for (const ann of annotations) {
    if (ann.lineStart > cursor) {
      const slice = lines.slice(cursor, ann.lineStart).join("\n");
      const seg = renderMarkdownSegment(slice, cursor, pendingAnchor);
      blocks.push(...seg.blocks);
      pendingAnchor = seg.trailingAnchor;
    }

    const cardHtml = renderAnnotationCardHtml(ann, locale);
    blocks.push({
      key: `ann-${ann.lineStart}`,
      hash: fnv1aHash(
        `a|${locale}|${ann.tag}|${ann.label}|${ann.verifyTool ?? ""}|${ann.verifyStatus ?? ""}|${ann.anchor ?? ""}|${cardHtml}`
      ),
      kind: "annotation",
      lineStart: ann.lineStart,
      lineEnd: ann.lineEnd,
      html: cardHtml,
      anchor: ann.anchor,
      annotation: ann,
    });
    cursor = ann.lineEnd;
  }

  if (cursor < lines.length) {
    const slice = lines.slice(cursor).join("\n");
    const seg = renderMarkdownSegment(slice, cursor, pendingAnchor);
    blocks.push(...seg.blocks);
  }

  const renderMs = Math.round((nowMs() - t0) * 100) / 100;
  return { blocks, annotations, renderMs };
}
