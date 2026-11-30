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
- Follow "Review rounds and the ledger": read `review.md` first, verify old findings before new ones, report `Candidate: green|red` for the round, and never record the final `Verdict` or declare the task green or finished.
- Load any additional skills named in your dispatch prompt, not only this role skill.
- If the curated context is missing or incomplete, report it before task-dependent work.

## Dispatch note

The main session may have loaded other skills. They are not inherited
automatically: name the ones the sub-agent needs in the dispatch prompt. The
sub-agent loads its role skill and those named skills.

## Handing it over

A check round buys exactly one thing a self-review cannot: a reader who did not
write the code. Dispatch when the change is large enough that this is worth a
round-trip; review inline otherwise. The assignment is short, and its last line is
what keeps the verdict honest:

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

### Every round

1. Read `review.md` first. Verify every `open` / `fixed` finding against the
   current diff before looking for anything new: mark it `verified`, reopen it,
   or carry it forward.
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
   red. If it fixed a mechanical or local issue outside the ledger, its verdict
   stays **red** and the ledger says the edits need a fresh round. **A round
   that edited code or artifacts cannot be green.**
3. It has no new blocker/major finding.
4. Every finding in the ledger is terminal: `verified`, `rejected` or
   `deferred`. `open` and `fixed` are still unfinished.
5. The check agent records `Candidate: green` for the round; the main session
   confirms it and records the final `Verdict: green`. A check agent never
   records the final verdict and never declares the task green or finished.

Only the main session records the final `Verdict` and decides the task is done.
A check agent may declare a round red; it may report a green candidate when
conditions 1-4 hold.

Minor/nit may be deferred by the reviewer with a reason. Rejecting or deferring
a blocker/major needs the user's agreement.

### Fix rounds

The main session drives the loop: fresh check → fix → fresh check. The fix
round is executed by the **implement** sub-agent. It reads the open findings in
`review.md`, fixes them one by one, and appends a fix record under each
(`Fix1 fixed: …`). It does not close findings — only the next fresh check can
mark them `verified`. When the host has no implement sub-agent — or you are
running single-agent — the main session executes the fix round itself.

### Round cap

Default: **3 review rounds**. If round 3 is still red, the main session stops
and hands the ledger to the user: continue with an explicit budget extension,
accept/defer the remainder, or split a follow-up task. The cap is a circuit
breaker, not a permanent ban. Inline mode has weaker freshness: record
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
cat .specrune/spec/guides/index.md   # only if it exists
```

A dispatched check sub-agent uses the task path from its dispatch prompt or
curated context; do not read `.specrune/.active-task` to discover it. The
`cat .specrune/.active-task` line above is the main session's, not the check
role's.

## Step 3: Run project checks

Run the lint, type-check and test commands. Fix failures before going on.

## Step 4: Review against the checklist

### Decision promotion check

For every structured decision summary in `design.md`, choose one outcome:
promote to spec or keep it in the task record. Promote only when the rule is
cross-task, long-lived, verifiable, and currently valid, and the target spec,
conflict result, and supersedes relation are unambiguous. A one-off
implementation detail, an unverified judgment, or a process-only explanation
stays in the task record. When all conditions are clear, record the candidate
on the round's `Promote:` line as `Promote: <summary> → <spec>#<slug>` and
leave the write to `specrune-finish-work` — a round that edits specs cannot be
green. Never scan or extract the whole design, write session records or mem
entries, or revisit archived tasks. If safety is unclear, prompt only; do not
block finish or archive.

**Code quality** — linter, type checker and tests pass; no debug logging left
in; no suppressed warnings or type-safety bypasses.

**Test coverage** — new function → unit test; bug fix → regression test;
changed behavior → existing tests updated.

**Spec sync** — if this change taught something non-obvious, load
`specrune-update-spec`. The wrap-up itself (record the session, then archive)
belongs to `specrune-finish-work`, not here. A dispatched check sub-agent
reports the drift instead of editing specs.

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

If a fix would touch files outside the task's scope, say so and stop.
