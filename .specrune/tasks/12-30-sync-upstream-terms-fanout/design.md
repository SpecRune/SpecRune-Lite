# Design

## 术语块与 `--terms`

上游的词表是 `specrune specs --terms` 的只读投影，和 `specs --check` 共用标题/锚点解析与围栏
排除。Lite 已有同一套解析器在 `spec-check.mjs`，所以把投影做成它的一个只读模式而不是另写脚本：
`--terms` 走 `listSpecs` + `fencedLines`，找标题锚点前缀 `term-` 的块，取块内第一行以
`**避用**` / `**Avoid**` 开头的行（剥掉标记），输出 `<file>:<line>  {#term-<word>}  <avoid>`；
`--json` 时输出 `{terms:[{word,file,line,heading,avoid}]}`。不改 findings、不改退出码。

## Fan-out 契约落点

上游把契约拆在 `phase2-review.md` R8 + 技能一句引用 + 四宿主 agent 模板。Lite 没有这些规格文件，
角色也不是随包模板，所以契约落三处：`spec/task-model.md#fan-out-review`（规则与边界）、
`specrune-review/SKILL.md`（lens 派发模板、账本字段、green 条件）、两份 `workflow.md` 2.2
（触发与降级，自包含）。`check-repo.mjs` 用正 token 检查防止重写技能时静默丢掉 fan-out 或术语触发。

## 守护

沿用 12-27 的文本门禁路线：`check-repo.mjs` 新增 `contractTokenProblems`，对每组
（规则名 → 文件集 → 必含 token 列表）逐文件检查，缺任一 token 报错；`--self-test` 加一抓一放。
不复用 `spec-check.mjs` 查这些文本约束——它随技能下发到下游项目，只该做引用解析。

## Alternatives considered

- **术语块只写约定、不投影**：不用改脚本，但「随时可查」退化成每次现拼 `rg`，且 agent 容易跳过；
  加 `--terms` 只复用已有解析器，成本低于收益。
- **把 fan-out 规则直接写进 review 技能、不加规格块**：少改一个文件，但 Lite 的契约权威在 spec，
  技能只是执行清单；不写进 `task-model.md` 会让下一轮同步没有对照物。
- **把 E2 品牌与 doc-audience 留到以后**：改动各只有一处/一节，同批做掉避免再开一次同步任务。

## Decision summary

- 选择：`--terms` 作为 `spec-check.mjs` 的只读投影模式；fan-out 契约落 task-model 新块 + 技能 + workflow；文本门禁用正 token 规则。
- 原因：零 CLI 前提不变量不变（仍是同一脚本加一个旗标），契约有唯一权威且可被 `task check` 守护。
- 代价/权衡：`spec-check.mjs` 多约 80 行，技能与 spec 体积上升需要重定上限一次。
- 影响范围：`.agents/skills/**`、`.specrune/workflow.md`、`.specrune/spec/**`、`scripts/check-repo.mjs`、`README.md`。
- 重新评估条件：若 `--terms` 输出格式在多个下游项目需要机器消费，再考虑稳定 schema 写进 `consistency.md#json-shape`。
