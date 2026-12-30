#!/usr/bin/env python3
"""Static anti-cheat checker for Lean 4 proof files used with MarkReview.

Scans a Lean 4 source file (after stripping line and nested block comments) and
fails with a non-zero exit code if it detects:
  - `sorry`
  - `admit`
  - custom `axiom` declarations
  - `unsafe` declarations
  - `Lean.ofReduceBool` / `Lean.trustCompiler`
  - under `--strict`: `native_decide`, `@[implemented_by ...]`, and `@[extern ...]`
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path


def strip_lean_comments(src: str) -> str:
    """Remove Lean 4 `--` line comments and nested `/- ... -/` block comments."""
    out: list[str] = []
    i = 0
    n = len(src)
    block_depth = 0
    in_string = False

    while i < n:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ""

        if block_depth > 0:
            if ch == "/" and nxt == "-":
                block_depth += 1
                i += 2
                continue
            if ch == "-" and nxt == "/":
                block_depth -= 1
                i += 2
                continue
            if ch == "\n":
                out.append("\n")
            i += 1
            continue

        if in_string:
            if ch == "\\" and i + 1 < n:
                out.append("  ")
                i += 2
                continue
            if ch == '"':
                in_string = False
            out.append("\n" if ch == "\n" else " ")
            i += 1
            continue

        if ch == '"':
            in_string = True
            out.append(" ")
            i += 1
            continue

        if ch == "/" and nxt == "-":
            block_depth = 1
            i += 2
            continue

        if ch == "-" and nxt == "-":
            while i < n and src[i] != "\n":
                i += 1
            continue

        out.append(ch)
        i += 1

    return "".join(out)


def audit_lean_source(src: str, strict: bool = False) -> list[tuple[int, str, str]]:
    cleaned = strip_lean_comments(src)
    findings: list[tuple[int, str, str]] = []

    patterns: list[tuple[str, re.Pattern[str]]] = [
        ("sorry", re.compile(r"\bsorry\b")),
        ("admit", re.compile(r"\badmit\b")),
        ("custom axiom", re.compile(r"^\s*(?:private\s+|protected\s+)?axiom\b")),
        (
            "unsafe",
            re.compile(r"^\s*(?:(?:private|protected|noncomputable|partial)\s+)*unsafe\b"),
        ),
        ("trustCompiler", re.compile(r"\bLean\.(?:ofReduceBool|trustCompiler)\b")),
    ]
    if strict:
        patterns.extend([
            ("native_decide", re.compile(r"\bnative_decide\b")),
            ("implemented_by", re.compile(r"@\[[^\]]*\bimplemented_by\b")),
            ("extern", re.compile(r"@\[[^\]]*\bextern\b")),
        ])

    for lineno, line in enumerate(cleaned.splitlines(), start=1):
        for label, pat in patterns:
            if pat.search(line):
                findings.append((lineno, label, line.strip()))
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Verify that a Lean 4 proof file contains no sorry, admit, custom axioms, or unsafe constructs."
    )
    parser.add_argument("files", nargs="+", type=Path, help="Lean 4 (.lean) file(s) to audit")
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Also disallow `native_decide`, `@[implemented_by]`, and `@[extern]`",
    )
    args = parser.parse_args()

    total_issues = 0
    for path in args.files:
        if not path.is_file():
            print(f"[ERROR] File not found: {path}", file=sys.stderr)
            return 2
        src = path.read_text(encoding="utf-8")
        findings = audit_lean_source(src, strict=args.strict)
        if findings:
            total_issues += len(findings)
            print(f"[FAIL] {path}: found {len(findings)} forbidden construct(s):")
            for lineno, label, snippet in findings:
                print(f"  L{lineno}: [{label}] {snippet}")
        else:
            mode = "strict" if args.strict else "standard"
            print(
                f"[PASS] {path}: zero forbidden constructs detected ({mode} mode)."
            )

    return 1 if total_issues > 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
