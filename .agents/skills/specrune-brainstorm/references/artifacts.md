# Planning artifacts — manifests and depth

A manifest entry is what a sub-agent actually receives. `implement.jsonl` and
`check.jsonl` are plain newline-delimited JSON, one object per line, edited by
hand:

```json
{"file": ".specrune/spec/<layer>/index.md", "reason": "conventions for the code being changed"}
{"file": ".specrune/tasks/11-18-migrate-index/research/parser-shape.md", "reason": "what the current parser does"}
```

- `file` is a spec or research path — **not** a source file. The agent finds
  code with search; what it cannot find is why the code looks like this.
- `reason` is read by the sub-agent and by whoever reviews the task later. "see
  above" and "relevant" are not reasons.
- Both files exist before implementation starts and both carry at least one
  real entry. A task with empty manifests is implemented against the model's
  habits, which is exactly what the spec tree exists to prevent.
- Aim for a handful. A manifest that lists every spec file is a manifest nobody
  read: it costs context and signals nothing.

Artifact depth:

- `prd.md` covers goal and value, confirmed facts, requirements, checkable
  acceptance criteria, out of scope, and blocking open questions.
- `design.md` (complex tasks) covers architecture and boundaries, data flow
  and contracts, compatibility/migration notes, trade-offs, and rollback. When
  there is a real technical decision, it carries a structured decision summary
  (选择 / 原因 / 代价/权衡 / 影响范围 / 重新评估条件) — the only input to
  controlled promotion. The `## Alternatives considered` / `## 备选方案`
  section is mandatory.
- `implement.md` (complex tasks) is an ordered checklist with validation
  commands, risky files / rollback points, and pre-start checks.

Lightweight tasks may stay PRD-only. Complex tasks need all three artifacts.
