---
name: specrune-setup
description: Initialize a SpecRune project, or bootstrap/refresh .specrune/spec/ from the codebase. Safe to re-run; an existing project refreshes its spec without re-initializing.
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
| `.specrune/` is missing | Confirm initialization with the user, collect the developer name (suggest `git config user.name`), then run **Initialize**. |
| `.specrune/` exists | Skip Initialize; run **Spec workflow**. |

If both exist, the marker wins: report it and stop unless the user explicitly
asks to enable the project.

## Initialize

Create this structure. `assets/` is next to this file — copy from it, do not
retype templates.

| Target | Source | Notes |
|---|---|---|
| `.specrune/workflow.md` | `assets/workflow.md` | The project's workflow. Write it as-is first; the team edits it later. |
| `.specrune/config.yaml` | `assets/config.yaml` | All keys optional and commented out. |
| `.specrune/.developer` | — | One line: the developer's name. |
| `.specrune/.gitignore` | `assets/gitignore` | Machine-local state. **Add these patterns to the repository's own `.gitignore` too** if `.specrune/` is tracked — a nested `.gitignore` is not respected by every tool. |
| `.specrune/spec/<layer>/` | `assets/spec/backend/` or `assets/spec/frontend/` | Copy the set that matches the project, then delete files that do not apply. |
| `.specrune/spec/guides/` | `assets/spec/guides/` | Cross-cutting checklists, pre-filled. |
| `.specrune/tasks/00-bootstrap-guidelines/` | `assets/bootstrap-prd.md` | Write it to `prd.md`; add the `task.json` below. |
| `.specrune/sessions/` | — | Empty; create on first record. |
| `AGENTS.md` | `assets/agents-snippet.md` | Append the block if `AGENTS.md` exists; create the file if not. It is the reminder that makes agents reach for `specrune-next` without being told. If the user does not want their `AGENTS.md` touched, skip it and say what they lose: the workflow then starts only when someone types `/specrune-next` or asks what is next. |

No `.gitkeep`, no version file, no template-hash manifest — nothing here is
managed by an updater, so nothing needs to track what it wrote.

Which template set? Look at the code: a server, CLI or database lets
`assets/spec/backend/` apply; a browser UI with components and client state fits
`assets/spec/frontend/`. A repository can take both, and most should trim rather
than add: a template describing something the project does not do is worse than a
missing file, because later sessions read specs as ground truth.

Record the choice in the task's `notes`.

The bootstrap task's `task.json`:

```json
{
  "id": "00-bootstrap-guidelines",
  "name": "00-bootstrap-guidelines",
  "title": "Bootstrap Guidelines",
  "description": "Fill in project development guidelines for AI agents",
  "status": "planning",
  "priority": "P1",
  "creator": "<developer>",
  "assignee": "<developer>",
  "createdAt": "<YYYY-MM-DD>",
  "completedAt": null,
  "branch": null,
  "parent": null,
  "children": [],
  "decompose_reason": "Bootstrap is one checklist with no separable, independently acceptable slice.",
  "relatedFiles": [".specrune/spec/"],
  "notes": "Created by specrune-setup; template set: <backend|frontend|both>"
}
```

Do not bind `.specrune/.active-task` — the user decides when to start it.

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

- Never create a second bootstrap task. If `00-bootstrap-guidelines` exists —
  open or archived — leave it alone; do not hand-create a replacement.
- Read every existing spec file before editing it. Add or correct only missing
  and stale content; never replace a user-written spec wholesale.
- Preserve the user's `.specrune/config.yaml` and `workflow.md`; do not rewrite
  them to match the templates on a refresh.
- A second run is a refresh: same repository state, same result, no duplicate
  tasks, no lost edits.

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
- Non-applicable template sections are removed, not left as "To fill".
