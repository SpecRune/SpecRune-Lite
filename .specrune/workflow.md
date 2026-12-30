# Development Workflow

How development runs in this repository. `AGENTS.md` tells an agent to read it
when starting non-trivial work; `specrune-next` sends the agent to the step.

Nothing parses this file. There is no daemon, hook or CLI behind it: the prose
below is the whole mechanism, and the state it talks about is a handful of files
under `.specrune/`. Rewrite the prose freely — but keep the file shapes in
"The data layer" honest, because the skills and `spec-check.mjs` read them.

**Re-read this file when**: the session starts; a task changes status; the
conversation has been compacted and you are no longer sure which task you are
on; you resume someone else's session.

**Commands in this file.** Command blocks use `rg` (ripgrep) because it is fast
where it exists. Its stand-ins are `grep -rn` / `grep -rl` for matching,
`rg --files` → `find <dir> -name '<glob>'` where GNU find is available
(PowerShell: `Get-ChildItem -Recurse -Filter`), and `sort` is optional.
`mkdir -p <dir>` → `New-Item -ItemType Directory -Force <dir>` on PowerShell,
where the built-in `mkdir` alias has no `-p` and fails on a directory that
already exists. Run the equivalent your environment has — the requirement is that
you actually read the files, not which binary did the reading.

## Core Principles

1. **Specs before code.** Files under `.specrune/spec/` describe how this project
   does things. Read the relevant ones before writing code that touches them.
2. **One active task at a time.** Work is scoped to a task, named in
   `.specrune/.active-task`. That file decides what happens next.
3. **Artifacts are the handoff.** Requirements, design and plan live in the
   task directory as markdown. They are the contract between planning and
   execution — and the only memory a fresh session gets for free.
4. **Context is curated, not dumped.** A sub-agent receives exactly the spec and
   research files listed in its jsonl manifest. Adding a file to a manifest is a
   deliberate act.
5. **Files are the state.** Anything not written under `.specrune/` did not
   happen. A decision that stays in the conversation is gone at the next
   compaction.
6. **User instructions win; conflicts get surfaced.** An explicit user
   instruction outranks a task's acceptance criteria, which outrank project
   conventions. When an instruction conflicts with a spec, say so and update the
   spec — never violate one silently.
7. **Destructive actions are confirmed.** Deleting or bulk-renaming files,
   overwriting work you did not create, rewriting git history, force-pushing, or
   changing production configuration: state the impact and get the user's
   agreement first. Automatic commits the workflow itself requires are exempt.
8. **After activation, run to archive.** Activating the task in 1.4 is the last
   user confirmation. Once a task is `in_progress`, run Phase 2 and Phase 3
   without stopping to ask; the user watches and can interrupt at any time.

## The data layer

```
.specrune/
  workflow.md                 this file
  config.yaml                 packages, spec-check settings (optional)
  .developer                  your name — gitignored
  .active-task                the bound task directory — gitignored
  spec/<package>/<layer>/     contract files, each layer with its index.md
  spec/guides/               cross-cutting thinking checklists
  tasks/<MM-DD-slug>/        open task
  tasks/archive/<YYYY-MM>/   finished task
  sessions/<YYYYMMDDTHHMMSS>-<4hex>.md
```

A monorepo declares `packages:` in `config.yaml` and nests specs one level
deeper (`spec/<package>/<layer>/`). A single-repo project omits the package
level entirely. Both shapes are valid — pick one per project and stay with it.

An empty `.specrune-disabled` file at the repository root switches everything
off: the skills stop at their project gate and nothing under `.specrune/` runs.
Remove the file to re-enable. Only the user creates or deletes it —
`specrune-setup` reports the marker and leaves it alone.

### Task directory

```
tasks/11-18-migrate-index/
  task.json          metadata — the machine-readable half
  prd.md             requirements (always)
  design.md          technical design (complex tasks only)
  implement.md       ordered execution plan (complex tasks only)
  implement.jsonl    context manifest for the implementer
  check.jsonl        context manifest for the check pass
  research/          research notes (optional)
  review.md          review ledger (created by the first review round)
```

`task.json`:

```json
{
  "id": "11-18-migrate-index",
  "name": "11-18-migrate-index",
  "title": "Migrate the index renderer",
  "description": "One or two sentences: what this delivers.",
  "status": "planning",
  "priority": "P2",
  "creator": "Your Name",
  "assignee": "Your Name",
  "createdAt": "2026-11-18",
  "completedAt": null,
  "branch": "feat/migrate-index",
  "parent": null,
  "children": [],
  "depends_on": [],
  "decompose_reason": null,
  "relatedFiles": [],
  "notes": null
}
```

- `status` is one of `planning`, `in_progress`, `completed`, `canceled`.
  `planning → in_progress` is activation; `completed` and `canceled` are
  terminal. A canceled task keeps `completedAt: null` — archiving it as finished
  would erase the record of why it stopped.
- `id`, `name` and the directory name are the same string
  (`<MM-DD>-<slug>`). Older tasks carry extra keys (`base_branch`,
  `worktree_path`, `commit`, `pr_url`, `subtasks`, `meta`) — harmless; nothing
  requires them. `notes` takes a string or `null`.
- `createdAt` / `completedAt` are `YYYY-MM-DD`, never overwritten once set.
- `decompose_reason` records why this task was **not** split (see 1.0).
- Extra keys are allowed. Skills read the ones above and ignore the rest.

### Task artifacts

`prd.md` carries seven sections: Goal, Confirmed Facts, Requirements, Acceptance
Criteria, Deliverables, Out of Scope, Open Questions. Two headings are
load-bearing for the decomposition check in 1.0 — write them exactly as
`## Acceptance Criteria` and `## Deliverables` (or `## 验收标准` /
`## 交付物`); any other spelling counts as zero there. The coverage taxonomy and
implicit-requirement sweep are checklists in the brainstorm skill, not headings
here.

`design.md` must contain a section headed exactly `## Alternatives considered`
(or `## 备选方案`) whenever it exists. When the design carries a real technical
decision, it must also carry a structured decision summary (选择 / 原因 /
代价/权衡 / 影响范围 / 重新评估条件) — the only input to controlled promotion.

Both manifests are one JSON object per line, spec and research documents only,
never code paths:

```json
{"file": ".specrune/spec/<layer>/index.md", "reason": "conventions for the code being changed"}
```

### Session records

One file per finished session, named `<UTC timestamp>-<4hex>.md`:

```markdown
---
schema: 1
id: 20261118T101500-a1b2
session: <host session id; omit this line entirely if the host exposes none>
created: 2026-11-18T10:15:00Z
developer: Your Name
platform: opencode
branch: feat/migrate-index
task: tasks/11-18-migrate-index
status: completed
title: Migrate the index renderer
---

### Git Commits

| Commit | Message |
|--------|---------|
| `abc1234` | feat: migrate the index renderer |

### Summary

Two or three sentences: what changed and why.

### Main Changes

- `<path/to/changed-file>` — what changed and why, one line per file

### Testing

- `<the command you ran>` — what it proved
- `未验证：<what was not checked> — <reason>`

### Next Steps

- `<what the next session should pick up, if anything>`
```

The record answers "what happened, which task, where to pick up". It is not a
changelog of code — that is git. Write it before archiving the task, because the
`task:` field resolves from `.active-task`, which archiving clears.

### Active task pointer

`.specrune/.active-task` holds one line: the task directory, relative to the
repository root (`tasks/11-18-migrate-index`). Empty or absent means no task.

There is **no fallback and no guessing**. Never infer the active task from "the
newest directory", from a branch name, or from how many task files exist — that
is how a session writes into another session's task.

One checkout, one bound task. Two sessions working on different tasks need two
git worktrees. If the pointer disagrees with what the user just told you, stop
and ask which one wins; do not silently adopt either.

## Phase Index

Three phases. A task's `status` says which one you are in:

| `status` | Phase | Entry point |
|---|---|---|
| none bound | — | triage: is this even a task? |
| `planning` | 1 Plan | `#### 1.0` |
| `in_progress` | 2 Execute | `#### 2.1` |
| `completed` | 3 Finish | `#### 3.2` |

Steps marked `[required]` are gates; the rest are reached for when needed.

### Request triage

Not every request is a task. Fix a typo, answer a question, adjust a comment —
just do it. Create a task when the work has requirements worth writing down and
an outcome someone can accept or reject.

### Planning artifacts

A lightweight task stays PRD-only. Add `design.md` when there is a real
technical decision to make, and `implement.md` when execution needs an ordered
plan. Adding an artifact you will not use is worse than not adding one.

### Parent / child tasks

Work too large for one session becomes a parent with child tasks. Children are
full tasks: their own directory, artifacts, manifest. The parent tracks progress
and nothing else. A child's `parent` names the parent directory; the parent's
`children` lists the child directories.

### Rules

- One active task per session. Switching tasks means switching the pointer,
  which is a user-visible act: say so.
- Archive before starting something unrelated. A task tree full of finished work
  is a task tree nobody reads.
- Every write to `task.json` keeps it valid JSON. Read it, change the one field,
  write it back whole.
- Task paths never escape `.specrune/tasks/`.

## Phase 1: Plan

Understand the request, write it down, gather the context the executor will
need, then activate the task.

#### 1.0 Create the task `[required · once]`

Load `specrune-brainstorm` if the requirements are not already crisp.

Create the directory `.specrune/tasks/<MM-DD-slug>/` and write `task.json` with
`status: "planning"`, then `prd.md` with the seven sections above. The directory name is
`<month>-<day>-<ascii-slug>`; it must be unique, and a slug you invented from a
guess is a sign you should have asked.

**Decomposition gate.** Before writing requirements, decide one of three shapes:
a single task, a parent plus ordered children, or unrelated siblings. A single
task carrying more than 5 acceptance checkboxes or more than 3 deliverables must
record why in `decompose_reason` — split it, or write the reason. Count
`- [ ]` items under `## Acceptance Criteria` and list items under
`## Deliverables`; a missing or misspelled heading counts as zero, so it cannot
trip the gate — fix the heading before deciding, because a task whose size you
cannot read is not a task you have sized. A per-task override may live in
`task.json` under `meta` as `"meta": {"decompose_threshold": "<criteria>/<deliverables>"}`.

Creating the task does **not** bind it. 1.4 does.

#### 1.1 Requirement exploration `[required · repeatable]`

Read the request against the codebase before writing requirements. The goal is to
find the parts that are underspecified — those are where the implementation will
guess, and guesses are where rework comes from.

Write findings into `prd.md`:

- **Goal** — one paragraph, what changes for the user.
- **Confirmed Facts** — what you verified, with `file:line` anchors; drop facts
  that do not bear on the change.
- **Requirements** — what must be true when this is done.
- **Acceptance Criteria** — how someone else verifies it. Checkable boxes, not
  adjectives.
- **Deliverables** — the files, commands or artifacts the work produces; this is
  what the decomposition gate counts.
- **Out of Scope** — what this change deliberately leaves out.
- **Open Questions** — decisions still owed by the user; empty before 1.4.

#### 1.2 Research `[optional · repeatable]`

Hand the investigation to `specrune-research` when any of these is true:

- the investigation spans five or more files, or must reconstruct a large
  subsystem;
- the answer lives outside this repository (dependency behavior, external APIs,
  protocol docs) and it affects the requirements;
- the reading would crowd out this session's context — details you will not need
  once the conclusions are written down.

Dispatch it as a sub-agent, or run it inline when the question is small; the
skill is the same and it writes the report either way.

Research goes to `research/*.md` and is cited from a manifest. It describes what
exists; it does not recommend changes. Every report opens with an evidence card:
status (VERIFIED / INCONCLUSIVE / NOT_FOUND), the sources behind it, and the git
revision it was written against.

A question too large for one pass is split into smaller questions, one report
each, run in parallel. Three deep passes over the parts beat one shallow pass
over the whole.

#### 1.3 Curate the context manifests `[required · once]`

List the specs, then write the ones this task actually touches into
`implement.jsonl` and `check.jsonl` — one `{"file", "reason"}` object per line,
spec and research documents only.

```bash
rg --files .specrune/spec | sort
```

A manifest with no real entries means every sub-agent runs with zero spec
context. That is a decision, not an accident: if you leave one empty, say so in
the handoff.

#### 1.4 Activate the task `[required · once]`

Ask the user before this step. Activation is where the plan stops being a draft.

Show the goal, the acceptance criteria and the slug; wait for a yes; then:

This is the last confirmation: once activated, Phases 2-3 run to archive without
asking; the user can interrupt at any time.

1. set `status` to `in_progress` and fill `branch` with the current branch;
2. write the task directory into `.specrune/.active-task`.

From here the pointer, not the conversation, says which task you are on.

#### 1.5 Completion criteria

Phase 1 is done when `prd.md` has checkable acceptance criteria, `design.md`
exists if there was a real design decision, both manifests have real entries, and
the task is activated. Anything short of that means Phase 2 starts by guessing.

## Phase 2: Execute

Implement against the specs and the plan, then check the result against both.

#### 2.1 Implement `[required · repeatable]`

Load `specrune-before-dev` first: it reads the task artifacts and the specs the
change touches, and states the change boundary before any code is written.

Then implement. Hand the work to a sub-agent when you want it isolated from this
session's context; work inline when it is small enough that the round-trip costs
more than it saves. Any generic sub-agent works — the prompt names
`specrune-before-dev` and the task directory; that skill's *Handing it over*
section is the assignment template. Role names (`specrune-implement`,
`specrune-check`, `specrune-research`) are conventions, not shipped agents: the
host may define dedicated ones with restricted tools, and if it defines none, do
the work yourself. Either way:

- Do not commit in this step.
- If the manifests are missing something, add it to `implement.jsonl` before you
  implement it — not after, and not by pasting the spec into the prompt, because
  the next session only has the manifest.

#### 2.2 Review — a fresh check `[required · repeatable]`

Load `specrune-review`. A review is a **round**: a new pass that starts from the
ledger in `review.md`, not from the previous round's memory. Findings are
recorded there with an id, severity, `file:line`, evidence and status.

The check is worth a sub-agent when you want a reader with no memory of writing
the code; do it yourself when the change is small. Either way the skill's
checklist is the same — only the freshness of the reader changes, and
`specrune-review`'s *Handing it over* section has the assignment to paste.

Each round verifies every open or fixed finding before it looks for new ones. A
finding must trace to an acceptance criterion, a spec in `check.jsonl`, or the
review checklist; otherwise it is at most a nit.

A round that edited code, specs, task artifacts or templates cannot be green —
its verdict stays red and the next fresh round verifies the fix. Writing
`review.md` is the only permitted write.

A round is green only when it has no new blocker/major finding and every finding
is terminal (`verified` / `rejected` / `deferred`). Minor/nit may be deferred with
a reason; a blocker/major is never rejected or deferred — it stays open until
fixed and verified by a fresh round.

The checker records `Candidate: green|red`; the main session confirms it and
records the final `Verdict`.

Fan-out read-only check: when the change is large, spans requirements/specs and
engineering quality, the host can truly start two sub-agents concurrently, and
dispatch is not inline, the same round dispatches two fresh read-only check
lenses against one frozen diff: one lens `requirements`, one lens `engineering`.
Before dispatch, assign every existing open/fixed finding to exactly one lead
lens, and give both the task path, round, diff baseline, lens and read-only
instruction. Both lenses are strictly read-only: they edit no files and write no
`review.md`; they return only their lens report and `LensCandidate: green|red`
and never write `Candidate` or `Verdict`. The main session waits for both,
checks coverage and that the diff did not change, and is the sole writer of
`review.md`: it merges duplicates, records `Mode: fan-out (requirements,
engineering)` with both lens candidates, and only then records `Candidate` and
`Verdict`. A missing, failed, timed-out or partial lens makes the round
ineligible for green: retry the missing lens or fall back to one full single
check for that round, or record red and rerun. An edited file or a changed diff
invalidates the round: record red, discard the results, and open a new fresh
round once the worktree is stable; never rescue it with a same-round single
check. Small or single-dimension changes, inline checks, and hosts that cannot
start two sub-agents concurrently keep the single-check path above; never run
two lenses sequentially and call it parallel. Lens duties and the dispatch
templates live in `specrune-review`.

Never ask the user: after activation the loop runs to green. Three red rounds
are a **strategy checkpoint**, not a handoff — if round 3 is still red, stop
repeating the same approach: re-read `prd.md`, the specs and the ledger, load
`specrune-break-loop`, change the approach (roll back a wrong shape, add missing
context to the manifests), then continue with fresh rounds. Only a hard deadlock
— contradictory acceptance criteria or a missing credential/permission — ends
the run: record the evidence in `review.md` and the session record and report it;
never edit the acceptance criteria to force green.

#### 2.3 Fix findings and re-review `[required · repeatable]`

Fix each open finding, append a fix record under it, then return to 2.2 with a
new round. The fixer does not close findings — only the next fresh check can mark
them verified.

At the strategy checkpoint (3 red rounds) change the approach and keep going —
never hand the ledger to the user. A blocker/major is fixed, not deferred or
rejected; minor/nit may be deferred with a reason.

#### 2.4 Rollback `[on demand]`

If an approach turns out to be wrong, discard the changes and re-plan. Do not
layer a correction on top of a wrong shape — the result reads as intentional.

## Phase 3: Finish

Verify, update the specs the change made stale, commit, open the PR, then record
and archive — all on the task branch, before it merges, without further
confirmation. Merging is the human's call.

#### 3.1 Debug retrospective `[on demand]`

If this task cost more than it should have, write down why while it is fresh —
load `specrune-break-loop`. A retrospective that names a specific cause ("the
spec said X but the code did Y") is worth keeping; one that says "more testing
needed" is not.

#### 3.2 Spec update `[required · once]`

If this change introduced a pattern, contract or convention the specs do not
describe, update them now — load `specrune-update-spec`. Read the target spec file
before editing it: a duplicate section is worse than a missing one.

The trigger is decidable: if a spec sentence that exists today would be wrong
after this change (command/flag/output contract, field format or boundary, error
semantics, injection/install behavior), or the change revealed or introduced
naming drift (one concept under two names, one word naming two entities across
a boundary), you owe the update — a `{#term-<word>}` block is written as soon
as the drift surfaces, not deferred to the user. For an internal refactor, test
fix or wording change, skip it and record "no spec sentence goes stale" in the
session record. Updating specs for a typo fix is noise that makes the real spec
changes harder to find.

Before the mechanical gate, handle each structured decision summary and the
`Promote:` candidates recorded in `review.md` — `specrune-update-spec` carries
the four gates and the write rules. Promote only a cross-task, long-lived,
verifiable, currently valid rule with a clear target, conflict result and
supersedes relation; otherwise keep it in the task record and record it in the
session record — do not prompt or block archive.

Then run the mechanical gate:

```bash
node <skills>/specrune-update-spec/scripts/spec-check.mjs
```

`<skills>` is the directory the skills were installed in: `.agents/skills` in
the project, or the host's global skill root (`~/.agents/skills` for Codex,
`~/.pi/agent/skills` for Pi, `~/.config/opencode/skills` for OpenCode,
`~/.claude/skills` for Claude Code, `<DSH_HOME>/skills` for DSH). If none has
the file, say so — do not skip the gate silently.

It proves references point at things that exist. It does not judge whether they
are right — that is `specrune-spec-health`, on demand, never a gate.

#### 3.3 Commit and open the PR `[required · once]`

Commit the code and the spec updates together. A spec change without the code it
describes cannot be reviewed.

Then push the task branch and open the PR (`Closes #<issue>` in the body when the
task is tracked online). Run straight through without asking. Stop there:
**merging is the user's action.** Do not run
`gh pr merge`, do not merge into the base branch, and never push to base. No
remote or no PR flow? Skip this half and keep the commit on the task branch.

#### 3.4 Record the session and archive `[required · once]`

Load `specrune-finish-work`. Verify every acceptance criterion in `prd.md` first,
then run the finish chain without asking; the record claims what happened.
Record and archive on the task branch, **before the PR merges**: those commits
belong to this PR, not to two patches after it.

Then, in this order — the record reads `task:` from the pointer, and archiving
clears it:

1. write `.specrune/sessions/<UTC timestamp>-<4hex>.md` (shape above);
2. commit the record;
3. set `status` to `completed` and `completedAt` to today; move the directory to
   `.specrune/tasks/archive/<YYYY-MM>/`; clear `.specrune/.active-task`;
4. commit the archive.

A `canceled` task keeps its status and its empty completion date.

## Customizing the workflow

This file is yours. Steps can be renamed, reordered, merged or dropped, and
phases can grow a fourth. Two things to keep intact even when editing:

- the **file shapes** in "The data layer" — the skills and `spec-check.mjs` read
  them, and a renamed key fails as a missing value, not as an error;
- the **step reference** style (`#### N.M` under a `## Phase N`), so a session
  that resumes can name the step it stopped at.
