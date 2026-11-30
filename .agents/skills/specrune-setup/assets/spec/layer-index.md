# <Layer> Specs

> Only what the source cannot answer: why it is done this way, what is forbidden,
> and what breaks when a rule is crossed. Signatures, fields, env keys, error
> codes and counts are read from the code — copying them here only creates
> something that rots.

---

## Block shape

One constraint per heading; the heading ends in an anchor (`{#slug}`) so
`req:<file>#<slug>` can point at it. Two parts only:

- **Trigger** — when the block applies.
- **Constraint** — what must hold, and what breaks when someone crosses it.

## Example: atomic write {#atomic-write}

**Trigger** any path that writes a file a later reader trusts.

**Constraint**
- Write a sibling temp file and rename it into place; never overwrite in place.
  A failure halfway leaves half a file, and the reader cannot tell it from an old
  one — there is no error to observe afterwards.

## Example: no leftovers on failure {#no-leftovers}

**Trigger** any failure path of a writer.

**Constraint**
- Remove the temp file when the write fails. A leftover reads as corruption, and
  the atomic-write block above is why the temp file exists at all.

## Index of files in this layer

One file until it stops fitting. Split after 16 KB, or when a second unrelated
subject shows up — and delete first: most of the time what goes is worth more
than what comes. Adding a file means adding a row here, and the row must
**link** the file, not merely name it in backticks: the gate reads markdown
links, so a backticked cell is not a row. Once this table has any row, a
sibling file that no row links is reported as an `index-orphan`. Keep the word
`index` in this heading — the gate finds the inventory table by it.

| File | Covers | Status |
|------|--------|--------|

---

## How to Fill This File

1. Rename the H1 to this layer's real name — the directory already has it.
2. Write what this project **actually does**, not what it should do. Quote real
   code as the example.
3. Delete any section this project has no answer for, and delete the two example
   blocks once you have substituted your own. An empty heading with "To be
   filled" under it is worse than a missing one — it teaches every reader that
   the file is not maintained.
4. Point at the file that owns a fact and state the rule; never copy a
   signature, a field list, an error-code table, a count or a symbol name. Those
   are source facts with no gate behind them: they read fine long after they
   stopped being true. To point at another spec block, write
   `req:<layer>/index#<slug>` — and prefix the package name in a monorepo
   (`req:<package>/<layer>/index#<slug>`), because the gate resolves that token
   from the repository root.
5. Keep history out of the body — how the rule came to be belongs in the session
   record or `design.md`, with one pointer from the block.

**Language**: Write these documents in **English**.
