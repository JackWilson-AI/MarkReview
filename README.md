# MarkReview

**面向全行业 Markdown 写作、多 AI 协同审阅与公式形式化验证的 VS Code 可视化扩展**

> **双击右侧渲染段落 → 原位弹出彩色批注/验算框 → `Ctrl+Enter` 精准写回左侧 `.md` 源码 → Claude Code / Antigravity / Cursor / Codex 调终端实测并回写验证证据。**

[简体中文](./README.md) · [English](./README.en.md)

---

## 适用人群与典型场景

凡是高频使用 Markdown 写作、评审文档或进行人机协同开发的团队与个人，皆可开箱即用：

* **互联网大厂研发 / 算法团队**：技术方案 RFC、系统架构 Design Doc、PRD 需求评审、AI Agent 执行计划（`plan.md` / `spec.md`）的可视化评审与 AI 闭环修订；
* **科研院所 / 工程机构**：技术论证报告、算法设计书与内网离线评审文档——**100% 纯本地离线运行、零云端上传、零外部 CDN、零遥测**，满足内网安全与保密合规要求；
* **高校科研与学术写作**：顶刊论文主控稿（IEEE / Nature 等）、学位论文、Rebuttal、**多 AI 双签审稿**与**公式形式化验算（SymPy / Z3 / Lean 4）**，内置离线 KaTeX 数学公式高速缓存；
* **个人知识管理与内容创作**：技术博客、长文教程与协作笔记，批注与验算证据直接留存在纯文本源码中，Git 可追溯、永不锁死在私有数据库里。

---

## 核心特性（v0.2.0）

| 特性 | 说明 |
| :--- | :--- |
| **双击段落即批注** | 在右侧预览双击任意段落（或悬停点击 `✎ 批注`），原地弹出批注框，`Ctrl+Enter` 原子级写回左侧对应段落正下方，原生支持 `Ctrl+Z` 撤回 |
| **🔬 形式化验证卡片与工具徽章（New）** | 含公式段落悬停一键点 **`🔬 验算`**（或双击公式块），支持 **`SymPy+NumPy` / `SymPy` / `Z3` / `Lean 4` / `Auto`** 工具徽章与 **`⏳ 待验` / `✅ 已通过` / `❌ 存疑`** 状态可视化卡片，让 AI 调本地工具实测并将结论/反例直接写回公式下方 |
| **📋 AI 协作 Prompt 三合一（New）** | 顶栏一键选择：**① 双签批注处理 Prompt**（含待验公式） · **② 公式形式化验算 Prompt**（防口算、禁 Lean `sorry`、防形式化失真） · **③ AI 审稿人通读 Prompt**（让 AI 扮演顶刊审稿人直接写入紫色批注卡片） |
| **60fps 增量渲染 + 离线 KaTeX** | 仅局部刷新变动的单个 DOM 块（`< 8ms`），内置离线 KaTeX 字体与公式缓存，长文档滚动与公式渲染丝滑不闪屏 |
| **纯本地 UI 架构（Remote-SSH 友好）** | `extensionKind: ["ui", "workspace"]`，装在本地一次即可无缝服务所有 Remote-SSH 远程开发机/服务器 |
| **5 档语义彩色标签 (`Alt+1~5`)** | 🔵 `[作者批注]` · 🔴 `[必须修改]` · 🟣 `[审稿人视角]` · 🟢 `[已双签确认]` · 🔬 `[形式化验证]` |
| **一键导出纯净稿** | 彻底剥离所有彩色批注与验证卡片，保留正文、公式与锚点，生成 `*_clean.md`，交付报告或转 LaTeX 绝不漏标签 |
| **3 种源码语法一键切换** | 彩色 `span`（兼容 Markdown Preview Enhanced / GitHub）｜纯 Markdown 引用 `> **[标签]**：`｜CriticMarkup `{>>...<<}` |
| **论文白纸 / 跟随深色切换** | 顶栏一键切换 ☀️ 白纸阅读模式与 🌙 跟随 VS Code 主题，与现有预览插件零冲突共存 |

---

## 配套通用 Agent Skill：`markreview-verify`

本仓库附带面向 **Claude Code / Antigravity / Cursor / Codex** 的通用公式验算 Skill 模板：

* Skill 说明文档：[`skills/markreview-verify/SKILL.md`](./skills/markreview-verify/SKILL.md)
* Lean 4 防 `sorry` / 防自定义 `axiom` 静态审计脚本：[`skills/markreview-verify/scripts/check_lean_proof.py`](./skills/markreview-verify/scripts/check_lean_proof.py)

将 `skills/markreview-verify` 放入你所用 AI Agent 的 Skills 目录后，AI 在处理 MarkReview 文档的 `🔬 形式化验证` 卡片时会自动执行分层实测（`SymPy+NumPy` → `Z3` → `Lean 4`）并严格按协议回写工具徽章与实测结论。

---

## 快速安装与使用

### 1. 安装 `.vsix`（10 秒完成，支持离线内网）
在 VS Code 扩展面板点右上角 **`...` → 「从 VSIX 安装...」** 选择 `markreview-0.2.0.vsix`，或在终端运行：
```bash
code --install-extension markreview-0.2.0.vsix
```

### 2. 打开审阅预览
打开任意 `.md` 文件后，按快捷键 **`Ctrl + Alt + R`**（macOS `Cmd + Alt + R`）或点击编辑器右上角 **MarkReview** 图标即可在右侧开启审阅面板。

---

## 开源精神、安全保密与版权声明

* **纯本地零外传**：本插件不包含任何云端接口调用与行为遥测，所有解析、公式渲染与文件编辑均在本地执行，适合企业内网与科研院所离线环境使用（向外部 AI 模型发送剪贴板 Prompt 时，请自觉遵守本单位数据脱敏与保密规定）。
* **开源协议与尊重原创**：本项目采用 **[MIT License](./LICENSE)** 开源发布。欢迎提交 Issue / PR 共同打磨；二次开发、团队定制或再分发时请保留原作者署名与版权声明，尊重原创劳动成果。

---

## 本地开发与构建

```bash
npm install
npm run typecheck  # TypeScript 严格类型检查
npm run build      # esbuild 打包扩展、Webview 与离线 KaTeX 资源
npm test           # 运行 node:test 自动化单元测试
npm run package    # 打包生成 .vsix 离线安装包
```
