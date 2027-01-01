---
name: specrune-setup
description: Initialize a SpecRune project, migrate one installed before the CLI was removed, or bootstrap/refresh .specrune/spec/ from the codebase. Safe to re-run; an existing project refreshes its spec without re-initializing.
disable-model-invocation: true
---
# specrune-setup

Only run when the user explicitly asks to initialize SpecRune or refresh its
spec; never auto-start.

Take a repository from no SpecRune setup to a populated spec, or refresh an
existing one. The same flow handles both; the state check decides how much runs.

Everything here is writing files. There is no installer, no CLI, no dependency:
this skill plus `assets/` is the whole distribution.

## State check

Run from the repository root.

| State | Action |
|---|---|
| `.specrune-disabled` exists | Tell the user the project is disabled. Leave the marker; delete it only when the user explicitly asks to enable the project, then continue below. |
| `.specrune/` is missing | Run **Interactive setup**, then **Initialize**, then **Spec workflow**. |
| `.specrune/` holds a CLI-era data layer | Run **Interactive setup**, then **Legacy refresh**, then **Spec workflow**. |
| `.specrune/` exists | Skip **Initialize**; run **Interactive setup** for missing facts, then **Spec workflow**. |

If both exist, the marker wins: report it and stop unless the user explicitly
asks to enable the project.

To tell a current data layer from a CLI-era one, look for any of these. A current
install writes none of them, so a hit means the data layer predates the CLI
removal — possibly hand-patched since, which fixes the prose and not the rest of
the install:

- `workflow.md` steps that call `specrune <subcommand>`, or `[workflow-state:...]`
  breadcrumb blocks. The template in `assets/` contains neither.
- `.specrune/.version` or `.specrune/.template-hashes.json`.
- `.specrune/.gitignore` ignoring `.current-task` — the pointer was renamed to
  `.active-task`, so the old pattern protects nothing.
- Uncommented `config.yaml` keys from that era: `session_commit_message`,
  `max_journal_lines`, `session_auto_commit`, `context_injection`,
  `prompt_injection`, `hooks`, `dispatch`.

## Interactive setup

Setup is an interview: inspect first, ask only what the repo cannot answer, stop
when facts are known. Ask one question per message with your
recommendation/source (default); persist answers once writable. Re-runs skip
stored answers, fill only missing or empty fields, never overwrite; an
interrupted run resumes at the first missing fact. Ask the developer name even if
derivable.

Inspect `.specrune/.developer`, `config.yaml` (`packages:`, `default_package:`),
`git config user.name`, and monorepo clues (workspaces, `services/`, `apps/`).

1. **Developer name** — if `.specrune/.developer` is missing or empty, ask
   suggesting `git config user.name`; keep a stored value unless asked to change
   it. An empty file is deleted before writing the one-line answer.
2. **Packages** — only when `.specrune/spec/` is missing: confirm the
   disk-derived monorepo packages. A monorepo writes `packages:` and
   `default_package:` into `.specrune/config.yaml` by uncommenting the template
   keys; a single repo leaves them commented out.

These two facts are the only ones asked. Both live in plain files: `.developer`
is one line, and `config.yaml` is edited in place — uncomment the template keys
and keep the comments and every other value. On a fresh project collect the
answers first; **Initialize** writes them.

## Legacy refresh

A project initialized before the CLI was removed still carries that era's data
layer. Its `workflow.md` is the old template: steps tell the agent to run a
`specrune` subcommand (`task create`, `context --mode phase`, `session log`), and
the file is laced with `[workflow-state:...]` breadcrumb blocks that nothing
injects any more. Nothing parses it, but agents read it — so they conclude a CLI
exists, fail to find one, and report the whole workflow as unavailable. That is
the failure this step exists to remove.

Scan from the repository root:

```bash
rg -n '\[workflow-state:|^\s*specrune [a-z]' .specrune/workflow.md
```

That hit is proof, not a judgement call: the template in `assets/` contains
neither pattern, so no current install produces it. Then check which of these
leftovers exist (each is optional — absence is the healthy state):

| Path | What it was |
|---|---|
| `.specrune/.version` | version stamp of the CLI era |
| `.specrune/.template-hashes.json` | old updater's three-way-merge manifest |
| `.specrune/.runtime/` | reports the removed checker wrote |
| `.specrune/.agents/` | the old in-project install target for skills |
| `.opencode/plugins/specrune.ts` | the injection plugin |
| `.opencode/commands/specrune/` | slash commands that shell out to the CLI |
| `.opencode/agents/specrune-*.md` | role agents worded for that plugin |

The skill set drifts the same way. List `.agents/skills/specrune-*`: an install
this old can still carry `specrune-continue` and `specrune-spec-bootstrap`, which
were renamed to `specrune-next` and `specrune-setup`, and can lack skills added
since. Skills are replaced wholesale, never patched — so report the drift and let
the user drop the current set in from wherever they installed it. Never write or
edit a skill on their behalf.

Then:

1. Report every hit and the whole plan below (deletions, the `workflow.md`
   replacement, the `AGENTS.md` block), then wait for a yes. Nothing you remove
   here is read by an agent any more: no skill, script or host config points at
   those leftovers.
2. Replace `.specrune/workflow.md` with the skill's `assets/workflow.md`. This is
   the only case where a refresh overwrites the workflow — it is not the team's
   prose, it is the install that missed the removal. Before overwriting, check
   whether the team edited it: `git log --oneline -- .specrune/workflow.md`
   showing only the commit that created it means the file is still the shipped
   template and nothing is lost. If `.specrune/` is not tracked at all, or there
   are later edits, name the sections the replacement drops and let the user
   decide; never silently discard edits. (The old template is identical across
   projects, so a file matching the CLI-era section list — `## SpecRune System`,
   `1.3 Configure context`, `3.4 Wrap-up reminder` — was never touched.)
3. Say what changed shape: step titles and numbers follow the current template
   (`1.3` curates manifests instead of configuring context, `3.4` records and
   archives instead of printing a reminder), and the `specrune-*` slash commands
   that called the CLI are gone — `specrune-next` is reached through the host's
   native skill entry, by asking, or by its own description.
4. Leave `.specrune/spec/`, `tasks/` and `sessions/` untouched. They are project
   data. Old session records keep their old frontmatter as history: an empty
   `platform:` or a missing field is a record of the era, not a defect to
   backfill. One exception: a spec line that tells the reader to run a removed
   subcommand is a false contract, not history — route those to
   `specrune-update-spec` instead of leaving them, since the same sentence that
   sent you here will send the next agent there.
5. If `AGENTS.md` has no SpecRune block, append `assets/agents-snippet.md` with
   the user's permission. A CLI-era install never wrote one — the plugin injected
   the reminder instead — so this is the other half of why such a project's agent
   never knew where the workflow lived.
6. Check `.specrune/.gitignore`. If it ignores `.current-task` it predates the
   rename to `.active-task`, so the bound task is not ignored at all: `git status`
   lists it and `git add .specrune` commits one developer's task pointer. Verify
   with `git check-ignore -v .specrune/.active-task` — silence means the pattern
   is stale, so copy `assets/gitignore` over the file. Skip this when the root
   `.gitignore` already ignores `.specrune/`; the nested file then does nothing.
7. Treat `.specrune/config.yaml` the same way: keep the values something still
   reads — `packages:`, `default_package:`, and
   `spec_check.retired_budget_percent` / `spec_check.exclude` — and drop the rest.
   Keys from the CLI era (`session_commit_message`, `max_journal_lines`,
   `session_auto_commit`, `context_injection`, `prompt_injection`, `hooks`,
   `dispatch`) are read by nothing, and their comments advertise subcommands that
   no longer exist (a `doctor` command, `specs --fix`). With no live key set,
   copying `assets/config.yaml` over it loses nothing.

Run **Spec workflow** afterwards: the spec tree itself is still worth a refresh,
and its gate is what tells the user whether the project is healthy now.

## Initialize

Create this structure. `assets/` is next to this file — copy from it, do not
retype templates.

| Target | Source | Notes |
|---|---|---|
| `.specrune/workflow.md` | `assets/workflow.md` | The project's workflow. Write it as-is first; the team edits it later. |
| `.specrune/config.yaml` | `assets/config.yaml` | All keys optional and commented out; fill `packages:` / `default_package:` when Interactive setup confirmed a monorepo. |
| `.specrune/.developer` | — | One line: the developer's name from Interactive setup. |
| `.specrune/.gitignore` | `assets/gitignore` | Machine-local state. **Add these patterns to the repository's own `.gitignore` too** if `.specrune/` is tracked — a nested `.gitignore` is not respected by every tool. |
| `.specrune/spec/<layer>/` | `assets/spec/layer-index.md` | One `index.md` per layer, named after the split the repository already has (see below). Copy the same skeleton into each. |
| `.specrune/sessions/` | — | Empty; create on first record. |
| `AGENTS.md` | `assets/agents-snippet.md` | Append the block if `AGENTS.md` exists; create the file if not. It is the reminder that makes agents reach for `specrune-next` without being told. If the user does not want their `AGENTS.md` touched, skip it and say what they lose: the workflow then starts only when someone asks what is next or invokes `specrune-next` through the host's native skill entry. |

No `.gitkeep`, no version file, no template-hash manifest — nothing here is
managed by an updater, so nothing needs to track what it wrote.

Which layers? Derive them from the repository, never from a fixed menu. A layer
is a directory whose code obeys one set of rules and where a newcomer could
genuinely get those rules wrong; its name is the directory's own name, not a role
label invented for it.

- **A server, a worker and a shared library** → `spec/server/`, `spec/worker/`,
  `spec/lib/`, or whatever those directories are actually called.
- **A single-purpose repository with no internal split** → one layer named after
  the unit that holds the code (`spec/engine/`, `spec/skills/`, `spec/cli/`), or
  no layer at all: keep the block files directly under `spec/` (`spec/writer.md`,
  `spec/disk-format.md`) and let `spec/index.md` list them in its file table. A
  lone layer whose name is a guess is worse than none — nothing about it is
  anchored to code that exists.
- **`backend` / `frontend`** is one valid pair, not the default. Use it only when
  the repository is literally split that way; a CLI or a data pipeline that calls
  itself `backend` teaches every later session a lie about the architecture.

The skeleton `assets/spec/layer-index.md` is role-neutral: it carries the block
shape, two examples and the fill instructions, and its H1 is a placeholder the
setup replaces with the real layer name. Do not create a layer the project has no
code for — an empty `index.md` for a layer that does not exist is a file later
sessions read as "rules exist here and say nothing".

What the layer decision costs, so the choice is informed: `spec-check.mjs` only
runs the path and anchor scans on files **inside** a layer. A block file kept at
`spec/<file>.md` still gets its `req:` anchors checked, but its backticked paths
are not — root-level prose is allowed to mention paths that live outside the
repository. A layer earns that stricter scan, which is the second reason to
prefer one when the code has a real split.

Record the layers you created, and why the split is the one the code has, in
`spec/index.md`. Do not create a task and do not bind `.specrune/.active-task`:
initialization creates no task, the Spec workflow below fills the specs
directly.

Finally, tell the user in one paragraph what now exists, that the `AGENTS.md`
block is what makes an agent reach for `specrune-next` on its own, and that
`specrune-setup` is safe to re-run for a refresh.

## Spec workflow

1. Inventory what exists:
   ```bash
   rg --files .specrune/spec | sort
   ```
2. Analyze the architecture with the best tools available — language servers,
   search, direct reads, existing docs. See
   [references/repository-analysis.md](references/repository-analysis.md).
3. Decompose by package and layer only where that mirrors the real codebase; do
   not invent a hierarchy the repo does not have.
4. Fill each spec file with concrete patterns, real paths, examples and
   anti-patterns from this project, following
   [references/spec-writing.md](references/spec-writing.md).
5. Make every `index.md` list exactly the files that exist, under a `##` heading
   whose title contains `index`, `guidelines` or `文件清单` — the gate only reads
   inventories in those sections, and silently skips a layer whose heading says
   something else. Then run the gate:
   ```bash
   node <skills>/specrune-update-spec/scripts/spec-check.mjs
   ```
   It reports dangling paths, dangling `req:` anchors, unlisted and listed-but-
   missing files. Fix what it reports; it never rewrites.

## Idempotency

- Never create a bootstrap task. Initialization creates no task; run the Spec
  workflow directly. If an older install left `00-bootstrap-guidelines` — open
  or archived — leave it alone; do not hand-create a replacement.
- Read every existing spec file before editing it. Add or correct only missing
  and stale content; never replace a user-written spec wholesale.
- Read stored facts (`.developer`, `packages:`) first; a second run asks only
  what is missing.
- Preserve the user's `.specrune/config.yaml` and `workflow.md`; do not rewrite
  them to match the templates on a refresh. The one exception is **Legacy
  refresh**: a `workflow.md` that still calls the removed CLI is the old install,
  not the team's prose, and gets replaced; `config.yaml` keeps every value a
  reader still reads and loses only the keys nothing consumes.
- A second run is a refresh: same repository state, same result, no duplicate
  files, no lost edits.

## Operating rules

- A starting template is a starting point, not a contract: delete, rename, split
  or add files as the repository calls for it.
- Prefer source-backed rules over generic advice — every important recommendation
  points at a real file or a repeated local pattern.
- Do not write host-platform-specific instructions unless the project already
  standardizes on that platform.
- Leave no placeholder text, empty headings or copied boilerplate.

## Done criteria

- `.specrune/spec/` describes the project as it exists now.
- Every `index.md` matches the final file set, and `spec-check.mjs` is clean.
- Developer name and package layout are recorded in `.developer` and `config.yaml`.
- Non-applicable template sections are removed, not left as "To fill".
