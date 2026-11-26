# Frontend Specs

> Only what the source cannot answer: why it is done this way, what is forbidden,
> and what breaks when a rule is crossed. Props, types, hook signatures and state
> shapes are read from the code — copying them here only creates something that
> rots.

---

## Block shape

One constraint per heading; the heading ends in an anchor (`{#slug}`) so
`req:<file>#<slug>` can point at it. Two parts only:

- **Trigger** — when the block applies.
- **Constraint** — what must hold, and what breaks when someone crosses it.

## Example: no fetching during render {#no-fetch-in-render}

**Trigger** any component that loads remote data.

**Constraint**
- Start the load in an effect or a route loader, never during render. A render-time
  fetch re-fires on every pass and turns a page into a request storm, with no error
  to point at.

## Example: failures are states, not throwaways {#error-is-state}

**Trigger** any component that renders a request.

**Constraint**
- Keep the error in state and render it; a caught-and-dropped error leaves a blank
  panel, and the block above explains where the load lives.

## Files in this layer

One file until it stops fitting. Split after 16 KB, or when a second unrelated
subject shows up — and delete first: most of the time what goes is worth more
than what comes. Adding a file means adding a row here: once this table has any
row, a file it does not list is an `index-orphan`.

| File | Covers | Status |
|------|--------|--------|

---

## How to Fill This File

1. Write what this project **actually does**, not what it should do. Quote real
   code as the example.
2. Delete any section this project has no answer for, and delete the two example
   blocks once you have substituted your own. An empty heading with "To be
   filled" under it is worse than a missing one — it teaches every reader that
   the file is not maintained.
3. Point at the file that owns a fact and state the rule; never copy a
   signature, a field list, a type table, a count or a symbol name. Those are
   source facts with no gate behind them: they read fine long after they stopped
   being true. To point at another spec block, write `req:<layer>/index#<slug>` —
   and prefix the package name in a monorepo (`req:<package>/frontend/index#<slug>`),
   because the gate resolves that token from the repository root.
4. Keep history out of the body — how the rule came to be belongs in the session
   record or `design.md`, with one pointer from the block.

**Language**: Write these documents in **English**.
