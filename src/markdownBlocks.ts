import MarkdownIt from "markdown-it";
import type StateBlock from "markdown-it/lib/rules_block/state_block.mjs";
import type StateCore from "markdown-it/lib/rules_core/state_core.mjs";
import type StateInline from "markdown-it/lib/rules_inline/state_inline.mjs";
import type Token from "markdown-it/lib/token.mjs";
import katex from "katex";
import {
  extractAnchorFromLine,
  extractAnnotations,
} from "./annotationCodec";
import {
  CalloutKind,
  getCalloutTitle,
  getFootnoteStrings,
  getTagLabel,
  getUiStrings,
  getVerifyStatusLabel,
  isBuiltinTagLabel,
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

const CALLOUT_ICONS: Record<CalloutKind, string> = {
  note: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>',
  tip: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.328 3.259-.095.115-.184.22-.268.319-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z"></path></svg>',
  important: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"></path></svg>',
  warning: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"></path></svg>',
  caution: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>',
};

const CALLOUT_HEADER_RE = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]*(?:\r?\n|$))([\s\S]*)$/i;
const FOOTNOTE_DEF_HEAD_RE = /^ {0,3}\[\^([^\s\]\^]+)\]:(?:[ \t]*(.*))?$/;
const PURE_ASCII_SLUG_RE = /^[A-Za-z0-9_-]+$/;

interface FootnoteEnv {
  [key: string]: unknown;
  locale?: ResolvedLocale;
  inFootnote?: boolean;
  footnoteDefs?: Map<string, string>;
  footnoteNumbers?: Map<string, number>;
  footnoteRefCounts?: Map<string, number>;
  footnoteSlugs?: Map<string, string>;
  usedFootnoteSlugs?: Set<string>;
}

function getFootnoteSlug(label: string, env: FootnoteEnv): string {
  if (!env.footnoteSlugs) env.footnoteSlugs = new Map<string, string>();
  const cached = env.footnoteSlugs.get(label);
  if (cached) return cached;

  if (!env.usedFootnoteSlugs) env.usedFootnoteSlugs = new Set<string>();

  let base: string;
  if (PURE_ASCII_SLUG_RE.test(label)) {
    base = label;
  } else {
    const prefix = label
      .replace(/[^A-Za-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const hash = fnv1aHash(label);
    base = prefix ? `${prefix}-${hash}` : `fn-${hash}`;
  }

  let candidate = base;
  let suffix = 2;
  while (env.usedFootnoteSlugs.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix++;
  }

  env.usedFootnoteSlugs.add(candidate);
  env.footnoteSlugs.set(label, candidate);
  return candidate;
}

function parseFootnoteLines(
  lines: string[],
  startIdx: number,
  maxLine: number
): { label: string; content: string; nextLine: number } | null {
  const firstMatch = lines[startIdx]?.match(FOOTNOTE_DEF_HEAD_RE);
  if (!firstMatch) return null;

  const label = firstMatch[1];
  const bodyLines: string[] = [];
  if (firstMatch[2] !== undefined && firstMatch[2].trim().length > 0) {
    bodyLines.push(firstMatch[2].trimEnd());
  }

  let idx = startIdx + 1;
  while (idx < maxLine) {
    const line = lines[idx];
    if (/^(?: {2,}|\t)\S/.test(line)) {
      bodyLines.push(line.replace(/^(?: {1,4}|\t)/, ""));
      idx++;
      continue;
    }
    if (
      line.trim() === "" &&
      idx + 1 < maxLine &&
      /^(?: {4}|\t)/.test(lines[idx + 1])
    ) {
      bodyLines.push("");
      idx++;
      continue;
    }
    break;
  }

  return { label, content: bodyLines.join("\n").trim(), nextLine: idx };
}

function collectFootnoteDefs(segmentText: string, out: Map<string, string>): void {
  const lines = segmentText.split("\n");
  let fenceChar = "";
  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trimStart();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      const ch = trimmed.slice(0, 3);
      if (!fenceChar) {
        fenceChar = ch;
      } else if (fenceChar === ch) {
        fenceChar = "";
      }
      i++;
      continue;
    }
    if (fenceChar) {
      i++;
      continue;
    }
    const parsed = parseFootnoteLines(lines, i, lines.length);
    if (parsed) {
      out.set(parsed.label, parsed.content);
      i = parsed.nextLine;
      continue;
    }
    i++;
  }
}

function footnoteDefBlockRule(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean
): boolean {
  // Only treat top-level definitions as footnote blocks so definitions written
  // inside lists or blockquotes are never swallowed and never create dead links.
  if (state.level > 0) return false;
  if (state.sCount[startLine] - state.blkIndent >= 4) return false;
  const startPos = state.bMarks[startLine] + state.tShift[startLine];
  const maxPos = state.eMarks[startLine];
  const firstLine = state.src.slice(startPos, maxPos);
  const headMatch = firstLine.match(FOOTNOTE_DEF_HEAD_RE);
  if (!headMatch) return false;
  if (silent) return true;

  const label = headMatch[1];
  const bodyLines: string[] = [];
  if (headMatch[2] !== undefined && headMatch[2].trim().length > 0) {
    bodyLines.push(headMatch[2].trimEnd());
  }

  let nextLine = startLine + 1;
  while (nextLine < endLine) {
    const lStart = state.bMarks[nextLine];
    const lEnd = state.eMarks[nextLine];
    const rawLine = state.src.slice(lStart, lEnd);
    const indent = state.sCount[nextLine] - state.blkIndent;
    if (!state.isEmpty(nextLine) && indent >= 2) {
      bodyLines.push(rawLine.replace(/^(?: {1,4}|\t)/, ""));
      nextLine++;
      continue;
    }
    if (
      state.isEmpty(nextLine) &&
      nextLine + 1 < endLine &&
      !state.isEmpty(nextLine + 1) &&
      state.sCount[nextLine + 1] - state.blkIndent >= 4
    ) {
      bodyLines.push("");
      nextLine++;
      continue;
    }
    break;
  }

  const content = bodyLines.join("\n").trim();
  const fnEnv = state.env as FootnoteEnv;
  if (!fnEnv.footnoteDefs) {
    fnEnv.footnoteDefs = new Map<string, string>();
  }
  fnEnv.footnoteDefs.set(label, content);

  const token = state.push("footnote_def", "", 0);
  token.block = true;
  token.map = [startLine, nextLine];
  token.meta = { label, content };
  state.line = nextLine;
  return true;
}

function footnoteRefInlineRule(state: StateInline, silent: boolean): boolean {
  const src = state.src;
  const start = state.pos;
  const max = state.posMax;

  if (start + 3 >= max) return false;
  if (src.charCodeAt(start) !== 0x5b /* [ */ || src.charCodeAt(start + 1) !== 0x5e /* ^ */) {
    return false;
  }

  let pos = start + 2;
  while (pos < max) {
    const ch = src.charCodeAt(pos);
    if (ch === 0x5d /* ] */) break;
    if (ch === 0x20 || ch === 0x09 || ch === 0x0a || ch === 0x5b || ch === 0x5e) {
      return false;
    }
    pos++;
  }
  if (pos >= max || pos === start + 2) return false;
  // Ignore raw footnote definition markers (followed immediately by ":")
  if (pos + 1 < max && src.charCodeAt(pos + 1) === 0x3a /* : */) return false;

  const label = src.slice(start + 2, pos);
  const fnEnv = state.env as FootnoteEnv;
  if (fnEnv.inFootnote || !fnEnv.footnoteDefs || !fnEnv.footnoteDefs.has(label)) {
    return false;
  }

  if (!silent) {
    if (!fnEnv.footnoteNumbers) fnEnv.footnoteNumbers = new Map<string, number>();
    if (!fnEnv.footnoteRefCounts) fnEnv.footnoteRefCounts = new Map<string, number>();

    let num = fnEnv.footnoteNumbers.get(label);
    if (num === undefined) {
      num = fnEnv.footnoteNumbers.size + 1;
      fnEnv.footnoteNumbers.set(label, num);
    }
    const prevCount = fnEnv.footnoteRefCounts.get(label) ?? 0;
    const refOccurrence = prevCount + 1;
    fnEnv.footnoteRefCounts.set(label, refOccurrence);

    const token = state.push("footnote_ref", "", 0);
    token.meta = {
      label,
      num,
      refOccurrence,
      safeId: getFootnoteSlug(label, fnEnv),
    };
  }

  state.pos = pos + 1;
  return true;
}

function githubCalloutsCoreRule(state: StateCore): void {
  const tokens = state.tokens;
  const locale = (state.env as FootnoteEnv)?.locale ?? "en";
  let i = 0;
  while (i < tokens.length) {
    const openTok = tokens[i];
    if (
      openTok.type === "blockquote_open" &&
      i + 3 < tokens.length &&
      tokens[i + 1].type === "paragraph_open" &&
      tokens[i + 2].type === "inline" &&
      tokens[i + 3].type === "paragraph_close"
    ) {
      const inlineTok = tokens[i + 2];
      const match = inlineTok.content.match(CALLOUT_HEADER_RE);
      if (match) {
        const kind = match[1].toLowerCase() as CalloutKind;
        const rest = match[2];
        const iconSvg = CALLOUT_ICONS[kind];
        const localizedTitle = getCalloutTitle(kind, locale);

        openTok.attrJoin("class", `mr-callout mr-callout-${kind}`);
        openTok.attrSet("data-callout", kind);

        const titleToken = new state.Token("html_block", "", 0);
        titleToken.content = `<div class="mr-callout-title">${iconSvg}<span>${escapeHtml(localizedTitle)}</span></div>\n`;

        if (rest.trim().length > 0) {
          inlineTok.content = rest;
          tokens.splice(i + 1, 0, titleToken);
          i += 2;
          continue;
        }

        // First paragraph contained only `[!TYPE]`, replace it with the title header
        tokens.splice(i + 1, 3, titleToken);
        i += 2;
        continue;
      }
    }
    i++;
  }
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
  md.block.ruler.before("reference", "footnote_def", footnoteDefBlockRule, {
    alt: ["paragraph", "reference", "blockquote", "list"],
  });
  md.inline.ruler.after("escape", "math_inline", mathInlineRule);
  md.inline.ruler.before("link", "footnote_ref", footnoteRefInlineRule);
  md.core.ruler.after("block", "github_callouts", githubCalloutsCoreRule);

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
  md.renderer.rules.footnote_ref = (
    tokens: Token[],
    idx: number,
    _options,
    env: FootnoteEnv
  ) => {
    const meta = tokens[idx].meta as {
      num: number;
      refOccurrence: number;
      safeId: string;
    };
    const fnStrings = getFootnoteStrings(env?.locale ?? "en");
    const refTitle = escapeHtml(
      fnStrings.refTitle.replace("{num}", String(meta.num))
    );
    const idAttr =
      meta.refOccurrence === 1
        ? ` id="mr-fnref-${meta.safeId}"`
        : ` id="mr-fnref-${meta.safeId}-${meta.refOccurrence}"`;
    return `<sup class="mr-fn-ref"${idAttr}><a href="#mr-fn-${meta.safeId}" title="${refTitle}">[${meta.num}]</a></sup>`;
  };
  md.renderer.rules.footnote_def = () => "";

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
    ann.tag === "verify" || isBuiltinTagLabel(ann.tag, ann.label)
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

function renderFootnoteSection(defTokens: Token[], env: FootnoteEnv): string {
  if (!env.footnoteNumbers) env.footnoteNumbers = new Map<string, number>();
  const fnStrings = getFootnoteStrings(env.locale ?? "en");
  const backrefTitle = escapeHtml(fnStrings.backrefTitle);
  const inlineEnv: FootnoteEnv = { ...env, inFootnote: true };
  let nextFallback = env.footnoteNumbers.size;
  const itemsHtml = defTokens
    .map((tok) => {
      const { label, content } = tok.meta as { label: string; content: string };
      const safeId = getFootnoteSlug(label, env);
      let num = env.footnoteNumbers?.get(label);
      if (num === undefined) {
        nextFallback++;
        num = nextFallback;
      }
      const renderedBody = content
        .split(/\n{2,}/)
        .map((para) =>
          mdEngine
            .renderInline(para.replace(/\n/g, "  \n"), inlineEnv)
            .replace(/<br>\r?\n/g, "<br>")
            .trim()
        )
        .filter(Boolean)
        .join("<br><br>");
      const refCount = env.footnoteRefCounts?.get(label) ?? 0;
      let backrefsHtml = "";
      if (refCount > 0) {
        const links: string[] = [];
        for (let occ = 1; occ <= refCount; occ++) {
          const targetId =
            occ === 1 ? `mr-fnref-${safeId}` : `mr-fnref-${safeId}-${occ}`;
          const suffix = occ === 1 ? "" : `<sup>${occ}</sup>`;
          links.push(
            `<a class="mr-fn-backref" href="#${targetId}" title="${backrefTitle}" aria-label="${backrefTitle}">&#8617;&#xFE0E;${suffix}</a>`
          );
        }
        backrefsHtml = ` ${links.join(" ")}`;
      }
      return (
        `<li id="mr-fn-${safeId}" value="${num}" class="mr-fn-item">` +
        `<span class="mr-fn-body">${renderedBody}</span>` +
        `${backrefsHtml}` +
        `</li>`
      );
    })
    .join("");
  return `<section class="mr-footnotes" role="doc-endnotes"><hr class="mr-fn-sep" /><ol class="mr-fn-list">${itemsHtml}</ol></section>`;
}

/**
 * Parse a non-annotation Markdown segment into individual top-level diffable blocks
 * with exact document line numbers and attached anchor metadata.
 */
function renderMarkdownSegment(
  segmentText: string,
  baseLine: number,
  pendingAnchorIn?: string,
  sharedEnv?: FootnoteEnv
): { blocks: RenderedBlock[]; trailingAnchor?: string } {
  const blocks: RenderedBlock[] = [];
  if (!segmentText.trim()) {
    return { blocks, trailingAnchor: pendingAnchorIn };
  }

  const env: FootnoteEnv = sharedEnv ?? {};
  if (!env.footnoteDefs) {
    const defs = new Map<string, string>();
    collectFootnoteDefs(segmentText, defs);
    env.footnoteDefs = defs;
  }
  const tokens = mdEngine.parse(segmentText, env);

  // Group top-level token runs (nesting depth returns to 0)
  let pendingAnchor = pendingAnchorIn;
  let i = 0;
  while (i < tokens.length) {
    const startTok = tokens[i];
    if (startTok.type === "footnote_def") {
      const fnGroup: Token[] = [startTok];
      i++;
      while (i < tokens.length && tokens[i].type === "footnote_def") {
        fnGroup.push(tokens[i]);
        i++;
      }
      let relStart = startTok.map ? startTok.map[0] : 0;
      let relEnd = startTok.map ? startTok.map[1] : relStart + 1;
      for (const t of fnGroup) {
        if (t.map) {
          relStart = Math.min(relStart, t.map[0]);
          relEnd = Math.max(relEnd, t.map[1]);
        }
      }
      const lineStart = baseLine + relStart;
      const lineEnd = baseLine + relEnd;
      const html = renderFootnoteSection(fnGroup, env);
      const attachedAnchor = pendingAnchor;
      pendingAnchor = undefined;
      const hasMath =
        html.includes("mr-math-block") || html.includes('class="katex"');

      blocks.push({
        key: `blk-${lineStart}`,
        hash: fnv1aHash(`fn|${attachedAnchor ?? ""}|${hasMath ? "m" : ""}|${html}`),
        kind: "content",
        lineStart,
        lineEnd,
        html,
        anchor: attachedAnchor,
        hasMath,
      });
      continue;
    }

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

  const footnoteDefs = new Map<string, string>();
  let defCursor = 0;
  for (const ann of annotations) {
    if (ann.lineStart > defCursor) {
      collectFootnoteDefs(lines.slice(defCursor, ann.lineStart).join("\n"), footnoteDefs);
    }
    defCursor = ann.lineEnd;
  }
  if (defCursor < lines.length) {
    collectFootnoteDefs(lines.slice(defCursor).join("\n"), footnoteDefs);
  }
  const sharedEnv: FootnoteEnv = {
    locale,
    footnoteDefs,
    footnoteNumbers: new Map<string, number>(),
    footnoteRefCounts: new Map<string, number>(),
    footnoteSlugs: new Map<string, string>(),
    usedFootnoteSlugs: new Set<string>(),
  };

  const blocks: RenderedBlock[] = [];
  let cursor = 0;
  let pendingAnchor: string | undefined;

  for (const ann of annotations) {
    if (ann.lineStart > cursor) {
      const slice = lines.slice(cursor, ann.lineStart).join("\n");
      const seg = renderMarkdownSegment(slice, cursor, pendingAnchor, sharedEnv);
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
    const seg = renderMarkdownSegment(slice, cursor, pendingAnchor, sharedEnv);
    blocks.push(...seg.blocks);
  }

  const renderMs = Math.round((nowMs() - t0) * 100) / 100;
  return { blocks, annotations, renderMs };
}
