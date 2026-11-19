# Frontend Development Guidelines

> How client-side code is written and organized in this project.

---

## Guidelines Index

| Guide | Description | Status |
|-------|-------------|--------|
| [Directory Structure](./directory-structure.md) | Module organization and file layout | To fill |
| [Component Guidelines](./component-guidelines.md) | Component patterns, props, composition | To fill |
| [Hook Guidelines](./hook-guidelines.md) | Custom hooks, data fetching patterns | To fill |
| [State Management](./state-management.md) | Local state, global state, server state | To fill |
| [Quality Guidelines](./quality-guidelines.md) | Code standards, forbidden patterns | To fill |
| [Type Safety](./type-safety.md) | Type patterns, validation | To fill |

Each file covers one decision area. A file is only worth reading once it states
this project's real practice; the generic advice is already in the model's
training data, and the specifics are what it cannot guess.

---

## How to Fill These Guidelines

For each file:

1. Write down what this project **actually does**, not what it should do.
2. Quote real code from this repository as the example.
3. Delete any section this project has no answer for. An empty heading with
   "To be filled" under it is worse than a missing one — it teaches every reader
   that the file is not maintained.
4. Reference code by the **symbol** that owns the fact, then by its file. Never
   use a line number as a locator: it is stale after the next edit and nothing
   checks it. A symbol name survives a rename; a line number survives nothing.
   For references between spec files, write `req:<file>#<anchor>` — the shared
   hygiene rules are at req:guides/index#spec-hygiene.
5. State numbers a reader can re-check — a count, a limit, a default — and name
   where the number lives in code, so the next reader can tell drift from memory.

Forbidden patterns and recorded mistakes each cost one line and save the next
contributor a repeat; keep the reason they were banned, not the story of finding out.

These files are read by AI assistants and by new team members. Both need the same
thing: enough specifics to produce code that looks like it was written here.

---

**Language**: Write these documents in **English**.
