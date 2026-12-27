# Review ledger

## Rounds

### Round 1 — 2026-12-27

Diff: working tree vs HEAD on `feat/12-27-sync-upstream`
Reviewer: main session (inline)
Candidate: green
Verdict: green
New: none
Verified: none

Notes: 逐条核对验收标准与上游 `790a8f30`：

- 两份 `workflow.md`：Core Principles 新增第 8 条「After activation, run to archive」；1.4 写明
  最后一次确认；2.2/2.3 为策略检查点、`never rejected or deferred`、硬死锁规则，删掉「3 轮交账本」；
  3.2 可判定触发 + 提升不清留记录；3.3/3.4 不停下询问。受保护小节一致，无 CLI 痕迹。
- 四个技能与 `promotion.md`：brainstorm/finish-work/review/update-spec 的 `ask once` /
  `stop and prompt` / `otherwise prompt` / `needs the user's agreement` 旧停点已删；
  `specrune-review` 改为 Strategy checkpoint，越界修复记 deferred minor/nit。
- `.specrune/spec/task-model.md` 新增 `#autonomous-after-start` 块并改写受控提升句；`index.md`
  覆盖范围同步；`consistency.md` 门禁 13 项与体积上限同步。
- `scripts/check-repo.mjs` 新增 `checkStaleStops`（7 个旧停点模式，逐行匹配 + 跨行
  `stop and prompt`），self-test 4 抓 1 放；`task check` 退出 0，`spec-check.mjs` 0 error / 0 warning。
- 体积：skills 151857 B（单文件最大 workflow 22138 B）、spec 132311 B（单文件最大
  consistency.md 约 16760 B），上限按实测重定并在注释与 `consistency.md` 写明理由。
