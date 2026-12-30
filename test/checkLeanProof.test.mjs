import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "skills", "markreview-verify", "scripts", "check_lean_proof.py");

function resolvePythonCommand() {
  const candidates =
    process.platform === "win32"
      ? [
          ["python", []],
          ["py", ["-3"]],
          ["python3", []],
        ]
      : [
          ["python3", []],
          ["python", []],
        ];
  for (const [cmd, prefix] of candidates) {
    const probe = spawnSync(cmd, [...prefix, "--version"], { encoding: "utf8" });
    if (probe.status === 0 && /Python 3\./i.test(`${probe.stdout}${probe.stderr}`)) {
      return { cmd, prefix };
    }
  }
  return { cmd: "python3", prefix: [] };
}

const PYTHON = resolvePythonCommand();

function runAudit(source, extraArgs = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "markreview-lean-"));
  const file = path.join(dir, "TestProof.lean");
  fs.writeFileSync(file, source, "utf8");
  try {
    return spawnSync(PYTHON.cmd, [...PYTHON.prefix, SCRIPT, ...extraArgs, file], {
      encoding: "utf8",
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("check_lean_proof.py", () => {
  it("passes clean Lean 4 proofs and ignores commented or string occurrences", () => {
    const clean = [
      "-- sorry admit axiom unsafe native_decide",
      "/- nested /- sorry -/ unsafe -/",
      'def msg : String := "sorry admit unsafe"',
      "theorem add_zero_right (n : Nat) : n + 0 = n := by rfl",
      "",
    ].join("\n");
    const res = runAudit(clean, ["--strict"]);
    assert.equal(res.status, 0, res.stderr || res.stdout);
    assert.match(res.stdout, /\[PASS\]/);
  });

  it("rejects sorry, admit, custom axiom, and unsafe constructs", () => {
    const cases = [
      ["sorry", "theorem t : True := by sorry\n"],
      ["admit", "theorem t : True := by admit\n"],
      ["custom axiom", "axiom bogus : False\n"],
      ["unsafe", "unsafe def bad : Nat := 0\n"],
      ["unsafe", "private noncomputable unsafe def bad2 : Nat := 0\n"],
      ["trustCompiler", "def x := Lean.ofReduceBool\n"],
      ["trustCompiler", "def y := Lean.trustCompiler\n"],
    ];
    for (const [label, src] of cases) {
      const res = runAudit(src);
      assert.equal(res.status, 1, `expected failure for ${label}`);
      assert.match(res.stdout, new RegExp(`\\[${label}\\]`));
    }
  });

  it("flags native_decide, implemented_by, and extern only under --strict", () => {
    const cases = [
      ["native_decide", "theorem t : 1 + 1 = 2 := by native_decide\n"],
      ["implemented_by", "@[implemented_by fastImpl] def spec (n : Nat) : Nat := n\n"],
      ["extern", '@[extern "c_fn"] opaque fastFn : Nat -> Nat\n'],
    ];
    for (const [label, src] of cases) {
      assert.equal(runAudit(src).status, 0, `expected non-strict pass for ${label}`);
      const strictRes = runAudit(src, ["--strict"]);
      assert.equal(strictRes.status, 1, `expected strict fail for ${label}`);
      assert.match(strictRes.stdout, new RegExp(`\\[${label}\\]`));
    }
  });

  it("runs cleanly with --help", () => {
    const out = execFileSync(PYTHON.cmd, [...PYTHON.prefix, SCRIPT, "--help"], {
      encoding: "utf8",
    });
    assert.match(out, /--strict/);
  });
});
