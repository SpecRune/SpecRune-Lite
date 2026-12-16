# Review ledger

Diff: working tree vs `main` (`369d64c`)
Mode: inline (`inline: weaker freshness`)

## Findings

无。

## Rounds

### Round 1 — 2026-12-16
Diff: working tree vs main (`369d64c`)
Reviewer: main session (inline)
Candidate: green
Verdict: green
New: none
Verified: none
Promote: none
Notes: 只读复核。真实漂移探针：改 `.specrune/workflow.md` 的 `**Files are the state.**` 一处 → 门禁报
`.specrune/workflow.md: 「## Core Principles」与模板不一致：模板第 36 行 vs 本仓第 36 行`、退出 1；
还原后退出 0。`workflowSection()` 在下一个 `#`/`##` 标题处截断（`###`/`####` 留在节内，Phase 3 的
步骤完整参与比对），CRLF 先归一，节尾空行不参与比对；受保护节外（`## The data layer`）的差异有放过
夹具。体积：`consistency.md` 16307 ≤ 16384，spec 组 130343 ≤ 131072。

## Acceptance criteria

| Criterion | Evidence |
|---|---|
| 受保护小节不一致或缺节时门禁报错 | self-test：原则不一致、Phase 3 不一致、缺节三条 `wants` 全过；真实漂移探针退出 1 |
| 只在未受保护小节有差异时不报 | self-test：`只用未受保护节有差异` 与 `CRLF 不算差异` 两条 `quiet` 全过 |
| `task check` 退出 0 | `--self-test` 全过；`check-repo.mjs` 退出 0；`spec-check.mjs` 0 error |
| `consistency.md` 第 12 条与体积 | 清单「十二项」+ 第 12 条；`6–12 为什么不进 spec-check.mjs` 同步；16307 ≤ 16384，130343 ≤ 131072 |
