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
