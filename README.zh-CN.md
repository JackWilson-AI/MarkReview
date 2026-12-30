<div align="center">

<img src="./media/icon.png" alt="MarkReview Logo" width="84" height="84" />

# MarkReview

**面向全行业 Markdown 写作、多 AI 协同审阅与公式形式化验证的 VS Code 可视化扩展（7 国语言 · 100% 本地离线 · Remote-SSH 原生）**

[![VS Code Marketplace](https://vsmarketplacebadges.dev/version-short/xd11012202.markreview-ai.svg?style=flat-square&label=VS%20Code%20Marketplace&color=007acc)](https://marketplace.visualstudio.com/items?itemName=xd11012202.markreview-ai)
[![VS Code Installs](https://vsmarketplacebadges.dev/installs-short/xd11012202.markreview-ai.svg?style=flat-square&label=VS%20Code%20Installs&color=0f766e)](https://marketplace.visualstudio.com/items?itemName=xd11012202.markreview-ai)
[![Open VSX Registry](https://img.shields.io/open-vsx/v/xd11012202/markreview-ai?style=flat-square&label=Open%20VSX&color=a60ee5&logo=eclipseide)](https://open-vsx.org/extension/xd11012202/markreview-ai)
[![Open VSX Downloads](https://img.shields.io/open-vsx/dt/xd11012202/markreview-ai?style=flat-square&label=Open%20VSX%20Downloads&color=7c3aed)](https://open-vsx.org/extension/xd11012202/markreview-ai)
[![GitHub Stars](https://img.shields.io/github/stars/JackWilson-AI/MarkReview?style=flat-square&color=eab308)](https://github.com/JackWilson-AI/MarkReview/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](./LICENSE)
[![100% Offline](https://img.shields.io/badge/privacy-100%25%20local%20%26%20offline-15803d?style=flat-square)](#开源精神安全保密与版权声明)
[![7 Languages](https://img.shields.io/badge/i18n-7%20Languages%20(EN%20%7C%20ZH%20%7C%20JA%20%7C%20DE%20%7C%20FR%20%7C%20KO)-2563eb?style=flat-square)](#核心特性)
[![Remote-SSH](https://img.shields.io/badge/Remote--SSH-native-7c3aed?style=flat-square)](#核心特性)

[English](./README.md) · **简体中文** · [更新日志](./CHANGELOG.md) · [参与共创](./CONTRIBUTING.md) · [社区讨论](https://github.com/JackWilson-AI/MarkReview/discussions) · [配套验算 Skill](./skills/markreview-verify/SKILL.md) · [姐妹项目：PDFReview](https://github.com/JackWilson-AI/PDFReview)

</div>

---

> **双击右侧渲染段落 → 原位弹出彩色批注 / 验算框 → `Ctrl+Enter` 精准写回左侧 `.md` 源码 → Claude Code / Antigravity / Cursor / Codex 调本地终端实测并回写验证证据。**

> **🆕 v0.2.7 最新更新 — 离线 Callout 提示框、学术脚注 & 强化版 Lean 4 / SymPy+Z3 验算**：
> - **100% 离线 GitHub 提示框与脚注（`v0.2.7`，感谢社区贡献者 [@chiragjangiir](https://github.com/chiragjangiir)）**：内置 SVG 离线渲染 `> [!NOTE / TIP / IMPORTANT / WARNING / CAUTION]` 提示框（自动随 7 国语言切换标题），支持跨批注段脚注（`[^label]`）、行内 KaTeX 公式、中文/符号防碰撞锚点及预览区平滑点击跳转高亮。
> - **强化 `markreview-verify` 验算 Skill（`v0.2.7`）**：Lean 4 静态防作弊脚本新增 `unsafe`、`Lean.ofReduceBool`/`trustCompiler` 与 `--strict` 下的 `@[implemented_by]` / `@[extern]` 审计，并补充 SymPy + Z3 数值稳定性与边界敏感性检验配方。
> - **7 国语言本地化（`v0.2.6`，感谢 [@fiqryx](https://github.com/fiqryx)）+ 矢量预览缩放（`v0.2.5`）**：原生支持 7 种界面语言、顶栏 `− | 100% | +` 与 `Ctrl + 滚轮` 缩放（`70%`–`180%`）、写批注自动落盘防冲突，兼容 VS Code `>= 1.70.0`。（[查看完整更新日志](./CHANGELOG.md)）

<div align="center">
  <img src="./media/demo.gif" alt="MarkReview v0.2.5 全功能演示" width="96%" />
  <br/>
  <sub>🎬 <a href="https://github.com/JackWilson-AI/MarkReview/releases/download/v0.2.5/MarkReview_Demo_v0.2.5.mp4">点击观看 / 下载完整 1280×720 高清演示视频（MP4，5.2 MB）</a></sub>
</div>

---

## 为什么做 MarkReview？（适用人群与典型场景）

凡是日常在 VS Code 中撰写/审改 Markdown 文档并结合 AI Agent 协作的团队与个人，皆可开箱即用：

| 适用人群 | 典型文档类型 | MarkReview 解决的核心痛点 |
| :--- | :--- | :--- |
| **互联网大厂研发 / 算法团队** | 技术方案 RFC、架构 Design Doc、PRD 需求评审、AI 执行计划（`plan.md` / `spec.md`） | 双击段落直接打 🔴 必改 / 🔵 权衡意见，公式推导一键发起 `🔬 SymPy+NumPy` 验算，批注随 Git 走，一键生成结构化 Prompt 交给终端 AI 闭环修订 |
| **科研院所 / 工程与涉密机构** | 技术论证报告、算法设计书、系统评审稿、内网离线文档 | **100% 纯本地离线运行、零外部 CDN、零云端上传、零遥测**，断网内网环境下 KaTeX 公式与审阅批注照常丝滑运行，确保数据不出本机/内网 |
| **高校科研与学术写作** | 顶刊论文主控稿（IEEE / Nature 等）、学位论文、Rebuttal、**多 AI 双签审稿** | 论文白纸阅读模式 + 离线 KaTeX 缓存 + `🔬 形式化验证`（`SymPy` / `Z3` / `Lean 4`）告别 AI 口算幻觉，定稿前一键导出无批注纯净稿 |
| **个人知识管理与内容创作** | 技术博客、教程长文、协作笔记 | 批注与验算证据直接留在纯文本 `.md` 中（Source-as-Truth），不绑定任何私有数据库或单一 AI 厂商，永不锁死 |

---

## 核心特性

* **⚡ 双击段落即批注（`Ctrl+Z` 原生可撤回）**：在右侧预览双击任意段落（或悬停点 `✎ 批注`），原地弹出批注框，`Ctrl+Enter` 原子级精准写回左侧 `.md` 对应段落正下方。
* **🔬 形式化验证卡片与工具徽章（`Alt+5`）**：含公式段落悬停自动浮现 **`🔬 验算`** 按钮（或直接双击公式块），支持 **`SymPy+NumPy` / `SymPy` / `Z3` / `Lean 4` / `Auto`** 工具徽章与 **`⏳ 待验` / `✅ 已通过` / `❌ 存疑（反例）`** 状态标识。
* **📋 顶栏三合一 AI 协作 Prompt 菜单**（支持窄分屏自动视口防裁切）：
  1. **📋 双签批注处理 Prompt**：自动汇总全文未处理批注及待验公式（附章节、段落锚点 `<!-- [S2.3-P2] -->`、行号与原文/公式摘录）；
  2. **🔬 公式形式化验算 Prompt**：内建严格防作弊纪律（严禁口算、必须调终端实测、Lean 4 强制零 `sorry`/自定义 `axiom`、防形式化失真），实测完毕自动按协议回写绿标或红标反例；
  3. **🟣 AI 审稿人通读 Prompt**：一键召唤 Claude Code / Antigravity / Cursor / Codex 扮演顶刊审稿人 / 资深架构师通读全文，直接在薄弱段落下方写入紫色审稿卡片。
* **🔍 预览区矢量自由缩放（`− 100% +` & `Ctrl + 鼠标滚轮`）**：预览顶栏右上角一键点击 `−` / `+`（或点击百分比重置 `100%`），同时支持 **`Ctrl + 鼠标滚轮`**（macOS 触控板双指捏合）与 **`Ctrl + +/-/0`**，正文与 KaTeX 公式矢量同步重排无模糊（`70%`–`180%`），自动持久化到 `markreview.fontSize`。
* **🌐 7 国语言原生支持 + 清爽 1 行右键子菜单**：默认跟随 VS Code 语言（`markreview.locale: "auto"`），支持 **简体中文 / 繁體中文 / English / 日本語 / Deutsch / Français / 한국어**，顶栏内置紧凑语言切换器，同一文档内跨语言批注卡片 100% 双向兼容，编辑器右键菜单收敛为 1 行 **`MarkReview ▸`** 子菜单不杂乱。
* **🚀 60fps 块级增量渲染 + 离线 Callout/脚注 + KaTeX 缓存**：单段编辑仅局部重绘变动 DOM（`< 8ms`），原生离线支持 GitHub 风格 5 类提示框（7 语言自动本地化）与跨批注段 KaTeX 脚注平滑跳转；写批注与复制 AI Prompt 前自动保存 `.md` 消除外部 Agent 冲突（保留 `Ctrl+Z` 撤回），内置全部 KaTeX CSS 与 20 份 `.woff2` 字体（约 510 KB），兼容 VS Code `>= 1.70.0`。
* **🌐 Remote-SSH 原生友好**：`extensionKind: ["ui", "workspace"]`，装在本地一次即可无缝服务所有远程开发机 / GPU 服务器上的 `.md` 文件。
* **🧹 一键导出纯净稿 + 3 种源码语法 + 双主题切换**：一键剥离全部批注与验算卡片生成 `*_clean.md`；支持 **彩色 `span`（MPE / GitHub 兼容）**、**纯 Markdown 引用**、**CriticMarkup `{>><<}`** 三种写入语法，以及 **☀️ 论文白纸 / 🌙 跟随深色** 自由切换。

---

## 界面实景预览

| 🔬 AI 实测回写 `SymPy+Z3 · ✅ 已通过` 卡片 | 📋 顶栏三合一 AI Prompt 下拉菜单（窄屏防裁切） |
| :---: | :---: |
| <img src="./media/screenshots/01-formal-verify-passed.png" alt="Formal Verify Passed" width="100%" /> | <img src="./media/screenshots/02-ai-prompt-menu.png" alt="AI Prompt Menu" width="100%" /> |
| **🔍 顶栏 `− 135% +` 与 `Ctrl+滚轮` 矢量缩放 HUD** | **💻 终端 AI Agent（SymPy + Z3）实测验算闭环** |
| <img src="./media/screenshots/04-zoom-and-bilingual.png" alt="预览缩放与双语切换" width="100%" /> | <img src="./media/screenshots/03-terminal-verify-loop.png" alt="Terminal Formal Verification Loop" width="100%" /> |

---

## 5 档语义标签与源码格式（Source-as-Truth）

| 快捷键 | 彩色标签（中 / 英） | 适用语义 | 计入「待处理」 |
| :---: | :--- | :--- | :---: |
| `Alt + 1` | 🔵 **作者批注** / **Author Note** | 疑问、思路备忘、方案权衡（要求 AI 先分析利弊再建议） | 是 |
| `Alt + 2` | 🔴 **必须修改** / **Must Fix** | 明确硬性修改指令（修正逻辑、接口变更、删 AI 腔） | 是 |
| `Alt + 3` | 🟣 **审稿人视角** / **Reviewer Critique** | 顶刊审稿人 / 架构师挑刺查漏（支持手动或 AI 通读直写） | 是 |
| `Alt + 4` | 🟢 **已双签确认** / **Co-Signed** | 人机协同或多方评审审定通过归档 | 否 |
| `Alt + 5` | 🔬 **形式化验证** / **Formal Verify** | 公式推导与数值算例实测卡片（带工具徽章与 `⏳ 待验` / `✅ 已通过` / `❌ 存疑` 状态） | `待验` / `存疑` 计入；`已通过` 不计入 |

**默认 MPE 兼容 `span` 写入示例**（中英文格式在解析层双向互通）：

```html
<!-- 作者悬停公式点「🔬 验算」写入 -->
<span class="mr-ann mr-verify mr-verify-pending" data-mr="verify" data-mr-tool="Z3" data-mr-status="pending" style="color: #0f766e; font-weight: bold;">[形式化验证｜Z3｜待验：证明 ∀t_i>0 有 W̄ ≥ t̄/2 并复核算例表]</span>

<!-- 终端 AI 跑完 SymPy + Z3 实测后直接回写 -->
<span class="mr-ann mr-verify mr-verify-verified" data-mr="verify" data-mr-tool="SymPy+Z3" data-mr-status="verified" style="color: #15803d; font-weight: bold;">[形式化验证｜SymPy+Z3｜已通过：Z3 证明 ∀t_i>0 恒有 $\bar{W} \ge \bar{t}/2$；SymPy 复核算例表误差为 0]</span>
```

---

## 配套通用 Agent Skill：`markreview-verify`

本仓库内置一套跨平台通用的公式形式化验算 Skill，直接适配 **Claude Code / Antigravity / Cursor / Codex**：

* Skill 主文档：[`skills/markreview-verify/SKILL.md`](./skills/markreview-verify/SKILL.md)
* Lean 4 零 `sorry` / 零自定义 `axiom` 静态审计脚本：[`skills/markreview-verify/scripts/check_lean_proof.py`](./skills/markreview-verify/scripts/check_lean_proof.py)

将 `skills/markreview-verify/` 复制到你所用 AI Agent 的 Skills 目录后，AI 处理 MarkReview 文档的公式验证任务时将自动遵循分层工具策略（`SymPy+NumPy` → `Z3` → `Lean 4`）与防“形式化失真”双 AI 审计流程。

---

## 快速安装与使用

### 方式 1：扩展商店一键安装（推荐）

* **VS Code**（[VS Code Marketplace 主页](https://marketplace.visualstudio.com/items?itemName=xd11012202.markreview-ai)）：在扩展栏（`Ctrl+Shift+X`）搜索 **`MarkReview - Visual & Formal Math`**（作者 **`Xiangliang Xu`** / 标识 **`xd11012202.markreview-ai`**），或终端一键安装：
  ```bash
  code --install-extension xd11012202.markreview-ai
  ```
* **Cursor / Antigravity / Windsurf / VSCodium**（[Open VSX Registry 主页](https://open-vsx.org/extension/xd11012202/markreview-ai)）：直接在扩展栏搜索 **`MarkReview - Visual & Formal Math`**（或 **`xd11012202.markreview-ai`**）即可一键安装！
* 安装后打开任意 `.md` 文件，按 **`Ctrl + Alt + R`**（macOS `Cmd + Alt + R`）或点击编辑器右上角 **MarkReview** 图标即可开启右侧审阅预览。

### 方式 2：安装 `.vsix` 离线包（支持断网/内网研究所）

1. 从本仓库 [Releases](https://github.com/JackWilson-AI/MarkReview/releases) 下载最新版 `markreview-ai-0.2.7.vsix`（约 510 KB）；
2. 在 VS Code 扩展面板点右上角 **`...` → 「从 VSIX 安装...」** 选中文件，或在终端运行 `code --install-extension markreview-ai-0.2.7.vsix`。

### 方式 3：从源码本地构建

```bash
git clone https://github.com/JackWilson-AI/MarkReview.git
cd MarkReview
npm install
npm run typecheck  # TypeScript 严格类型检查
npm run build      # esbuild 打包扩展、Webview 与离线 KaTeX 资源
npm test           # 运行 node:test 自动化单元测试
npm run package    # 打包生成 .vsix 离线安装包
```

---

## 姐妹项目：PDFReview

如果你需要对 **编译后的 PDF**（LaTeX/Typst 论文终稿、审稿回复信、学位论文、项目申报书或文献阅读）使用同样的可视化批注 + AI 闭环修订体验：

欢迎使用同系列姐妹插件 [**PDFReview**](https://github.com/JackWilson-AI/PDFReview)（`xd11012202.pdfreview-ai`）——在 VS Code / Cursor / Antigravity 中提供 Word 式无锁划词审阅、气泡原地卡片、可拖拽图片/表格框选与 PNG 裁图、内置离线 MathLive 所见即所得公式编辑器、**点击 PDF 秒级精准导航 LaTeX 源码（SyncTeX 分屏联动）**、`.review.md` 与 AI 双向 `[x]` 同步，以及支持本地 Ollama 隐私模式的流式划词翻译：

* [GitHub 仓库](https://github.com/JackWilson-AI/PDFReview) · [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=xd11012202.pdfreview-ai) · [Open VSX Registry](https://open-vsx.org/extension/xd11012202/pdfreview-ai)

---

## 欢迎共创与贡献者

**MarkReview** 长期欢迎有实质性贡献的开源共创者！无论是打磨形式化公式验算（`SymPy` / `Z3` / `Lean 4`）与通用 Agent Skill、扩展 Markdown 渲染特性、优化多 AI 协作 Prompt、新增界面语言，还是修复 Bug 与完善测试：

- 请先查看 **[贡献与共创指南（CONTRIBUTING.md）](./CONTRIBUTING.md)**（`npm install` → `npm run typecheck && npm run build && npm test`）。
- 欢迎认领带有 [`good first issue`](https://github.com/JackWilson-AI/MarkReview/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) / [`help wanted`](https://github.com/JackWilson-AI/MarkReview/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) 标签的任务，或在 **[Discussions 讨论区](https://github.com/JackWilson-AI/MarkReview/discussions)** 发起功能共创与讨论。
- 每一份合入 `main` 分支的 Pull Request 都会**自动计入 GitHub 官方「贡献者」列表**与下方贡献者墙：
- **核心共创成员**：[@JackWilson-AI](https://github.com/JackWilson-AI)、[@zhenxing-Zhang](https://github.com/zhenxing-Zhang)、[@Echo-Beauty](https://github.com/Echo-Beauty)

<a href="https://github.com/JackWilson-AI/MarkReview/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=JackWilson-AI/MarkReview" alt="MarkReview 贡献者" />
</a>

---

## 开源精神、安全保密与版权声明

* **100% 纯本地零外传**：本插件不包含任何云端接口调用、外部 CDN 资源加载或行为遥测，所有解析、公式渲染与文件编辑均在本地完成，适合企业内网与科研院所离线办公环境使用（向外部大模型发送剪贴板 Prompt 时，请自觉遵守本单位数据脱敏与保密规定）。
* **开源协议与尊重原创**：本项目基于 **[MIT License](./LICENSE)** 开源发布。欢迎提交 Issue / PR 共同打磨；二次开发、团队定制或再分发时请完整保留原作者版权与署名声明，尊重原创劳动成果。

如果 **MarkReview** 帮到了你的科研论文、技术 RFC 或 AI 协同写作，欢迎点一颗免费的 **⭐ Star** 支持我们持续迭代！
