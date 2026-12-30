---
name: specrune-spec-health
description: On-demand semantic health review of .specrune/spec — contradictions, stale assertions, unpaged concepts, term drift, missing cross-refs, data gaps. Use for 规范体检/规范健康度检查/术语漂移检查, before a rewrite, or periodically. NOT a CI gate. Also audits agent-facing prose a check could hold — agent 文本审核, 散文换测试.
---

# specrune-spec-health

> **Project gate**: stop if the repository root lacks `.specrune/` or contains `.specrune-disabled`; do not run any step of this skill.

An on-demand read of the spec tree for semantic problems the mechanical gate
(`<skills>/specrune-update-spec/scripts/spec-check.mjs`) cannot see. The gate proves references point at
things that exist; this looks for things that exist but are wrong,
contradictory or missing.

On request the same read widens into a prose audit of everything agents read,
through `references/prose-audit.md`.

Not a CI gate: semantic judgement has false positives by construction. The
output is a per-item, human-auditable report; it never changes an exit code.

## What to look for

| Signal | Shape |
|---|---|
| Contradiction | the same contract stated two ways in two places (numbers, defaults, ordering, wording) |
| Stale assertion | a paragraph asserting X while a later block supersedes X, with no stale marker |
| Missing page | a concept referenced repeatedly but owned by no section |
| Missing cross-reference | two contracts that depend on each other and neither links the other |
| Term drift | one concept under two names across packages/specs, or one name for two entities across a seam |
| Data gap | a claim settleable by reading code, a file or the web, left as prose |
| Unguarded rule | prose a script, linter or test could hold — a rule stated only as a sentence, with nothing going red when it is broken |
| Orphan | already covered by `index-orphan` in `<skills>/specrune-update-spec/scripts/spec-check.mjs` — point at the gate, do not re-report |

## Process

1. **Scope it** — default to the specs the current change touches: the bound
   task's manifests plus `git diff --name-only` matched against paths cited in
   live specs. Full tree only when the user names it or for a periodic audit.
   Read the layer's `index.md` for the file inventory.
2. **Read whole files, not grep hits** — contradictions live between files.
3. **Open the code behind every `file:line` you doubt** — an anchor is a claim;
   inherited anchors are stale until re-checked.
4. **Report per item**: what is wrong, the locations (`file:line` or `req:`
   anchors), both sides plus code/test evidence, the impact, and a suggested
   resolution — without applying it.
5. **Separate observation from claim** — "X and Y disagree" is an observation;
   "Y is correct" is a claim, say how you verified it.
6. **Audit agent-facing prose through the reference** — to cut or review spec
   pages, project-owned skills, their references or root rule files, follow
   `references/prose-audit.md`.
7. **Check vocabulary last** — run
   `node <skills>/specrune-update-spec/scripts/spec-check.mjs --terms` and, for
   each `Avoid` line, find where the forbidden spelling is used. The listing
   projects live blocks; it audits recorded entries, not undiscovered synonyms —
   empty means "nothing recorded", not "nothing drifted". Reusing a word in an
   unrelated topic is not drift; the write-time table lets it pass.

## Rules

- Never edit specs as a side effect; findings feed a normal
  `specrune-update-spec` pass.
- Log findings in `.specrune/.state/spec-health/findings.jsonl` (key:
  spec+anchor+issue; status: accepted / false-positive / deferred / fixed;
  evidence; date). Check the ledger first; do not reopen a rejected or deferred
  finding without new evidence. Stop at zero accepted contradictions;
  advisories do not block.
- A `data gap` or `unguarded rule` is fixed by moving the fact to code, tests or
  assertions, not by adding prose.
- "No contradictions found in <scope>" is a valid result. Do not invent
  findings.
- No mechanical replacement — a contradiction is a semantic judgement.
- Read the surrounding section first: many "contradictions" are intentional
  de-duplication or version notes.
