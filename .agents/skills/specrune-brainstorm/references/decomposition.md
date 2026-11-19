# Decomposition decision — shapes and fields

Read this when the gate in SKILL.md says to decide the task shape. Pick
exactly one:

| Shape | When | How |
|---|---|---|
| One task | Slices are not independently acceptable, or there are none | Set `decompose_reason` in `task.json` to one sentence saying what finishes it |
| Parent + children, ordered | Slices relate: one cannot be accepted before another | Create the parent directory, then each child directory with `parent` set; list the ordering in the child's `depends_on` |
| Siblings, no parent | Slices are unrelated and independently acceptable | Create each on its own — no `parent`, no `depends_on` |

Every task is a directory under `.specrune/tasks/`, named `<MM-DD-slug>`:

```text
.specrune/tasks/
  10-25-rewrite-parser/
    task.json          parent: null, children: ["10-25-parse-lexer", "10-25-parse-ast"]
    prd.md
  10-25-parse-lexer/
    task.json          parent: "10-25-rewrite-parser", depends_on: []
    prd.md
  10-25-parse-ast/
    task.json          parent: "10-25-rewrite-parser", depends_on: ["10-25-parse-lexer"]
    prd.md
```

- `parent` and `depends_on` hold **directory names**, not titles. `depends_on`
  only ever names siblings under the same parent.
- The parent's `children` array must list its children; that is what makes the
  tree readable without scanning every directory. Keep both sides in sync — a
  one-sided link is worse than none, because it looks authoritative.
- `canceled` does not satisfy a dependency. A child that depends on an
  abandoned slice stays blocked on purpose: re-decide it, do not let it start.
- A parent is a container: it is finished only when every child is `completed`.
  While children remain, the loop's entry point is the first child whose
  dependencies are all satisfied — read `task.json` files, do not guess.
- A child that turns out to need its own PRD-level decisions is a signal the
  decomposition was wrong; say so and reconsider instead of stretching the
  parent's PRD.

`decompose_reason` is required whenever a task has no children and its PRD
exceeds the threshold (see SKILL.md). It is not a formality: "one task, because
the parser and the AST cannot be delivered separately — neither compiles alone"
is a decision; "small change" is not.
