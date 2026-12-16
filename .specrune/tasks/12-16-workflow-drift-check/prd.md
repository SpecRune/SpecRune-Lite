# 两份 workflow 的受保护小节加机械一致性检查

## Goal

补上 `12-16-absorb-upstream-discipline` 评审留下的 F1：`scripts/check-repo.mjs` 的 `checkWorkflowTemplates()` 目前只查
CLI 时代指纹，不比对下发模板（`specrune-setup/assets/workflow.md`）与本仓副本
（`.specrune/workflow.md`）的正文。同步上游纪律时「两份措辞一致」只能靠评审逐行 diff；把受保护的
小节变成机械检查，分叉在引入的那次改动里就红。

## Confirmed Facts

- `scripts/check-repo.mjs` 的 `checkWorkflowTemplates()` 只对两份 workflow 扫 `CLI_SURFACE` 与
  `BREADCRUMB`，不比较两份文本。
- 两份 workflow 的 `## Core Principles` 与 `## Phase 3: Finish` 两节逐行一致；`## The data layer`
  合法地不同（本仓副本多 `spec/guides/` 一行），所以只能比指定小节，不能整文件比。
- `.specrune/spec/consistency.md` 的「技能格式门禁」写着检查形状「十一项」，第 5 条是 workflow
  指纹检查；加检查必须同步这条清单与计数。
- 自检夹具在 `check-repo.mjs` 的 `selfTest()`：每条规则一抓一放，纯函数接收文本便于当夹具。
- 体积：`consistency.md` 16161 B（单文件上限 16384），spec 组 130349 B（上限 131072）；新增文字
  只放得下约 220 B，超了要同步压紧。

## Requirements

1. 新增纯函数比较两份 workflow 文本的两个受保护小节 `## Core Principles` 与
   `## Phase 3: Finish`：去 CRLF、忽略节尾空行后逐行相等；缺节或不一致返回可读问题（不一致时给两
   份文件的首处差异行号）。
2. `checkWorkflowTemplates()` 调用它，问题带本仓副本路径报告。
3. `selfTest()` 增夹具：两节不一致要抓到、任一份缺节要抓到；只有 `## The data layer` 不同要放过。
4. `.specrune/spec/consistency.md` 门禁清单加第 12 条并改计数为「十二项」，两个体积上限仍满足。

## Acceptance Criteria

- [ ] 受保护小节不一致或缺节时门禁报错（self-test 抓到）
- [ ] 只在未受保护小节有差异时不报（self-test 放过）
- [ ] `task check` 退出 0（含 `--self-test` 与 `spec-check.mjs` 0 error）
- [ ] `consistency.md` 列出第 12 条，文件 ≤ 16384 B，spec 组 ≤ 131072 B

## Deliverables

- `scripts/check-repo.mjs`
- `.specrune/spec/consistency.md`

## Out of Scope

- 比对两份 workflow 的全文（`## The data layer` 允许本仓差异）
- 把检查搬进 `spec-check.mjs`（它随技能下发，属于下游，检查只属于本仓门禁）

## Open Questions

- 无。
