# Local Architecture

SpecRune in a project is three things: skills an agent reads, files a project
owns, and two small scripts. The boundary tells you where a change belongs.

## 1. Skills — the host's global skill root or `.agents/skills/specrune-*/`

Each skill is a `SKILL.md` plus `references/` and sometimes `scripts/` and
`assets/`. The agent decides to load one from its `description`, then follows
it. Nothing else loads them: there is no injection, no routing table, no
session identity service.

The consequence is worth stating plainly, because it shapes every edit: **a
skill only runs when an agent chooses to run it.** A workflow step that used to
be pushed at the start of every turn is now a pull — and a long session that
has been compacted can forget the task it was on. That is not a bug in the
skill; `specrune-next` is the recovery, and re-running it is cheap.

## 2. Project data — `.specrune/`

- `workflow.md` — the local workflow: phases, numbered steps, triage rules.
  Nothing parses it. Its shape matters because skills point at step numbers.
- `spec/<package>/<layer>/` — code-specs; `index.md` points at the files in that
  layer. Read, not injected: a task's `implement.jsonl` / `check.jsonl` names
  what to load by hand. A project that wants cross-cutting checklists keeps them
  in `spec/guides/`; this is a user directory, not something `specrune-setup`
  creates.
- `tasks/<MM-DD-slug>/` — `prd.md`, optional `design.md` / `implement.md`,
  `research/*.md`, and the two manifests (one `{"file","reason"}` per line).
  Finished tasks move to `tasks/archive/<YYYY-MM>/`.
- `sessions/<UTC-stamp>-<4hex>.md` — one record per finished session, written
  by `specrune-finish-work`.
- `.active-task` — one line, the current task directory. The whole session
  binding.
- `config.yaml` — `spec-check.mjs` reads its `spec_check` block
  (`retired_budget_percent`, `exclude`); `packages` / `default_package` are read
  by the skills, not by a script.
- `.template-hashes.json`, `.version` — leftovers from the CLI era. Harmless;
  deleting them changes nothing.

## 3. Scripts

| Script | Job | Reads | Writes |
|---|---|---|---|
| `specrune-update-spec/scripts/spec-check.mjs` | verify spec references resolve | `.specrune/spec/`, `config.yaml` | nothing |
| `specrune-update-spec/scripts/mem.mjs` | search the host's conversation store | OpenCode's SQLite db, read-only | nothing |

Both are zero-dependency Node ESM. They exist because these two jobs need a
machine: "every `req:` anchor still resolves" is a fact, not a judgement, and a
literal substring search over a 900 MB database is not something a model does
reliably by hand. Everything else in SpecRune is prose on purpose.

## What is not here

The previous design had a Go CLI, five host plugin packages and a per-turn
context compiler. They are gone. What they did, and what replaced it:

| Then | Now |
|---|---|
| creating, starting, finishing, archiving tasks | read and edit `task.json`, move the directory |
| resolving the current task (6 fallbacks, 1000 lines) | `.active-task`, one line, no fallback |
| compiling and injecting context every turn | `specrune-next`, pulled by the agent |
| recording a session from structured flags | write the markdown from the template in `specrune-finish-work` |
| checking spec references, with a self-healing `--fix` | `spec-check.mjs`, report only |
| searching host session history on 7 hosts | `mem.mjs`, OpenCode only |
| scaffolding the data layer from embedded templates | `specrune-setup` copies `assets/` |
| updating, uninstalling, A/B ablating an install | reinstall the skill; the data layer is yours |
| 5 plugin installers, 1.4 MB | nothing |

The trade was deliberate: the CLI made the workflow reproducible and
CI-checkable, and it cost about ten thousand lines of install/upgrade/migrate
machinery plus a parser contract that a cosmetic edit could break silently. The
survivors are the two jobs that need a machine and the one that needs a file.

## Customization principles

1. Local content beats defaults — read the project's files before editing.
2. Respect ownership — a skill is regenerable; `spec/`, `tasks/` and `sessions/`
   are the project's.
3. Keep step numbering intact when rewriting workflow prose; a step renumbered
   quietly invalidates every reference to it.
