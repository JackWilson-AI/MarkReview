<div align="center">

<img src="./media/icon.png" alt="MarkReview Logo" width="84" height="84" />

# MarkReview

**Visual double-click Markdown review, color-coded inline annotations, and formal math verification (`SymPy` / `Z3` / `Lean 4`) in VS Code — 100% offline, Remote-SSH native, 7 languages (`EN / 简体中文 / 繁體中文 / 日本語 / DE / FR / KO`), built for multi-AI collaboration.**

[![VS Code Marketplace](https://vsmarketplacebadges.dev/version-short/xd11012202.markreview-ai.svg?style=flat-square&label=VS%20Code%20Marketplace&color=007acc)](https://marketplace.visualstudio.com/items?itemName=xd11012202.markreview-ai)
[![VS Code Installs](https://vsmarketplacebadges.dev/installs-short/xd11012202.markreview-ai.svg?style=flat-square&label=VS%20Code%20Installs&color=0f766e)](https://marketplace.visualstudio.com/items?itemName=xd11012202.markreview-ai)
[![Open VSX Registry](https://img.shields.io/open-vsx/v/xd11012202/markreview-ai?style=flat-square&label=Open%20VSX&color=a60ee5&logo=eclipseide)](https://open-vsx.org/extension/xd11012202/markreview-ai)
[![Open VSX Downloads](https://img.shields.io/open-vsx/dt/xd11012202/markreview-ai?style=flat-square&label=Open%20VSX%20Downloads&color=7c3aed)](https://open-vsx.org/extension/xd11012202/markreview-ai)
[![GitHub Stars](https://img.shields.io/github/stars/JackWilson-AI/MarkReview?style=flat-square&color=eab308)](https://github.com/JackWilson-AI/MarkReview/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](./LICENSE)
[![100% Offline](https://img.shields.io/badge/privacy-100%25%20local%20%26%20offline-15803d?style=flat-square)](#open-source-spirit-privacy--attribution)
[![7 Languages](https://img.shields.io/badge/i18n-7%20Languages%20(EN%20%7C%20ZH%20%7C%20JA%20%7C%20DE%20%7C%20FR%20%7C%20KO)-2563eb?style=flat-square)](#key-features)
[![Remote-SSH](https://img.shields.io/badge/Remote--SSH-native-7c3aed?style=flat-square)](#key-features)

**English** · [简体中文](./README.zh-CN.md) · [Changelog](./CHANGELOG.md) · [Contributing](./CONTRIBUTING.md) · [Discussions](https://github.com/JackWilson-AI/MarkReview/discussions) · [Verification Skill](./skills/markreview-verify/SKILL.md) · [Sister Project: PDFReview](https://github.com/JackWilson-AI/PDFReview)

</div>

---

> **Double-click any rendered paragraph → Drop color-coded annotations or formal math checks → Atomic write-back to `.md` (`Ctrl+Z` undoable) → Hand off directly to Claude Code / Antigravity / Cursor / Codex.**

> **🆕 What's New in v0.2.7 — Offline Callouts, Footnotes & Enhanced Lean 4 / SymPy+Z3 Verification**:
> - **Offline GitHub Callouts & Footnotes (`v0.2.7`, thanks [@chiragjangiir](https://github.com/chiragjangiir)!)**: Native offline rendering for `> [!NOTE / TIP / IMPORTANT / WARNING / CAUTION]` (localized across all 7 UI languages with zero CDN calls) and cross-segment Markdown footnotes (`[^label]`) with KaTeX math, CJK-safe anchor IDs, and smooth in-preview jump & flash.
> - **Stronger `markreview-verify` Skill (`v0.2.7`)**: Expanded Lean 4 static audit (`unsafe`, `Lean.ofReduceBool`/`trustCompiler`, plus `--strict` checks for `native_decide`, `@[implemented_by]`, `@[extern]`) and added SymPy + Z3 numerical stability & sensitivity recipes.
> - **7-Language UI Localization (`v0.2.6`, thanks [@fiqryx](https://github.com/fiqryx)!) + Vector Preview Zoom (`v0.2.5`)**: Full native support for **English, 简体中文, 繁體中文, 日本語, Deutsch, Français, and 한국어**, toolbar `− | 100% | +` & `Ctrl + Mouse Wheel` zoom (`70%`–`180%`), auto-save AI sync, and VS Code `>= 1.70.0` compatibility. ([Full Changelog](./CHANGELOG.md))

<div align="center">
  <img src="./media/demo.gif" alt="MarkReview v0.2.5 Full Feature Demo" width="96%" />
  <br/>
  <sub>🎬 <a href="https://github.com/JackWilson-AI/MarkReview/releases/download/v0.2.5/MarkReview_Demo_v0.2.5.mp4">Download / Watch Full HD 1280×720 Demo Video (MP4, 5.2 MB)</a></sub>
</div>

---

## Who Is MarkReview For?

Anyone who writes, reviews, verifies, or co-authors Markdown documents in VS Code — with humans or terminal AI agents:

| Audience | Typical Documents | How MarkReview Helps |
| :--- | :--- | :--- |
| **Software & AI Engineering Teams** | Technical RFCs, Architecture Design Docs, PRDs, AI Agent Plans (`plan.md` / `spec.md`) | Double-click paragraphs to drop 🔴 Must Fix / 🔵 Author Notes, verify algorithmic formulas with `🔬 SymPy+NumPy`, keep annotations in Git, and copy structured prompts directly to Claude Code / Cursor / Antigravity / Codex |
| **Research Institutes & Air-Gapped Teams** | Technical feasibility reports, algorithm specs, classified/intranet review drafts | **100% local & offline** — bundles KaTeX CSS & all 20 `.woff2` fonts with **zero external CDN calls, zero cloud uploads, and zero telemetry** |
| **Academic Authors & Research Labs** | Top-venue papers (IEEE / Nature / NeurIPS), theses, rebuttals, **dual-AI co-signing** | Crisp paper reading mode + offline KaTeX cache + **`🔬 Formal Verify`** (`SymPy` / `Z3` / `Lean 4`) to eliminate LLM mental-math hallucinations, plus one-click clean export before LaTeX conversion |
| **Markdown Power Users** | Technical blogs, long-form tutorials, research notes | **Source-as-Truth**: annotations and verification evidence live right inside plain `.md` files with zero proprietary database lock-in |

---

## Key Features

* **⚡ Double-Click Any Paragraph to Annotate (`Ctrl+Z` Undoable)**: Double-click any paragraph in the right preview (or hover and click `✎ Note`) to open a sleek inline composer; press `Ctrl+Enter` to write cleanly right below that paragraph in `.md` source.
* **🔬 Formal Math Verification Cards & Tool Badges (`Alt+5`)**: Hover any math block and click **`🔬 Verify`** (or double-click display math `$$...$$`) to attach verification cards with selectable tool badges (**`SymPy+NumPy`**, **`SymPy`**, **`Z3`**, **`Lean 4`**, **`Auto`**, plus arbitrary AI-returned combinations like `SymPy+Z3`) and status badges (**`⏳ Pending`**, **`✅ Verified`**, **`❌ Failed`**).
* **📋 3-in-1 AI Collaboration Prompt Menu** (with viewport-clamped narrow-pane layout):
  1. **📋 Review Handoff Prompt** — groups all unresolved annotations & pending formula checks by priority with headings, paragraph anchors (`<!-- [S2.3-P2] -->`), line numbers, and excerpts;
  2. **🔬 Formal Math Verification Prompt** — enforces an **Anti-Hallucination Protocol** (never verify by mental math alone; execute local `SymPy`/`NumPy`/`Z3`/`Lean 4`; zero Lean `sorry`/custom `axiom`; prevent formalization drift) with exact write-back examples;
  3. **🟣 AI Reviewer Audit Prompt** — instructs your AI agent to audit the manuscript as a rigorous peer reviewer / staff architect and insert purple critique cards directly below weak sections.
* **🔍 Vector Preview Zoom Controls (`− 100% +` & `Ctrl + Mouse Wheel`)**: Scale preview typography and KaTeX equations smoothly (`70%`–`180%`) via top-bar `− 100% +` buttons, `Ctrl + Mouse Wheel` (or macOS pinch-to-zoom), and `Ctrl + + / - / 0`, with a floating Zoom HUD badge and automatic persistence to `markreview.fontSize`—zero blur or horizontal scrollbars.
* **🌐 7-Language Localization & Clean 1-Row Right-Click Submenu**: Automatically follows VS Code display language (`markreview.locale: "auto"`) across **English, 简体中文, 繁體中文, 日本語, Deutsch, Français, and 한국어**, with a compact toolbar language selector, 100% cross-language card interoperability, and a clutter-free 1-row **`MarkReview ▸`** editor context submenu.
* **🚀 60fps Incremental Patching, Offline Callouts/Footnotes & KaTeX**: Only modified DOM blocks repaint (`< 8ms`); renders GitHub-style Callout blocks (`> [!NOTE]`–`[!CAUTION]`, localized in 7 languages) and cross-segment KaTeX footnotes (`[^1]`) with smooth jump navigation; auto-saves `.md` before external AI handoffs (keeping `Ctrl+Z` undo intact); bundles all KaTeX CSS & 20 `.woff2` fonts (~510 KB), supports VS Code `>= 1.70.0`, and runs natively on **Remote-SSH** (`extensionKind: ["ui", "workspace"]`).
* **🧹 One-Click Clean Export, 3 Syntaxes & Dual Themes**: Strip all annotations & verification cards into `*_clean.md` in one click; switch freely between colored HTML `<span>` (MPE & GitHub compatible), pure Markdown blockquotes (`> **[Tag]**: ...`), and CriticMarkup (`{>>...<<}`), plus **☀️ Paper / 🌙 Dark** themes.

---

## Screenshots

| 🔬 Verified Formula Card (`SymPy+Z3 · ✅ Verified`) | 📋 3-in-1 AI Collaboration Prompt Menu |
| :---: | :---: |
| <img src="./media/screenshots/01-formal-verify-passed.png" alt="Formal Verify Passed" width="100%" /> | <img src="./media/screenshots/02-ai-prompt-menu.png" alt="AI Prompt Menu" width="100%" /> |
| **🔍 Preview Zoom Controls (`− 135% +` & `Ctrl+Wheel` HUD)** | **💻 Terminal AI Agent (`SymPy + Z3`) Verification Loop** |
| <img src="./media/screenshots/04-zoom-and-bilingual.png" alt="Preview Zoom Controls and Bilingual Switcher" width="100%" /> | <img src="./media/screenshots/03-terminal-verify-loop.png" alt="Terminal Formal Verification Loop" width="100%" /> |

---

## 5 Semantic Tag Presets & Source-as-Truth Format

| Shortcut | Tag (`EN` / `中文`) | Semantics | Counts as Open |
| :---: | :--- | :--- | :---: |
| `Alt + 1` | 🔵 **Author Note** / **作者批注** | Question, tradeoff, or context note (ask AI to analyze before rewriting) | Yes |
| `Alt + 2` | 🔴 **Must Fix** / **必须修改** | Mandatory revision instruction (logic, wording, API, or equation fix) | Yes |
| `Alt + 3` | 🟣 **Reviewer Critique** / **审稿人视角** | Rigorous peer-review / architecture critique (manual or AI-authored inline) | Yes |
| `Alt + 4` | 🟢 **Co-Signed** / **已双签确认** | Reviewed & signed off by human + AI | No |
| `Alt + 5` | 🔬 **Formal Verify** / **形式化验证** | Equation & derivation verification card with tool badge & `Pending` / `Verified` / `Failed` status | `Pending` / `Failed` = Yes; `Verified` = No |

**Default MPE & GitHub-compatible `<span>` write-back example** (both English and Chinese headers are parsed interchangeably):

```html
<!-- Pending check created from formula block hover -->
<span class="mr-ann mr-verify mr-verify-pending" data-mr="verify" data-mr-tool="Z3" data-mr-status="pending" style="color: #0f766e; font-weight: bold;">[Formal Verify | Z3 | Pending: Prove ∀t_i>0 W̄ ≥ t̄/2 and recompute worked table]</span>

<!-- Updated directly by your terminal AI agent after real SymPy + Z3 execution -->
<span class="mr-ann mr-verify mr-verify-verified" data-mr="verify" data-mr-tool="SymPy+Z3" data-mr-status="verified" style="color: #15803d; font-weight: bold;">[Formal Verify | SymPy+Z3 | Verified: Z3 proved ∀t_i>0 $\bar{W} \ge \bar{t}/2$; SymPy confirmed table values 2.5/3.0 with 0 error]</span>
```

---

## Bundled Universal Agent Skill: `markreview-verify`

This repository includes a cross-agent formal verification Skill ready for **Claude Code, Antigravity, Cursor, and Codex**:

* Skill Specification: [`skills/markreview-verify/SKILL.md`](./skills/markreview-verify/SKILL.md)
* Zero-Dependency Lean 4 Anti-`sorry` / Custom `axiom` Static Checker: [`skills/markreview-verify/scripts/check_lean_proof.py`](./skills/markreview-verify/scripts/check_lean_proof.py)

Drop `skills/markreview-verify/` into your AI agent's skills directory to enable standardized tiered verification (`SymPy+NumPy` → `Z3` → `Lean 4`) and optional dual-AI cross-auditing against formalization drift.

---

## Quick Start

### Option 1: Install from Extension Marketplace (Recommended)
* **VS Code** ([VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=xd11012202.markreview-ai)): Open Extensions (`Ctrl+Shift+X`) and search **`MarkReview - Visual & Formal Math`** (`xd11012202.markreview-ai`), or run:
  ```bash
  code --install-extension xd11012202.markreview-ai
  ```
* **Cursor / Antigravity / Windsurf / VSCodium** ([Open VSX Registry](https://open-vsx.org/extension/xd11012202/markreview-ai)): Search **`MarkReview - Visual & Formal Math`** (`xd11012202.markreview-ai`) directly in the Extensions sidebar!
* Open any `.md` file and press **`Ctrl + Alt + R`** (`Cmd + Alt + R` on macOS).

### Option 2: Install Offline `.vsix` Package (Air-Gap / Intranet Ready)
1. Download **`markreview-ai-0.2.7.vsix`** from [GitHub Releases](https://github.com/JackWilson-AI/MarkReview/releases).
2. In VS Code Extensions view, click **`...` → `Install from VSIX...`** (or run `code --install-extension markreview-ai-0.2.7.vsix`).

### Option 3: Build & Test from Source
```bash
git clone https://github.com/JackWilson-AI/MarkReview.git
cd MarkReview
npm install
npm run typecheck  # Strict TypeScript check
npm run build      # esbuild extension, webview, and offline KaTeX bundle
npm test           # Run node:test unit suite
npm run package    # Package offline .vsix
```

---

## Sister Project: PDFReview

Need the same visual review + AI closed-loop workflow for **compiled PDFs** (LaTeX/Typst manuscripts, reviewer response letters, theses, proposals, or technical papers)?

Check out [**PDFReview**](https://github.com/JackWilson-AI/PDFReview) (`xd11012202.pdfreview-ai`) — Word-style visual PDF redlining, Bubble in-place cards, draggable figure/table boxes with PNG snapshots, offline MathLive formula editor, instant **Click-to-LaTeX SyncTeX** split navigation (`Ctrl+Click` & plain-click sync), live two-way `.review.md` checklists, and real-time streaming AI / offline Ollama translation:

* [GitHub Repository](https://github.com/JackWilson-AI/PDFReview) · [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=xd11012202.pdfreview-ai) · [Open VSX Registry](https://open-vsx.org/extension/xd11012202/pdfreview-ai)

---

## Co-Creation & Contributors

**MarkReview** welcomes open-source co-creators! Whether you want to enhance formal math verification (`SymPy` / `Z3` / `Lean 4`), add new Markdown extensions, refine AI collaboration prompts, localize the UI, or improve performance:

- Read the **[Contributing Guide](./CONTRIBUTING.md)** (`npm install` → `npm run typecheck && npm run build && npm test`).
- Claim an open task labeled [`good first issue`](https://github.com/JackWilson-AI/MarkReview/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) / [`help wanted`](https://github.com/JackWilson-AI/MarkReview/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22), or pitch ideas in **[Discussions](https://github.com/JackWilson-AI/MarkReview/discussions)**.
- Every merged PR is automatically credited in GitHub's **Contributors** list and below:
- **Core Co-Creators**: [@JackWilson-AI](https://github.com/JackWilson-AI), [@zhenxing-Zhang](https://github.com/zhenxing-Zhang), [@Echo-Beauty](https://github.com/Echo-Beauty)

<a href="https://github.com/JackWilson-AI/MarkReview/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=JackWilson-AI/MarkReview" alt="MarkReview Contributors" />
</a>

---

## Open-Source Spirit, Privacy & Attribution

* **100% Local & Offline-Safe**: MarkReview performs zero network calls, zero external CDN requests, and zero telemetry; your documents never leave your machine or intranet. When pasting generated prompts into external LLMs, please follow your organization's confidentiality and data-sanitization policies.
* **Respecting Original Work**: Released under the **[MIT License](./LICENSE)**. Issues, feedback, and pull requests are warmly welcome — please preserve copyright and attribution notices when forking or redistributing.

If **MarkReview** streamlines your RFCs, research manuscripts, or AI-assisted writing workflow, please consider giving it a **⭐ Star**!
