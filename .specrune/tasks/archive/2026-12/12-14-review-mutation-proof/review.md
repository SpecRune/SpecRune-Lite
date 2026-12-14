# Review ledger

Diff: working tree vs `feat/12-14-agent-text-discipline` (`1c2196c`)
Mode: inline (`inline: weaker freshness`)

## Findings

### F1 · minor · specrune-review/SKILL.md (four duplicate cuts)

Evidence: adding the `Proof:` rule pushed the file to 13029 B and the skills
group over its ceiling by 584 B. The file carried four claims whose surviving
copy says the same thing:

- `## Dispatch note` (220 B) — "skills are not inherited, name the ones it needs"
  now opens `## Handing it over`.
- `cat .specrune/spec/guides/index.md   # only if it exists` in Step 2 — the
  paragraph above it already says to read that index when the project keeps one.
- A paragraph after `### Green` restating condition 5 ("only the main session
  records the final Verdict").
- Two bullets under `## Sub-agent boundaries` — "follow the ledger, never record
  the Verdict" (Every round step 1 + Green condition 5) and "load the skills named
  in your dispatch prompt" (now in `## Handing it over`).

- R1 open: cutting text to fit a budget is how information gets lost quietly.
- Fix1 fixed: each of the four cuts was checked against its surviving copy before
  deleting; nothing unique was dropped. SKILL.md 13029 → 12335 B.
  Proof: not a behavior change, so no mutation applies — the check is the
  surviving-copy comparison above, recorded here rather than claimed.
- R2 verified: `node scripts/check-repo.mjs` exits 0; skills group 151442 ≤ 151552.

## Rounds

### Round 1 — 2026-12-14
Diff: working tree vs 1c2196c
Reviewer: main session (inline)
Candidate: green
Verdict: green
New: F1
Verified: F1
Promote: none
Notes: the volume ceiling forced the cut, which is the ceiling doing its job on
its first real use. The four cuts are all prose the reader already had elsewhere;
none of them was a rule.

## Acceptance criteria

| Criterion | Evidence |
|---|---|
| `Status` carries the `Proof:` requirement, its exceptions, and "stays `fixed`"; the `## Rounds` sample shows a `Proof:` line | Read back at `Status` and in the F1 sample; both present |
| `references/mutation-proof.md` covers both proof forms, the restore discipline, and check-read-only; no `specrune <subcommand>` | File written; `checkCliSurface()` (part of `task check`) exits 0 |
| `task check` exits 0 and `specrune-review/SKILL.md` is within the per-file ceiling | 12335 ≤ 20480; `task check` exits 0 |
| `references/promotion.md` carries every gate the old section had; the pointer resolves | Four gates + target/conflict/supersedes + the "stays in the task record" list, all present; `checkLinks()` resolves the pointer |
