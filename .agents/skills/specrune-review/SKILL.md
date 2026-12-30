---
name: specrune-review
description: Quality check changes against task requirements and specs. Use in the main session, or by a dispatched check sub-agent, to review or verify recent changes before committing.
---

# specrune-review

> **Project gate**: stop if the repository root lacks `.specrune/` or contains `.specrune-disabled`; do not run any step of this skill.

Verify recently written code: spec compliance, cross-layer safety, pre-commit
checks.

## Who this skill is for

- **Main session** — review the change yourself; dispatch a sub-agent with this
  skill named when the change is large enough that a fresh reader is worth the
  round-trip.
- **Dispatched check sub-agent** — run the review below. You are already the
  sub-agent; do not dispatch another check.

`specrune-check` is a role convention, not a shipped agent: any generic sub-agent
works, as long as its prompt names `.specrune/tasks/<dir>` and this skill (see
`specrune-meta` → `references/hosts.md`). With no sub-agent available, review in
this session — the checklist does not change, only the freshness of the reader.

## Sub-agent boundaries

If you are the dispatched check sub-agent:

- Use the task path from the parent's prompt or curated context. Do not infer it from your child session, environment, the newest task directory, or another session.
- Do not create, start, finish, or archive tasks; do not commit.
- Do not edit specs. Report spec drift to the parent; the main session decides whether to load `specrune-update-spec`.
- Fix mechanical and local issues in scope when your role allows edits; otherwise report them. For design or judgment calls, report the evidence and stop.
- In a fan-out round you are one read-only lens: edit nothing, write no `review.md`, return only your lens report and `LensCandidate: green|red`, never a `Candidate` or `Verdict`.
- If the curated context is missing or incomplete, report it before task-dependent work.

## Handing it over

A check round buys exactly one thing a self-review cannot: a reader who did not
write the code. Dispatch when the change is large enough that this is worth a
round-trip; review inline otherwise. The sub-agent inherits none of your skills —
name the ones it needs. The assignment is short, and its last line is what keeps
the verdict honest:

```text
Skill: specrune-review
Task: .specrune/tasks/<MM-DD-slug>
Scope: the diff against <base>, plus the acceptance criteria it claims to meet
Do not: edit code, specs, or task files; the only write is <task>/review.md
Report: Candidate: green|red, the round's findings, and any finding you could not
verify
```

A check sub-agent that is handed an empty scope will review whatever catches its
eye, and "green" then means nothing.

## Review rounds and the ledger

A review is a **round**, not a one-shot pass. Each round is a fresh check of the
current final diff against the task artifacts and `check.jsonl`. Its findings
live in `<task>/review.md`, the only handoff between rounds — never rely on a
previous round's conversation memory.

### The ledger

`review.md` sits in the task directory. The first round creates it; when the
role cannot write files, the round returns the ledger content to the parent,
which records it. The ledger is **append-only**: never delete or rewrite
earlier events. A finding's current status is its last event.

```markdown
# Review ledger

## Findings

### F1 · blocker · src/foo.go:42
Evidence: <reproducible fact, spec clause or acceptance criterion>
- R1 open: ...
- Fix1 fixed: ... (needs a fresh round)
  Proof: mutation — broke src/foo.go:42, `login_test` red on "token != nil"; restored, diff unchanged
- R2 verified: ...

### F2 · minor · src/bar.go:17
Evidence: ...
- R1 open: ...
- R1 deferred: ...

## Rounds

### Round 1 — 2026-11-08
Diff: working tree vs HEAD
Reviewer: specrune-check
Candidate: red
Verdict: red
New: F1, F2
Verified: none
Promote: none
Notes: ...
```

Rules:

- **Ids are stable and monotonic**: `F1`, `F2`, … A recurring problem cites the
  original id; it does not open a new one.
- **Severity**: `blocker` (wrong behavior, data loss, security, a failing build
  or test, a violated acceptance criterion or hard spec contract), `major`
  (missing or partial requirement, regression, logic without a test or with a
  test too weak to catch it, cross-layer contract mismatch), `minor` (local
  quality, naming, duplication, a missing edge test that does not change the
  requirement), `nit` (style, preference). Only blocker/major block green.
- **Status**: `open` → `fixed` (edited, not yet verified) → `verified` (a fresh
  round confirms it); or `rejected` / `deferred` with the reason recorded.
  `reopened` is `open` again. `fixed` is not closed.
  **What "confirms it" means depends on the finding.** A blocker/major fix that
  changes runtime behavior needs the fixer's `Proof:` line, with `file:line`: the
  test went red for the expected reason before the fix, or the fixer broke the fix
  afterwards and watched a test go red on an assertion (a red build does not
  count). Without the line the finding stays `fixed`. Minor/nit and fixes with no
  behavior to break (a rename, a comment, a help string, a spec sentence) are
  settled by reading the diff. Steps: `references/mutation-proof.md`.
- **A round is one fresh check, not one fix.** Fix records hang under the
  finding; they do not open a round.
- **Promote candidates are not findings.** A round that finds one writes
  `Promote: <summary> → <spec>#<slug>` in its own round block — one line per
  candidate, `none` when there are none. It never opens a finding id, and the
  write itself belongs to `specrune-finish-work`.
- **The finding line is authoritative, `## Rounds` is the index.** Every status
  change is two edits in the same pass: the `- Rn <status>:` line under the
  finding and the round's `New` / `Verified` lists. Nothing validates that they
  agree, so a summary written from memory after the fact will disagree.
- **Candidate vs verdict**: the check agent records `Candidate: green|red` for
  the round; the main session records the final `Verdict: green|red` after
  confirming it. Writing `review.md` is a ledger write, not a code or
  task-artifact edit.
- **Fan-out round records**: a fan-out round adds `Mode: fan-out (requirements,
  engineering)` and one `LensCandidate: green|red` line per lens to its
  `Rounds` block; `Candidate` and `Verdict` are then written by the main session,
  not by a lens (see *Fan-out read-only check*).

### Every round

1. Read `review.md` first. Verify every `open` / `fixed` finding against the
   current diff before looking for anything new: settle it by the `Status` rule
   above, reopen it, or carry it forward. A `Proof:` line is evidence to check,
   not something the check re-performs.
2. Then look for new findings under a fixed rubric. A finding must trace to
   (a) an acceptance criterion or requirement in `prd.md`, (b) a spec or guide
   in `check.jsonl`, or (c) the checklist in this skill. Anything else is at
   most a nit and cannot block green. Do not invent new standards between
   rounds.
3. Append `Round N` with the diff, candidate, verdict, new ids and verified ids.

### Green

A round is green only when all of these hold:

1. It is a **fresh check**: a new dispatch, or (inline) a new pass that starts
   from the ledger, not from the previous round's memory.
2. The round edited no code, specs, task artifacts, or templates. The only
   permitted write is `review.md`; writing the ledger does not make the round
   red. In a fan-out round both read-only lenses write nothing and the main
   session is the sole writer of `review.md`. If it fixed a mechanical or local
   issue outside the ledger, its verdict stays **red** and the ledger says the
   edits need a fresh round. **A round that edited code or artifacts cannot be
   green.**
3. It has no new blocker/major finding.
4. Every finding in the ledger is terminal: `verified`, `rejected` or
   `deferred`. `open` and `fixed` are still unfinished.
5. The check agent records `Candidate: green` for the round; the main session
   confirms it and records the final `Verdict: green`. A check agent never
   records the final verdict and never declares the task green or finished. In a
   fan-out round the main session records `Candidate` and `Verdict` only after
   confirming both lens candidates and their coverage.

Minor/nit may be deferred by the reviewer with a reason. A blocker/major is
never rejected or deferred — it stays open until fixed and verified.

### Fix rounds

The main session drives the loop: fresh check → fix → fresh check. The fix
round is executed by the **implement** sub-agent. It reads the open findings in
`review.md`, fixes them one by one, and appends a fix record under each
(`Fix1 fixed: …`) and, for a blocker/major fix that changes runtime behavior, the
`Proof:` line (see `Status`). It does not close findings — only the next fresh
check can mark them `verified`. When the host has no implement sub-agent — or you
are running single-agent — the main session executes the fix round itself.

### Fan-out read-only check

Default is the single check above. When the change is large, spans
requirements/specs and engineering quality, the host can truly start two
sub-agents concurrently, and dispatch is not inline, the same round runs two
fresh **read-only** check lenses against one frozen diff: `requirements` and
`engineering`. Small or single-dimension changes, inline checks, and hosts that
cannot start two sub-agents concurrently keep the single-check path — never run
two lenses sequentially and call it parallel.

- `requirements` — acceptance criteria landed one by one, scope discipline,
  `check.jsonl` specs and platform contracts, spec sync and promotion
  candidates, requirement-to-behavior/test trace.
- `engineering` — code quality, lint/type-check/focused tests, test coverage and
  strength, regression/boundary/platform assumptions, cross-layer data flow,
  reuse, imports and same-layer consistency.

Before dispatch the main session assigns every existing `open` / `fixed` finding
to exactly one lead lens and gives both the task path, round, diff baseline, lens
and the read-only instruction. The default check command runs in the
`engineering` lens; `requirements` runs only targeted read-only commands when
acceptance cannot be settled by reading code and specs:

```text
Skill: specrune-review
Task: .specrune/tasks/<MM-DD-slug>
Round: N   Diff: <base>..HEAD (frozen)
Lens: requirements | engineering
Mode: fan-out read-only — do not edit any file, `review.md` included
Assigned findings: <ids, or none>
Report: Lens, Coverage, Existing findings, Findings, Checks, LensCandidate: green|red
```

Both lenses are strictly read-only: they edit no code, specs, task artifacts,
templates or `review.md`, and never write `Candidate` or `Verdict`. They return
only their report and `LensCandidate: green|red`. A missing, failed, timed-out or
partial lens makes the round ineligible for green: retry the missing lens, fall
back to one full single check for that round, or record red and rerun. An edited
file or a changed diff invalidates the round: record red, discard the results,
and open a new fresh round once the worktree is stable — never rescue it with a
same-round single check. The main session waits for both, checks coverage and
that the diff did not change, merges duplicates with the higher severity and a
stable id, and is the sole writer of `review.md`: it records
`Mode: fan-out (requirements, engineering)` with both `LensCandidate` lines, and
only then records `Candidate` and `Verdict`. When the two lenses disagree, decide
on evidence, not a majority vote; an unresolved gap is settled by a single-check
tie-break or a red rerun.

### Strategy checkpoint

Default: **3 review rounds** — a strategy checkpoint: never ask the user; the
loop runs to green. Still red in round 3 → change the approach, not handoff:
re-read `prd.md`, the specs and the ledger, load `specrune-break-loop`, then
continue with fresh rounds. Only a hard deadlock (contradictory criteria,
missing credential/permission) stops the run — record it in `review.md` and the
session record. Inline mode has weaker freshness: record
`inline: weaker freshness` in the ledger and prefer a sub-agent round for the
final green.

## Step 1: Identify what changed

```bash
git diff --name-only HEAD
git status
```

## Step 2: Read requirements and specs

Read the current task's artifacts (`prd.md`, then `design.md` /
`implement.md` when present), then find the specs that apply. List every spec
first so a relevant one outside the changed files is not missed; for each
changed package/layer read its spec index and follow the quality checklist it
points at. If the project keeps cross-cutting guides, read that index too; the
scaffold does not create one, so its absence is normal:

```bash
cat .specrune/.active-task
cat .specrune/tasks/<task-dir>/prd.md
rg --files .specrune/spec | sort
cat .specrune/spec/<package>/<layer>/index.md
```

A dispatched check sub-agent uses the task path from its dispatch prompt or
curated context; do not read `.specrune/.active-task` to discover it. The
`cat .specrune/.active-task` line above is the main session's, not the check
role's.

## Step 3: Run project checks

Run the lint, type-check and test commands. Fix failures before going on.

## Step 4: Review against the checklist

### Decision promotion check

A round that finds a promotable rule records it on its `Promote:` line and never
writes it — a round that edits specs cannot be green. Whether a summary qualifies,
and what the four gates are: `references/promotion.md`.

**Code quality** — linter, type checker and tests pass; no debug logging left
in; no suppressed warnings or type-safety bypasses.

**Test coverage** — new function → unit test; bug fix → regression test;
changed behavior → existing tests updated.

**Spec sync** — if this change taught something non-obvious, load
`specrune-update-spec`. The wrap-up itself (record the session, then archive)
belongs to `specrune-finish-work`, not here. A dispatched check sub-agent
reports the drift instead of editing specs.

**Naming drift** — one concept two names, or one word two entities: record
`Promote: <term> → <spec>#term-<word>` on the round's `Promote:` line; the
`{#term-<word>}` block is written by `specrune-update-spec`, never in a round.

**Scope discipline** — no tidying the task did not require, no abstraction or
extension point for a case that does not exist, no fallback for a state that
cannot occur, no file the acceptance criteria do not mention, no workaround
piled at the caller when the behavior lives elsewhere.

## Step 5: Cross-layer dimensions (skip if single-layer)

- **Data flow** — trace one read path and one write path end to end; types,
  schemas and errors pass cleanly between layers.
- **Code reuse** — existing similar code searched before adding new; a repeated
  value extracted only when it is one concept whose callers must change
  together.
- **Imports** — correct paths, no cycles.
- **Same-layer consistency** — other places using the same concept behave the
  same way.

## Step 6: Report and fix

Report every violation in `review.md` (see "Review rounds and the ledger") and
record `Candidate: green|red` for the round. Then split:

- **Mechanical and local** (lint nit, missing type, wrong import, dead branch,
  failing assertion) → fix in place when your role allows edits; otherwise
  report the exact fix. Re-run the checks. This round is now **red**: a round
  that edited code, specs, task artifacts, or templates cannot be green, and
  the next fresh round verifies the fix. Writing `review.md` does not count.
- **Design or judgment** (naming a shared concept, moving a module boundary,
  changing a public interface, reassigning where behavior lives) → record the
  evidence and your recommendation, and stop. Do not rewrite it silently.

Out-of-scope fix: record it as a deferred minor/nit and note a next-step in the
session record.
