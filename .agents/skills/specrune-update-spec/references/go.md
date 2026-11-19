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
Correct: `internal/service/store.go` and the `Slugify` function
```

Write the symbol in prose. Downgrade to a bare file reference only when there
is no symbol to point at.

## Prefer symbol names over file paths

`store.go`'s `Slugify` beats `store.go`, and both beat `store.go:951`. A file
reference can only assert "the file exists"; a symbol name tells the reader
what matters.

## The shapes and what guards them

| You write | Check that judges it |
|---|---|
| `req:<file>#<slug>` | anchor-ref — fails when the anchor is gone |
| backtick repo path, e.g. `` `internal/cli/xxx.go` `` | path-ref — fails when the file is gone |
| `` `path.go:951` `` | line-anchor — warning only; never rely on it |

That is the whole vocabulary. There is no assertion fence and no symbol
counter: the gate checks that references **resolve**, not that the sentence
next to them is still true. A claim about behavior is guarded by a test, not by
a spec mechanism — write the test, and let the spec point at it.

Only `req:` anchors and repo paths fail the gate. When you delete a symbol, the
path reference survives and the spec silently describes something that no
longer splits that way; that is why the spec-update pass rereads the block
instead of trusting a green run.
