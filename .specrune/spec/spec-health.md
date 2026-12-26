# 规格健康度：只报告的指标与体检台账

> 前两节由 `spec-check.mjs` 计算（req:consistency#check-command-surface），都不影响退出码；
> 第三节是 `specrune-spec-health` 语义体检的 findings 台账，靠人读与写，脚本不碰。
> 语义层面的"规格说得对不对"不在这里——那是 `specrune-spec-health` skill 的事。

## 历史沉积预算 {#retired-budget}

**规则**：单个规格文件的退役块行数，占该文件非空行数的比例 ≥ 10% 时，报一条 `retired-budget`
warning。比例取整向下（`Math.floor`），所以 9.9% 不报。

**怎么算"退役块"**——只认两种形态，都必须能被机器判定：

1. 标题含「已废弃」「退役」「墓碑」之一的 `##`–`####` 块（从该标题到下一个同级或更高级标题为止）；
2. 块内某个 `>` 引用行，剥掉 `>` 与前导 `**` 之后以「已被」或「墓碑」开头——即
   `> 已被 req:<file>#<slug> 取代（<日期>），保留正文为历史。` 这种指针行。

刻意**不认** `> 已废弃`：活动散文里这个短语太常见，认它会把正常讨论判成墓碑。

围栏里的伪标题不算块边界（否则代码示例里的 `## ` 会把文件切断）。

**为什么是 warning 不是 error**：刚退役一个大块是合法的瞬态——你今天把三条规则合并成一条，
留下的历史在明天被清理。做成 error 会逼人为了转绿去删正文，而那正是这条规则想防的反面
（req:consistency#finding-severity）。

**阈值可覆盖**：`.specrune/config.yaml` 的 `spec_check.retired_budget_percent`，缺省 10。
调低会很吵；调高等于放弃这条提醒。

**来历**：清理后全仓实测 0.6%，清理前 `consistency.md` 一人占 17%；10% 卡线当时抓出 6 个文件，
后来都被重写——这正是这条 warning 的用途：先指出"该重写"。

**写法上的坑**：两个指标所在的小节都要用 `##` 二级标题。用 `###` 会被算进上级块，
把整节的正文一起记成"退役内容"。

## 规格树体积 {#spec-tree-baseline}

体积不走闸门，只走 `--json`（req:consistency#json-shape）。人读输出只报 errors / warnings /
examples 与按 code 的分布，**没有体积那一行**——旧的 CLI 形态每次运行都打一行树体积，那是
另一套实现，别再按它写文档。

`stats` 里可用的字段：

| 字段 | 含义 |
|---|---|
| `files` | 参与检查的规格文件数（闸门排除的树不算） |
| `bytes` / `lines` | 总体积 |
| `blocks` | 标题块总数 |
| `retiredBlocks` / `retiredLines` | 退役块数与行数，`retired-budget` 的分子 |
| `largest` / `largestBytes` | 最大的单文件与它的字节数 |
| `refs` | 参与校验的引用条数 |
| `errors` / `warnings` / `examples` | 三档 finding 计数 |

数字会变，别把它当基线去比。看一眼就够的用法是**趋势与分布**：

- `largestBytes` 单文件超过总量三分之一，说明这一份在吞细节，该拆或该删。
- `refs` 掉得比 `files` 快，说明文件之间不再互相指认——本仓的规格靠引用保持连通。
- `retiredLines` 长期不为 0，说明有人在用墓碑代替删除（req:index#index-rules 的书写纪律）。

**为什么不设闸门**：体积不是质量问题；没有闸门就没有"为了过闸门而拆文件"的作弊动机。

## 语义体检台账 {#spec-health-ledger}

`specrune-spec-health` 每轮把 finding 记入 `.specrune/.state/spec-health/findings.jsonl`，
一行一个 JSON 对象。`.state/` 是机器本地、可丢弃的（req:data/disk-format#machine-local）：
删了只丢历史，不丢状态。

| 字段 | 含义 |
|---|---|
| `key` | 稳定键：规格文件 + 锚点 + 问题摘要；同一条 finding 重复出现沿用同一个键 |
| `status` | `accepted` / `false-positive` / `deferred` / `fixed` |
| `evidence` | 判定依据（代码/测试位置或引文） |
| `date` | `YYYY-MM-DD` |

台账的读写规则（先读再定范围、不无新证据重开、停在 0 个 `accepted` 矛盾）在
`specrune-spec-health` skill 里；这里只定格式。
