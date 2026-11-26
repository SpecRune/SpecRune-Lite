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

- [ ] Replace the example blocks in each layer's `index.md`
- [ ] Fill the layer with this project's real patterns
- [ ] Delete the sections this project has no answer for
- [ ] Run the spec gate clean
---

## The scaffold is a starting shape, not a contract

Each layer ships a single `index.md` — the block shape, two example blocks, an
empty file table. Replace the examples with constraints this project actually
depends on, and delete a sample block once you have substituted your own. A spec
file describing something the project does not do is worse than a missing one —
later sessions read specs as ground truth and will invent architecture to match.

If the layer split the setup chose does not match the code — the repository has
no such directory, or two layers carry identical rules — rename, merge or drop
layers now, and say so. The split is a starting guess from the directory listing,
not a contract; a layer named after nothing in the tree is a place later sessions
read as "rules exist here" and then find nothing to obey.

Do not grow the tree by default. One file per layer until it stops fitting; when
you do add one, update that layer's `index.md` file table so it lists only files
that actually exist. `<skills>/specrune-update-spec/scripts/spec-check.mjs` reports both directions
(`index-ref` for a listed-but-missing file, `index-orphan` for an unlisted one).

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
- cite real file paths, never hypothetical ones;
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
