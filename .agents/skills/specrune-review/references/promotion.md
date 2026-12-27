# Decision promotion check

> For Step 4 of `specrune-review`. The rule itself is one line in SKILL.md; the
> judgement lives here. Writing a promoted rule belongs to `specrune-finish-work`.

For every structured decision summary in `design.md`, choose one outcome: promote
to spec, or keep it in the task record.

Promote only when all of these hold:

- the rule is **cross-task** — it outlives this task,
- **long-lived** — it is not a step on the way to something else,
- **verifiable** — a reader can check whether it is being followed,
- **currently valid** — the code and specs agree with it today,
- the target spec, the conflict result, and the supersedes relation are
  unambiguous.

A one-off implementation detail, an unverified judgment, or a process-only
explanation stays in the task record.

When every condition is clear, record the candidate on the round's `Promote:` line
as `Promote: <summary> → <spec>#<slug>` and leave the write to
`specrune-finish-work` — a round that edits specs cannot be green.

Never scan or extract the whole design, write session records or mem entries, or
revisit archived tasks. If safety is unclear, keep it in the task record and note
it in the session record; do not prompt or block finish or archive.
