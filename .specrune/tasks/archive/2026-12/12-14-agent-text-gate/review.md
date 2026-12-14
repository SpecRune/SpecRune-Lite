# Review ledger

Diff: working tree vs `feat/12-14-agent-text-discipline` base (`main`)
Mode: inline (`inline: weaker freshness` — the reviewer wrote the code)

## Findings

### F1 · major · scripts/check-repo.mjs:checkTextBudgets

Evidence: `classDocs()` returns `[]` for a path that does not exist, and every
text check then passes silently. The gate would report "agent text in shape" on a
tree it never read. Upstream guards this with `if (checked == 0) t.Fatal(...)`;
this port dropped it.

- R1 open: an empty group means the walker lost its target, not that the text is fine.
- Fix1 fixed: `checkTextBudgets` now pushes a problem when a group reads zero files.
  Proof: red first — pointed the `spec` group at `.specrune/spec-nope`, watched it
  report `spec 组一个文件都没读到（.specrune/spec-nope）——棘轮必须失败而不是跳过`
  and exit 1; restored, exit 0.
- R2 verified: `node scripts/check-repo.mjs` exits 0 on the restored tree.

### F2 · major · skills text vs the distribution surface

Evidence: `agent-text-budget.md` and `prose-audit.md` named `scripts/check-repo.mjs`,
a path that exists only in this repository. The skill tree is shipped to other
projects as-is, so a downstream agent reading it looks for a file that is not
there. Upstream carries a K12 contract for exactly this; Lite had no check.

- R1 open: no check exists, so the mistake was invisible until review.
- Fix1 fixed: added the eleventh check (`checkBundlePaths`) with a
  `BUNDLE_ONLY_PATHS` list, then rewrote the four offending lines to generic
  wording.
  Proof: red first — with the check added and the text untouched, it reported the
  four lines (`agent-text-budget.md:8`, `prose-audit.md:23/36/63`) and exited 1;
  after the rewording, exit 0. The check itself has one catch sample and one
  clean sample in `--self-test`.
- R2 verified: `node scripts/check-repo.mjs` exits 0; `rg -n 'scripts/check-repo' .agents/skills` returns nothing.

### F3 · minor · scripts/check-repo.mjs:bodyLines

Evidence: the fence scanner used `trimStart()`, so a fence indented four spaces
(an indented code block in markdown) opened a real fence and swallowed every line
after it. `spec-check.mjs` already gets this right; the port did not copy it.

- R1 open: the fence boundary decides three other checks, so a wrong boundary is
  silent corruption.
- Fix1 fixed: count the leading spaces; only `indent <= 3` can open or close a
  fence.
  Proof: red first — the `--self-test` sample `    ```\n- TODO\n` was written as a
  "must stay quiet" case, which failed; flipping it to a "must catch" case is what
  proved the fix (`- TODO` is body once the indented fence stops opening one).
- R2 verified: `--self-test` exits 0 with the corrected expectation.

### F4 · nit · scripts/check-repo.mjs:checkTextBudgets

Evidence: bytes were measured on the raw file, so a clone with `core.autocrlf=true`
would report larger numbers than the LF baseline and fail the ceiling on a
machine nobody touched.

- R1 open: the ceiling must not depend on the checkout's line endings.
- Fix1 fixed: normalize `\r\n` before measuring.
- R2 verified: numbers unchanged on this (LF) tree; no behaviour to break beyond it.

### F5 · minor · .specrune/spec/consistency.md:185

Evidence: the tenth check's example used `file.go:123`, which `spec-check.mjs`
reports as `line-anchor` — the spec page tripped the very rule it was describing.

- R1 open: the example has to describe the shape without being an instance of it.
- Fix1 fixed: reworded to "文件名后跟行号（冒号形式）", no token.
- R2 verified: `spec-check.mjs` reports 0 warnings.

## Rounds

### Round 1 — 2026-12-14
Diff: working tree vs main
Reviewer: main session (inline)
Candidate: green
Verdict: green
New: F1, F2, F3, F4, F5
Verified: F1, F2, F3, F4, F5
Promote: 体积棘轮的基线时机（定在文本落地之后，不是之前）→ consistency#skill-format-gate
Notes: F1–F5 were all found and fixed inside this round, so no finding was carried
into a second round. The inline mode means the freshness guarantee is weaker than a
dispatched check; the compensation is that every fix has a recorded red-before-green
proof rather than a claim.

## Acceptance criteria

| Criterion | Evidence |
|---|---|
| `task check` exits 0 and the output shows the new checks ran | `ok — … agent text in shape`; the "did they run" proof is `--self-test` plus five deliberate red runs (placeholder, empty heading, absence, live anchor, budget) |
| `--self-test` exits 0; breaking a rule makes it exit non-zero and name the check | Replacing `PLACEHOLDER` with `NEVERMATCHESANYTHING` produced 3 named failures, exit 1; restored byte-for-byte, exit 0 |
| Budgets pass on the current tree and report file + bytes when exceeded | A 21532 B probe file reported `… 字节，超出 skills 组单文件上限 20480` and the group total |
| Every check has one catch and one clean sample in the self-test | 25 samples across 6 checks; `--self-test` is green |
| `consistency.md#skill-format-gate` matches the script and says why each item is machine-checked | Eleven items, each with the reason; 6–11 also carry why they are not `spec-check.mjs`'s job |
