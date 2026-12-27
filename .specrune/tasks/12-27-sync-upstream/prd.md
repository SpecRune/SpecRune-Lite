# 同步 SpecRune 12-27 自动闭环改动

## Goal

把上游 SpecRune `9198029a..24d7ef0d`（12-27）的 human-on-the-loop 改动同步进 Lite：任务激活后
Phase 2/3 自动跑到底、不再向用户提问；review 第 3 轮仍 red 改为策略检查点；Phase 3 的 spec 更新
改为可判定触发。上游的 CLI / DSH goal / Go 守护测试在 Lite 无对应物，改由本仓的文本门禁守护。

## Confirmed Facts

- 上次同步基线是上游 `9198029a`（`12-26-sync-upstream`）；此后上游唯一语义改动是 `790a8f30`
  （human-on-the-loop）与其归档提交。
- 上游改动触及 `.specrune/workflow.md`（Core Principles 新增第 8 条、Phase 1.4 最后一次确认、
  Phase 2.2/2.3 策略检查点与 blocker/major 不可 reject/defer、Phase 3.2 可判定触发、3.3/3.4
  不停顿）、四个技能（brainstorm / finish-work / review / update-spec）、
  `specrune-review/references/promotion.md`、规格与 DSH goal 技能、Go 守护测试。
- Lite 的 `.specrune/workflow.md` 与 `.agents/skills/specrune-setup/assets/workflow.md` 除
  `spec/guides/` 一行外逐字一致；`check-repo.mjs` 的受保护小节检查要求 `Core Principles` 与
  `Phase 3: Finish` 在两份文件中逐行一致。
- Lite 没有 CLI、没有 DSH goal 插件、没有 Go 测试；文本守护在 `scripts/check-repo.mjs`，每条规则
  带 `--self-test` 反例。
- Lite 规格里对应的契约在 `.specrune/spec/task-model.md`（阶段路由、决策摘要受控提升）；没有
  上游的 `task-workflow.md` / `phase2-review.md`。
- 当前门禁全绿；体积：skills 149529 / 151552 B，spec 130775 / 131072 B。

## Requirements

1. 两份 `workflow.md`：Core Principles 新增「激活后自动闭环」；1.4 写明确认激活是最后一次确认；
   2.2/2.3 去掉「3 轮把账本交给用户」「blocker/major 需用户同意」，改为 blocker/major 只能修到
   下一轮 fresh check 标 `verified`、3 轮 red 是策略检查点（重读、换方案、继续 fresh 轮）、只有
   硬死锁才停；3.2 spec 更新改成可判定触发（现有 spec 句子会因本次改动变错才更新，否则在会话
   记录写 `no spec sentence goes stale`），提升不清留任务记录与会话记录、不 prompt；3.3/3.4 明确
   不再停下询问。
2. 技能同步：brainstorm 提升不清留记录并写会话记录；finish-work 不再 ask once（只归档绑定任务，
   其它已完成任务列会话记录；不确定 dirty path 按无关处理并记录；提升不清留记录）；
   review 策略检查点 + blocker/major 不可 reject/defer + 越界修复记 deferred minor/nit 并写
   next step；update-spec 与 `references/promotion.md` 不再 prompt。
3. 规格与门禁：`task-model.md` 记录激活后自动闭环契约（含非目标与守护），`index.md` 同步覆盖
   范围；`scripts/check-repo.mjs` 新增一条规则禁止旧停点回流（`hands the ledger to the user`、
   `needs the user's agreement`、`otherwise prompt`、`ask once`、`stop and prompt`、
   `hand the ledger`），带 self-test 反例；`consistency.md` 门禁清单同步。
4. `task check` 退出 0；按实测守住或重定体积上限。

## Acceptance Criteria

- [ ] 两份 `workflow.md` 与上游 `790a8f30` 的语义一致（无 CLI 痕迹、受保护小节一致），不再出现「交给用户 / 3 轮停下」旧停点
- [ ] brainstorm / finish-work / review（含 `references/promotion.md`）/ update-spec 同步新契约，不再出现 `ask once` / `prompt` 旧停点
- [ ] `.specrune/spec/task-model.md` 记录自动闭环契约、`index.md` 同步覆盖，`consistency.md` 与 `check-repo.mjs` 新增旧停点规则且 self-test 覆盖
- [ ] `task check` 退出 0，`spec-check.mjs` 0 error / 0 warning

## Deliverables

- `.specrune/workflow.md` 与 `.agents/skills/specrune-setup/assets/workflow.md`
- `.agents/skills/specrune-{brainstorm,finish-work,review,update-spec}/`（含 review 参考文档）
- `.specrune/spec/` 与 `scripts/check-repo.mjs`

## Out of Scope

- 上游 CLI 命令（`task start` / `task finish`）、DSH goal 插件、Go 守护测试（Lite 无对应物）
- 上游 workflow 的 `[workflow-state:...]` 面包屑
- 与自动闭环无关的措辞微调（如 review Step 2/3/5 的句子压缩）

## Open Questions

- 无。
