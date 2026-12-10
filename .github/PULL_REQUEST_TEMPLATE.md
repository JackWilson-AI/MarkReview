## Summary / 改动说明

<!-- Briefly describe what this PR does and why. / 简要说明本 PR 解决了什么问题或新增了什么功能。 -->

- Related Issue / 关联 Issue: Closes #

## Type of Change / 改动类型

- [ ] Bug fix / Bug 修复
- [ ] New feature / 新功能
- [ ] Formal verification (`SymPy` / `Z3` / `Lean 4`) or Agent Skill improvement / 形式化验算或 Skill 优化
- [ ] Preview rendering / KaTeX / UI polish / 渲染或界面优化
- [ ] i18n / Localization / 多语言本地化
- [ ] Documentation / Tests / 文档或测试

## Screenshots or Recording / 效果截图（涉及界面改动请附）

<!-- Paste before/after screenshots or a short GIF if UI behavior changed. -->

## Checklist / 提交前自检

- [ ] `npm run typecheck && npm run build && npm test` passes locally / 本地类型检查、构建与单测全部通过
- [ ] Remains **100% local & offline** (zero external CDN requests, zero telemetry, zero cloud calls) / 保持 100% 纯本地离线，无外部 CDN 与遥测
- [ ] Annotations stay **Source-as-Truth** and cleanly strippable via Clean Export / 批注符合源码即真相且可一键剥离
- [ ] Added or updated unit tests in `test/` for core codec / prompt / rendering changes / 已补充对应单元测试
