---
name: specrune-next
description: Bootstrap or resume a SpecRune session — find the bound task, read where it stands, and route to the right workflow step. Run it at the start of any non-trivial change in a repository that has `.specrune/`, on /specrune-next or /specrune-start, or when asked what next. 开始会话/继续/接着干. New needs → specrune-brainstorm.
---
# Next Step

No `.specrune/` at the repository root? If you arrived here on your own — a
description match, a habit — stop silently. The repository does not use SpecRune,
and announcing that is noise the user did not ask for. If the user asked for
SpecRune by name, tell them to run `specrune-setup`; never invoke setup yourself.

Same if `.specrune-disabled` exists at the root: stop, and mention it only when
the user asked for SpecRune explicitly.

No CLI is involved. Everything below is reading files that already exist, plus
an eventual pointer write at the end. This skill is the **single definition of
the routing table** — `/specrune-start` and `/specrune-next` both point here.

Re-run this skill after a context compaction, after a phase transition, or
whenever the conversation and `.specrune/` seem to disagree. It is cheap and
idempotent: it reads, then tells you the one next step.

## Step 1: Find the bound task

```bash
cat .specrune/.active-task
```

That file holds one line — the task directory relative to the repository root,
without the `.specrune/` prefix: `tasks/11-18-migrate-index`. An error from `cat`
(absent file), an empty line, or a path that no longer exists mean **no task is
bound**.

Do not guess a task from the newest directory, the branch name, `git log`, or the
task list. There is no fallback by design: a session that adopts the wrong task
writes into someone else's work. If the pointer is stale (it names a directory
that is gone), say so and offer to clear it — that is a one-line fix, not an
inference.

Then read the task:

```bash
cat .specrune/.active-task
cat .specrune/tasks/11-18-migrate-index/task.json   # the line above, substituted
ls .specrune/tasks/11-18-migrate-index
```

`status` decides the phase:

| `status` | Phase | Go to |
|---|---|---|
| none bound | triage | Step 4 |
| `planning` | 1 Plan | `#### 1.0` |
| `in_progress` | 2 Execute | `#### 2.1` |
| `completed` | 3 Finish | `#### 3.2` |
| `canceled` | — | Step 5 |

## Step 2: Read where it actually stands

`status` names the phase; the artifacts say where inside it you are. Check, do
not assume:

| Phase | Evidence the step is already done |
|---|---|
| 1.0 | `tasks/<dir>/` and `task.json` exist |
| 1.1 | `prd.md` has the sections `workflow.md` names, and non-empty acceptance criteria |
| 1.2 | `research/*.md` exists, or the step was skipped on purpose |
| 1.3 | `implement.jsonl` and `check.jsonl` have real `{"file","reason"}` lines |
| 1.4 | `.active-task` names this task **and** `status` is `in_progress` |
| 2.1 | code changes exist for the task's scope |
| 2.2 | `review.md` has a `### Round N` |
| 2.3 | the ledger's findings are all terminal (`verified`/`rejected`/`deferred`) |
| 3.2 | specs the change made stale are updated |
| 3.3 | the work is committed (the task's branch is clean of it) |
| 3.4 | `tasks/archive/<YYYY-MM>/<dir>/` exists |

Report the phase and the first step whose evidence is missing. Do not report the
whole checklist — the user asked what is next, so answer that.

Then read the step's own text in `.specrune/workflow.md` (Step 3) before acting.
The project may have renumbered or rewritten phases; the file wins over this
table, which only knows the default template's shape.

## Step 3: Follow this project's workflow

`.specrune/workflow.md` is the only routing authority. Read its `## Phase Index`
and the relevant `#### N.N` section, and use the status values, artifact names
and step numbers that file names — it may be rewritten to match how the team
works. If a step it names does not exist, say so instead of inventing one: the
silent failure here is following last month's step number.

**If the file calls a `specrune` subcommand** (`task create`,
`context --mode phase`) or carries `[workflow-state:...]` blocks, it is a
pre-removal install, not a team edit — the current template contains none of
that. Do not try to run those commands, and do not report the workflow as
unavailable: say the data layer is stale, that the fix is `specrune-setup` →
**Legacy refresh**, and route by the file's structure in the meantime if the
user wants to keep working. What actually blocks an agent in that state is
believing a binary must exist before any step can run; nothing in this skill
needs one.

Do not expect a per-turn breadcrumb. Nothing injects it; this skill is the
replacement for that. The consequence is real and worth stating when you hand
off: **a long session that gets compacted forgets which task it is on**. That is
why re-running this skill is normal, not a repair.

## Step 4: No task bound

Read the indexes for the areas the work will touch, not all of them:

```bash
# .specrune/spec/guides/index.md only if the project keeps one
cat .specrune/spec/<package>/<layer>/index.md
```

Then triage:

- **A question, a typo, a one-line change** — just do it. No task.
- **A requirement with an outcome someone can accept or reject** — a task.
  Load `specrune-brainstorm`; do not hand-write `task.json` from a guess about
  what the work is.
- **Scope unclear** — also `specrune-brainstorm`, which is where the
  decomposition decision belongs.

If the user named a task to resume, bind it: write the task directory into
`.specrune/.active-task`, and say that you did. Never bind silently — one
checkout holds one bound task, so this is a decision another session can see.

## Step 5: Canceled task

A canceled task is a record, not a to-do: it keeps `status: "canceled"` and a
null `completedAt` because it was abandoned, not finished. Do not flip it to
`completed` — that erases why it stopped.

- **Look at it** — `cat` its `task.json` and `prd.md`.
- **Close the record** — move it to `.specrune/tasks/archive/<YYYY-MM>/` and
  clear `.specrune/.active-task` if it points there.
- **Resume it** — set `status` back to `planning`, write in `notes` why it is
  being resumed and where the work stopped, then go through activation
  (`#### 1.4`: `planning` → `in_progress` plus rebind the pointer). Going
  straight to `in_progress` is the old CLI behaviour and is not allowed. The
  file cannot know your progress, so the progress note is required.

## Handing off

State three things when you finish this skill, in this order:

1. the task (directory and title) and its phase;
2. the concrete next step, cited from `.specrune/workflow.md`;
3. any artifact that is missing or stale, and whether that blocks the step.

Then do the step — or, if it needs a user decision (1.4 activation, 2.3 budget
extension), ask exactly that one question.
