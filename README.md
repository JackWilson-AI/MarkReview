# MarkReview

**面向学术写作与多 AI 双签协作的 VS Code 可视化 Markdown 批注审阅扩展**

> **双击右侧渲染段落 → 原位弹出彩色批注框 → `Ctrl+Enter` 自动写回左侧 `.md` 源码 → Claude Code / Antigravity / Codex 零耦合直读。**

[简体中文](./README.md) · [English](./README.en.md)

---

## 为什么做 MarkReview？

当我们在 VS Code 里使用 **多 AI 协作写论文 / 写技术文档**（例如 **人类总主编 + Claude Code + Antigravity 双签审稿**）时，经常遇到三个痛点：
1. 在右侧预览读得正顺手，发现一段话有 AI 腔或公式疑问，必须切回左侧密密麻麻的原始 Markdown 找行号、手动敲 `<span style="color:...">`；
2. 很多评论插件把批注藏在私有 `.json` 里，换一个 AI 工具就读不到；
3. 论文里满屏 LaTeX 公式（`$R_s$`、`$\varepsilon$`、`$$...$$`），一旦用 CriticMarkup `{>>...<<}` 或笨重预览器，要么公式炸裂，要么在 Remote-SSH 远程服务器上卡顿闪屏。

**MarkReview** 用极简方式把这三件事一次解决：
* **批注即源码（Source-as-Truth）**：所有批注直接写回 `.md` 原文件对应段落正下方，Git 可追踪，**Claude Code、Antigravity、Codex、Cursor 任意 AI 打开就能直接读懂**；
* **60fps 块级增量渲染 + 离线 KaTeX 缓存**：纯本地 UI 层运行（`extensionKind: ["ui", "workspace"]`），内置离线 KaTeX 字体（无 CDN 依赖），修改一段只局部刷新 1 个 DOM 块（`< 5ms`），**Remote-SSH 连实验室 GPU 服务器照样丝滑不闪屏**；
* **与 Markdown Preview Enhanced 零冲突共存**：默认兼容 MPE 彩色 `<span>` 批注格式，也支持一键切换纯 Markdown 引用块与 CriticMarkup。

---

## 核心功能

| 功能 | 说明 |
| :--- | :--- |
| **双击段落即批注** | 在右侧预览双击任意段落（或悬停点 `✎ 批注`），原地弹出批注框，`Ctrl+Enter` 写入左侧对应段落正下方，支持 VS Code 原生 `Ctrl+Z` 撤回 |
| **4 档语义彩色标签** | 🔵 `[作者批注]`（疑问/提醒，不强改） · 🔴 `[必须修改]`（硬性指令） · 🟣 `[审稿人视角]`（挑刺/补证据） · 🟢 `[已双签确认]`（审定通过），支持 `Alt+1~4` 快捷键切换 |
| **原地编辑 / 解决 / 删除** | 双击已有彩色批注直接修改或切标签，点「已确认」一键切换为绿色定稿态 |
| **段落锚点原生识别** | 自动识别 `<!-- [S2.3-P2] -->` 等段落锚点，显示在段落旁并自动带入 AI 审稿 Prompt |
| **一键复制「双签 Prompt」** | 自动汇总全文未处理批注（按必须修改 / 作者批注 / 审稿人视角分类 + 章节 + 锚点 + 行号 + 原文摘录），一键粘贴给 Claude Code / Antigravity |
| **一键导出纯净稿** | 彻底剥离所有彩色批注，保留全部公式与锚点，生成 `*_clean.md`，防止批注标签漏进 IEEE LaTeX |
| **3 种源码格式可选** | 默认彩色 `span`（兼容 MPE/GitHub）｜纯 Markdown 引用块 `> **[作者批注]**：`｜CriticMarkup `{>>...<<}` |
| **论文白纸 / 深色切换** | 顶栏一键切换 ☀️ 论文白纸模式（深色 IDE 里也能舒服读长论文）与 🌙 跟随 VS Code 主题 |

---

## 快速安装与使用

### 1. 直接安装 `.vsix`（推荐实验室同学测试）
在 VS Code 中按 `Ctrl+Shift+P` → 运行 **`Extensions: Install from VSIX...`** → 选择 `markreview-0.1.0.vsix`（或在终端执行 `code --install-extension markreview-0.1.0.vsix`）。

### 2. 打开审阅预览
打开任意 `.md` 文件后，点击编辑器右上角的 **MarkReview 图标**（或按快捷键 **`Ctrl + Alt + R`** / macOS `Cmd + Alt + R`）。

### 3. 日常审稿流
1. 在右侧 **MarkReview** 舒适阅读排版与公式；
2. 看到要批注的段落 → **双击该段落** → 用 `Alt+1~4` 选标签 → 敲完按 **`Ctrl+Enter`**；
3. 通读整节后 → 点顶栏 **「📋 双签 Prompt」** → 粘贴发给 Claude Code 或 Antigravity 逐条修改；
4. 定稿转 LaTeX 前 → 点顶栏 **「🧹 导出纯净稿」** 一键剥离全部批注。

---

## 本地开发与构建

```bash
npm install
npm run build      # esbuild 打包扩展、Webview 与离线 KaTeX 资源
npm test           # 运行 node:test 自动化单测
npm run package    # 打包生成 .vsix 安装包
```

## License

[MIT](./LICENSE)
