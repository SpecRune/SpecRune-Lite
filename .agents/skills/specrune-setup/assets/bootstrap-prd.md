# Bootstrap: fill this project's guidelines

**You (the AI) are running this task; the developer does not need to read it.**

`.specrune/` exists but its spec is still scaffolding. Your job is to replace that
scaffolding with this repository's real conventions. Every later session starts by
reading these files, so an empty spec is not neutral — it is an instruction to
write generic code.

Open with one short greeting. Then find out whether the repository already has
convention docs (see Step 1) and drive the rest conversationally. Do not dump the
whole checklist at once.

---

## Status

- [ ] Decide which template files survive
- [ ] Fill each survivor with this project's real patterns
- [ ] Trim `index.md` files to the surviving set
- [ ] Run the spec gate clean

---

## Templates are a starting point, not a contract

The scaffolded files are a **candidate set** for a typical project of this type.
Delete every one with no counterpart in this repository: a backend with no
database should not ship `spec/backend/database-guidelines.md`; a frontend with no
client state library should not ship `spec/frontend/state-management.md`. A spec
file describing something the project does not do is worse than a missing one —
later sessions read specs as ground truth and will invent architecture to match.

When you delete or rename a file, update that layer's `index.md` so it lists only
files that actually exist. `<skills>/specrune-update-spec/scripts/spec-check.mjs` reports both directions
(`index-ref` for a listed-but-missing file, `index-orphan` for an unlisted one).

`spec/guides/` ships pre-filled with general thinking guides. They are
customize-or-remove, not fill-from-scratch.

---

## Step 1: Import what already exists

Search for convention docs before writing anything from scratch — it is faster and
more accurate.

| File | Tool |
|------|------|
| `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md` | Codex / Claude Code / agent tools |
| `.cursorrules`, `.cursor/rules/*.mdc` | Cursor |
| `.windsurfrules`, `.clinerules` | Windsurf, Cline |
| `.github/copilot-instructions.md` | GitHub Copilot |
| `CONTRIBUTING.md` | General project conventions |
| `.editorconfig` | Formatting rules |

Extract the rules that still describe the code, and drop the ones that are stale —
an inherited rule that is no longer true is a trap, not a spec.

## Step 2: Analyze the code for what the docs miss

For each spec file that survives:

- find 2–3 real examples of the pattern in this repository;
- cite real paths and symbols, never hypothetical ones;
- document the anti-patterns the code clearly avoids;
- prefer an invariant call sites assume over a style preference.

## Step 3: Document reality, not ideals

Write what the code **does**, not what it should do. If the team has known tech
debt, record the current state; improving it is a separate task, not a bootstrap
concern.

---

## Why specs at all

A task carries `implement.jsonl` and `check.jsonl` — the lists of spec and
research files the implementing and reviewing passes read. Nobody pastes spec into
a prompt by hand; the manifests are the mechanism, and the spec files are what
they point at. Source of truth: `.specrune/spec/`.

---

## Completion

When the checklist is done with real examples (no placeholders):

1. run `node <skills>/specrune-update-spec/scripts/spec-check.mjs` and fix what it
   reports;
2. set `status` to `completed` and `completedAt` to today in `task.json`;
3. move this directory to `.specrune/tasks/archive/<YYYY-MM>/`;
4. clear `.specrune/.active-task`.

Every developer who joins later gets a `00-join-<slug>` onboarding task instead of
this one.
