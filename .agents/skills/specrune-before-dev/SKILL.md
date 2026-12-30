---
name: specrune-before-dev
description: Load task requirements, specs and conventions before coding. Use in the main session before handing work off, or as the dispatched implement sub-agent.
---

# specrune-before-dev

> **Project gate**: stop if the repository root lacks `.specrune/`; do not run any step of this skill.

Read the specs before coding so the implementation follows them, not the
model's habits.

## Who this skill is for

- **Main session** — read the task and specs, state the boundary, then hand the
  work to a sub-agent with this skill named, or implement inline.
- **Dispatched implement sub-agent** — run the steps below on the task path the parent supplied.

The role names in this file (`specrune-implement`, `specrune-check`,
`specrune-research`) are conventions, not shipped agents: any generic sub-agent
works when the prompt names the task directory and the matching skill (see
`specrune-meta` → `references/hosts.md`). If no sub-agent is available, do the
work in this session and say so; the boundaries below still apply to you.

## Sub-agent boundaries

If you are the dispatched implement sub-agent:

- Use the task path from the parent's prompt. Do not read `.specrune/.active-task` to discover the parent task: the parent may hold it for another purpose, and the wrong task means writing into someone else's work.
- Do not create, archive, or bind tasks; do not commit.
- Load any additional skills named in your dispatch prompt, not only this role skill.
- If the requirements or the listed specs are missing or incomplete, report it before editing.

## Dispatch note

The main session may have loaded other skills. They are not inherited
automatically: name the ones the sub-agent needs in the dispatch prompt. The
sub-agent loads its role skill and those named skills.

## Handing it over

Whether to dispatch at all is decided in `workflow.md` 2.1: isolate the work when
the context cost of doing it here exceeds the round-trip, do it inline when it is
small. When you do dispatch, this block is the whole assignment — a generic
sub-agent needs nothing else:

```text
Skill: specrune-before-dev
Task: .specrune/tasks/<MM-DD-slug>
Goal: <the behavior gap, one sentence>
Boundary: <files you expect it to touch, and what it must not do>
Write: code and tests; nothing under .specrune/ except implement.jsonl entries
Report: the boundary it actually observed, files changed, commands run, what it
could not verify
```

An assignment that says only "implement the changes" is how a sub-agent widens
scope: with no boundary in the prompt it has no way to tell a necessary edit from
a convenient one.

## Steps

1. **Read the task's planning artifacts** (a dispatched sub-agent uses the task path from its parent, never the pointer):

   ```bash
   cat .specrune/.active-task
   cat .specrune/tasks/11-18-migrate-index/task.json   # the line above, substituted
   ls .specrune/tasks/11-18-migrate-index
   ```

   The pointer is one line, `tasks/<MM-DD-slug>`; every other path is that line
   preceded by `.specrune/`.

   `prd.md` first; `design.md` / `implement.md` when present.

2. **Find the specs that apply**:

   ```bash
   rg --files .specrune/spec | sort
   ```

   Read `.specrune/spec/<package>/<layer>/index.md` for each area you touch and
   follow it into the concrete guideline files. The index is the pointer, not the
   goal. If the project keeps a `spec/guides/index.md`, read it too; the scaffold
   does not create one, so its absence is normal.

   Align spellings before writing:
   `node <skills>/specrune-update-spec/scripts/spec-check.mjs --terms` lists every
   recorded concept and the spellings its `Avoid` line forbids; use the canonical
   name. Naming drift (one concept two names, or one word two entities) → a
   `{#term-<word>}` block in the owning file now via `specrune-update-spec`
   (a sub-agent reports it to the parent); never wait for the user.

   Skip the files the task already lists in `implement.jsonl` only if you have
   read them; the manifest says what the task needs, not what you inherited.

3. **State the change boundary** before writing code, for a non-trivial change
   (more than one file, crosses a layer, changes a public interface, or edits
   code you did not just write):

   - the behavior gap between now and target
   - where that behavior actually lives (not where it is easiest to intercept)
   - files you expect to change, and why each is necessary
   - what this task explicitly does not do
   - how you will show a local refactor did not change behavior

   If the real scope is clearly larger than that, say so before continuing.
   Do not widen the change on your own.
