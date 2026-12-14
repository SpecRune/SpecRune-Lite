# review 的 verified 需要修复方的变异证明

## Goal

Lite 的 review 已经有 `open → fixed → verified` 三态，但「verified 凭什么」是空的：现在只要下一轮
看一眼 diff 就可以标 `verified`。上游用一个真实统计说明了代价——54 轮核查里 6 次「测试绿着但没修好」，
形态固定为：自检函数没接线、说删了其实没删、夹具避开出问题的形状、只测了纯函数。

判据其实早就在（把被测处改坏，用例必须红在断言上），缺的是核查流程里「必须做」这一步。这个子任务把
那一步补进 `review` 的 Status 规则。

## Confirmed Facts

- 上游 `53ba1fb5` 的范围是被账本统计收窄过的：归档的 63 份 `review.md` 里代码类 minor/nit 过半没有
  可改坏的断言。所以规则只覆盖**改变运行时行为的 blocker/major**。
- 上游的三种落地形态：SKILL.md 留规则本体、细则进 `references/mutation-proof.md`、check 轮零写入不变
  （只核对证据、可重跑测试、不重做变异）。
- Lite 的 `review/SKILL.md` 现为 12751 B。子任务 `12-14-agent-text-gate` 落地后 skills 组单文件上限
  按现状向上取整（13 KiB = 13312 B），留给本次改动的余量约 561 B，不够放规则 + 新文件。
- 可搬的现成对象：`### Decision promotion check`（1631 B）是只在 Step 4 用一次的判据细则，形状与
  上游搬走的 Cloud mirror 节相同。
- 不能搬的：ledger 模板（`## Findings` 与 `## Rounds` 的示例，约 2.2 KB）。它是 append-only 账本的
  形状，写错就破坏了账本本身，必须每次都在眼前。
- 上游同时钉了一条还原纪律：只还原自己改的那一处，不用 `git checkout -- .` / `stash` / `reset --hard`，
  因为修复本身常常就是未提交的工作树改动。

## Requirements

1. `SKILL.md` 的 `Status` 规则写明：改变运行时行为的 blocker/major，`verified` 之前要有修复方的
   `Proof:` 行，带 `file:line`、测试名与哪个断言变红；没有这行就停在 `fixed`。minor/nit 与无可改坏
   行为的修复（改名、注释、帮助文案、规范句子）靠读 diff 结案。
2. 新增 `references/mutation-proof.md`：两种证明方式（先红 / 事后变异）、逐步操作、还原纪律、check 只读。
3. check 轮的定义不变：它核对 `Proof:` 行（测试存在、`file:line` 是那处修复、套件现在绿），可以重跑
   套件，不重做变异。
4. 体积在棘轮内：把 `### Decision promotion check` 搬进 `references/promotion.md`，`SKILL.md` 留指针。

## Acceptance Criteria

- [ ] `SKILL.md` 的 `Status` 规则含 `Proof:` 要求、例外范围与「没有这行停在 fixed」，且 `## Rounds` 示例里的 `Fix1 fixed:` 行带 `Proof:`
- [ ] `references/mutation-proof.md` 覆盖两种证明方式、还原纪律与 check 只读，且不含任何 `specrune <子命令>`
- [ ] `task check` 退出 0，`specrune-review/SKILL.md` 字节数不超过 skills 组单文件上限
- [ ] `references/promotion.md` 承接原 `### Decision promotion check` 的全部判据，`SKILL.md` 的指针能解析

## Deliverables

- `specrune-review/SKILL.md`：Status 规则 + 示例 + 两处指针
- 新增 `references/mutation-proof.md` 与 `references/promotion.md`

## Out of Scope

- 要求 minor/nit 也留证明（上游统计说它们过半没有可改坏的断言，要求了只会造假证据）
- 把 Proof 变成机器闸门：它依赖「测试曾红过」这个事实，脚本判不了
- 改 review 的轮次上限、Green 条件或 Candidate/Verdict 分离

## Open Questions

- 无。落点与体积腾挪方案见 `design.md`。
