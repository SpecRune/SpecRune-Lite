---
name: specrune-brainstorm
description: Turn a request into requirements and planning artifacts. Use when requirements are unclear, prd.md is missing or stale, before implementation starts, or asked to brainstorm/refine scope.
---

# specrune-brainstorm

> **Project gate**: stop if the repository root lacks `.specrune/`; do not run any step of this skill.

## Planning contract (non-negotiable)

- Build, implement, fix, refactor, or "go ahead" is not approval to leave
  planning; consent to create a task is not approval to implement it either.
- Every non-trivial task needs at least one user response after the request;
  with nothing to clarify, that response must approve the final planning
  summary below. A dispatch prompt that explicitly pre-approves the plan counts
  as that response — record it in `prd.md`, because an approval with no source
  is indistinguishable from an agent deciding for itself.
- While a user-owned product, scope, UX, compatibility, risk, or acceptance
  decision is unresolved: end the turn with exactly one highest-value
  question; do not edit product code and do not start implementing.

## Evidence rule (non-negotiable)

If the repository can answer it — code, tests, configs, docs, specs, task
history, past sessions — explore instead of asking. Ask only for product
intent, preference, scope, risk tolerance, or decisions inspection leaves
ambiguous. Existing patterns are evidence, not decisions.

## Preconditions

Use after the user agreed the work deserves a task, when ready to plan.
With no task yet, create the directory and its `task.json` by hand:

```bash
mkdir -p .specrune/tasks/<MM-DD-slug>      # PowerShell: New-Item -ItemType Directory -Force .specrune/tasks/<MM-DD-slug>
```

```json
{
  "id": "<MM-DD-slug>",
  "name": "<MM-DD-slug>",
  "title": "<title>",
  "description": "<one-sentence summary>",
  "status": "planning",
  "priority": "P2",
  "creator": "<developer>",
  "assignee": "<developer>",
  "createdAt": "<YYYY-MM-DD>",
  "completedAt": null,
  "branch": null,
  "parent": null,
  "children": [],
  "depends_on": [],
  "decompose_reason": null,
  "relatedFiles": [],
  "notes": null
}
```

The slug is ASCII letters, digits and hyphens; the directory name and `id` are
the same string. Then write `prd.md` in that directory.

Activation is step 1.4 in `.specrune/workflow.md`: only when the user agrees to
start do you flip `status` from `planning` to `in_progress` **and** write
`.specrune/.active-task` (one line: `tasks/<MM-DD-slug>`). Neither alone is
activation.

## Decomposition decision (gate, not advice)

Before writing `prd.md`, decide the task shape and record it. The default
thresholds: more than **5** checkboxes under `## Acceptance Criteria` /
`## 验收标准`, or more than **3** list items under `## Deliverables` /
`## 交付物`, means the task must be decomposed or must carry an explicit
reason — a PRD that big is usually several acceptable outcomes wearing one
title. A task may override the threshold with `meta.decompose_threshold` in
`task.json` (`"6/4"`).

Pick exactly one shape, then continue:
one task (with `decompose_reason`), parent plus ordered children, or unrelated
siblings. [references/decomposition.md](references/decomposition.md) holds the
rules and the field shapes.

## Planning flow

1. Capture the request and initial facts in `prd.md`.
2. Record the decomposition verdict before requirements: children, or one
   `decompose_reason`. Revisit if the PRD grows past the threshold.
3. Inspect evidence: code, tests, configs, docs, specs, related tasks and
   research, `rg` over `.specrune/sessions/`. If it needs 5+ files, leaves the
   repo, or crowds out this session's context, hand it to `specrune-research` —
   dispatched as a sub-agent, or run in this session when the question is small
   (see [references/dispatch.md](references/dispatch.md)).
4. Sort findings into confirmed facts / open product intent / open scope-risk
   decisions / out-of-scope. Apply both checklists from
   [references/coverage-checklists.md](references/coverage-checklists.md). If
   scope widens past the threshold, go back to step 2.
5. If a user-owned decision remains, ask one highest-value question with your
   recommendation and the trade-off, then stop; no implementation this turn.
6. After each answer, update `prd.md`, recompute the inventory, and repeat
   from step 4.
7. With no decision left, create or update `design.md` / `implement.md` for
   complex tasks.
8. Run the convergence gates, present the summary, and stop. Only explicit
   approval authorizes activation (1.4 in `.specrune/workflow.md`) and
   implementation; repeat the final review if artifacts change.

## Question rules

One question per message: the decision, why it matters, your recommendation,
and the trade-off. Do not ask process questions ("should I search?") — do the
evidence work. Never choose a product decision for the user. When evidence and
the request resolve everything, go to the final summary — still requires
explicit approval. Intent questions ("what are you trying to achieve?", "what
would make this a failure?") are **open-ended**: no option menu that anchors
the user. Recommendation plus trade-off is for genuinely exclusive options,
not for discovering intent.

## Artifact rules

- `prd.md` — **Goal**, **Confirmed Facts**, **Requirements**, **Acceptance
  Criteria**, **Deliverables**, **Out of Scope**, **Open Questions**. The two
  headings the decomposition gate reads must be exactly `## Acceptance Criteria`
  (or `## 验收标准`) and `## Deliverables` (or `## 交付物`); `- [ ]` items for
  acceptance, plain `-` / `1.` deliverables; any other heading counts zero.
- `design.md` (complex tasks) — architecture/boundaries, data flow/contracts,
  compatibility/migration, trade-offs, rollback. When there is a real technical
  decision, add a structured decision summary with **选择**, **原因**,
  **代价/权衡**, **影响范围**, and **重新评估条件**. One section must be headed
  exactly `## Alternatives considered` (or `## 备选方案`): a design that never
  names what it rejected is a description, not a decision. The summary is the
  only input to controlled promotion: only a cross-task, long-lived, verifiable,
  currently valid rule with an unambiguous target spec, conflict result, and
  supersedes relation may be auto-written to an existing spec. Do not scan or
  extract the whole design; otherwise keep it in the task record and note it in
  the session record.
- `implement.md` (complex tasks) — ordered checklist, validation commands,
  risky files/rollback points, pre-start checks; not a manifest replacement.

Lightweight tasks may stay PRD-only. Complex tasks need all three artifacts,
and both manifests need at least one real spec/research entry before
implementation starts — a task that lists nothing will be implemented against
the model's habits. Manifest shapes: [references/artifacts.md](references/artifacts.md).

## Convergence gates

Before presenting the final summary, verify:

- user outcome, product value, and in/out-of-scope behavior are explicit
- the decomposition decision is recorded (children, or `decompose_reason`)
- acceptance criteria describe observable outcomes
- user-owned product/scope/UX/compatibility/risk decisions are resolved
- blocking open questions are empty and anti-goals are explicit — what would
  make this delivery a failure even if it runs
- technical unknowns researched (a research dispatch counts) or
  deferred without changing MVP behavior
- `prd.md` convergence pass: repeated facts collapsed, no lost anchors,
  decisions, or acceptance mappings
- every coverage-taxonomy class covered or deferred, each deferred item
  recorded in `## Open Questions` / `## Out of Scope`
- the implicit-requirements sweep walked row by row, each row applied /
  not-applying / deferred — no blanks

Checklists: [references/coverage-checklists.md](references/coverage-checklists.md);
these gates restate them as pass/fail. The final summary shows Goal, In Scope,
Out of Scope, Acceptance Criteria, Key Decisions, Risks / Deferred items, and
artifact status.
