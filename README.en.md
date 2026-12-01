# MarkReview

**Visual double-click Markdown review, color-coded inline annotations, and formal math verification cards (`SymPy` / `Z3` / `Lean 4`) in VS Code — built for engineering RFCs, research institutes, academic writing, and multi-AI (Claude Code / Antigravity / Cursor / Codex) collaboration.**

[简体中文](./README.md) · [English](./README.en.md)

---

## Who Is MarkReview For?

Anyone who reviews, verifies, or co-writes Markdown documents — with humans or AI agents:

* **Software & AI Engineering Teams**: Visually annotate RFCs, design docs, PRDs, and AI agent plans (`plan.md` / `spec.md`) right inside VS Code and hand structured feedback directly to Claude Code, Antigravity, Cursor, or Codex.
* **Research Institutes & Air-Gapped Environments**: **100% local & offline** — bundles KaTeX fonts locally with **zero external CDN calls, zero cloud uploads, and zero telemetry**, meeting strict enterprise and research security standards.
* **Academic Authors & Labs**: Read long LaTeX-heavy manuscripts in crisp white-paper mode, double-click paragraphs to drop color-coded notes, attach **`🔬 Formal Verify`** cards to formulas (`SymPy+NumPy` / `Z3` / `Lean 4`), track `<!-- [S2.3-P2] -->` anchors, and export clean stripped copies before LaTeX conversion.
* **Markdown Power Users**: Source-as-truth annotations and verification evidence stay inside your `.md` file and Git history with zero proprietary lock-in.

## Key Features (v0.2.0)

* **Double-Click Any Paragraph to Annotate**: Opens a sleek inline composer (`Alt+1`–`Alt+5` for 🔵 Note / 🔴 Must Fix / 🟣 Reviewer Critique / 🟢 Co-Signed / 🔬 Formal Verify), writes cleanly back via native `WorkspaceEdit` (`Ctrl+Z` undoable).
* **🔬 Formal Math Verification Cards & Tool Badges**: Hover any math block and click **`🔬 验算`** (or double-click display math) to attach a verification card with selectable tool badges (`SymPy+NumPy`, `SymPy`, `Z3`, `Lean 4`, `Auto`) and status badges (`⏳ Pending`, `✅ Verified`, `❌ Failed / Counterexample`).
* **3-in-1 AI Collaboration Prompt Menu**:
  1. **📋 Review Handoff Prompt** — groups unresolved annotations and pending formula checks by priority with headings, anchors, line numbers, and excerpts;
  2. **🔬 Formal Verification Prompt** — enforces tool-executed verification (no mental math, zero Lean `sorry`/custom `axiom`, anti-formalization-drift checks) with write-back format;
  3. **🟣 AI Reviewer Audit Prompt** — instructs your AI agent to audit the document and write purple reviewer cards directly below weak sections.
* **Bundled Universal Agent Skill**: Includes [`skills/markreview-verify/SKILL.md`](./skills/markreview-verify/SKILL.md) and a zero-dependency Lean 4 anti-`sorry` static checker ([`check_lean_proof.py`](./skills/markreview-verify/scripts/check_lean_proof.py)) for Claude Code, Antigravity, Cursor, and Codex.
* **60fps Block-Level Incremental Patching + Memoized Offline KaTeX**: Only changed DOM blocks repaint (`< 8ms`), running in the local UI host (`extensionKind: ["ui", "workspace"]`) for lag-free **Remote-SSH** workflows.
* **3 Switchable Source Syntaxes & One-Click Clean Export**: Colored HTML `<span>` (MPE & GitHub compatible), pure Markdown blockquote (`> **[Tag]**: ...`), or CriticMarkup (`{>>...<<}`), plus one-click `*_clean.md` stripping.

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
