---
name: specrune-finish-work
description: Record the session, then archive the finished task. Use only AFTER its quality check passed, on /specrune-finish-work or 收尾/finish work/归档. Not for review or spec updates (specrune-review / specrune-update-spec).
---
# Finish Work

> **Project gate**: stop if the repository root lacks `.specrune/`; do not run any step of this skill.

Wrap up the session without asking the user: verify the tree, record the
session, archive the finished task(s). Spec updates are not done here — load
`specrune-update-spec` for those. Code commits are NOT done here — they belong to the workflow's commit
step and must already be in history. That step is named, not numbered: numbers
differ per workflow and a stale one points at the wrong step with no error.

## Step 1: Survey current state

```bash
cat .specrune/.active-task
git status --porcelain
git log --oneline -10
```

Read the bound task's `task.json`, and check whether other tasks under
`.specrune/tasks/` look finished. Archive only the bound task; list any other
completed tasks in the session record — do not ask. The bound task is archived
regardless.

## Step 2: Classify dirty paths

Ignore `.specrune/tasks/` and `.specrune/sessions/`: this flow writes there.
For the rest, decide whether each path is this task's work (cited in `prd.md` /
the manifests, or in code areas of its scope) or another window's. Then:

- **This task's work** — do not `git commit` here; send the run back to the
  commit step in the same pass and report the paths.
- **Unrelated** — report once and continue.
- **Unsure** — treat as unrelated: leave the paths untouched and note them in the
  session record.

## Step 3: Record the session

Before recording, handle every structured decision summary — including the
`Promote:` candidates a review round recorded in `review.md`. Promote only a
cross-task, long-lived, verifiable, currently valid behavior rule when its
target spec, conflict result, and supersedes relation are clear; otherwise keep
it in the task record and note it in the session record. Route mechanical facts
to
tests/assertions and leave a verification pointer in the spec block. Controlled
promotion goes through `specrune-update-spec`, writes only the summary to an
existing spec, preserves
the source task and `取代：req:<file>#<slug>`, and never scans the whole design
or writes session records or mem entries. A failed or ambiguous promotion must
not block finish or archive.

Verify every acceptance criterion in `prd.md` first — the summary claims what
happened, and an unverified claim in a session record is indistinguishable from
a verified one six months later. Claim only checks you ran; an unverified
criterion is recorded as unverified with the reason.

Write `.specrune/sessions/<UTC YYYYMMDDTHHMMSS>-<4hex>.md`:

```markdown
---
schema: 1
id: 20261118T093000-a1b2
session: <host session id; omit this line entirely if the host exposes none>
created: 2026-11-18T09:30:00Z
developer: <name from .specrune/.developer>
platform: <host name>
branch: <git branch --show-current>
task: tasks/11-18-migrate-index
status: completed
title: One line that says what shipped
---

### Git Commits

| Commit | Message |
|--------|---------|
| `1a2b3c4` | feat(index): rewrite the spec index |

### Summary

Two to five sentences: what the task set out to do, what actually changed, and
anything a reader would otherwise have to rediscover from the diff.

### Main Changes

- `src/slugify.js` — punctuation is now stripped before the slug is assembled

### Testing

- `npm test` — what it proved
- `node <skills>/specrune-update-spec/scripts/spec-check.mjs`
- `未验证：<what was not checked> — <reason>`

### Next Steps

1. The concrete next action, not a topic.
```

**Record before archiving.** The `task:` field is written from the pointer, and
Step 4 clears it. Archiving first leaves the field empty and loses the link.

`### Next Steps` is for a session with no memory of this one: name the concrete
next action, not a topic. List several; the first is what gets surfaced. Older
records without Next Steps are normal — do not backfill.

## Step 4: Finish and archive

For each task being closed:

1. set `status` to `completed` (or leave `canceled` as `canceled`) and
   `completedAt` to `YYYY-MM-DD` in `task.json`;
2. create the month directory and move the task into it —
   `mkdir -p .specrune/tasks/archive/2026-11` then
   `git mv .specrune/tasks/<dir> .specrune/tasks/archive/2026-11/<dir>`
   (`git mv` does not create the parent; on PowerShell use
   `New-Item -ItemType Directory -Force`);
3. clear `.specrune/.active-task` if it points there;
4. delete nothing else — the task directory is the record.

A `canceled` task keeps `status: "canceled"` and a null `completedAt`: it was
abandoned, not finished, and flipping it erases why it stopped.

If the task has a parent, this may be the last child: when every sibling is
`completed`, the parent can be finished the same way. Do not archive a parent
while any child is open.

## Where the wrap-up commits go

All three commits — work, session record, `chore(task): archive …` — belong to
the task branch and to its PR, before it merges. Two rules:

- **Merging is the user's action.** Push the task branch and open the PR when the
  project uses one; never `gh pr merge`, never merge into the base branch, never
  push to base.
- **Record and archive on the branch.** They are part of that PR; doing them on
  the base branch after a merge bypasses review.

No remote or no PR flow: skip the push, keep the commits on the task branch.

Final commit order: work commit → session record → `chore(task): archive ...`.
