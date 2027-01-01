# Design

## 交互式 setup 在无 CLI 下怎么落盘

上游的交互式补全靠 `specrune init --developer/--type/--package` 与
`specrune task tracker init` 落盘。Lite 没有写入器，数据层就是文件
（req:architecture#data-contract）：`.developer` 写一行，`config.yaml` 把模板里对应的键取消注释，
其余内容原样保留。因此 Lite 的 Interactive setup 只收集两个仓库答不出的事实：

- **Developer name** → `.specrune/.developer`；空文件先删再写，已存值保留。
- **包划分** → 只在全新初始化（`.specrune/spec/` 缺失）时问；从磁盘推断 monorepo 包并与用户确认，
  有包就写 `packages:` / `default_package:`，单仓保持模板注释状态。

上游的 `--type`（backend/frontend/fullstack）在 Lite 没有落点（没有 `type` 字段也没有消费方），
`external_tracker:` 与 Jev 引导依赖 `specrune task tracker` / `specrune decide`，一并留在 Out of Scope。

## 更名与命令入口的守护

更名与「去斜杠命令」都是纯文本约定，没有运行时报错可依赖；一旦某个技能被重写时抄回旧名，
下游 Agent 会去找不存在的技能或命令。`check-repo.mjs` 新增负向规则 `retiredNameProblems`，
扫描技能树、两份 `workflow.md`、规格树与 `README.md`，命中 `specrune-break-loop` 或
`/specrune-(next|start|finish-work)` 即红；`--self-test` 一抓一放。规则不进 `spec-check.mjs`：
那个脚本随技能下发，只该做引用解析（req:consistency#check-non-goals）。

## Alternatives considered

- **setup 交互式补全照搬上游 CLI 流程**：需要造一个写入器或让 Agent 假装有 `specrune init`，
  两条都违背零 CLI 前提（req:scope#not-in-scope），只搬「先查后问、只补缺失、幂等重跑」语义。
- **更名只改目录、不做全仓引用改名**：引用会悬空在技能、workflow 模板与规格里，下游加载
  `specrune-retro` 的指令指向不存在的技能；全仓改名并加负向门禁一次做完。
- **不搬 setup 参考文档压缩**：语义不变，但 skills 组只剩 1033 B 余量，交互式 setup 的文本会顶到
  上限；压缩同批做掉，顺带补回上游从 12-02 就有、Lite 一直缺的 Naming drift 条目。
- **把 `/specrune-*` 入口改写成别的命令名**：宿主命令文件已在上游删除，Lite 也从来没有这些文件；
  正确说法是宿主原生技能入口或直接说需求。

## Decision summary

- 选择：`specrune-break-loop` → `specrune-retro` 全仓更名；删除斜杠命令说法；setup 加无 CLI 版
  Interactive setup；`check-repo.mjs` 新增旧名/旧命令负向规则并重定体积上限。
- 原因：上游 12-31/01-01 对 Lite 成立的语义改动只有这三项，其余是 CLI 与插件面。
- 代价/权衡：规格树逼近上限，需要带理由重定 spec 总上限；`consistency.md` 门禁清单从十四项变十五项。
- 影响范围：`.agents/skills/**`、`.specrune/workflow.md`、`.specrune/spec/**`、
  `scripts/check-repo.mjs`、`README.md`。
- 重新评估条件：若 Lite 未来引入任何写入器，Interactive setup 的落盘步骤应改由它承担。
