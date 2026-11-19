# Reference Shapes for TypeScript/JavaScript Specs

A reference in a spec survives only if a machine can still judge it after the
code moves. This file lists the shapes that hold for TypeScript and
JavaScript, and the shapes that rot silently. `spec-check.mjs` evaluates every
one of them.

## Never locate with a line number

Backtick tokens shaped like `src/store.ts:210`, `src/store.ts:210-216` or
`src/store.ts:210/216` are the single worst form: the checker only warns about
the shape itself. If the file gains one line, the number now points at the
next export — or at a symbol that no longer exists — and nothing fails. Line
numbers are the only reference form with **no correctness mechanism at all**.
This is language-independent: `.ts`, `.js`, `.md`, Python — all the same.

Wrong → Correct:

```text
Wrong:   `src/store/slug.ts:41`
Correct: `src/store/slug.ts` and the exported `slugify` function
```

Write the symbol in prose.

## Prefer symbol names over file paths

`slug.ts`'s exported `slugify` beats `slug.ts`, and both beat `slug.ts:41`. A
file reference can only assert "the file exists"; a symbol name tells the
reader what matters.

## The shapes and what guards them

| You write | Check that judges it |
|---|---|
| `req:<file>#<slug>` | anchor-ref — fails when the anchor is gone |
| backtick repo path, e.g. `` `src/store/slug.ts` `` | path-ref — fails when the file is gone |
| `` `src/store/slug.ts:41` `` | line-anchor — warning only; never rely on it |

That is the whole vocabulary, and it is language-independent apart from which
extensions count as a repo path. There is no assertion fence: the gate checks
that a reference resolves, not that the sentence beside it is still true. Pin
behavior with a test, and let the spec name the test.

Non-code references follow the same rule. A URL or a config key is judged only
when it is spelled as a repo path — everything else is prose the gate
deliberately ignores, so do not expect a green run to mean a sentence is
current.
