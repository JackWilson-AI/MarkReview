# MarkReview

**Visual double-click Markdown review & color-coded inline annotations in VS Code — built for academic writing and multi-AI (Claude Code / Antigravity / Codex) co-signing.**

[简体中文](./README.md) · [English](./README.en.md)

---

## Why MarkReview?

When reviewing long AI-drafted manuscripts or specs in VS Code, jumping back and forth between preview and raw Markdown to hand-type inline comments breaks reading flow — while storing comments in proprietary sidecar JSON files breaks multi-agent portability.

**MarkReview** bridges Word-like visual review with plain-text Markdown durability:
* **Double-click any rendered paragraph** → type a color-coded annotation → press `Ctrl+Enter` to write it directly below that exact paragraph in the `.md` source (`Ctrl+Z` undoable via native `WorkspaceEdit`).
* **Source-as-Truth for Multi-AI Workflows**: Every annotation lives cleanly inside the Markdown file itself, so **Claude Code, Antigravity, Codex, Cursor**, and Git can all read and track them with zero lock-in.
* **60fps Block-Level Incremental Patching + Offline KaTeX Cache**: Runs in the local UI extension host (`extensionKind: ["ui", "workspace"]`), memoizes repeated LaTeX formulas, and patches only changed DOM blocks (`< 5ms`) — silky smooth even over **Remote-SSH**.
* **One-Click AI Handoff & Clean Export**: Copy all unresolved annotations (grouped by priority with section headings, `<!-- [S2.3-P2] -->` anchors, line numbers, and paragraph excerpts) as a structured prompt, or strip every annotation into a clean `*_clean.md` before LaTeX conversion.

## Annotation Tags & Output Formats

* **4 Semantic Presets (`Alt+1` – `Alt+4`)**:
  * 🔵 Author Note (question / guidance)
  * 🔴 Must Fix (hard edit directive)
  * 🟣 Reviewer Critique (adversarial review check)
  * 🟢 Co-Signed (resolved / approved)
* **3 Switchable Source Formats**:
  * Colored HTML `<span>` (compatible with Markdown Preview Enhanced & GitHub)
  * Pure Markdown blockquote (`> **[Tag]**: ...`)
  * CriticMarkup (`{>>Tag: ...<<}`)

## Build & Test

```bash
npm install
npm run typecheck
npm run build
npm test
npm run package
```

## License

[MIT](./LICENSE)
