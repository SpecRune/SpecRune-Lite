# Reference Shapes for Go Specs

A reference in a spec survives only if a machine can still judge it after the
code moves. This file lists the shapes that hold for Go code, and the shapes
that rot silently. `spec-check.mjs` evaluates the references written in spec
files; `req:` markers in Go comments are a SpecRune-repo convention and are not
part of the product scan.

## Never locate with a line number

Backtick tokens shaped like `path.go:123`, `path.go:123-130` or
`path.go:123/140` are the single worst form: the checker only warns about the
shape itself. If the code gains one line, the number now points at the next
function — or at a symbol that no longer exists — and nothing fails. Line
numbers are the only reference form with **no correctness mechanism at all**.

Wrong → Correct:

```text
Wrong:   `internal/service/store.go:951`
Correct: `internal/service/store.go` — slug generation must be deterministic
```

State the behavior the file must satisfy instead of pointing into it.

## A prose symbol name is the shape with no checker

`store.go`'s `Slugify` reads better than `store.go` — and is judged by nothing.
`spec-check.mjs` evaluates two things in a spec file: backtick **paths**
(`path-ref`) and `req:` anchors (`anchor-ref`). A symbol name written in prose
is neither, so it keeps reading fine after the rename; the only person who
notices is a reader who happens to run `rg`.

This distribution has no assertion fence and no symbol counter, so there is no
second place to put the name where a machine would check it. That makes the
rule here stricter than "prefer paths": do not write the name at all.

```text
Wrong:   `Slugify` in `internal/service/store.go` must not allocate
Correct: `internal/service/store.go` — slug generation must not allocate
```

A claim about behavior is guarded by a test, not by a spec mechanism — write
the test, and let the spec state the rule in words.

## The shapes and what guards them

| You write | Check that judges it |
|---|---|
| `req:<file>#<slug>` | anchor-ref — fails when the anchor is gone |
| backtick repo path, e.g. `` `internal/cli/xxx.go` `` | path-ref — fails when the file is gone |
| `` `path.go:951` `` | line-anchor — warning only; never rely on it |
| prose symbol name, e.g. `` `Slugify` `` | nothing — do not write it |

That is the whole vocabulary. The gate checks that references **resolve**, not
that the sentence next to them is still true.

## Non-Go notes

None of this file's discipline extends less strictly to other languages: for
anything outside Go, see [typescript.md](typescript.md). The reference shapes
(`req:`, path, line-anchor) are language-independent apart from which
extensions count as a repo path.
