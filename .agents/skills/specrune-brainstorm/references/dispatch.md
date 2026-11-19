# Research dispatch — when, and what to hand over

Read this when planning decides to dispatch a research sub-agent.

## When to dispatch

Dispatch when the investigation needs five or more files, answers outside the
repository, or reading that would crowd out this session's context. Split an
oversized question into smaller ones, one dispatch each; they can run in
parallel.

## Hand over the task explicitly

Put the **confirmed task directory** and the role skill in the child's
assignment. Any generic sub-agent works — the skill carries the boundaries:

```text
Skill: specrune-research
Task: .specrune/tasks/11-18-migrate-index
Question: <one question>
Read: prd.md and task.json first; then anything under .specrune/spec/ that applies
Write: .specrune/tasks/11-18-migrate-index/research/<slug>.md
```

There is no dispatch ledger and no context compilation any more: the child
reads the same files you did. What replaces the ledger is that assignment — it
names the task, so a report that lands in the wrong directory is visible
immediately.

The child must not read `.specrune/.active-task` to work out where to write. A
child session is not the parent session, and one pointer cannot describe both.
The task path in the assignment is the only authority; if the child happens to
notice the pointer disagreeing with it, the parent is right and the child says so
in its report.

## While the children run

Do not rebind the parent task, archive anything, or start implementation. The
child's report is keyed to the task directory it was given, and a moved
directory turns a finished report into an orphan.
