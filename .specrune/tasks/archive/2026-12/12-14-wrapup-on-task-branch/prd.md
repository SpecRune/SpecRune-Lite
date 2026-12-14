# 收尾提交落在任务分支上，合并归人

## Goal

上游的 Phase 3 之前只有一句「archive 随 PR 合并」，面包屑每轮只念「commit → archive」，于是 `#165` /
`#166` 两个 PR 被代理自己合并，会话记录与归档在合并之后被提交到 master 上——两笔提交绕着这条任务的
review 走了一圈。

Lite 是给下游项目用的脚手架，`workflow.md` 是它拿到的唯一流程副本。这条纪律不在模板里，下游每个项目
都会重犯同一个错误。

## Confirmed Facts

- 上游 `b6f70023` 的做法分三层：workflow 模板写顺序、`finish-work` 写规则、CLI 用 `task archive` 拒绝
  与 `session record` 跳过自动提交来强制。
- Lite 没有 CLI，第三层不存在。能落地的只有前两层——**这条在 Lite 只能靠纪律，没有机器兜底**。
- 上游的规则原文：三笔提交（工作、会话记录、归档）属于任务分支与它的 PR，在合并之前完成；代理最多
  push 与开 PR，不做 `gh pr merge`、不向 base 合并、不向 base push；没有远端或没有 PR 流程的项目省略
  push 与开 PR，收尾提交仍在任务分支上。
- 本仓现状：`assets/workflow.md` 的 `#### 3.3 Commit` 只有一句「commit 代码与规范」，`#### 3.4` 直接
  进入记录与归档，两处都没说合并归谁。
- 体积：`assets/workflow.md` 19425 B、本仓 `.specrune/workflow.md` 19488 B，是 skills 组最大的文件。
  `12-14-agent-text-gate` 定的 4 KiB 粒度上限是 20480 B，本次可加约 1 KB。

## Requirements

1. `assets/workflow.md` 与 `.specrune/workflow.md` 的 Phase 3 首句改成「commit → push 并开 PR → 记录 →
   归档 → push，全部在合并前、在任务分支上；合并是人的动作」。
2. `#### 3.3 Commit` 补：commit 之后 push 任务分支并开 PR（有在线追踪时 body 写 `Closes #<issue>`），
   然后停手——不合并、不向 base 推送。没有远端或没有 PR 流程的项目省略这一步。
3. `#### 3.4` 补：记录与归档在合并前、在任务分支上完成，它们属于这份 PR，不是合并后的两笔补丁。
4. `specrune-finish-work/SKILL.md` 新增「收尾提交去哪」一节，写明两条规则（合并归人、在分支上记录与
   归档）与无远端时的处置。
5. 本仓 spec 记一条：Lite 无 CLI，这条纪律没有机器兜底，只有散文与评审。

## Acceptance Criteria

- [ ] 两份 `workflow.md` 的 Phase 3 都写出了「合并归人」与「记录/归档在合并前、在任务分支上」，且两份措辞一致
- [ ] `finish-work/SKILL.md` 有「收尾提交去哪」一节，含无远端/无 PR 流程的处置
- [ ] `task check` 退出 0，两份 `workflow.md` 仍不含 `specrune <子命令>` 与 `[workflow-state:...]`
- [ ] `assets/workflow.md` 字节数不超过 skills 组单文件上限

## Deliverables

- `specrune-setup/assets/workflow.md` 与 `.specrune/workflow.md` 的 Phase 3
- `specrune-finish-work/SKILL.md` 新增一节
- 本仓 spec 的一条记录（`architecture.md` 的 pull 语义节或 `task-model.md` 的归档节，二选一）

## Out of Scope

- 给 Lite 造一个会拒绝的检查器：那需要读 git 分支状态，属于 CLI 能力，`scope.md#not-in-scope` 已经删掉
  了这类形态
- 改 `review` 的轮次或 Green 条件
- 要求下游项目必须有 PR 流程：模板要写成「有就做，没有就省略」

## Open Questions

- 无。落点三处已定，体积上限由 `12-14-agent-text-gate` 的棘轮给出。
