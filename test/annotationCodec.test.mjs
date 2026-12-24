import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildAiHandoffPrompt,
  buildAiReviewerPrompt,
  buildFormalVerifyPrompt,
  buildInsertionSnippet,
  extractAnnotations,
  formatAnnotation,
  stripAllAnnotations,
} from "../dist/core/annotationCodec.mjs";
import {
  getTagLabel,
  getUiStrings,
  getVerifyStatusLabel,
  resolveLocale,
  SUPPORTED_LOCALES,
} from "../dist/core/i18n.mjs";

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

test("formal verify cards round-trip across all 3 syntaxes, tools, and statuses", () => {
  const syntaxes = ["span", "blockquote", "criticmarkup"];
  const cases = [
    { tool: "SymPy+NumPy", status: "pending", resolved: false },
    { tool: "SymPy+Z3", status: "verified", resolved: true },
    { tool: "Lean 4", status: "failed", resolved: false },
  ];

  for (const syntax of syntaxes) {
    for (const c of cases) {
      const sampleText = "验证不等式 $\\bar{W} \\ge \\bar{t}/2$ 与算例结果";
      const formatted = formatAnnotation("verify", sampleText, syntax, {
        verifyTool: c.tool,
        verifyStatus: c.status,
      });
      const md = `$$\n\\bar{W} = \\frac{\\sum t_i^2}{2 \\sum t_i}\n$$\n\n${formatted}\n`;
      const parsed = extractAnnotations(md);
      assert.equal(parsed.length, 1, `Failed for ${syntax}/${c.tool}/${c.status}: ${formatted}`);
      assert.equal(parsed[0].tag, "verify");
      assert.equal(parsed[0].verifyTool, c.tool);
      assert.equal(parsed[0].verifyStatus, c.status);
      assert.equal(parsed[0].resolved, c.resolved);
      assert.equal(parsed[0].text, sampleText);
      assert.match(parsed[0].targetExcerpt ?? "", /\\bar\{W\}/, "Should capture display math formula as excerpt");
    }
  }
});

test("formal verify parser tolerates AI-authored variants and prefers updated visible status text", () => {
  const md = [
    "$$",
    "\\bar{W} = \\frac{\\sum t_i^2}{2 \\sum t_i}",
    "$$",
    "",
    // AI updated visible Chinese text to 已通过 & SymPy+Z3, even though data-mr-status was left as pending
    '<span class="mr-ann mr-verify" data-mr="verify" data-mr-tool="SymPy" data-mr-status="pending" style="color: #0f766e; font-weight: bold;">[形式化验证｜SymPy+Z3｜已通过：Z3 证明 ∀t_i>0 恒成立]</span>',
    "",
    // AI hand-wrote parenthesized variant without data attributes
    '<span style="color: #0f766e; font-weight: bold;">[公式存疑(Z3)：反例 t=[1,3] 时不等式不成立]</span>',
    "",
    // Pure blockquote with Lean 4
    "> **[形式化验证｜Lean 4｜已通过]**：`lake build` 零 sorry 通过",
  ].join("\n");

  const parsed = extractAnnotations(md);
  assert.equal(parsed.length, 3);

  assert.equal(parsed[0].tag, "verify");
  assert.equal(parsed[0].verifyTool, "SymPy+Z3");
  assert.equal(parsed[0].verifyStatus, "verified");
  assert.equal(parsed[0].resolved, true);

  assert.equal(parsed[1].tag, "verify");
  assert.equal(parsed[1].verifyTool, "Z3");
  assert.equal(parsed[1].verifyStatus, "failed");
  assert.equal(parsed[1].resolved, false);

  assert.equal(parsed[2].tag, "verify");
  assert.equal(parsed[2].verifyTool, "Lean 4");
  assert.equal(parsed[2].verifyStatus, "verified");
  assert.equal(parsed[2].resolved, true);

  const stripped = stripAllAnnotations(md);
  assert.doesNotMatch(stripped, /形式化验证|公式存疑/);
  assert.match(stripped, /\\bar\{W\}/);
});

test("buildFormalVerifyPrompt supports both targeted verify cards and full-scan fallback, and buildAiReviewerPrompt matches syntax", () => {
  const mdWithVerify = [
    "## 1. 模型",
    "",
    "$$",
    "\\bar{W} = \\frac{\\sum t_i^2}{2 \\sum t_i}",
    "$$",
    "",
    formatAnnotation("verify", "验证均值不等式与算例表格 2.5/3.0", "span", {
      verifyTool: "Z3",
      verifyStatus: "pending",
    }),
    "",
    formatAnnotation("verify", "已完成旧公式验证", "span", {
      verifyTool: "SymPy",
      verifyStatus: "verified",
    }),
  ].join("\n");

  const targeted = buildFormalVerifyPrompt(mdWithVerify, "bus_wait.md", "span");
  assert.equal(targeted.mode, "targeted");
  assert.equal(targeted.count, 1);
  assert.match(targeted.prompt, /bus_wait\.md/);
  assert.match(targeted.prompt, /Z3/);
  assert.match(targeted.prompt, /严禁纯口算/);
  assert.match(targeted.prompt, /sorry/);
  assert.match(targeted.prompt, /\\bar\{W\}/);
  assert.doesNotMatch(targeted.prompt, /已完成旧公式验证/);

  const handoff = buildAiHandoffPrompt(mdWithVerify, "bus_wait.md");
  assert.equal(handoff.count, 1);
  assert.match(handoff.prompt, /🔬 形式化验证/);
  assert.match(handoff.prompt, /工具：`Z3`/);

  const fullScan = buildFormalVerifyPrompt("## 1. 模型\n\n$$E = mc^2$$\n", "paper.md", "blockquote");
  assert.equal(fullScan.mode, "full-scan");
  assert.equal(fullScan.count, 0);
  assert.match(fullScan.prompt, /> \*\*\[形式化验证｜SymPy\+Z3｜已通过\]\*\*/);

  const reviewer = buildAiReviewerPrompt("## 1. 模型\n\n正文内容。\n", "paper.md", "span");
  assert.match(reviewer.prompt, /严苛的顶刊审稿人/);
  assert.match(reviewer.prompt, /mr-reviewer/);
});

test("bilingual English formatting, cross-language round-trip, and English AI Prompts work seamlessly", () => {
  const syntaxes = ["span", "blockquote", "criticmarkup"];
  for (const syntax of syntaxes) {
    const noteEn = formatAnnotation("note", "Check notation consistency", syntax, { locale: "en" });
    const verifyEn = formatAnnotation("verify", "Prove W_bar >= t_bar/2 for all t_i > 0", syntax, {
      verifyTool: "Lean 4",
      verifyStatus: "verified",
      locale: "en",
    });
    const parsed = extractAnnotations(`Paragraph.\n\n${noteEn}\n\n$$E=mc^2$$\n\n${verifyEn}\n`);
    assert.equal(parsed.length, 2, `Failed EN round-trip for ${syntax}`);
    assert.equal(parsed[0].tag, "note");
    assert.equal(parsed[1].tag, "verify");
    assert.equal(parsed[1].verifyTool, "Lean 4");
    assert.equal(parsed[1].verifyStatus, "verified");
    assert.equal(parsed[1].resolved, true);
  }

  const mixedDoc = [
    "## 1. Model",
    "",
    "$$",
    "\\bar{W} = \\frac{\\sum t_i^2}{2 \\sum t_i}",
    "$$",
    "",
    formatAnnotation("verify", "Check inequality and worked table", "span", {
      verifyTool: "Z3",
      verifyStatus: "pending",
      locale: "en",
    }),
    "",
    formatAnnotation("fix", "Tighten abstract wording", "span", { locale: "en" }),
  ].join("\n");

  const handoffEn = buildAiHandoffPrompt(mixedDoc, "paper.md", false, "en");
  assert.equal(handoffEn.count, 2);
  assert.match(handoffEn.prompt, /🔴 Must Fix/);
  assert.match(handoffEn.prompt, /🔬 Formal Verify/);
  assert.match(handoffEn.prompt, /NEVER verify by mental math alone/);

  const verifyPromptEn = buildFormalVerifyPrompt(mixedDoc, "paper.md", "span", "en");
  assert.equal(verifyPromptEn.mode, "targeted");
  assert.equal(verifyPromptEn.count, 1);
  assert.match(verifyPromptEn.prompt, /Anti-Hallucination Verification Protocol/);
  assert.match(verifyPromptEn.prompt, /Formal Verify \| SymPy\+Z3 \| Verified/);

  const reviewerPromptEn = buildAiReviewerPrompt(mixedDoc, "paper.md", "span", "en");
  assert.match(reviewerPromptEn.prompt, /rigorous top-venue peer reviewer/);
  assert.match(reviewerPromptEn.prompt, /Reviewer Critique:/);
});

test("cross-language round-trip compatibility across ja, zh-TW, de, fr, and ko", () => {
  const locales = ["ja", "zh-TW", "de", "fr", "ko"];
  const syntaxes = ["span", "blockquote", "criticmarkup"];
  const samplesByLocale = {
    ja: {
      note: "注釈テスト：数式 $R_s$ と境界条件を確認する",
      verify: "導出と不等式 $\\bar{W} \\ge \\bar{t}/2$ を検証する",
    },
    "zh-TW": {
      note: "註釋測試：檢查符號 $R_s$ 與邊界條件",
      verify: "驗證推導與不等式 $\\bar{W} \\ge \\bar{t}/2$",
    },
    de: {
      note: "Prüfhinweis: Formel $R_s$, Übung, Größe & Maß prüfen",
      verify: "Ungleichung $\\bar{W} \\ge \\bar{t}/2$ für Grenzfälle prüfen",
    },
    fr: {
      note: "Note de revue : vérifier $R_s$, accentuation éèçà et cas limites",
      verify: "Vérifier l'inégalité $\\bar{W} \\ge \\bar{t}/2$ sur les bornes",
    },
    ko: {
      note: "주석 테스트: 수식 $R_s$ 및 경계 조건 확인",
      verify: "부등식 $\\bar{W} \\ge \\bar{t}/2$ 및 수치 예시 검증",
    },
  };

  for (const locale of locales) {
    const sample = samplesByLocale[locale];
    for (const syntax of syntaxes) {
      const formattedNote = formatAnnotation("note", sample.note, syntax, { locale });
      const parsedNote = extractAnnotations(`Paragraph.\n\n${formattedNote}\n`);
      assert.equal(parsedNote.length, 1, `Failed note parse for ${locale}/${syntax}`);
      assert.equal(parsedNote[0].tag, "note");
      assert.equal(parsedNote[0].syntax, syntax);
      assert.equal(parsedNote[0].text, sample.note);

      // Second round-trip: re-format parsed result and re-extract
      const reFormattedNote = formatAnnotation(
        parsedNote[0].tag,
        parsedNote[0].text,
        parsedNote[0].syntax,
        { locale },
      );
      const reParsedNote = extractAnnotations(`Paragraph.\n\n${reFormattedNote}\n`);
      assert.equal(reParsedNote.length, 1);
      assert.equal(reParsedNote[0].text, parsedNote[0].text);

      const formattedVerify = formatAnnotation("verify", sample.verify, syntax, {
        verifyTool: "SymPy+Z3",
        verifyStatus: "pending",
        locale,
      });
      const parsedVerify = extractAnnotations(`$$E=mc^2$$\n\n${formattedVerify}\n`);
      assert.equal(parsedVerify.length, 1, `Failed verify parse for ${locale}/${syntax}`);
      assert.equal(parsedVerify[0].tag, "verify");
      assert.equal(parsedVerify[0].syntax, syntax);
      assert.equal(parsedVerify[0].text, sample.verify);
    }

    const doc = [
      "## Section",
      "",
      formatAnnotation("note", sample.note, "span", { locale }),
      "",
      formatAnnotation("verify", sample.verify, "blockquote", {
        verifyTool: "Lean 4",
        verifyStatus: "verified",
        locale,
      }),
    ].join("\n");

    const stripped = stripAllAnnotations(doc);
    assert.doesNotMatch(stripped, /注釈テスト|註釋測試|Prüfhinweis|Note de revue|주석 테스트/);
    assert.match(stripped, /## Section/);
  }
});

test("resolveLocale, localized labels, AI prompts, and all 7 package.nls manifests are valid and consistent", () => {
  // Explicit locale selection
  for (const loc of SUPPORTED_LOCALES) {
    assert.equal(resolveLocale(loc, "en-US"), loc);
  }
  // Auto detection from VS Code display language
  assert.equal(resolveLocale("auto", "zh-cn"), "zh-CN");
  assert.equal(resolveLocale("auto", "zh-tw"), "zh-TW");
  assert.equal(resolveLocale("auto", "zh-HK"), "zh-TW");
  assert.equal(resolveLocale("auto", "ja"), "ja");
  assert.equal(resolveLocale("auto", "de-DE"), "de");
  assert.equal(resolveLocale("auto", "fr-FR"), "fr");
  assert.equal(resolveLocale("auto", "ko-KR"), "ko");
  assert.equal(resolveLocale("auto", "es-ES"), "en");

  // Non-zh-CN locales must receive English AI prompts (never Simplified Chinese fallback)
  const sampleDoc = `## Section\n\n${formatAnnotation("fix", "Check proof", "span", { locale: "ja" })}\n`;
  for (const loc of ["en", "zh-TW", "ja", "de", "fr", "ko"]) {
    const { prompt } = buildAiHandoffPrompt(sampleDoc, "paper.md", false, loc);
    assert.match(prompt, /Please review the following/);
    assert.doesNotMatch(prompt, /请审阅文档/);
  }

  // Verify every locale defines zoom strings & non-empty labels/statuses, and verify statuses round-trip
  for (const loc of SUPPORTED_LOCALES) {
    const ui = getUiStrings(loc);
    assert.ok(ui.zoomOutTitle.length > 0, `Missing zoomOutTitle for ${loc}`);
    assert.ok(ui.zoomResetTitle.length > 0, `Missing zoomResetTitle for ${loc}`);
    assert.ok(ui.zoomInTitle.length > 0, `Missing zoomInTitle for ${loc}`);
    assert.ok(ui.statusBarVerifyExtra.includes("{count}"), `Missing {count} in statusBarVerifyExtra for ${loc}`);
    assert.ok(getTagLabel("fix", loc).length > 0);
    for (const status of ["pending", "verified", "failed"]) {
      assert.ok(getVerifyStatusLabel(status, loc).length > 0);
      const formatted = formatAnnotation("verify", "Check bound", "span", {
        verifyTool: "Z3",
        verifyStatus: status,
        locale: loc,
      });
      const parsed = extractAnnotations(`$$x>0$$\n\n${formatted}\n`);
      assert.equal(parsed.length, 1, `Verify status ${status} failed parse in ${loc}`);
      assert.equal(parsed[0].verifyStatus, status, `Verify status mismatch for ${status} in ${loc}`);
      assert.equal(parsed[0].resolved, status === "verified");
    }
  }

  // Validate all package.nls*.json manifests against package.json and preserve MarkReview brand
  const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
  const refs = [...new Set([...JSON.stringify(pkg).matchAll(/%([a-zA-Z0-9_.-]+)%/g)].map((m) => m[1]))];
  const nlsFiles = fs
    .readdirSync(rootDir)
    .filter((f) => /^package\.nls(\.[a-z-]+)?\.json$/.test(f));
  assert.equal(nlsFiles.length, 7, `Expected 7 package.nls manifests, got ${nlsFiles.join(", ")}`);
  for (const file of nlsFiles) {
    const data = JSON.parse(fs.readFileSync(path.join(rootDir, file), "utf8"));
    for (const key of refs) {
      assert.ok(key in data, `Missing NLS key "${key}" in ${file}`);
    }
    assert.equal(data["cmd.openPreviewShort"], "MarkReview", `Brand name must remain MarkReview in ${file}`);
  }
});