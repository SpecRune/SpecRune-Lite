---
name: specrune-meta
description: Understand and customize SpecRune — .specrune/ structure, workflow, tasks, specs, the bundled skills and scripts. Use when modifying any generated file or mechanism.
---
# specrune-meta

> **Project gate**: stop if the repository root lacks `.specrune/` or contains `.specrune-disabled`; do not run any step of this skill.

Understand how the local SpecRune installation fits together and where to change
it. The installed files are the extension surface; the SpecRune source
repository is not assumed available.

## What is actually installed

| Piece | Lives in | Owner |
|---|---|---|
| Skills | the host's global skill root (see `references/hosts.md`) or `.agents/skills/specrune-*/` (project) | installed, replaced wholesale on upgrade |
| Workflow + data | `.specrune/` | the project, from day one |
| Scripts | `<skill>/scripts/*.mjs` | installed with the skill |

There is no daemon, no CLI, no per-turn hook. Nothing runs unless an agent
reads a skill or someone runs a script. That is the whole architecture — see
`references/architecture.md` for what used to be there and why the pieces that
survived survived.

## How to use

1. Read `references/architecture.md` — the layers, and which files are
   contract-shaped versus free prose.
2. "Change how the workflow behaves" / "where does X live" →
   `references/customization.md`.
3. "Make this host pick SpecRune up" → `references/hosts.md`.
4. Task state → `cat .specrune/.active-task`, then read that `task.json`. There
   is no `task list`; the directory tree is the list:
   `rg --files -g task.json .specrune/tasks`.
5. Before editing, read the actual files — local content is authoritative.
6. Writing new agent-facing prose (a skill, a spec page, a rule) →
   `references/agent-text-budget.md`.

## Key rules

- `.specrune/workflow.md` is the local workflow source of truth and nothing
  parses it. The `## Phase Index`, `#### N.M` step headings and step names exist
  so that instructions elsewhere can point at a step and a human can find it.
  Keep the numbering; rewrite the prose freely.
- `.specrune/spec/`, `tasks/` and `sessions/` are project data. Nothing
  overwrites them on upgrade, and nothing deletes them.
- `.specrune/.active-task` holds one line: the task directory relative to the
  repository root, e.g. `tasks/11-18-migrate-index`. It is the only session
  binding there is; when it disagrees with reality, the correct move is to stop
  and ask, not to infer a better answer.
- A skill edit is lost on the next upgrade. Project rules belong in
  `.specrune/spec/`, a project-local skill, or the task at hand.
- `spec-check.mjs` reads only the `spec_check:` block of `.specrune/config.yaml`;
  `packages:` / `default_package:` are read by skills by eye, not by a script.
  Deleting a key is a downgrade to the default, never an error.

## Do not

- Do not describe mechanisms this installation does not have — no
  `specrune <subcommand>`, no injection, no auto-commit. Cross-check
  `references/architecture.md` and the skill's own scripts before claiming one
  exists.
- Do not recreate `.specrune/.template-hashes.json`, `.specrune/.version` or a
  version file: they belonged to the CLI era's updater and nothing reads them
  now. If a project still has one, it is dead weight — safe to delete.
- A `.specrune/workflow.md` whose steps call `specrune <subcommand>`, or that
  contains `[workflow-state:...]` blocks, is a pre-removal install rather than a
  team edit. Agents that read it conclude a CLI exists and report the workflow as
  unavailable. Fix it with `specrune-setup` → **Legacy refresh**, not by hand.
- Do not write to the host's session store. `mem.mjs` opens it read-only on
  purpose; a write can corrupt a live database.
