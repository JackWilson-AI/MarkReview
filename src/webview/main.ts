import {
  getTagHint,
  getTagLabel,
  getUiStrings,
  getVerifyStatusLabel,
  getVerifyToolHint,
  isBuiltinTagLabel,
  isChineseLocale,
  resolveLocale,
} from "../i18n";
import type {
  AnnotationTagId,
  DocumentRenderPayload,
  ParsedAnnotation,
  PreviewTheme,
  RenderedBlock,
  ResolvedLocale,
  TagPreset,
  VerifyStatus,
  VerifyToolPreset,
} from "../types";

declare function acquireVsCodeApi(): {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
};

declare global {
  interface Window {
    __MR_TAG_PRESETS__: TagPreset[];
    __MR_VERIFY_TOOLS__: VerifyToolPreset[];
    __MR_VERIFY_STATUS__: Record<
      VerifyStatus,
      { label: string; enLabel: string; icon: string }
    >;
  }
}

const vscode = acquireVsCodeApi();
const TAG_PRESETS: TagPreset[] = window.__MR_TAG_PRESETS__ ?? [];
const VERIFY_TOOLS: VerifyToolPreset[] = window.__MR_VERIFY_TOOLS__ ?? [];
const VERIFY_STATUS_META = window.__MR_VERIFY_STATUS__ ?? {
  pending: { label: "待验", enLabel: "Pending", icon: "⏳" },
  verified: { label: "已通过", enLabel: "Verified", icon: "✅" },
  failed: { label: "存疑", enLabel: "Failed", icon: "❌" },
};

const articleEl = document.getElementById("mr-article") as HTMLElement;
const scrollRootEl = document.getElementById("mr-scroll-root") as HTMLElement;
const brandEl = document.getElementById("mr-brand") as HTMLElement;
const filenameEl = document.getElementById("mr-filename") as HTMLElement;
const openLabelEl = document.getElementById("mr-open-label") as HTMLElement;
const openCountEl = document.getElementById("mr-open-count") as HTMLElement;
const badgeBtn = document.getElementById("mr-badge-btn") as HTMLButtonElement;
const annMenuEl = document.getElementById("mr-ann-menu") as HTMLElement;
const syntaxSelect = document.getElementById("mr-syntax-select") as HTMLSelectElement;
const optSpanEl = document.getElementById("mr-opt-span") as HTMLOptionElement;
const optBqEl = document.getElementById("mr-opt-blockquote") as HTMLOptionElement;
const optCriticEl = document.getElementById("mr-opt-critic") as HTMLOptionElement;
const promptMenuBtn = document.getElementById("mr-prompt-menu-btn") as HTMLButtonElement;
const promptMenuEl = document.getElementById("mr-prompt-menu") as HTMLElement;
const copyPromptItem = document.getElementById("mr-copy-prompt-item") as HTMLButtonElement;
const copyVerifyItem = document.getElementById("mr-copy-verify-item") as HTMLButtonElement;
const copyReviewerItem = document.getElementById("mr-copy-reviewer-item") as HTMLButtonElement;
const pmHandoffTitleEl = document.getElementById("mr-pm-handoff-title") as HTMLElement;
const pmHandoffDescEl = document.getElementById("mr-pm-handoff-desc") as HTMLElement;
const pmVerifyTitleEl = document.getElementById("mr-pm-verify-title") as HTMLElement;
const pmVerifyDescEl = document.getElementById("mr-pm-verify-desc") as HTMLElement;
const pmReviewerTitleEl = document.getElementById("mr-pm-reviewer-title") as HTMLElement;
const pmReviewerDescEl = document.getElementById("mr-pm-reviewer-desc") as HTMLElement;
const exportCleanBtn = document.getElementById("mr-export-clean-btn") as HTMLButtonElement;
const themeBtn = document.getElementById("mr-theme-btn") as HTMLButtonElement;
const langSelect = document.getElementById("mr-lang-select") as HTMLSelectElement;
const zoomOutBtn = document.getElementById("mr-zoom-out") as HTMLButtonElement;
const zoomResetBtn = document.getElementById("mr-zoom-reset") as HTMLButtonElement;
const zoomInBtn = document.getElementById("mr-zoom-in") as HTMLButtonElement;
const zoomHudEl = document.getElementById("mr-zoom-hud") as HTMLElement;
const footerHintEl = document.getElementById("mr-footer-hint") as HTMLElement;

const BASE_FONT_SIZE = 15.5;
const MIN_ZOOM_PCT = 70;
const MAX_ZOOM_PCT = 180;

let latestAnnotations: ParsedAnnotation[] = [];
let latestTheme: PreviewTheme = "paper";
let latestLocale: ResolvedLocale = resolveLocale(document.documentElement.lang);
let currentZoomPct = 100;
let zoomSaveTimer: number | null = null;
let zoomHudTimer: number | null = null;
let lastWheelZoomAt = 0;
let suppressScrollSyncUntil = 0;
let scrollRaf = 0;

// Currently active inline composer DOM node
let activeComposerEl: HTMLElement | null = null;
let activeComposerReopen: (() => void) | null = null;

function closeComposer(): void {
  if (activeComposerEl) {
    activeComposerEl.remove();
    activeComposerEl = null;
  }
  activeComposerReopen = null;
}

function autoResizeTextarea(ta: HTMLTextAreaElement): void {
  ta.style.height = "auto";
  ta.style.height = `${Math.min(Math.max(ta.scrollHeight, 66), 280)}px`;
}

interface ComposerOptions {
  mode: "add" | "edit";
  anchorEl: HTMLElement;
  afterLineEnd?: number;
  annotation?: ParsedAnnotation;
  defaultTag?: AnnotationTagId;
  defaultVerifyTool?: string;
  defaultVerifyStatus?: VerifyStatus;
  draftText?: string;
}

function openInlineComposer(opts: ComposerOptions): void {
  closeComposer();

  // Clear accidental text selection from double-click
  window.getSelection()?.removeAllRanges();

  const locale = latestLocale;
  const ui = getUiStrings(locale);

  let selectedTag: AnnotationTagId =
    opts.defaultTag ?? opts.annotation?.tag ?? "note";
  let selectedTool: string =
    opts.defaultVerifyTool ?? opts.annotation?.verifyTool ?? "SymPy+NumPy";
  let selectedStatus: VerifyStatus =
    opts.defaultVerifyStatus ?? opts.annotation?.verifyStatus ?? "pending";
  const initialText = opts.draftText ?? opts.annotation?.text ?? "";

  const box = document.createElement("div");
  box.className = `mr-composer mr-composer-${selectedTag}`;

  const tagBar = document.createElement("div");
  tagBar.className = "mr-composer-tags";

  const tagButtons = new Map<AnnotationTagId, HTMLButtonElement>();
  const hintSpan = document.createElement("span");
  hintSpan.className = "mr-composer-hint";

  // Verify sub-bar: tool badge pills + status selector (shown only when tag === "verify")
  const verifyBar = document.createElement("div");
  verifyBar.className = "mr-verify-bar";

  const toolRow = document.createElement("div");
  toolRow.className = "mr-verify-row";
  const toolTitle = document.createElement("span");
  toolTitle.className = "mr-verify-row-label";
  toolTitle.textContent = ui.composerVerifyToolLabel;
  toolRow.appendChild(toolTitle);

  const toolButtons = new Map<string, HTMLButtonElement>();
  const toolList: VerifyToolPreset[] = [...VERIFY_TOOLS];
  if (selectedTool && !toolList.some((t) => t.id === selectedTool)) {
    toolList.unshift({
      id: selectedTool,
      label: selectedTool,
      hint: ui.composerCustomToolHint,
      enHint: ui.composerCustomToolHint,
    });
  }

  const updateToolVisual = (nextTool: string) => {
    selectedTool = nextTool;
    for (const [id, btn] of toolButtons.entries()) {
      btn.classList.toggle("is-active", id === nextTool);
    }
    if (selectedTag === "verify") {
      const tp = toolList.find((t) => t.id === nextTool);
      if (tp) {
        const sep = isChineseLocale(locale) ? "：" : ": ";
        hintSpan.textContent = `🔬 ${tp.label}${sep}${getVerifyToolHint(tp, locale)}`;
      }
    }
  };

  for (const tp of toolList) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mr-tool-pill";
    btn.textContent = tp.label;
    btn.title = getVerifyToolHint(tp, locale);
    btn.addEventListener("click", () => {
      updateToolVisual(tp.id);
      textarea.focus();
    });
    toolButtons.set(tp.id, btn);
    toolRow.appendChild(btn);
  }
  verifyBar.appendChild(toolRow);

  // Status selector row (edit mode)
  const statusRow = document.createElement("div");
  statusRow.className = "mr-verify-row";
  const statusTitle = document.createElement("span");
  statusTitle.className = "mr-verify-row-label";
  statusTitle.textContent = ui.composerVerifyStatusLabel;
  statusRow.appendChild(statusTitle);

  const statusButtons = new Map<VerifyStatus, HTMLButtonElement>();
  const updateStatusVisual = (nextStatus: VerifyStatus) => {
    selectedStatus = nextStatus;
    for (const [st, btn] of statusButtons.entries()) {
      btn.classList.toggle("is-active", st === nextStatus);
    }
  };

  (["pending", "verified", "failed"] as VerifyStatus[]).forEach((st) => {
    const meta = VERIFY_STATUS_META[st];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `mr-status-pill mr-sp-${st}`;
    btn.textContent = `${meta.icon} ${getVerifyStatusLabel(st, locale)}`;
    btn.addEventListener("click", () => {
      updateStatusVisual(st);
      textarea.focus();
    });
    statusButtons.set(st, btn);
    statusRow.appendChild(btn);
  });
  if (opts.mode === "edit") {
    verifyBar.appendChild(statusRow);
  }

  const textarea = document.createElement("textarea");
  textarea.className = "mr-composer-input";
  textarea.value = initialText;
  textarea.rows = 3;

  const updateTagVisual = (nextTag: AnnotationTagId) => {
    selectedTag = nextTag;
    box.className = `mr-composer mr-composer-${nextTag}`;
    for (const [id, btn] of tagButtons.entries()) {
      btn.classList.toggle("is-active", id === nextTag);
    }
    const isVerify = nextTag === "verify";
    verifyBar.hidden = !isVerify;
    if (isVerify) {
      textarea.placeholder = ui.composerVerifyPlaceholder;
      updateToolVisual(selectedTool);
      updateStatusVisual(selectedStatus);
    } else {
      textarea.placeholder = ui.composerNotePlaceholder;
      hintSpan.textContent = getTagHint(nextTag, locale);
    }
  };

  for (const preset of TAG_PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `mr-tag-pill mr-pill-${preset.id}`;
    btn.textContent = `${preset.icon} ${getTagLabel(preset.id, locale)}`;
    btn.title = `${getTagHint(preset.id, locale)} (${ui.hotkeyPrefix}${preset.hotkey})`;
    btn.addEventListener("click", () => {
      updateTagVisual(preset.id);
      textarea.focus();
    });
    tagButtons.set(preset.id, btn);
    tagBar.appendChild(btn);
  }

  const footer = document.createElement("div");
  footer.className = "mr-composer-footer";
  footer.appendChild(hintSpan);

  const btnGroup = document.createElement("div");
  btnGroup.className = "mr-composer-btns";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "mr-btn-secondary";
  cancelBtn.textContent = ui.composerCancel;
  cancelBtn.addEventListener("click", () => closeComposer());

  const submitBtn = document.createElement("button");
  submitBtn.type = "button";
  submitBtn.className = "mr-btn-primary";
  submitBtn.textContent =
    opts.mode === "edit" ? ui.composerSaveEdit : ui.composerWriteSource;

  const submit = () => {
    let val = textarea.value.trim();
    if (!val && selectedTag === "verify" && opts.mode === "add") {
      val = ui.defaultVerifyText;
    }
    if (!val) {
      textarea.focus();
      return;
    }
    const extra =
      selectedTag === "verify"
        ? { verifyTool: selectedTool, verifyStatus: selectedStatus }
        : {};
    if (opts.mode === "edit" && opts.annotation) {
      vscode.postMessage({
        type: "updateAnnotation",
        lineStart: opts.annotation.lineStart,
        lineEnd: opts.annotation.lineEnd,
        tag: selectedTag,
        text: val,
        ...extra,
      });
    } else {
      vscode.postMessage({
        type: "addAnnotation",
        afterLineEnd: opts.afterLineEnd,
        tag: selectedTag,
        text: val,
        ...extra,
      });
    }
    closeComposer();
  };

  submitBtn.addEventListener("click", submit);

  textarea.addEventListener("input", () => autoResizeTextarea(textarea));
  textarea.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      submit();
      return;
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      closeComposer();
      return;
    }
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey) {
      const hit = TAG_PRESETS.find((p) => p.hotkey === ev.key);
      if (hit) {
        ev.preventDefault();
        updateTagVisual(hit.id);
      }
    }
  });

  btnGroup.appendChild(cancelBtn);
  btnGroup.appendChild(submitBtn);
  footer.appendChild(btnGroup);

  box.appendChild(tagBar);
  box.appendChild(verifyBar);
  box.appendChild(textarea);
  box.appendChild(footer);

  updateTagVisual(selectedTag);
  opts.anchorEl.insertAdjacentElement("afterend", box);
  activeComposerEl = box;
  activeComposerReopen = () => {
    if (!opts.anchorEl.isConnected) return;
    openInlineComposer({
      ...opts,
      defaultTag: selectedTag,
      defaultVerifyTool: selectedTool,
      defaultVerifyStatus: selectedStatus,
      draftText: textarea.value,
    });
  };

  requestAnimationFrame(() => {
    autoResizeTextarea(textarea);
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function createBlockElement(block: RenderedBlock): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = `mr-block mr-kind-${block.kind}`;
  applyBlockContent(wrapper, block);
  return wrapper;
}

function applyBlockContent(el: HTMLElement, block: RenderedBlock): void {
  const ui = getUiStrings(latestLocale);
  el.className = `mr-block mr-kind-${block.kind}${block.hasMath ? " mr-has-math" : ""}`;
  el.dataset.key = block.key;
  el.dataset.hash = block.hash;
  el.dataset.kind = block.kind;
  el.dataset.lineStart = String(block.lineStart);
  el.dataset.lineEnd = String(block.lineEnd);
  if (block.annotation) {
    el.dataset.annId = block.annotation.id;
  } else {
    delete el.dataset.annId;
  }

  if (block.kind === "content") {
    const anchorHtml = block.anchor
      ? `<div class="mr-block-anchor">${escapeHtml(block.anchor)}</div>`
      : "";
    const verifyBtnHtml = block.hasMath
      ? `<button type="button" class="mr-hover-btn mr-hover-verify" title="${escapeHtml(ui.hoverVerifyTitle)}">${escapeHtml(ui.hoverVerifyLabel)}</button>`
      : "";
    el.innerHTML =
      `${anchorHtml}` +
      `<div class="mr-hover-actions">` +
      verifyBtnHtml +
      `<button type="button" class="mr-hover-btn mr-hover-add" title="${escapeHtml(ui.hoverAddTitle)}">${escapeHtml(ui.hoverAddLabel)}</button>` +
      `</div>` +
      `<div class="mr-block-body">${block.html}</div>`;
  } else {
    el.innerHTML = block.html;
  }
}

function refreshHoverButtonLocale(): void {
  const ui = getUiStrings(latestLocale);
  articleEl.querySelectorAll<HTMLButtonElement>(".mr-hover-verify").forEach((b) => {
    b.textContent = ui.hoverVerifyLabel;
    b.title = ui.hoverVerifyTitle;
  });
  articleEl.querySelectorAll<HTMLButtonElement>(".mr-hover-add").forEach((b) => {
    b.textContent = ui.hoverAddLabel;
    b.title = ui.hoverAddTitle;
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * 60fps block-level incremental DOM patcher:
 * Unchanged blocks incur 0 innerHTML writes, preserving scroll position & math layout.
 */
function patchBlocks(blocks: RenderedBlock[]): void {
  const existingBlocks = Array.from(
    articleEl.querySelectorAll<HTMLElement>(":scope > .mr-block")
  );

  const minLen = Math.min(existingBlocks.length, blocks.length);
  for (let i = 0; i < minLen; i++) {
    const el = existingBlocks[i];
    const blk = blocks[i];
    if (el.dataset.hash === blk.hash && el.dataset.kind === blk.kind) {
      el.dataset.key = blk.key;
      el.dataset.lineStart = String(blk.lineStart);
      el.dataset.lineEnd = String(blk.lineEnd);
      if (blk.annotation) {
        el.dataset.annId = blk.annotation.id;
      }
      continue;
    }
    applyBlockContent(el, blk);
  }

  if (blocks.length > existingBlocks.length) {
    const frag = document.createDocumentFragment();
    for (let i = existingBlocks.length; i < blocks.length; i++) {
      frag.appendChild(createBlockElement(blocks[i]));
    }
    articleEl.appendChild(frag);
  } else if (existingBlocks.length > blocks.length) {
    for (let i = blocks.length; i < existingBlocks.length; i++) {
      existingBlocks[i].remove();
    }
  }
}

function renderAnnotationDropdown(annotations: ParsedAnnotation[]): void {
  const ui = getUiStrings(latestLocale);
  const openCount = annotations.filter((a) => !a.resolved).length;
  openCountEl.textContent = String(openCount);
  badgeBtn.classList.toggle("has-open", openCount > 0);

  if (annotations.length === 0) {
    annMenuEl.innerHTML = `<div class="mr-menu-empty">${escapeHtml(ui.emptyMenu)}</div>`;
    return;
  }

  annMenuEl.innerHTML = "";
  for (const ann of annotations) {
    const preset = TAG_PRESETS.find((p) => p.id === ann.tag) ?? TAG_PRESETS[0];
    const item = document.createElement("button");
    item.type = "button";
    item.className = `mr-menu-item${ann.resolved ? " is-resolved" : ""}`;
    const meta = [ann.anchor, `L${ann.lineStart + 1}`].filter(Boolean).join(" · ");
    const snippet = ann.text.length > 48 ? ann.text.slice(0, 46) + "…" : ann.text;

    const displayLabel =
      ann.tag === "verify" || isBuiltinTagLabel(ann.tag, ann.label)
        ? getTagLabel(ann.tag, latestLocale)
        : ann.label;

    let extraPill = "";
    if (ann.tag === "verify") {
      const st = ann.verifyStatus ?? "pending";
      const stMeta = VERIFY_STATUS_META[st];
      extraPill =
        ` <span class="mr-menu-verify-tool">${escapeHtml(ann.verifyTool || "Auto")}</span>` +
        ` <span class="mr-menu-verify-status mr-vs-${st}">${stMeta.icon} ${escapeHtml(getVerifyStatusLabel(st, latestLocale))}</span>`;
    }

    item.innerHTML =
      `<div class="mr-menu-item-top">` +
      `<span class="mr-menu-tag">${preset.icon} ${escapeHtml(displayLabel)}${extraPill}</span>` +
      `<span class="mr-menu-meta">${escapeHtml(meta)}</span>` +
      `</div>` +
      `<div class="mr-menu-snippet">${escapeHtml(snippet)}</div>`;
    item.addEventListener("click", () => {
      annMenuEl.hidden = true;
      jumpToLine(ann.lineStart, true);
      vscode.postMessage({ type: "revealSourceLine", line: ann.lineStart });
    });
    annMenuEl.appendChild(item);
  }
}

function jumpToLine(targetLine: number, highlight = false): void {
  const blocks = articleEl.querySelectorAll<HTMLElement>(":scope > .mr-block");
  let best: HTMLElement | null = null;
  for (const el of blocks) {
    const ls = Number(el.dataset.lineStart ?? 0);
    const le = Number(el.dataset.lineEnd ?? ls + 1);
    if (targetLine >= ls && targetLine < le) {
      best = el;
      break;
    }
    if (ls <= targetLine) {
      best = el;
    }
  }
  if (!best) return;
  suppressScrollSyncUntil = Date.now() + 300;
  best.scrollIntoView({
    behavior: highlight ? "smooth" : "auto",
    block: highlight ? "center" : "start",
  });
  if (highlight) {
    best.classList.remove("mr-flash");
    void best.offsetWidth;
    best.classList.add("mr-flash");
  }
}

function findAnnotationForBlock(blockEl: HTMLElement): ParsedAnnotation | undefined {
  const ls = Number(blockEl.dataset.lineStart ?? -1);
  return latestAnnotations.find((a) => a.lineStart === ls);
}

// Event delegation on article for instant low-overhead interaction
articleEl.addEventListener("dblclick", (ev) => {
  const target = ev.target as HTMLElement | null;
  if (!target || target.closest(".mr-composer")) return;

  const blockEl = target.closest<HTMLElement>(".mr-block");
  if (!blockEl) return;

  const kind = blockEl.dataset.kind;
  if (kind === "content") {
    ev.preventDefault();
    const afterLineEnd = Number(blockEl.dataset.lineEnd ?? 1);
    const clickedDisplayMath = Boolean(target.closest(".mr-math-block"));
    openInlineComposer({
      mode: "add",
      anchorEl: blockEl,
      afterLineEnd,
      defaultTag: clickedDisplayMath ? "verify" : "note",
    });
  } else if (kind === "annotation") {
    ev.preventDefault();
    const ann = findAnnotationForBlock(blockEl);
    if (ann) {
      openInlineComposer({
        mode: "edit",
        anchorEl: blockEl,
        annotation: ann,
      });
    }
  }
});

articleEl.addEventListener("click", (ev) => {
  const target = ev.target as HTMLElement | null;
  if (!target) return;

  const fnLink = target.closest<HTMLAnchorElement>('a[href^="#mr-fn"]');
  if (fnLink) {
    const href = fnLink.getAttribute("href");
    if (href && href.length > 1) {
      const dest = document.getElementById(href.slice(1));
      if (dest) {
        ev.preventDefault();
        suppressScrollSyncUntil = Date.now() + 450;
        dest.scrollIntoView({ behavior: "smooth", block: "center" });
        const flashEl =
          dest.closest<HTMLElement>(".mr-fn-item, .mr-block") ?? dest;
        flashEl.classList.remove("mr-flash");
        void flashEl.offsetWidth;
        flashEl.classList.add("mr-flash");
      }
    }
    return;
  }

  const verifyBtn = target.closest<HTMLButtonElement>(".mr-hover-verify");
  if (verifyBtn) {
    const blockEl = verifyBtn.closest<HTMLElement>(".mr-block");
    if (blockEl) {
      openInlineComposer({
        mode: "add",
        anchorEl: blockEl,
        afterLineEnd: Number(blockEl.dataset.lineEnd ?? 1),
        defaultTag: "verify",
        defaultVerifyTool: "SymPy+NumPy",
      });
    }
    return;
  }

  const hoverBtn = target.closest<HTMLButtonElement>(".mr-hover-add");
  if (hoverBtn) {
    const blockEl = hoverBtn.closest<HTMLElement>(".mr-block");
    if (blockEl) {
      openInlineComposer({
        mode: "add",
        anchorEl: blockEl,
        afterLineEnd: Number(blockEl.dataset.lineEnd ?? 1),
      });
    }
    return;
  }

  const actBtn = target.closest<HTMLButtonElement>(".mr-act-btn");
  if (actBtn) {
    const blockEl = actBtn.closest<HTMLElement>(".mr-block");
    if (!blockEl) return;
    const ann = findAnnotationForBlock(blockEl);
    if (!ann) return;

    const action = actBtn.dataset.action;
    if (action === "edit") {
      openInlineComposer({ mode: "edit", anchorEl: blockEl, annotation: ann });
    } else if (action === "toggle-resolve") {
      vscode.postMessage({
        type: "toggleResolve",
        lineStart: ann.lineStart,
        lineEnd: ann.lineEnd,
        currentTag: ann.tag,
        text: ann.text,
        verifyTool: ann.verifyTool,
        verifyStatus: ann.verifyStatus,
      });
    } else if (action === "delete") {
      closeComposer();
      vscode.postMessage({
        type: "deleteAnnotation",
        lineStart: ann.lineStart,
        lineEnd: ann.lineEnd,
      });
    }
    return;
  }

  const linePill = target.closest<HTMLElement>(".mr-ann-line");
  if (linePill) {
    const blockEl = linePill.closest<HTMLElement>(".mr-block");
    if (blockEl) {
      vscode.postMessage({
        type: "revealSourceLine",
        line: Number(blockEl.dataset.lineStart ?? 0),
      });
    }
  }
});

// Viewport-clamped dropdown positioning so menus never clip off-screen in narrow VS Code split panes
function positionDropdown(
  trigger: HTMLElement,
  menu: HTMLElement,
  preferredWidth: number,
  align: "left" | "right"
): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 8;
  const width = Math.max(180, Math.min(preferredWidth, vw - pad * 2));
  const rect = trigger.getBoundingClientRect();
  const desiredLeft = align === "right" ? rect.right - width : rect.left;
  const maxLeft = Math.max(pad, vw - pad - width);
  const clampedLeft = Math.min(Math.max(pad, desiredLeft), maxLeft);
  const top = Math.min(rect.bottom + 6, Math.max(pad, vh - 120));
  const maxH = Math.max(140, vh - top - 12);

  menu.style.width = `${Math.round(width)}px`;
  menu.style.left = `${Math.round(clampedLeft)}px`;
  menu.style.top = `${Math.round(top)}px`;
  menu.style.maxHeight = `${Math.round(maxH)}px`;
}

function repositionOpenDropdowns(): void {
  if (!annMenuEl.hidden) {
    positionDropdown(badgeBtn, annMenuEl, 330, "left");
  }
  if (!promptMenuEl.hidden) {
    positionDropdown(promptMenuBtn, promptMenuEl, 300, "right");
  }
}

badgeBtn.addEventListener("click", (ev) => {
  ev.stopPropagation();
  promptMenuEl.hidden = true;
  const opening = annMenuEl.hidden;
  annMenuEl.hidden = !opening;
  if (opening) {
    positionDropdown(badgeBtn, annMenuEl, 330, "left");
  }
});

promptMenuBtn.addEventListener("click", (ev) => {
  ev.stopPropagation();
  annMenuEl.hidden = true;
  const opening = promptMenuEl.hidden;
  promptMenuEl.hidden = !opening;
  if (opening) {
    positionDropdown(promptMenuBtn, promptMenuEl, 300, "right");
  }
});

window.addEventListener("resize", repositionOpenDropdowns);

document.addEventListener("click", (ev) => {
  const t = ev.target as HTMLElement;
  if (!annMenuEl.hidden && !t.closest(".mr-dropdown-wrap")) {
    annMenuEl.hidden = true;
  }
  if (!promptMenuEl.hidden && !t.closest(".mr-prompt-wrap")) {
    promptMenuEl.hidden = true;
  }
});

copyPromptItem.addEventListener("click", () => {
  promptMenuEl.hidden = true;
  vscode.postMessage({ type: "copyAiPrompt" });
});

copyVerifyItem.addEventListener("click", () => {
  promptMenuEl.hidden = true;
  vscode.postMessage({ type: "copyFormalVerifyPrompt" });
});

copyReviewerItem.addEventListener("click", () => {
  promptMenuEl.hidden = true;
  vscode.postMessage({ type: "copyAiReviewerPrompt" });
});

syntaxSelect.addEventListener("change", () => {
  vscode.postMessage({ type: "setSyntax", syntax: syntaxSelect.value });
});
exportCleanBtn.addEventListener("click", () => {
  vscode.postMessage({ type: "exportCleanCopy" });
});
themeBtn.addEventListener("click", () => {
  const next: PreviewTheme = latestTheme === "paper" ? "vscode" : "paper";
  vscode.postMessage({ type: "setPreviewTheme", theme: next });
});
langSelect.addEventListener("change", () => {
  const next = langSelect.value as ResolvedLocale;
  if (next === latestLocale) return;
  vscode.postMessage({ type: "setLocale", locale: next });
});

function clampZoomPct(pct: number): number {
  return Math.min(MAX_ZOOM_PCT, Math.max(MIN_ZOOM_PCT, Math.round(pct)));
}

function zoomPctToFontSize(pct: number): number {
  return Math.round(((BASE_FONT_SIZE * pct) / 100) * 10) / 10;
}

function fontSizeToZoomPct(fontSize: number): number {
  if (!Number.isFinite(fontSize) || fontSize <= 0) return 100;
  return clampZoomPct(Math.round((fontSize / BASE_FONT_SIZE) * 100));
}

function showZoomHud(pct: number): void {
  zoomHudEl.textContent = `${pct}%`;
  zoomHudEl.hidden = false;
  requestAnimationFrame(() => zoomHudEl.classList.add("is-visible"));
  if (zoomHudTimer !== null) {
    window.clearTimeout(zoomHudTimer);
  }
  zoomHudTimer = window.setTimeout(() => {
    zoomHudEl.classList.remove("is-visible");
    zoomHudTimer = window.setTimeout(() => {
      zoomHudEl.hidden = true;
      zoomHudTimer = null;
    }, 180);
  }, 900);
}

function applyZoomVisual(pct: number): void {
  currentZoomPct = clampZoomPct(pct);
  const fontSize = zoomPctToFontSize(currentZoomPct);
  document.documentElement.style.setProperty("--mr-font-size", `${fontSize}px`);
  document.documentElement.style.setProperty(
    "--mr-zoom",
    String(Math.round((currentZoomPct / 100) * 100) / 100)
  );
  zoomResetBtn.textContent = `${currentZoomPct}%`;
  zoomOutBtn.disabled = currentZoomPct <= MIN_ZOOM_PCT;
  zoomInBtn.disabled = currentZoomPct >= MAX_ZOOM_PCT;
}

function setZoomInteractive(nextPct: number): void {
  const clamped = clampZoomPct(nextPct);
  applyZoomVisual(clamped);
  showZoomHud(clamped);
  if (zoomSaveTimer !== null) {
    window.clearTimeout(zoomSaveTimer);
  }
  zoomSaveTimer = window.setTimeout(() => {
    zoomSaveTimer = null;
    vscode.postMessage({
      type: "setFontSize",
      fontSize: zoomPctToFontSize(currentZoomPct),
    });
  }, 350);
}

function stepZoom(direction: 1 | -1, step = 10): void {
  const snapped =
    direction > 0
      ? Math.floor(currentZoomPct / step) * step + step
      : Math.ceil(currentZoomPct / step) * step - step;
  setZoomInteractive(snapped);
}

zoomOutBtn.addEventListener("click", () => stepZoom(-1, 10));
zoomInBtn.addEventListener("click", () => stepZoom(1, 10));
zoomResetBtn.addEventListener("click", () => setZoomInteractive(100));

// Ctrl + mouse wheel (and macOS trackpad pinch-to-zoom) zooms preview only
window.addEventListener(
  "wheel",
  (ev) => {
    if (!(ev.ctrlKey || ev.metaKey)) return;
    ev.preventDefault();
    if (ev.deltaY === 0) return;
    const now = Date.now();
    const isFinePinch = Math.abs(ev.deltaY) < 40;
    const minInterval = isFinePinch ? 45 : 30;
    if (now - lastWheelZoomAt < minInterval) return;
    lastWheelZoomAt = now;
    const step = isFinePinch ? 5 : 10;
    const dir: 1 | -1 = ev.deltaY < 0 ? 1 : -1;
    setZoomInteractive(currentZoomPct + dir * step);
  },
  { passive: false }
);

// Ctrl + '+', '-', '0' shortcuts when focus is in the preview pane
window.addEventListener("keydown", (ev) => {
  if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
  const target = ev.target as HTMLElement | null;
  if (target && (target.tagName === "TEXTAREA" || target.tagName === "INPUT")) {
    return;
  }
  if (ev.key === "=" || ev.key === "+") {
    ev.preventDefault();
    stepZoom(1, 10);
  } else if (ev.key === "-") {
    ev.preventDefault();
    stepZoom(-1, 10);
  } else if (ev.key === "0") {
    ev.preventDefault();
    setZoomInteractive(100);
  }
});

// rAF-throttled scroll sync from webview -> source editor
scrollRootEl.addEventListener(
  "scroll",
  () => {
    if (Date.now() < suppressScrollSyncUntil) return;
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      const rootTop = scrollRootEl.getBoundingClientRect().top + 16;
      const blocks = articleEl.querySelectorAll<HTMLElement>(":scope > .mr-block");
      for (const el of blocks) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom >= rootTop) {
          vscode.postMessage({
            type: "syncScrollFromWebview",
            line: Number(el.dataset.lineStart ?? 0),
          });
          break;
        }
      }
    });
  },
  { passive: true }
);

function applyThemeAndConfig(payload: DocumentRenderPayload): boolean {
  const localeChanged = payload.config.locale !== latestLocale;
  latestLocale = payload.config.locale;
  document.documentElement.lang = latestLocale;
  const ui = getUiStrings(latestLocale);

  latestTheme = payload.config.previewTheme;
  document.body.classList.toggle("theme-paper", latestTheme === "paper");
  document.body.classList.toggle("theme-vscode", latestTheme === "vscode");

  brandEl.title = ui.brandTitle;
  openLabelEl.textContent = ui.openBadgePrefix;
  badgeBtn.title = ui.openBadgeTitle;
  langSelect.title = ui.langSwitchTitle;
  langSelect.value = latestLocale;
  zoomOutBtn.title = ui.zoomOutTitle;
  zoomOutBtn.setAttribute("aria-label", ui.zoomOutTitle);
  zoomResetBtn.title = ui.zoomResetTitle;
  zoomInBtn.title = ui.zoomInTitle;
  zoomInBtn.setAttribute("aria-label", ui.zoomInTitle);
  syntaxSelect.title = ui.syntaxTitle;
  optSpanEl.textContent = ui.syntaxSpan;
  optBqEl.textContent = ui.syntaxBlockquote;
  optCriticEl.textContent = ui.syntaxCritic;
  promptMenuBtn.textContent = ui.promptBtnLabel;
  promptMenuBtn.title = ui.promptBtnTitle;
  pmHandoffTitleEl.textContent = ui.promptHandoffTitle;
  pmHandoffDescEl.textContent = ui.promptHandoffDesc;
  pmVerifyTitleEl.textContent = ui.promptVerifyTitle;
  pmVerifyDescEl.textContent = ui.promptVerifyDesc;
  pmReviewerTitleEl.textContent = ui.promptReviewerTitle;
  pmReviewerDescEl.textContent = ui.promptReviewerDesc;
  exportCleanBtn.textContent = ui.exportCleanLabel;
  exportCleanBtn.title = ui.exportCleanTitle;
  themeBtn.textContent =
    latestTheme === "paper" ? ui.themePaperLabel : ui.themeDarkLabel;
  themeBtn.title = ui.themeToggleTitle;
  footerHintEl.innerHTML = ui.footerHintHtml;

  syntaxSelect.value = payload.config.syntax;
  if (zoomSaveTimer === null) {
    applyZoomVisual(fontSizeToZoomPct(payload.config.fontSize));
  }
  filenameEl.textContent = payload.fileName;
  filenameEl.title = `${payload.fileName} (${ui.renderMsLabel} ${payload.renderMs}ms)`;

  if (localeChanged) {
    refreshHoverButtonLocale();
  }
  return localeChanged;
}

window.addEventListener("message", (ev) => {
  const msg = ev.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "renderDocument") {
    const payload = msg.payload as DocumentRenderPayload;
    latestAnnotations = payload.annotations;
    const localeChanged = applyThemeAndConfig(payload);
    patchBlocks(payload.blocks);
    renderAnnotationDropdown(payload.annotations);
    if (localeChanged && activeComposerReopen) {
      activeComposerReopen();
    }
  } else if (msg.type === "syncScrollToLine") {
    jumpToLine(Number(msg.line ?? 0), false);
  }
});

// Signal extension host that webview is ready
vscode.postMessage({ type: "ready" });
