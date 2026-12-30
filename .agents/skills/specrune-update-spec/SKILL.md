---
name: specrune-update-spec
description: Capture a learned contract, convention or gotcha into .specrune/spec/. Use after a task, bug fix, or when future sessions must know it. Recall "how did we solve X last time", "have we discussed this before", 上次怎么解的, 之前讨论过吗.
---

# specrune-update-spec

> **Project gate**: stop if the repository root lacks `.specrune/`; do not run any step of this skill.

Promote what you learned — from debugging, implementing or discussion — into
the project's specs. Do it when the insight is fresh; the workflow's scheduled
spec-update step is only a checkpoint for what was already learned.

Controlled promotion may automatically write only a structured decision summary
that is cross-task, long-lived, verifiable, currently valid, and has an
unambiguous target, conflict result, and supersedes relation. Otherwise keep it
in the task record and note it in the session record; do not prompt. Never scan
or extract a whole design, write session records or mem
entries, or revisit an archived task; a failed write must not block finish or
archive.

## Controlled promotion procedure

When called from finish, process each structured summary independently:

1. Read the target spec and run `rg -n '<decision token>' .specrune/spec/` and
   `rg -n '<decision token>' .specrune/sessions/ || true` before writing —
   `.specrune/sessions/` may not exist yet, and `rg` then exits 2 with an IO
   error instead of finding nothing. Escalate to the conversation store —
   `node <skills>/specrune-update-spec/scripts/mem.mjs search '<token>'` —
   only for reasoning, never as a gate; the specs and session records are the
   authority.
2. Check the four gates: cross-task, long-lived, verifiable, and currently valid.
   If any gate, target, conflict result, or supersedes relation is unclear, keep
   it in the task record and note it in the session record; do not prompt and do
   not write.
3. If safe, write the smallest contract patch through this existing update-spec
   flow only. Preserve the source task and add `取代：req:<file>#<slug>` when
   replacing a contract; update the old block to a pointer when required.
4. Never copy or filter the whole design, create ADR/decisions, write session
   records or mem entries, or revisit archived tasks. A failed write is
   reported and does not block finish or archive.

## What a spec may say

A living spec is a thin behavior contract: state only what source cannot tell a
reader — the constraint, when it applies, why it exists, and what breaks when
crossed. Never copy signatures, field lists, env keys, error codes, counts,
symbols, versions, line numbers, or internal flow; those belong in code, tests,
assertions, generated views, or task records. If deleting a paragraph leaves
only a fact, delete it; keep the reason, boundary, exception, or consequence.

The one exception is a data format the project has no source for: there the
field table, enum or count *is* the contract (see `req:data/disk-format#task-json-keys`),
and it belongs in the layer file that owns the format.

**A rule a check can decide is not spec prose.** Land the test, linter, type or
assertion first and watch it go red on a deliberate violation — a check that has
never failed proves nothing — and point at it by path or command; keep why and
when to relax in the block. A rule earns a block when it outlives the change — a
command or API promise, cross-layer contract, schema or migration rule, or
invisible infra constraint. Shape:
[references/code-spec-shape.md](references/code-spec-shape.md).
## Process

1. **Name what you learned** — the fact, what it prevents, where it belongs.
2. **Classify it** — design decision / convention / pattern / forbidden
   pattern / common mistake / gotcha.
3. **Search before you write.** A second description is a duplicate or a
   conflict; decide which before writing.
   - Pull out the identifying tokens: command / flag / env key / path /
     function name, and the `{#slug}` you intend to use.
   - `rg -n '<token>' .specrune/spec/` — contracts in force now.
   - `rg -n '<token>' .specrune/sessions/ || true` — how it was decided before
     (the directory may not exist yet; `rg` then exits 2).
   - `node <skills>/specrune-update-spec/scripts/mem.mjs search '<token>'` — the original conversation
     behind a decision, when the session record is not enough. Read
     [references/recall.md](references/recall.md) before the first use: it
     explains what that script can and cannot see.
   - Start with the specs and the session records (committed markdown, cheap,
     deterministic); escalate to the conversation store only for reasoning.
     Say where you looked; a silent "I searched" is indistinguishable from not
     searching.
   - Classify every hit: same subject and rules — extend the block or add a
     `req:` pointer, do not duplicate; same subject, different rules —
     **conflict**, pick the authority, turn the loser into a `req:` pointer or
     mark it deprecated, write the supersedes line; same word, different
     subject — not a conflict, proceed; same concept under two names or one word
     on both sides of a seam — **naming drift**, write a `{#term-<word>}` block
     in the owning file now (the agent records it when it surfaces, never waiting
     for the user; shape and the `Avoid` line in
     [references/code-spec-shape.md](references/code-spec-shape.md#naming-a-concept)).
     `node <skills>/specrune-update-spec/scripts/spec-check.mjs --terms` lists the
     recorded terms so a concept does not get a second name.
   - This is targeted, not an audit. For "is the spec still coherent overall",
     run `specrune-spec-health` first.
   - Pure recall stops once the sources answer; the two-sources table, command
     shapes and stop rules are in [references/recall.md](references/recall.md).
     Skip the search when the context is already in this turn, `prd.md`, recent
     `git log`, or open files — or when you are a sub-agent whose dispatch
     prompt already carries the curated manifests.
   **Before adding a block, check whether the subject already has a retired
   block.** If it does, extend the live block, or replace the retired block's
   body with a pointer and put the new content in the live one — do not open a
   third block beside them. Two blocks on one subject is how a spec starts
   contradicting itself; `anchor-duplicate` and `retired-budget` catch it after
   the fact, but a gate firing is more expensive than checking here.
4. **Read the target file first** — structure, duplicates, the right section.
5. **Write it concrete** — a real example, the `file` path it governs (never a
   symbol name, never a line number — see the language guides below), the why,
   and the cost of crossing the rule. One concept per section. Anchors are declared
   only on `##`, `###` or `####` headings — `{#slug}` on an H1 is invisible to
   the gate, so a document's title cannot be its anchor. Replacing an
   existing block: write `取代：req:<file>#<slug>` (comma-separate several;
   cross-layer `req:<layer>/<file>#<slug>`) and turn the old block into a
   `req:` pointer or add
   `> 已被 req:<file>#<slug> 取代（<date>），保留正文为历史。` The label is for
   readers; the `req:` tokens are what the gate checks. The layer's `index.md`
   holds the authoritative form.
6. **Update the index** if you added a section. The inventory only counts tables
   under a `##` heading whose title contains `index`, `guidelines` or `文件清单`
   — any other heading makes the orphan check skip that layer in silence, so a
   layer whose index is headed `## Files` is effectively unchecked.
7. **Run the gate**:

   ```bash
   node <skills>/specrune-update-spec/scripts/spec-check.mjs
   ```

   Exit 1 means a real error (`index-ref`, `path-ref`, `anchor-ref`,
   `index-orphan`, `anchor-duplicate`). Warnings (`line-anchor`,
   `retired-budget`) and examples (`path-example`) never fail — fix the ones
   worth fixing, do not silence them by deleting the reference. The script is
   read-only: it never rewrites a file and never commits.

When writing references into a spec, read the language guide for the code you
are citing — [references/go.md](references/go.md) for Go, or
[references/typescript.md](references/typescript.md) for TypeScript and
JavaScript. Each covers which reference shapes stay checkable and which rot.

## Where it goes

Implemented feature — the relevant spec file; design decision — the spec's
design-decisions section; subtle bug fix — common-mistakes; reusable pattern —
patterns; gotcha — a warning callout; team convention — quality guidelines;
thinking trigger — a short checklist file in the layer it concerns. "How to
write the code" belongs in a spec layer; "what to consider before writing"
belongs in a checklist that points at specs and never duplicates them. A project
may keep such checklists in `spec/guides/`; `specrune-setup` does not create that
directory. Spec frontmatter (scope/globs/tags) is
display only; what a worker is told to read is chosen by hand via
`implement.jsonl` / `check.jsonl`. [references/targets.md](references/targets.md)
holds the full routing table.

## Out of scope

A spec is read whenever an agent works in its area — the more it costs to read,
the likelier it is skipped. One-off implementation details and
typo-level changes are noise; project-wide rules found in one task's history
should be promoted here; **decision process** stays in the session record or
`design.md` with at most a one-line pointer; **unfixed findings** become their
own task or `task.json` `notes`; **self-reports of absence** ("not yet
reviewed", "to be filled") are not contracts — say what you verified instead.
