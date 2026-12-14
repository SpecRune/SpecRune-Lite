# 吸收 SpecRune 11-28 之后的技能层变更

## Goal

Lite 上次同步停在 SpecRune 的 2026-11-27（`a5123c31` / `5ddde2e4`，决策摘要受控提升）。此后上游改了
`.agents/skills/` 的提交有 11 个，其中 5 项对 Lite 成立——它们回答的正是 Lite 的核心问题：**一个纯
markdown 产品怎么约束自己的文本**。这个父任务把三项改动（文本纪律、评审证明、收尾纪律）分给三个
有序子任务落地。

## Confirmed Facts

- 上游同步基线：本仓 `2bec885`（2026-11-30）覆盖到 `5ddde2e4`。此后改 `.agents/skills/` 的提交：
  `271d474d`/`12193175`/`4b7ccd8e`/`d82408a8`/`dfdc7248`（术语块与 `--terms`）、`a6d2900a`/`0d3f5a9f`/
  `589494da`（tracker）、`770a0028`/`87c354db`（安装器）、`735ff444`/`5458be5c`（agent 文本审核）、
  `53ba1fb5`（review 的 `Proof:` 行）、`b6f70023`（收尾提交随 PR 落地）。
- 判定为 CLI/宿主专属、不吸收的：tracker 五连、npx/pi 安装器、自动升级锁与终端判定、Go 源码注释清理、
  `has-count` 断言（Lite 无 assert fence 求值器）、K12 嵌入副本契约与技能副本刷新（Lite 无嵌入 assets）。
- 术语块 `{#term-<word>}` 暂缓：约定本身是纯 markdown，`spec-check.mjs` 已能校验 `{#slug}` 锚点，但
  上游的 `specs --terms` 投影是 CLI 能力，Lite 只能退回 `rg` 手工查，收益低于成本。
- 上游 `agenttext_gate_test.go` 的五条检查在本仓实测**零违规**：占位符条目 0 处；缺席自述 3 处，全在
  引号内当反例；裸行号 10 处，全是示意路径（`src/foo.go:42`、`path.go:123`），基路径不存在即不报。
  因此闸门可以先上、不需要先改文本。
- 体积基线：上游 skills 类单文件上限是 12288 B，而本仓 `specrune-review/SKILL.md` 为 12751 B、
  `specrune-setup/SKILL.md` 为 14481 B。照抄上游阈值会一上来就红，棘轮基线必须按本仓现状重定。
- Lite 没有 CLI，所以上游靠 `task archive` 拒绝、`session record` 跳过自动提交来强制的收尾纪律，
  在 Lite 只能落成散文。
- Lite 的技能安装是整份替换（README「装到自己的项目」与 `specrune-setup` 的 Legacy refresh 节都写了
  「Skills are replaced wholesale, never patched」）。因此下游项目里的 `specrune-*` skill **不是**
  散文审核面，本仓 `.agents/skills/` 才是。

## Requirements

1. **先有检查，再删散文。** 上游 `agent-text-budget.md` 的第一条结论是「能写成检查的，不写进散文」，
   且检查要先用反例证明会红。顺序反了就是「为更短重写一遍」，而实验结论明确说那个收益没达标。
2. **体积棘轮只许收紧。** 上限按当前占用向上取整定基线，之后任何上调都要在同一次改动里给出理由。
3. **审核面按安装形态划分。** 本仓 `.agents/skills/` 与 `.specrune/spec/` 是审核面；下游项目里被整份
   替换的 `specrune-*` skill 不是。
4. **规则进 SKILL.md，细则进 references。** 这是上游把 `review/SKILL.md` 压回预算内的办法，也是 Lite
   唯一能同时守住「按需加载」与体积棘轮的办法。

## Acceptance Criteria

- [ ] 三个子任务全部 `completed`，且每个子任务自己的验收标准在它自己的 `review.md` 里被逐条核过
- [ ] 收尾时 `task check` 退出 0，`spec-check.mjs` 0 error

## Deliverables

- 三个子任务目录与它们的工件（父任务不写自己的 `design.md` / `implement.md`）

## Out of Scope

- 术语块 `{#term-<word>}` 与 `spec-health` 的 Term drift 信号（理由见 Confirmed Facts）
- 上游的 tracker、安装器、CLI 运行时改动：Lite 没有对应物
- 把上游的 `agenttext_gate_test.go` 逐行搬过来：它是 Go 测试，Lite 要的是零依赖 Node 版本

## Open Questions

- 无。范围已由用户裁定：A+B+C+D+E 全做，F（术语块）不做。

## 覆盖核算

八个类逐条判定（没问过不等于覆盖）：

| 类 | 判定 | 依据 |
|---|---|---|
| Goal & scope | covered | Goal 与 Out of Scope 都写了；范围由用户裁定 |
| Domain & data | covered | 检查项、分组、阈值在子任务的 `design.md` 里定死 |
| Interaction & states | partial | 闸门的退出码与报错形态在子1 AC 里；`--self-test` 的具体输出留给子1 的 `implement.md` |
| Non-functional quality | covered | 体积棘轮就是非功能约束；新检查只读本地文件，CI 时长可忽略 |
| Integration & dependencies | covered | `check-repo.mjs` 与 `spec-check.mjs` 的分层边界在子1 design 的选择 1 |
| Edge cases & failure handling | partial | 围栏/引号/表格/紧邻同级标题由自检夹具覆盖；Windows 路径分隔符列进子1 的收尾清单 |
| Constraints & trade-offs | covered | 零依赖、无 CLI、4 KiB 取整粒度及其理由 |
| Completion signals | covered | 每个子任务自己的 AC + `task check` 退出 0 |

隐式需求七行：

| 行 | 判定 |
|---|---|
| 崩溃后不能丢的数据 | not-applying：没有运行时状态，全部是文件 |
| 敏感/个人数据 | not-applying：不接触 |
| 权限与谁可以做什么 | not-applying：单作者仓库 |
| 审计轨迹 | **applied**：`review.md` 账本与 `Proof:` 行就是审计轨迹，是子2 的整个目的 |
| 失败时用户看到什么 | **applied**：闸门报错必须带文件、行号或字节数，而不是一句「失败」 |
| 谁依赖当前行为 / 兼容保证 | **applied**：下游拿到的是整份替换的副本；模板新增的步骤必须写成「有 PR 流程就做，没有就省略」 |
| 无障碍/本地化/合规 | not-applying |
