# Thinking Guides

> Questions worth asking before writing the code.

---

## Why Thinking Guides

Most defects and most accumulated complexity come from something nobody thought
about, not from something nobody knew how to do. These guides are checklists of
the questions that get skipped under time pressure.

---

## Guides Index

| Guide | Purpose | When to Use |
|-------|---------|-------------|
| [Code Reuse Thinking Guide](./code-reuse-thinking-guide.md) | Spot a repeated pattern before it becomes a fifth implementation | When what you are about to write feels familiar |
| [Cross-Layer Thinking Guide](./cross-layer-thinking-guide.md) | Trace data across layer boundaries | When a change touches three or more layers |

---

## Quick Reference: Thinking Triggers

### Cross-Layer

- [ ] Does the change touch three or more layers?
- [ ] Does the data format change between layers?
- [ ] Do several consumers need the same value?
- [ ] Are you unsure which layer a piece of logic belongs to?
- [ ] Are you adding an event kind, a record format, a payload field, or a config key?

→ Read the [Cross-Layer Thinking Guide](./cross-layer-thinking-guide.md)

### Code Reuse

- [ ] Does something like this already exist? (Search before writing.)
- [ ] Is this the second or third place the same rule appears?
- [ ] Are you adding a field that has to be added in several places?
- [ ] Are you changing a constant or a config default?
- [ ] Are you creating a new helper? ← Search first.

→ Read the [Code Reuse Thinking Guide](./code-reuse-thinking-guide.md)

### Reviewing a Change

- [ ] Is the finding verified against the code, or inferred from the diff?
- [ ] Is the flagged data actually untrusted, or internal and already validated?
- [ ] Does a comment say the flagged behaviour is intentional?
- [ ] Does the test still pass if the feature it covers is deleted?

---

## Pre-Modification Rule

> **Before changing any value, search for it first.**

```bash
grep -rn "the_value_you_are_about_to_change" .
```

This one habit prevents most "forgot to update the other place" defects.

---

## Keeping These Specs True {#spec-hygiene}

A spec that points at something which no longer exists is worse than a missing
one: it teaches every reader a fact that has already expired. The
`specrune-update-spec` skill ships a checker that verifies what can be verified
mechanically — file paths, `req:` anchor references, duplicate anchors, and the
share of a file that is struck-through history.

Rules that keep a reference from rotting:

- Point at a **symbol** before pointing at a file. A symbol survives a rename, a
  file path survives a move, a line number survives nothing.
- Never locate code by line number: the next edit shifts it and no check notices.
- State a number next to the code that owns it. A number in prose has nothing
  watching it, so it drifts silently.

---

## How to Use This Directory

1. **Before coding** — skim the guide that matches the change you are about to make.
2. **While coding** — when something feels repetitive, stop and read the reuse guide.
3. **After a bug** — add the question that would have caught it to the relevant guide.

---

## Contributing

Found a "didn't think of that" moment? Add it to the matching guide, as a question
someone can answer, not as a story.
