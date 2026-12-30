# Changelog

All notable changes to **MarkReview** are documented in this file.

## [0.2.7] - 2026-12-30

### Added
- **Offline GitHub-Style Callout Blocks & Footnotes** (community contribution by [@chiragjangiir](https://github.com/chiragjangiir) in [#8](https://github.com/JackWilson-AI/MarkReview/pull/8), closing [#2](https://github.com/JackWilson-AI/MarkReview/issues/2)):
  - Added 100% offline rendering for all 5 GitHub-style Callout alerts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`) with bundled inline SVG icons (zero external CDN calls), localized titles across all 7 UI languages, both `Paper` and `VS Code` themes, and intact incremental per-block hashing.
  - Added full offline footnote parsing and rendering (`[^label]` inline references + top-level `[^label]:` definitions) across annotation segments with KaTeX inline math, collision-proof CJK/symbol anchor IDs, multi-line & multi-reference backrefs, smooth in-webview jump + highlight flash (without scroll-sync jitter), and protection against swallowing definitions inside lists or blockquotes.
- **Enhanced `markreview-verify` Lean 4 Static Audit & SymPy+Z3 Stability Recipes** (community contribution by [@chiragjangiir](https://github.com/chiragjangiir) in [#7](https://github.com/JackWilson-AI/MarkReview/pull/7), closing [#4](https://github.com/JackWilson-AI/MarkReview/issues/4)):
  - Expanded `skills/markreview-verify/scripts/check_lean_proof.py` (Python 3 stdlib only) to flag `unsafe` declarations and `Lean.ofReduceBool` / `Lean.trustCompiler` by default, plus `@[implemented_by ...]` and `@[extern ...]` alongside `native_decide` under `--strict`, backed by cross-platform unit tests (`test/checkLeanProof.test.mjs`).
  - Documented SymPy + Z3 Numerical Stability & Boundary Sensitivity Recipes and `--strict` Lean 4 auditing in `skills/markreview-verify/SKILL.md`.

## [0.2.6] - 2026-12-24

### Added
- **7-Language Full Localization (`简体中文 / 繁體中文 / English / 日本語 / Deutsch / Français / 한국어`)** (community contribution by [@fiqryx](https://github.com/fiqryx) in [#6](https://github.com/JackWilson-AI/MarkReview/pull/6), closing [#5](https://github.com/JackWilson-AI/MarkReview/issues/5)):
  - Added full VS Code manifest localization (`package.nls.zh-tw.json`, `package.nls.ja.json`, `package.nls.de.json`, `package.nls.fr.json`, `package.nls.ko.json`) alongside `en` and `zh-CN`.
  - Upgraded the preview toolbar language control to a compact 7-language selector (`简体中文` / `繁體中文` / `English` / `日本語` / `Deutsch` / `Français` / `한국어`) with automatic VS Code display-language detection (`markreview.locale: "auto"`).
  - Localized all 5 semantic tag pills, hints, formal-verification status badges, and status bar tooltips across all 7 languages while maintaining 100% cross-language round-trip compatibility inside the same `.md` document.
  - Extended CI and unit tests (`14/14` passing) to validate all 7 `package.nls*.json` manifests and cross-language codec round-trips.

## [0.2.5] - 2026-12-14

### Added
- **Preview Zoom Controls (`− 100% +` & `Ctrl + Mouse Wheel`)**:
  - Added a compact segmented **`− | 100% | +`** zoom pill right next to the `中 | EN` switcher on the preview toolbar top row (clicks step by `10%`, clicking the percentage resets to `100%`, zero extra height in narrow split panes).
  - Added **`Ctrl + Mouse Wheel`** (plus macOS trackpad pinch-to-zoom) and **`Ctrl + + / - / 0`** keyboard shortcuts scoped cleanly to the MarkReview preview pane, with a transient zoom HUD badge (`70%`–`180%`).
  - Vector font/KaTeX reflow scaling (no blurry CSS transforms or horizontal scrollbars), debounced and persisted automatically to `markreview.fontSize` (`10`–`28px`).

## [0.2.4] - 2026-12-04

### Improved
- **Broader VS Code Compatibility (`>= 1.70.0`)**: Lowered `engines.vscode` from `^1.85.0` to `^1.70.0` (with Node 16 / ES2020 bundle targets and verified against `@types/vscode@1.70.0`), enabling installation on older VS Code versions, university lab / intranet machines, older `code-server`, and VS Code forks without version-mismatch errors.
- **Zero-Friction External AI Sync (Auto-Save Before AI Handoff)**:
  - Enabled `markreview.autoSaveOnAnnotate` by default (`true`, skipped safely for untitled buffers; VS Code `Ctrl+Z` undo remains intact).
  - Automatically saves dirty `.md` documents before copying any of the 3 AI Collaboration Prompts so external agents (Codex / Claude Code / Antigravity / Cursor) always read the latest annotations from disk and VS Code reloads AI-written cards live without unsaved-buffer conflicts.

## [0.2.3] - 2026-12-04

### Added
- **One-Click Toolbar Language Switcher (`中 | EN`)**: Added a compact segmented **`中 | EN`** toggle right on the preview toolbar top row (cleanly filling the top-right slot in narrow split panes without adding height). Clicking instantly switches the toolbar, annotation cards, hover actions, AI Prompts, status bar, and even any currently open inline composer between Simplified Chinese and English while persisting to `markreview.locale`.

## [0.2.2] - 2026-12-04

### Improved
- **Clean Collapsible Right-Click Submenu (`MarkReview ▸`)**: Consolidated all 5 editor right-click context menu actions into a single collapsible **`MarkReview ▸`** submenu (grouped neatly into Preview / AI Prompts / Clean Export with dividers), keeping the top-level Markdown context menu clutter-free without splitting native Go-to-Definition / References entries.
- **Native Command Category**: Applied standard VS Code `"category": "MarkReview"` so Command Palette entries stay searchable as `MarkReview: ...` while submenu items display cleanly without redundant prefixes.

## [0.2.1] - 2026-12-01

### Added
- **Full Bilingual i18n (`English` / `简体中文`)**:
  - New `markreview.locale` setting (`auto` | `zh-CN` | `en`, default `auto` follows VS Code display language automatically).
  - Localized toolbar controls, 5 tag presets, formal verification tool/status badges, inline composer, status bar, notifications, and all 3 AI Collaboration Prompt templates (`Review Handoff`, `Formal Math Verification`, and `AI Reviewer Audit`).
  - Added VS Code native manifest localization (`package.nls.json` & `package.nls.zh-cn.json`) for commands, menus, and settings descriptions.
  - Cross-language codec interoperability: English and Chinese cards parse and render seamlessly inside the same Markdown file.
- **Standard Bilingual GitHub Documentation**: Promoted English `README.md` as the global repository landing page with prominent `English | 简体中文` switching to `README.zh-CN.md`.

## [0.2.0] - 2026-12-01

### Added
- **🔬 Formal Verification Card (`Alt+5`)**: Dedicated annotation tag for equations, derivations, and numerical tables with selectable **tool badges** (`SymPy+NumPy`, `SymPy`, `Z3`, `Lean 4`, `Auto`, plus arbitrary AI-returned tool combinations such as `SymPy+Z3`) and **status badges** (`⏳ 待验 / Pending`, `✅ 已通过 / Verified`, `❌ 存疑 / Failed`).
- **Math Block Hover Action (`🔬 验算`)**: Blocks containing display (`$$...$$`) or inline KaTeX formulas show a quick `🔬 验算` action on hover; double-clicking a display math block defaults to Formal Verify mode.
- **3-in-1 `📋 AI Prompt ▾` Dropdown Menu** (and Command Palette / context menu commands):
  1. **📋 Review Handoff Prompt** — aggregates unresolved annotations and pending formula verifications with headings, anchors, line numbers, and excerpts;
  2. **🔬 Formal Verification Prompt** — enforces tool-executed verification (no mental math, zero Lean `sorry` / custom `axiom`, anti-formalization-drift checks) with exact syntax-matched write-back examples;
  3. **🟣 AI Reviewer Audit Prompt** — instructs terminal AI agents to audit the manuscript and write purple reviewer cards directly below weak sections.
- **Bundled Universal Agent Skill (`skills/markreview-verify/`)**: Includes cross-agent `SKILL.md` (Claude Code / Antigravity / Cursor / Codex) and a zero-dependency Lean 4 anti-`sorry` static checker (`scripts/check_lean_proof.py`).
- **Tolerant Codec & Math Context Excerpts**: Captures adjacent `$$...$$` formulas as annotation excerpts and prioritizes updated visible Chinese/English verification status text when AI edits cards.

### Fixed
- **Narrow Split-Pane Viewport Clamping**: Dropdown menus (`待处理 N` and `📋 AI Prompt ▾`) now dynamically clamp to the Webview viewport on open and resize, eliminating left/right clipping in narrow VS Code split panes.
- **Compact Narrow-Pane Toolbar**: Refined syntax selector label (`span (MPE 兼容)`) and spacing so all toolbar actions remain readable and never clip on narrow editors.

## [0.1.0] - 2026-11-27

### Added
- Initial MVP release of **MarkReview**.
- Visual double-click Markdown review pane with 60fps block-level incremental DOM patching and bounded offline KaTeX formula cache.
- 4 semantic color-coded annotation tags (`Alt+1`–`Alt+4`): 🔵 Author Note, 🔴 Must Fix, 🟣 Reviewer Critique, 🟢 Co-Signed.
- 3 switchable source-as-truth syntaxes: Colored HTML `<span>` (Markdown Preview Enhanced & GitHub compatible), Pure Markdown Blockquote, and CriticMarkup `{>>...<<}`.
- One-click **Clean Export** (`*_clean.md`), **AI Handoff Prompt**, **Paper / VS Code Theme** toggle, and native Remote-SSH (`extensionKind: ["ui", "workspace"]`) support.
