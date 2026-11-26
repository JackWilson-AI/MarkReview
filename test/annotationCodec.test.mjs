import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAiHandoffPrompt,
  buildInsertionSnippet,
  extractAnnotations,
  formatAnnotation,
  stripAllAnnotations,
} from "../dist/core/annotationCodec.mjs";

const SAMPLE_IEEE_MD = `## Section II: 系统模型与问题建模

<!-- [S2.3-P2] -->
问题 (3) 虽然可以靠集中式调度解决——例如 IEEE 802.15.4e 与 WirelessHART——但信令开销高。因此本文引入 **下行协同信令速率 $R_s$** 与 **泄露比例 $\\varepsilon$**，信道集合 $c_{g,i}(k) \\in \\{1,\\dots,q\\}$。

<span style="color: #1a73e8; font-weight: bold;">[作者批注：在上面这一段中，采用了——的形式，IEEE 期刊中是否专业？请评估并减少 AI 腔。]</span>

<!-- [S2.3-P3] -->
本文提出星座混沌系统（CCS）分层跳频方案。

<span class="mr-ann mr-fix" data-mr="fix" style="color: #d93025; font-weight: bold;">[必须修改：此处需补充与 TSCH 的量化对比表格]</span>

> **[审稿人视角]**：请证明当节点数 $N>50$ 时 $R_s$ 依然满足上界约束。

{>>已双签确认：双 AI 与人类作者已完成推导核验<<}

\`\`\`markdown
<span style="color: #1a73e8;">[作者批注：代码块里的示例不应该被解析]</span>
{>>代码块里的批注不应该被解析<<}
\`\`\`

$$
R_s = \\frac{1}{T} \\sum_{i=1}^{N} b_i \\quad \\{1,\\dots,q\\}
$$
`;

test("extractAnnotations recognizes legacy spans, new spans, blockquotes, and criticmarkup while ignoring code/math blocks", () => {
  const anns = extractAnnotations(SAMPLE_IEEE_MD);
  assert.equal(anns.length, 4);

  // 1. Legacy user span
  assert.equal(anns[0].tag, "note");
  assert.equal(anns[0].label, "作者批注");
  assert.equal(anns[0].syntax, "span");
  assert.equal(anns[0].resolved, false);
  assert.equal(anns[0].anchor, "[S2.3-P2]");
  assert.equal(anns[0].heading, "Section II: 系统模型与问题建模");
  assert.match(anns[0].targetExcerpt ?? "", /集中式调度/);

  // 2. New MarkReview fix span
  assert.equal(anns[1].tag, "fix");
  assert.equal(anns[1].anchor, "[S2.3-P3]");
  assert.equal(anns[1].resolved, false);

  // 3. Blockquote reviewer critique
  assert.equal(anns[2].tag, "reviewer");
  assert.equal(anns[2].syntax, "blockquote");
  assert.match(anns[2].text, /\$N>50\$/);

  // 4. CriticMarkup approved
  assert.equal(anns[3].tag, "approved");
  assert.equal(anns[3].syntax, "criticmarkup");
  assert.equal(anns[3].resolved, true);
});

test("formatAnnotation round-trips all 4 tags across all 3 syntaxes", () => {
  const tags = ["note", "fix", "reviewer", "approved"];
  const syntaxes = ["span", "blockquote", "criticmarkup"];
  for (const tag of tags) {
    for (const syntax of syntaxes) {
      const sampleText = syntax === "criticmarkup" ? "检查公式 $R_s$ 与表格" : "第一行检查 $R_s$\n第二行补充引用";
      const formatted = formatAnnotation(tag, sampleText, syntax);
      const parsed = extractAnnotations(`段落正文。\n\n${formatted}\n`);
      assert.equal(parsed.length, 1, `Failed for ${tag}/${syntax}: ${formatted}`);
      assert.equal(parsed[0].tag, tag);
      assert.equal(parsed[0].syntax, syntax);
      assert.equal(parsed[0].text, sampleText);
    }
  }
});

test("stripAllAnnotations removes all annotations while keeping LaTeX, anchors, and code examples intact", () => {
  const clean = stripAllAnnotations(SAMPLE_IEEE_MD);
  assert.doesNotMatch(clean, /作者批注：在上面这一段中/);
  assert.doesNotMatch(clean, /必须修改：此处需补充/);
  assert.doesNotMatch(clean, /审稿人视角/);
  assert.doesNotMatch(clean, /已双签确认/);
  // Must preserve anchors, LaTeX math, and fenced code block
  assert.match(clean, /<!-- \[S2\.3-P2\] -->/);
  assert.match(clean, /<!-- \[S2\.3-P3\] -->/);
  assert.match(clean, /\$\\varepsilon\$/);
  assert.match(clean, /代码块里的示例不应该被解析/);
  assert.doesNotMatch(clean, /\n{3,}/);
});

test("buildAiHandoffPrompt groups unresolved annotations with anchors and excludes approved by default", () => {
  const { prompt, count } = buildAiHandoffPrompt(SAMPLE_IEEE_MD, "manuscript_zh.md");
  assert.equal(count, 3);
  assert.match(prompt, /manuscript_zh\.md/);
  assert.match(prompt, /🔴 必须修改/);
  assert.match(prompt, /🔵 作者批注/);
  assert.match(prompt, /🟣 审稿人视角/);
  assert.match(prompt, /\[S2\.3-P2\]/);
  assert.match(prompt, /\[S2\.3-P3\]/);
  assert.doesNotMatch(prompt, /🟢 已双签确认/);
});

test("buildInsertionSnippet guarantees clean single blank-line separation", () => {
  const lines = ["Paragraph one.", "", "Paragraph two."];
  const ann = formatAnnotation("note", "测试批注", "span");
  const ins = buildInsertionSnippet(lines, 1, ann);
  assert.equal(ins.line, 0);
  assert.equal(ins.col, "Paragraph one.".length);
  assert.ok(ins.text.startsWith("\n\n"));
  assert.ok(!ins.text.endsWith("\n"), "next line is already blank so no extra trailing newline");
});
