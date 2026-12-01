<div align="center">

<img src="./media/icon.png" alt="MarkReview Logo" width="84" height="84" />

# MarkReview

**Visual double-click Markdown review, color-coded inline annotations, and formal math verification (`SymPy` / `Z3` / `Lean 4`) in VS Code — built for engineering RFCs, air-gapped research institutes, academic writing, and multi-AI collaboration.**

[![Version](https://img.shields.io/badge/version-v0.2.0-0f766e?style=flat-square)](https://github.com/xd11012202/MarkReview/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](./LICENSE)
[![VS Code](https://img.shields.io/badge/VS%20Code-%3E%3D1.85-007acc?style=flat-square&logo=visualstudiocode)](https://code.visualstudio.com/)
[![100% Offline](https://img.shields.io/badge/privacy-100%25%20local%20%26%20offline-15803d?style=flat-square)](#open-source-spirit-privacy--attribution)
[![Remote-SSH](https://img.shields.io/badge/Remote--SSH-native-7c3aed?style=flat-square)](#key-features)
[![GitHub Stars](https://img.shields.io/github/stars/xd11012202/MarkReview?style=flat-square&color=eab308)](https://github.com/xd11012202/MarkReview/stargazers)

[简体中文](./README.md) · **English** · [Changelog](./CHANGELOG.md) · [Contributing](./CONTRIBUTING.md) · [Verification Skill](./skills/markreview-verify/SKILL.md)

</div>

---

> **Double-click any rendered paragraph → Drop color-coded annotations or formal math checks → Atomic write-back to `.md` (`Ctrl+Z` undoable) → Hand off directly to Claude Code / Antigravity / Cursor / Codex.**

<div align="center">
  <img src="./media/demo.gif" alt="MarkReview v0.2.0 Demo" width="96%" />
</div>

---

## Who Is MarkReview For?

Anyone who reviews, verifies, or co-writes Markdown documents — with humans or terminal AI agents:

* **Software & AI Engineering Teams**: Visually annotate RFCs, design docs, PRDs, and AI agent plans (`plan.md` / `spec.md`) right inside VS Code and hand structured feedback directly to **Claude Code, Antigravity, Cursor, or Codex**.
* **Research Institutes & Air-Gapped Environments**: **100% local & offline** — bundles KaTeX CSS and all 20 `.woff2` fonts locally with **zero external CDN calls, zero cloud uploads, and zero telemetry**, meeting strict enterprise and institutional security policies.
* **Academic Authors & Labs**: Read long LaTeX-heavy manuscripts in crisp paper mode, attach **`🔬 Formal Verify`** cards to formulas (`SymPy+NumPy` / `Z3` / `Lean 4`), track `<!-- [S2.3-P2] -->` anchors, and export clean stripped copies before LaTeX conversion.
* **Markdown Power Users**: Source-as-truth annotations and verification evidence live inside your `.md` file and Git history with zero proprietary lock-in.

---

## Key Features

* **⚡ Double-Click Any Paragraph to Annotate**: Opens a sleek inline composer (`Alt+1`–`Alt+5` for 🔵 Author Note / 🔴 Must Fix / 🟣 Reviewer Critique / 🟢 Co-Signed / 🔬 Formal Verify) and writes back cleanly via native `WorkspaceEdit` (`Ctrl+Z` undoable).
* **🔬 Formal Math Verification Cards & Tool Badges**: Hover any math block and click **`🔬 验算`** (or double-click display math `$$...$$`) to attach a verification card with selectable tool badges (`SymPy+NumPy`, `SymPy`, `Z3`, `Lean 4`, `Auto`, or arbitrary AI combinations like `SymPy+Z3`) and status pills (`⏳ Pending`, `✅ Verified`, `❌ Failed / Counterexample`).
* **📋 3-in-1 AI Collaboration Prompt Menu** (with viewport-clamped narrow-pane layout):
  1. **Review Handoff Prompt** — aggregates unresolved annotations and pending formula checks grouped by priority with headings, anchors, line numbers, and excerpts;
  2. **Formal Verification Prompt** — enforces tool-executed verification (no mental math, zero Lean `sorry` / custom `axiom`, anti-formalization-drift checks) with exact syntax-matched write-back examples;
  3. **AI Reviewer Audit Prompt** — instructs your AI agent to audit the document as a rigorous reviewer and write purple critique cards directly below weak sections.
* **🧠 Bundled Universal Agent Skill (`skills/markreview-verify/`)**: Includes cross-agent [`SKILL.md`](./skills/markreview-verify/SKILL.md) and a zero-dependency Lean 4 anti-`sorry` static checker ([`check_lean_proof.py`](./skills/markreview-verify/scripts/check_lean_proof.py)).
* **🚀 60fps Block-Level Incremental Patching + Memoized Offline KaTeX**: Only changed DOM blocks repaint (`< 8ms`), running in the local UI host (`extensionKind: ["ui", "workspace"]`) for lag-free **Remote-SSH** workflows (~424 KB total VSIX size).
* **🧹 One-Click Clean Export & 3 Switchable Syntaxes**: Export `*_clean.md` with all annotations & verification cards cleanly stripped; switch freely between colored HTML `<span>` (MPE & GitHub compatible), pure Markdown blockquotes (`> **[Tag]**: ...`), and CriticMarkup (`{>>...<<}`).

---

## Screenshots

| 🔬 Verified Formula Card (`SymPy+Z3 · ✅ Verified`) | 📋 3-in-1 AI Collaboration Prompt Dropdown |
| :---: | :---: |
| <img src="./media/screenshots/01-formal-verify-passed.png" alt="Formal Verify Passed" width="100%" /> | <img src="./media/screenshots/02-ai-prompt-menu.png" alt="AI Prompt Menu" width="100%" /> |

---

## Quick Start

### Install via `.vsix` (Offline-Ready, 10 Seconds)
1. Download `markreview-0.2.0.vsix` from [Releases](https://github.com/xd11012202/MarkReview/releases).
2. In VS Code Extensions view, click **`...` → `Install from VSIX...`** (or run `code --install-extension markreview-0.2.0.vsix`).
3. Open any `.md` file and press **`Ctrl + Alt + R`** (`Cmd + Alt + R` on macOS).

### Build & Test from Source
```bash
git clone https://github.com/xd11012202/MarkReview.git
cd MarkReview
npm install
npm run typecheck
npm run build
npm test
npm run package
```

---

## Open-Source Spirit, Privacy & Attribution

* **Privacy-First & Offline-Safe**: MarkReview performs zero network calls, zero CDN requests, and zero telemetry; your documents never leave your machine or intranet. When pasting generated prompts into external LLMs, please follow your organization's confidentiality and data-sanitization policies.
* **Respecting Original Work**: Released under the **[MIT License](./LICENSE)**. Issues, feedback, and pull requests are warmly welcome — please preserve copyright and attribution notices when forking or redistributing.

If **MarkReview** helps your engineering RFCs, research papers, or AI-assisted writing workflow, consider giving it a **⭐ Star**!
