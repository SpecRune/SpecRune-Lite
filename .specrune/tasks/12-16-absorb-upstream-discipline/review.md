# Review ledger

Diff: working tree vs `main` (`369d64c`)
Mode: inline (`inline: weaker freshness`)

## Findings

### F1 · minor · .agents/skills/specrune-setup/assets/workflow.md:39

Evidence: 两份 workflow 的 Core Principles 没有机械一致性检查——`check-repo.mjs` 的
`checkWorkflowTemplates()` 只查 CLI 时代指纹，不比对两份副本。上游在 Go 侧用
`workflow_consistency_test.go` 守住模板与安装副本，Lite 没有对应物，这一轮的「两份措辞一致」
只靠本次比对。

- R1 deferred: 本任务交付物不含新检查，且新检查要带反例与 `--self-test` 夹具，属于独立改动。
  下一次同步若再改 Core Principles，靠逐行 diff 复核。

## Rounds

### Round 1 — 2026-12-16
Diff: working tree vs main (`369d64c`)
Reviewer: main session (inline)
Candidate: green
Verdict: green
New: F1
Verified: none
Promote: none
Notes: 只读复核，未改任何代码/规格/工件。残余前缀字样只出现在 sessions.md 说明「老记录不回填」的两行，
与上游 `sessionrecord_test.go` 的判据同向。体积：`assets/workflow.md` 20282 ≤ 20480，skills 组
153164 ≤ 155648。

## Acceptance criteria

| Criterion | Evidence |
|---|---|
| 两份 workflow 的 Core Principles 都含新增两条且措辞一致 | `git diff` 两份新增块逐行相同（6、7 两条），Phase 3 与其余段落未动 |
| `finish-work/SKILL.md` 含「只声称跑过的检查，未验证项写明原因」，模板 Testing 示例无 `[OK]` | 第 52-54 行一句；模板第 86-90 行三条原样条目；`git grep '\[OK\]'` 在 skills 下 0 命中 |
| `recall.md` 含项目文件优先于记忆那段 | 第 15-16 行新增两行 |
| `.specrune/spec/sessions.md` 不再要求 `[OK]` / `[FAILED]` 前缀，示例与规则一致 | 示例三条原样；规则改为原样写 + 未验证写法 + 老记录不回填；`git grep` 只剩这两行说明 |
| `task check` 退出 0 | `node scripts/check-repo.mjs --self-test` 全过；`check-repo.mjs` 退出 0；`spec-check.mjs` 0 error |
