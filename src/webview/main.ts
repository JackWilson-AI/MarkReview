import type {
  AnnotationTagId,
  DocumentRenderPayload,
  ParsedAnnotation,
  PreviewTheme,
  RenderedBlock,
  TagPreset,
} from "../types";

declare function acquireVsCodeApi(): {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
};

declare global {
  interface Window {
    __MR_TAG_PRESETS__: TagPreset[];
  }
}

const vscode = acquireVsCodeApi();
const TAG_PRESETS: TagPreset[] = window.__MR_TAG_PRESETS__ ?? [];

const articleEl = document.getElementById("mr-article") as HTMLElement;
const scrollRootEl = document.getElementById("mr-scroll-root") as HTMLElement;
const filenameEl = document.getElementById("mr-filename") as HTMLElement;
const openCountEl = document.getElementById("mr-open-count") as HTMLElement;
const badgeBtn = document.getElementById("mr-badge-btn") as HTMLButtonElement;
const annMenuEl = document.getElementById("mr-ann-menu") as HTMLElement;
const syntaxSelect = document.getElementById("mr-syntax-select") as HTMLSelectElement;
const copyPromptBtn = document.getElementById("mr-copy-prompt-btn") as HTMLButtonElement;
const exportCleanBtn = document.getElementById("mr-export-clean-btn") as HTMLButtonElement;
const themeBtn = document.getElementById("mr-theme-btn") as HTMLButtonElement;

let latestAnnotations: ParsedAnnotation[] = [];
let latestTheme: PreviewTheme = "paper";
let suppressScrollSyncUntil = 0;
let scrollRaf = 0;

// Currently active inline composer DOM node (preserved across incremental updates if possible)
let activeComposerEl: HTMLElement | null = null;

function closeComposer(): void {
  if (activeComposerEl) {
    activeComposerEl.remove();
    activeComposerEl = null;
  }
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
}

function openInlineComposer(opts: ComposerOptions): void {
  closeComposer();

  // Clear accidental text selection from double-click
  window.getSelection()?.removeAllRanges();

  let selectedTag: AnnotationTagId = opts.annotation?.tag ?? "note";
  const initialText = opts.annotation?.text ?? "";

  const box = document.createElement("div");
  box.className = `mr-composer mr-composer-${selectedTag}`;

  const tagBar = document.createElement("div");
  tagBar.className = "mr-composer-tags";

  const tagButtons = new Map<AnnotationTagId, HTMLButtonElement>();
  const hintSpan = document.createElement("span");
  hintSpan.className = "mr-composer-hint";

  const updateTagVisual = (nextTag: AnnotationTagId) => {
    selectedTag = nextTag;
    box.className = `mr-composer mr-composer-${nextTag}`;
    for (const [id, btn] of tagButtons.entries()) {
      btn.classList.toggle("is-active", id === nextTag);
    }
    const preset = TAG_PRESETS.find((p) => p.id === nextTag);
    hintSpan.textContent = preset?.hint ?? "";
  };

  for (const preset of TAG_PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `mr-tag-pill mr-pill-${preset.id}`;
    btn.textContent = `${preset.icon} ${preset.label}`;
    btn.title = `${preset.hint}（快捷键 Alt+${preset.hotkey}）`;
    btn.addEventListener("click", () => {
      updateTagVisual(preset.id);
      textarea.focus();
    });
    tagButtons.set(preset.id, btn);
    tagBar.appendChild(btn);
  }

  const textarea = document.createElement("textarea");
  textarea.className = "mr-composer-input";
  textarea.placeholder = "输入批注内容…（Ctrl+Enter 写入左侧源码，Esc 取消，Alt+1~4 切换颜色标签）";
  textarea.value = initialText;
  textarea.rows = 3;

  const footer = document.createElement("div");
  footer.className = "mr-composer-footer";
  footer.appendChild(hintSpan);

  const btnGroup = document.createElement("div");
  btnGroup.className = "mr-composer-btns";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "mr-btn-secondary";
  cancelBtn.textContent = "取消 (Esc)";
  cancelBtn.addEventListener("click", () => closeComposer());

  const submitBtn = document.createElement("button");
  submitBtn.type = "button";
  submitBtn.className = "mr-btn-primary";
  submitBtn.textContent = opts.mode === "edit" ? "保存修改 (Ctrl+Enter)" : "写入源码 (Ctrl+Enter)";

  const submit = () => {
    const val = textarea.value.trim();
    if (!val) {
      textarea.focus();
      return;
    }
    if (opts.mode === "edit" && opts.annotation) {
      vscode.postMessage({
        type: "updateAnnotation",
        lineStart: opts.annotation.lineStart,
        lineEnd: opts.annotation.lineEnd,
        tag: selectedTag,
        text: val,
      });
    } else {
      vscode.postMessage({
        type: "addAnnotation",
        afterLineEnd: opts.afterLineEnd,
        tag: selectedTag,
        text: val,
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
  box.appendChild(textarea);
  box.appendChild(footer);

  updateTagVisual(selectedTag);
  opts.anchorEl.insertAdjacentElement("afterend", box);
  activeComposerEl = box;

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
  el.className = `mr-block mr-kind-${block.kind}`;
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
    el.innerHTML =
      `${anchorHtml}` +
      `<button type="button" class="mr-hover-add" title="在此段落下方添加彩色批注（也可直接双击段落）">✎ 批注</button>` +
      `<div class="mr-block-body">${block.html}</div>`;
  } else {
    el.innerHTML = block.html;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * 60fps block-level incremental DOM patcher:
 * Unchanged blocks incur 0 innerHTML writes, preserving scroll position & math layout.
 */
function patchBlocks(blocks: RenderedBlock[]): void {
  // Temporarily detach active composer only if its parent gets removed; usually keep inline
  const existingBlocks = Array.from(
    articleEl.querySelectorAll<HTMLElement>(":scope > .mr-block")
  );

  const minLen = Math.min(existingBlocks.length, blocks.length);
  for (let i = 0; i < minLen; i++) {
    const el = existingBlocks[i];
    const blk = blocks[i];
    if (el.dataset.hash === blk.hash && el.dataset.kind === blk.kind) {
      // Exact content match — zero DOM repaint! Just refresh line metadata if lines shifted.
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
  const openCount = annotations.filter((a) => !a.resolved).length;
  openCountEl.textContent = String(openCount);
  badgeBtn.classList.toggle("has-open", openCount > 0);

  if (annotations.length === 0) {
    annMenuEl.innerHTML = `<div class="mr-menu-empty">暂无批注 — 双击任意段落即可添加</div>`;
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
    item.innerHTML =
      `<div class="mr-menu-item-top">` +
      `<span class="mr-menu-tag">${preset.icon} ${escapeHtml(ann.label)}</span>` +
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
  best.scrollIntoView({ behavior: highlight ? "smooth" : "auto", block: highlight ? "center" : "start" });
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
    openInlineComposer({
      mode: "add",
      anchorEl: blockEl,
      afterLineEnd,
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

  // Hover "+ 批注" button on content paragraphs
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

  // Action buttons on annotation cards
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

  // Clicking line pill jumps source editor to that line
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

// Toolbar interactions
badgeBtn.addEventListener("click", (ev) => {
  ev.stopPropagation();
  annMenuEl.hidden = !annMenuEl.hidden;
});
document.addEventListener("click", (ev) => {
  if (!annMenuEl.hidden && !(ev.target as HTMLElement).closest(".mr-dropdown-wrap")) {
    annMenuEl.hidden = true;
  }
});

syntaxSelect.addEventListener("change", () => {
  vscode.postMessage({ type: "setSyntax", syntax: syntaxSelect.value });
});
copyPromptBtn.addEventListener("click", () => {
  vscode.postMessage({ type: "copyAiPrompt" });
});
exportCleanBtn.addEventListener("click", () => {
  vscode.postMessage({ type: "exportCleanCopy" });
});
themeBtn.addEventListener("click", () => {
  const next: PreviewTheme = latestTheme === "paper" ? "vscode" : "paper";
  vscode.postMessage({ type: "setPreviewTheme", theme: next });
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

function applyThemeAndConfig(payload: DocumentRenderPayload): void {
  latestTheme = payload.config.previewTheme;
  document.body.classList.toggle("theme-paper", latestTheme === "paper");
  document.body.classList.toggle("theme-vscode", latestTheme === "vscode");
  themeBtn.textContent = latestTheme === "paper" ? "☀️ 白纸" : "🌙 深色";
  syntaxSelect.value = payload.config.syntax;
  document.documentElement.style.setProperty(
    "--mr-font-size",
    `${payload.config.fontSize}px`
  );
  filenameEl.textContent = payload.fileName;
  filenameEl.title = `${payload.fileName} (渲染耗时 ${payload.renderMs}ms)`;
}

window.addEventListener("message", (ev) => {
  const msg = ev.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "renderDocument") {
    const payload = msg.payload as DocumentRenderPayload;
    latestAnnotations = payload.annotations;
    applyThemeAndConfig(payload);
    patchBlocks(payload.blocks);
    renderAnnotationDropdown(payload.annotations);
  } else if (msg.type === "syncScrollToLine") {
    jumpToLine(Number(msg.line ?? 0), false);
  }
});

// Signal extension host that webview is ready
vscode.postMessage({ type: "ready" });
