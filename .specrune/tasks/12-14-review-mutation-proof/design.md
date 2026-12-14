# 设计：Proof 规则的落点与体积腾挪

## 架构与边界

规则进 `SKILL.md`，操作细则进 `references/`。这条分工不是文风偏好，是上游在预算内同时守住「按需加载」
与「细则完整」的唯一办法：`SKILL.md` 每轮都在上下文里，`references/` 只在明确指向时被打开。

`mutation-proof.md` 面向**修复方**（implement 子代理或 inline 的主会话），`SKILL.md` 的 Status 规则面向
**核查方**。两者的读者不同，混在一节里会让 check 角色以为自己也该做变异。

## 数据流与契约

账本多出一种行，位置固定在修复记录下一行：

```markdown
- Fix1 fixed: token refresh now reads the stored expiry
  Proof: mutation — broke src/auth/token.go:88, `refresh_expired_token` red on "token != nil"; restored, diff unchanged
```

三种形态的处置：

| 修复形态 | 处置 |
|---|---|
| 改变运行时行为的 blocker/major | 必须有 `Proof:`，否则停在 `fixed` |
| minor / nit | 读 diff 结案，不需要证明 |
| 无可改坏行为的修复（改名、注释、帮助文案、规范句子） | 读 diff 结案 |

check 轮只做三件事：测试存在、`file:line` 是那处修复、套件现在绿。可以重跑套件，不重做变异——重做变异
就是编辑，而 check 轮零写入是 Green 的硬条件之一。

## 决策摘要

**选择：规则进 SKILL.md 的 Status，细则进 `references/mutation-proof.md`，同时把 `### Decision promotion
check` 搬进 `references/promotion.md` 腾出体积。**

- **原因**：Status 是账本状态机的定义处，规则放这里才能让「标 verified 的人」看见。而 `Decision promotion
  check`（1631 B）只在 Step 4 用一次，是纯粹的判据细则，形状与上游搬走的 Cloud mirror 节相同。
- **代价/权衡**：check 角色在 Step 4 要多打开一个文件。收益是 `SKILL.md` 从 12751 B 降到约 11.9 KB，
  既进棘轮又给后续改动留余量。
- **影响范围**：`specrune-review/SKILL.md`、新增两个 references。
- **重新评估条件**：如果 review 的轮次因为「规则分散在两处」而频繁漏判 Status，就把 promotion 判据搬回
  `SKILL.md` 并另找腾挪对象。

## 体积账（按当前实测）

| 动作 | 字节 |
|---|---|
| 现状 `SKILL.md` | 12751 |
| 搬走 `### Decision promotion check` | −1631 |
| 留 3 行指针 | +320 |
| Status 加 Proof 规则 | +560 |
| 示例里加 `Proof:` 行 + 两处指针 | +150 |
| **预计** | **约 12150**（上限 13312） |

## 备选方案

- **把 ledger 模板搬进 references 腾体积。** 否掉：ledger 是 append-only 账本的形状，写错一次就破坏了
  历史；它必须每轮都在眼前。上游搬的是操作节（Cloud mirror），不是账本。
- **规则只写在 `references/mutation-proof.md`，`SKILL.md` 只留一句指针。** 否掉：标 `verified` 的人读的
  是 Status 规则，不读 references 就去结案了。规则本体必须在状态机旁边。
- **对全部 finding 都要求 Proof。** 否掉：上游统计归档的 63 份 `review.md`，代码类 minor/nit 过半没有
  可改坏的断言。全覆盖只会逼出伪造的证据。
- **让 check 轮自己重做一次变异来验证。** 否掉：那是一次编辑，而「check 轮零写入」是 Green 的硬条件。
  只读证据，必要时重跑套件。

## 兼容性与回滚

- 纯文本改动，回滚 = `git revert`；`mutation-proof.md` 与 `promotion.md` 是新增文件，删掉即回到原状。
- 与 `12-14-agent-text-gate` 的耦合只有体积：棘轮先落地，这里才能算出真实余量。若棘轮最终没上，
  这个子任务不受影响，只是体积账不用算。
