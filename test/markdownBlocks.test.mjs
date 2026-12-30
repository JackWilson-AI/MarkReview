import assert from "node:assert/strict";
import test from "node:test";
import {
  clearKatexCache,
  getKatexCacheSize,
  renderDocumentToBlocks,
} from "../dist/core/markdownBlocks.mjs";

test("renderDocumentToBlocks attaches paragraph anchors, renders KaTeX math, and separates annotation cards", () => {
  clearKatexCache();
  const md = [
    "## Section II: 系统模型",
    "",
    "<!-- [S2.3-P2] -->",
    "频段划分为 $q = 80$ 个信道，记 $c_{g,i}(k) \\in \\{1,\\dots,q\\}$，泄露比例 $\\varepsilon$。",
    "",
    '<span style="color: #1a73e8; font-weight: bold;">[作者批注：检查 $q=80$ 的依据]</span>',
    "",
    "$$",
    "R_s = \\frac{1}{T} \\sum_{i=1}^{N} b_i",
    "$$",
  ].join("\n");

  const res = renderDocumentToBlocks(md);
  assert.equal(res.annotations.length, 1);

  const paraBlock = res.blocks.find((b) => b.kind === "content" && b.anchor === "[S2.3-P2]");
  assert.ok(paraBlock, "Expected paragraph block with attached [S2.3-P2] anchor");
  assert.equal(paraBlock.lineStart, 3);
  assert.equal(paraBlock.lineEnd, 4);
  assert.match(paraBlock.html, /katex/, "Inline math must render via KaTeX");

  const annBlock = res.blocks.find((b) => b.kind === "annotation");
  assert.ok(annBlock, "Expected annotation card block");
  assert.equal(annBlock.lineStart, 5);
  assert.equal(annBlock.lineEnd, 6);
  assert.match(annBlock.html, /katex/, "Inline math inside annotation must also render via KaTeX");

  const mathBlock = res.blocks.find((b) => b.html.includes("mr-math-block"));
  assert.ok(mathBlock, "Expected display math block");
  assert.equal(mathBlock.hasMath, true, "Display math block should flag hasMath");
  assert.equal(paraBlock.hasMath, true, "Inline math paragraph should flag hasMath");
});

test("renderDocumentToBlocks renders formal verify cards with tool and status badges", () => {
  const md = [
    "$$",
    "\\bar{W} = \\frac{\\sum t_i^2}{2 \\sum t_i}",
    "$$",
    "",
    '<span class="mr-ann mr-verify mr-verify-verified" data-mr="verify" data-mr-tool="SymPy+Z3" data-mr-status="verified" style="color: #15803d; font-weight: bold;">[形式化验证｜SymPy+Z3｜已通过：Z3 证明 ∀t_i>0 有 $\\bar{W} \\ge \\bar{t}/2$]</span>',
    "",
    '<span class="mr-ann mr-verify mr-verify-failed" data-mr="verify" data-mr-tool="Lean 4" data-mr-status="failed" style="color: #d93025; font-weight: bold;">[形式化验证｜Lean 4｜存疑：反例 t=[1,3]]</span>',
  ].join("\n");

  const res = renderDocumentToBlocks(md);
  const annBlocks = res.blocks.filter((b) => b.kind === "annotation");
  assert.equal(annBlocks.length, 2);

  assert.match(annBlocks[0].html, /mr-tag-verify/);
  assert.match(annBlocks[0].html, /mr-verify-verified/);
  assert.match(annBlocks[0].html, /SymPy\+Z3/);
  assert.match(annBlocks[0].html, /✅ 已通过/);
  assert.match(annBlocks[0].html, /重验/);
  assert.match(annBlocks[0].html, /katex/);

  assert.match(annBlocks[1].html, /mr-verify-failed/);
  assert.match(annBlocks[1].html, /Lean 4/);
  assert.match(annBlocks[1].html, /❌ 存疑/);
  assert.match(annBlocks[1].html, /已通过/);

  // Same Chinese-authored document rendered in English locale should localize labels, status badges & buttons
  const resEn = renderDocumentToBlocks(md, "en");
  const annEn = resEn.blocks.filter((b) => b.kind === "annotation");
  assert.match(annEn[0].html, /Formal Verify/);
  assert.match(annEn[0].html, /✅ Verified/);
  assert.match(annEn[0].html, /Re-verify/);
  assert.match(annEn[0].html, /Edit/);
  assert.match(annEn[1].html, /❌ Failed/);
  assert.match(annEn[1].html, /Verified/);

  // Same document rendered in Japanese & German locales should localize tags, status & actions
  const resJa = renderDocumentToBlocks(md, "ja");
  const annJa = resJa.blocks.filter((b) => b.kind === "annotation");
  assert.match(annJa[0].html, /形式検証/);
  assert.match(annJa[0].html, /✅ 検証済み/);
  assert.match(annJa[0].html, /再検証/);
  assert.match(annJa[0].html, /編集/);

  const resDe = renderDocumentToBlocks(md, "de");
  const annDe = resDe.blocks.filter((b) => b.kind === "annotation");
  assert.match(annDe[0].html, /Formale Prüfung/);
  assert.match(annDe[0].html, /✅ Verifiziert/);
  assert.match(annDe[0].html, /Bearbeiten/);
});

test("incremental block hashes stay identical for untouched blocks and KaTeX cache accelerates long manuscripts", () => {
  clearKatexCache();
  const paragraphs = [];
  for (let i = 0; i < 60; i++) {
    paragraphs.push(`<!-- [S1-P${i + 1}] -->\n第 ${i + 1} 段讨论信道 $c_{g,i}(k)$ 与速率 $R_s$ 及 $\\varepsilon$ 的关系。`);
  }
  const md1 = paragraphs.join("\n\n");
  const r1 = renderDocumentToBlocks(md1);
  const cacheAfterFirst = getKatexCacheSize();
  assert.equal(cacheAfterFirst, 3, "Only 3 unique formulas across 60 paragraphs should be compiled");

  // Edit only paragraph #30
  paragraphs[29] = `<!-- [S1-P30] -->\n第 30 段已修订：重新推导 $R_s$ 与 $\\varepsilon$ 的上界。`;
  const md2 = paragraphs.join("\n\n");
  const r2 = renderDocumentToBlocks(md2);

  assert.equal(r1.blocks.length, r2.blocks.length);
  let changed = 0;
  for (let i = 0; i < r1.blocks.length; i++) {
    if (r1.blocks[i].hash !== r2.blocks[i].hash) changed++;
  }
  assert.equal(changed, 1, "Only the 1 edited block should change its hash for zero-flicker patching");
  assert.ok(r2.renderMs < 150, `Expected fast cached re-render (<150ms), got ${r2.renderMs}ms`);
});

test("renderDocumentToBlocks renders all 5 GitHub-style callout blocks with inline math and preserves incremental hashes", () => {
  const md = [
    "> [!NOTE]",
    "> Useful signal with inline math $x^2 + y^2 = r^2$.",
    "",
    "> [!TIP]",
    "> Prefer small diffs.",
    "",
    "> [!IMPORTANT]",
    "> Verify boundary conditions.",
    "",
    "> [!WARNING]",
    "> Latency spikes under load.",
    "",
    "> [!CAUTION]",
    "> Destructive action cannot be undone.",
    "",
    "> Plain blockquote without callout marker.",
  ].join("\n");

  const r1 = renderDocumentToBlocks(md);
  assert.equal(r1.blocks.length, 6);

  const kinds = ["note", "tip", "important", "warning", "caution"];
  kinds.forEach((kind, idx) => {
    const block = r1.blocks[idx];
    assert.match(block.html, new RegExp(`mr-callout-${kind}`));
    assert.match(block.html, new RegExp(`data-callout="${kind}"`));
    assert.match(block.html, /mr-callout-title/);
  });

  assert.equal(r1.blocks[0].hasMath, true);
  assert.match(r1.blocks[0].html, /Useful signal/);
  assert.ok(!r1.blocks[0].html.includes("[!NOTE]"));
  assert.ok(!r1.blocks[5].html.includes("mr-callout"));

  // Editing only the [!WARNING] callout keeps every sibling callout hash identical
  const mdEdited = md.replace("Latency spikes under load.", "Latency spikes above 95% CPU.");
  const r2 = renderDocumentToBlocks(mdEdited);
  const changedCount = r1.blocks.filter((b, idx) => b.hash !== r2.blocks[idx].hash).length;
  assert.equal(changedCount, 1);
});

test("renderDocumentToBlocks resolves offline footnotes across annotation segments including KaTeX and ignores undefined refs", () => {
  const md = [
    "Theorem holds under bound[^bound] and assumption[^assump], ignoring literal slices x[^raw].",
    "",
    '<span style="color: #1a73e8; font-weight: bold;">[Note: check assumption 2]</span>',
    "",
    "See also repeated reference[^bound].",
    "",
    "[^bound]: Verified via $R_s \\le \\log_2(1 + \\mathrm{SNR})$.",
    "[^assump]: Assumes stationary noise across slots.",
  ].join("\n");

  const res = renderDocumentToBlocks(md);
  const firstPara = res.blocks[0];
  const repeatPara = res.blocks[2];
  const footnotesBlock = res.blocks[3];

  assert.match(firstPara.html, /id="mr-fnref-bound"[\s\S]*href="#mr-fn-bound"[\s\S]*\[1\]/);
  assert.match(firstPara.html, /id="mr-fnref-assump"[\s\S]*href="#mr-fn-assump"[\s\S]*\[2\]/);
  assert.ok(firstPara.html.includes("x[^raw]"), "Undefined footnote marker must stay literal text");

  assert.match(repeatPara.html, /id="mr-fnref-bound-2"[\s\S]*href="#mr-fn-bound"[\s\S]*\[1\]/);

  assert.match(footnotesBlock.html, /class="mr-footnotes"/);
  assert.match(footnotesBlock.html, /id="mr-fn-bound" value="1"/);
  assert.match(footnotesBlock.html, /id="mr-fn-assump" value="2"/);
  assert.match(footnotesBlock.html, /katex/);
  assert.equal(footnotesBlock.hasMath, true);
  assert.match(footnotesBlock.html, /href="#mr-fnref-bound"/);
  assert.match(footnotesBlock.html, /href="#mr-fnref-bound-2"/);
});

test("callout titles localize across all 7 locales and invalidate block hash on locale switch", () => {
  const md = [
    "> [!NOTE]",
    "> Localized body.",
    "",
    "> [!WARNING]",
    "> Watch the threshold.",
  ].join("\n");

  const expected = [
    ["zh-CN", "注意", "警告"],
    ["zh-TW", "注意", "警告"],
    ["en", "Note", "Warning"],
    ["ja", "注記", "警告"],
    ["de", "Hinweis", "Warnung"],
    ["fr", "Remarque", "Avertissement"],
    ["ko", "참고", "경고"],
  ];

  const hashes = new Set();
  for (const [locale, noteTitle, warnTitle] of expected) {
    const res = renderDocumentToBlocks(md, locale);
    assert.match(res.blocks[0].html, new RegExp(`<span>${noteTitle}</span>`));
    assert.match(res.blocks[1].html, new RegExp(`<span>${warnTitle}</span>`));
    hashes.add(res.blocks[0].hash);
  }
  // Distinct translated titles produce distinct block hashes for incremental patching
  assert.ok(hashes.size >= 5);
});

test("footnotes prevent CJK/punctuation slug collisions, preserve nested list/blockquote text, and omit dead backrefs", () => {
  const md = [
    "Mixed labels[^1中文], [^1英文], [^1], [^a.1], and [^a-1].",
    "",
    "- List ref[^1] and nested def:",
    "- [^inlist]: Visible list text, not swallowed",
    "",
    "> [!NOTE]",
    "> Callout ref[^1中文]",
    ">",
    "> [^inquote]: Visible blockquote text, not swallowed",
    "",
    "[^1中文]: Chinese label note",
    "[^1英文]: English label note",
    "[^1]: Numeric label note",
    "[^a.1]: Dotted label note",
    "[^a-1]: Dashed label note",
    "[^unused]: Defined but never referenced",
    "[^multi]: First line",
    "    Second line",
  ].join("\n");

  const res = renderDocumentToBlocks(md, "zh-CN");
  const allHtml = res.blocks.map((b) => b.html).join("\n");

  // Every footnote definition gets a unique DOM id (no collision between [^1中文], [^1英文], [^1], [^a.1], [^a-1])
  const liIds = [...allHtml.matchAll(/<li id="(mr-fn-[^"]+)"/g)].map((m) => m[1]);
  assert.equal(liIds.length, 7);
  assert.equal(new Set(liIds).size, 7, `Expected 7 unique footnote IDs, got: ${liIds.join(", ")}`);

  // Every inline href="#mr-fn-..." target must exist in the rendered footnote list
  const refTargets = [...allHtml.matchAll(/href="#(mr-fn-[^"]+)"/g)].map((m) => m[1]);
  assert.ok(refTargets.length >= 7);
  for (const target of refTargets) {
    assert.ok(liIds.includes(target), `Missing target ${target} in footnote list`);
  }

  // Definitions inside lists or blockquotes stay visible and are never swallowed
  assert.ok(allHtml.includes("Visible list text, not swallowed"));
  assert.ok(allHtml.includes("Visible blockquote text, not swallowed"));

  // Unreferenced footnotes do not render dead backref links
  const unusedLi = allHtml.match(/<li id="mr-fn-unused"[\s\S]*?<\/li>/);
  assert.ok(unusedLi, "Expected mr-fn-unused list item");
  assert.ok(!unusedLi[0].includes("mr-fn-backref"), "Unreferenced footnote must omit dead backref");

  // Multi-line footnote keeps single <br> between continuation lines
  const multiLi = allHtml.match(/<li id="mr-fn-multi"[\s\S]*?<\/li>/);
  assert.ok(multiLi && multiLi[0].includes("First line<br>Second line"));
});
