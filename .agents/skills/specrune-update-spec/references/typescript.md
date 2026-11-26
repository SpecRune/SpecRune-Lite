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
Correct: `src/store/slug.ts` — slug generation must be deterministic
```

State the behavior the file must satisfy instead of pointing into it.

## A prose symbol name is the shape with no checker

`slug.ts`'s exported `slugify` reads better than `slug.ts` — and is judged by
nothing. `spec-check.mjs` evaluates backtick **paths** (`path-ref`) and `req:`
anchors (`anchor-ref`); a symbol name in prose is neither, so it survives the
rename silently.

This distribution has no assertion fence, so there is no second place to put
the name where a machine would check it. Do not write it:

```text
Wrong:   `slugify` in `src/store/slug.ts` must be deterministic
Correct: `src/store/slug.ts` — slug generation must be deterministic
```

## The shapes and what guards them

| You write | Check that judges it |
|---|---|
| `req:<file>#<slug>` | anchor-ref — fails when the anchor is gone |
| backtick repo path, e.g. `` `src/store/slug.ts` `` | path-ref — fails when the file is gone |
| `` `src/store/slug.ts:41` `` | line-anchor — warning only; never rely on it |
| prose symbol name, e.g. `` `slugify` `` | nothing — do not write it |

That is the whole vocabulary, and it is language-independent apart from which
extensions count as a repo path. The gate checks that a reference resolves, not
that the sentence beside it is still true. Pin behavior with a test, and let the
spec state the rule in words — naming the test function in the spec is one more
name no gate checks.

Non-code references follow the same rule. A URL or a config key is judged only
when it is spelled as a repo path — everything else is prose the gate
deliberately ignores, so do not expect a green run to mean a sentence is
current.

## Same discipline as the Go guide

Everything else in [go.md](go.md) — line numbers never locate, paths and
behavior instead of symbol names — applies here unchanged.
