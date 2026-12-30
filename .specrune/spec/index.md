# 规格索引

> `.specrune/spec/` 是**单层**规格树：根目录的 `.md` 是产品行为与范围的权威（normative 散文），
> `<layer>/` 子目录是实现约定与写作指南。判据是目录深度——根目录 = 散文契约，子目录 = 实现规范。
>
> **锚点**：每个契约块标题带 `{#slug}`，文件内唯一。引用写作 `req:<file>#<slug>`；跨层写
> `req:<layer>/<file>#<slug>`。
>
> **闸门**：`spec-check.mjs` 校验这些引用能否解析（req:consistency#spec-ref-check）。
> 它只查存在性，不判内容对错——语义靠写入时的检索与 review。
>
> **取代关系显式化**：新块取代旧块时，新块写一行 `取代：req:<file>#<slug>`；旧块改成指针，或加
> `> 已被 req:<file>#<slug> 取代（<日期>）；正文保留为历史。`
>
> **历史留在 git**：退役契约的正文删掉，只留指针与 slug。优先删而不是立碑——文件里退役块占比
> 超 10% 时 `spec-check.mjs` 报 `retired-budget` 警告（req:spec-health#retired-budget）。

## 书写规则 {#index-rules}

1. **先检索再写**：新契约前先 `rg -n '<关键token>' .specrune/spec/`，再
   `rg -n '<关键token>' .specrune/sessions/ || true`。同题同规＝重复（扩写或加指针），同题异规＝冲突
   （先裁决再写），同词异题＝放行。判据见 req:write-time-conflict#write-time-contract。
2. **一个主题一个块**：同一契约的现行描述只允许出现一处。第二处是缺陷，不是补充。
3. **根目录写散文，子目录写约束**：根文件讨论"产品为什么这样"，可以描述别处的路径与形态；
   `<layer>/` 文件断言"本层必须怎样"，里面的路径会被逐个校验。正文写规则与文件路径；
   签名、错误码表、计数与符号名只有在**没有源码可读**时才允许出现，且那些表就是契约本身
   （如 req:data/disk-format#task-json-keys 的字段表）——有代码可读的地方把事实留在代码里。
   **层名取自仓库里真实存在的目录**（本仓现为 `data/`），不是 `backend`/`frontend`
   这种角色标签：一个与目录对不上的层名会让后来者去猜"本层"到底指哪段代码。
4. **锚点只加在标题行**：`{#slug}` 必须挂在 `##`–`####` 标题上，且是完整的标记 token
   （两侧是空格或行首尾）。正文里提到 `{#slug}` 不构成声明。
5. **不写行号也不写符号名**：定位用文件路径，不用"第几行"（req:consistency#finding-severity 的
   `line-anchor`）；正文里的符号名不是任何一项检查的对象，重命名后照旧读得通。

一条容易踩的解析差异：根目录散文里的反引号路径**不参与** path-ref 校验（散文在描述别处的形状，
按 token 校验会全是误报），但 markdown 链接照样校验，`req:` 标记照样校验
（req:consistency#check-resolution）。

## 文件清单 {#file-list}

### 行为契约（本目录）

| 文件 | 覆盖范围 |
|------|----------|
| [scope.md](./scope.md) | 背景与目标、已确认的决策、外部项目优先、在范围内与不做的事、里程碑（req:scope#background-and-goals req:scope#confirmed-decisions req:scope#external-project-first req:scope#what-is-in-scope req:scope#not-in-scope req:scope#milestones） |
| [architecture.md](./architecture.md) | 三层结构（skills / 数据层 / 脚本）、数据契约、pull 语义、发行物、与旧形态的逐项对照（req:architecture#architecture req:architecture#layers req:architecture#data-contract req:architecture#pull-semantics req:architecture#replacement-table req:architecture#distribution） |
| [consistency.md](./consistency.md) | 引用闸门：命令面、退出码、检查类别、解析规则、孤儿与锚点重复、example 分类、技能格式门禁（req:consistency#spec-ref-check req:consistency#check-command-surface req:consistency#finding-severity req:consistency#index-orphan req:consistency#anchor-duplicate req:consistency#example-classification-exit-code req:consistency#skill-format-gate req:consistency#check-non-goals） |
| [task-model.md](./task-model.md) | `task.json` 键集、状态机、活跃指针、阶段路由、工件、决策摘要受控提升、拆分闸门、父子与依赖、归档（req:task-model#task-model req:task-model#task-json-keys req:task-model#status-machine req:task-model#active-task-pointer req:task-model#phase-routing req:task-model#autonomous-after-start req:task-model#fan-out-review req:task-model#artifacts req:task-model#decision-summary-promotion req:task-model#decomposition req:task-model#parent-child req:task-model#archiving） |
| [sessions.md](./sessions.md) | 会话记录为什么存在、格式与命名的确切契约、先记录再归档、与宿主会话库的分工（req:sessions#record-why req:sessions#record-contract req:sessions#session-record-naming req:sessions#host-session-search req:sessions#session-record-non-goals） |
| [write-time-conflict.md](./write-time-conflict.md) | 写入时的契约冲突检查、检索两层、逐条判定、supersedes 形态、错误矩阵、守护边界（req:write-time-conflict#write-time-goal req:write-time-conflict#write-time-contract req:write-time-conflict#write-time-validation req:write-time-conflict#write-time-non-goals req:write-time-conflict#write-time-guard） |
| [spec-health.md](./spec-health.md) | 退役块预算（判据、阈值、来历）、树体积指标（字段、读法、为什么不设闸门）与语义体检 findings 台账（req:spec-health#retired-budget req:spec-health#spec-tree-baseline req:spec-health#spec-health-ledger） |
| [naming-review.md](./naming-review.md) | 产品名的核查结论与证据：为何 `SpecRune`、为何不是 `SpecForge`、其余备选（req:naming-review#naming-review） |

### 实现约定（子目录）

| 文件 | 覆盖范围 |
|------|----------|
| [data/disk-format.md](./data/disk-format.md) | `.specrune/` 目录布局、`task.json` 键表、任务目录命名与归档路径、工件与 manifest、会话记录落盘、活跃指针、机器本地文件、`workflow.md` 形状（req:data/disk-format#directory-layout req:data/disk-format#task-json-keys req:data/disk-format#task-dir-naming req:data/disk-format#artifacts-and-manifest req:data/disk-format#session-record-file req:data/disk-format#active-pointer req:data/disk-format#machine-local req:data/disk-format#workflow-shape） |

`guides/` 是第三类内容：写作与思考指南（质量门禁、测试、故障模式、复用、跨层、子代理派发）。
清单由 `guides/index.md` 自己维护——那一层的 index 就是它的权威，本文件不重复列。

## 何时读 {#where-to-look}

| 场景 | 先读 |
|------|------|
| 定「产品做什么 / 边界在哪」 | `scope.md` |
| 理解为什么没有 CLI、为什么是 pull | `architecture.md` |
| 改 `.agents/skills/**`、跑或改闸门 | `consistency.md` |
| 建任务、改状态、拆分、归档 | `task-model.md` |
| 写会话记录、跨会话找历史 | `sessions.md` |
| 写或改某条规格 | `write-time-conflict.md`，再按本文件顶部五条规则 |
| 看闸门报的 warning 是什么意思 | `spec-health.md` |
| 改 `task.json` 或任何落盘格式 | `data/disk-format.md`，并同步 `.agents/skills/specrune-setup/assets/` |
| 写作与思考方法（不是产品契约） | `guides/index.md` |
