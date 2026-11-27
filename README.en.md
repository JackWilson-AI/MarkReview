# MarkReview

**Visual double-click Markdown review & color-coded inline annotations in VS Code — built for engineering RFCs, research institutes, academic writing, and multi-AI (Claude Code / Antigravity / Codex / Cursor) collaboration.**

[简体中文](./README.md) · [English](./README.en.md)

---

## Who Is MarkReview For?

Anyone who reviews, refines, or co-writes Markdown documents — with humans or AI agents:

* **Software & AI Engineering Teams**: Visually annotate RFCs, design docs, PRDs, and AI agent plans (`plan.md` / `spec.md`) right inside VS Code and hand structured feedback directly to Claude Code, Antigravity, Codex, or Cursor.
* **Research Institutes & Air-Gapped Environments**: **100% local & offline** — bundles KaTeX fonts locally with **zero external CDN calls, zero cloud uploads, and zero telemetry**, meeting strict enterprise and research security standards.
* **Academic Authors & Labs**: Read long LaTeX-heavy manuscripts in crisp white-paper mode, double-click paragraphs to drop color-coded notes, track `<!-- [S2.3-P2] -->` anchors, and export clean stripped copies before LaTeX conversion.
* **Markdown Power Users**: Source-as-truth annotations stay inside your `.md` file and Git history with zero proprietary lock-in.

## Key Features

* **Double-Click Any Paragraph to Annotate**: Opens a sleek inline composer (`Alt+1`–`Alt+4` for 🔵 Note / 🔴 Must Fix / 🟣 Reviewer Critique / 🟢 Approved), writes cleanly back via native `WorkspaceEdit` (`Ctrl+Z` undoable).
* **60fps Block-Level Incremental Patching + Memoized Offline KaTeX**: Only changed DOM blocks repaint (`< 5ms`), running in the local UI host (`extensionKind: ["ui", "workspace"]`) for lag-free **Remote-SSH** workflows.
* **One-Click AI Handoff Prompt & Clean Export**: Copy all unresolved annotations grouped by priority (with headings, anchors, line numbers, and excerpts), or export a stripped `*_clean.md` copy in one click.
* **3 Switchable Source Syntaxes**: Colored HTML `<span>` (MPE & GitHub compatible), pure Markdown blockquote (`> **[Tag]**: ...`), or CriticMarkup (`{>>...<<}`).

## Open-Source Spirit, Privacy & Attribution

* **Privacy-First & Offline-Safe**: MarkReview performs zero network calls or telemetry; your documents never leave your machine or intranet. When pasting generated review prompts into external LLMs, please follow your organization's confidentiality and data-sanitization policies.
* **Respecting Original Work**: Released under the **[MIT License](./LICENSE)**. Issues, feedback, and pull requests are warmly welcome — please preserve copyright and attribution notices when forking or redistributing.

## Build & Test

```bash
npm install
npm run typecheck
npm run build
npm test
npm run package
```
