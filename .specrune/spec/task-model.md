# 任务模型

> 任务契约的全部语义在这里：状态、活跃指针、阶段路由、工件、拆分、父子依赖、归档。
> 磁盘上长什么样（键名、目录名、文件清单）见 req:data/disk-format#directory-layout。
> 没有写入器——这些字段由人或 Agent 直接编辑，本文件是编辑时唯一要遵守的判据。

## 任务与 `task.json` {#task-model}

一个任务 = `.specrune/tasks/` 下的一个目录，目录里至少有 `task.json` 与 `prd.md`。
`task.json` 是文件不是数据库记录：没有校验器，写错不会在写入时报错，只会在读的时候变成误读。

## 键集 {#task-json-keys}

完整键表与示例在 req:data/disk-format#task-json-keys，这里只讲**哪些键承担语义**：

- `status` 决定阶段（req:task-model#phase-routing）。
- `id` 与 `name` 都是目录名（`<MM-DD>-<slug>`）。两者都不能改——改目录名等于换任务。
- `parent` / `children` 存**目录名**——也就是 `id` 的那个字符串（req:task-model#parent-child）。
- `depends_on` 存必须先完成的任务目录名。
- `decompose_reason` 记录"为什么没有拆分"（req:task-model#decomposition）。
- 其余键是描述性的，写错不会让流程走岔，但会让记录不完整。

多出来的键允许存在。任何人都可以往 `task.json` 加自己的字段，只要不覆盖上表语义。

## 状态机 {#status-machine}

四个状态，四条合法迁移弧：

```
planning ──activate──▶ in_progress ──finish──▶ completed
   │                       │
   └──────cancel───────────┴──▶ canceled
```

| 状态 | 含义 | 谁写 |
|---|---|---|
| `planning` | 任务已创建，需求/设计还在写 | `specrune-brainstorm` |
| `in_progress` | 已激活，正在改代码 | `workflow.md` 的激活步骤（默认 `#### 1.4`） |
| `completed` | 工作完成、评审通过、已归档 | `specrune-finish-work` |
| `canceled` | 决定不做 | 人，任何时刻 |

三条硬规矩：

1. **`completed` 与 `canceled` 是终态。** 没有"重新打开"——要做就在原任务旁边新建一个，并在
   `notes` 里指回旧的。翻回去会让归档记录说谎。
2. **取消不写 `completedAt`。** 一个没完成的工作被标上完成时间，之后所有人都会读错。
3. **创建不等于激活。** 只有激活步骤能把 `planning` 改成 `in_progress`，因为"计划阶段"这个状态
   的全部意义是"还没开始改代码"。

旧形态的 `task start` 会把 `canceled` 的任务"捡回来"直接改成 `in_progress`。现在不这么做：
要恢复一个取消的任务，先把 `status` 改回 `planning`，在 `notes` 写一行为什么恢复，再走正常激活。

## 活跃指针 {#active-task-pointer}

`.specrune/.active-task` 是一行路径。它回答唯一一个问题：**这个 checkout 现在绑的是哪个任务。**

```
$ cat .specrune/.active-task
tasks/11-18-migrate-index
```

四条纪律：

- **没有回退。** 指针不存在就是没有任务。绝不从"最新目录""当前分支名""`tasks/` 下有几个任务"
  去猜——猜错的代价是把 A 会话的工作写进 B 任务，而且没有任何记录会显示这件事发生过。
- **陈旧就清。** 指针指向的目录不存在，或任务的 `status` 已是终态，说明它过期了：清掉，然后
  重新分诊，别沿用。
- **改指针是可见动作。** 切换任务时必须说出来（"现在绑定的是 X，之前的 Y 已解绑"）。旧形态由
  hook 每轮核对，现在只有这句话能让人发现绑错了。
- **一个 checkout 一个任务。** 两个会话同时改不同任务就要两个 worktree。物理隔离比任何锁可靠。

为什么放弃旧形态的六层回退：那套回退连原作者都不完全信任（`ResolveOptions.AllowSingleSessionFallback`
的注释点名它造成了四起缺陷，默认关闭）。单文件加一条纪律在正确率上不差，且错的时候是**明确地错**。

## 阶段路由 {#phase-routing}

`status` 映射到 `workflow.md` 的入口步骤：

| `status` | 阶段 | 入口 |
|---|---|---|
| 无绑定 | — | 分诊：这真是个任务吗？ |
| `planning` | Phase 1 Plan | `#### 1.0` |
| `in_progress` | Phase 2 Execute | `#### 2.1` |
| `completed` | Phase 3 Finish | `#### 3.2` |
| `canceled` | — | 记录，不是待办 |

这张表是**默认模板**的形状。项目可以改 `workflow.md` 的编号甚至阶段名——文件赢，表只在文件
没说话时提供默认值（`specrune-next` 的 Step 3 原文如此）。

**没有状态字段记录"走到第几步"。** 进度靠证据判断：`prd.md` 有没有七节、`design.md` 有没有
备选方案节、manifest 是否非空、`review.md` 有没有通过轮、`task.json` 的 `status` 是什么。
多一个 `step` 字段就多一处会与文件内容矛盾的地方，而文件本身已经足够判断；代价是每次都要读
几个文件——比修复矛盾便宜。

## 激活后自动闭环 {#autonomous-after-start}

任务在 1.4 激活后，Phase 2 与 Phase 3 不再停下询问：用户从「在环里点头」变成「在环外观察，
可随时打断」。唯一人工闸门是激活前的那次确认；merge 仍归用户、禁止 push base。

**review 不停，3 轮换思路**：blocker/major 只能修到被下一轮 fresh check 标 `verified`，不得
rejected/deferred；minor/nit 可带理由 deferred。第 3 轮仍 red 是策略检查点（重读需求/规范/账本，
加载 `specrune-break-loop`，换方案或回滚自己改坏的形状、补 manifest），然后继续 fresh 轮，不得把
账本交给用户。只有硬死锁（互斥验收标准、缺凭据/权限）才结束运行：证据写入 `review.md` 与会话
记录并报告；不得改验收标准强行变绿。

**收尾不停**：spec 更新以「现有 spec 句子会不会因此变错」为可判定触发；跳过时在会话记录写
`no spec sentence goes stale`。决策摘要/`Promote:` 候选提升条件不清时留在任务记录并写会话记录，
不再 prompt；`specrune-finish-work` 只归档绑定任务，其它已完成任务列在会话记录，不确定的 dirty
path 按无关处理并记录。

非目标：不改激活前的规划交互与 merge 归属；不改任务状态机，不引入后台进程或新的循环机制。

守护：`scripts/check-repo.mjs` 禁止旧停点回流到技能与两份 workflow 模板
（req:consistency#skill-format-gate）。

## 评审的并行只读 fan-out {#fan-out-review}

单 check 是默认：一轮一个 check，可按契约写 `review.md`。只有同时满足「改动足够大、跨需求/规范
与工程质量两个维度、宿主能真正同时启动两个子代理、派发不是 inline」时，同一轮才可在同一冻结
diff 上并发两个**只读** check 视角：

- **两个固定视角**：`requirements`（验收标准逐项落地、范围纪律、`check.jsonl` 规范与平台契约、
  spec sync 与提升候选、需求到行为/测试追踪）与 `engineering`（代码质量、lint/类型检查/聚焦测试、
  测试覆盖与强度、回归/边界/平台假设、跨层数据流/复用/导入/同层一致性）。派发前主会话把每个
  `open`/`fixed` 旧 finding 恰好分给一个主责视角；检查命令默认由 `engineering` 跑，`requirements`
  只在验收无法靠读代码/规范确认时运行针对性只读命令。
- **冻结 diff 与严格只读**：主会话先确认没有其它写入者、选定本轮 diff 基线与轮次，再同轮并发派发。
  两个视角不改源码、测试、规范、任务工件、模板或 `review.md`；只返回视角报告
  （`Lens`、`Coverage`、`Existing findings`、`Findings`、`Checks`）与 `LensCandidate: green|red`，
  不写最终 `Candidate` / `Verdict`、不互相派发。
- **主会话唯一写账本与裁决**：等两个视角都返回，核对覆盖无缺口、diff 未变，合并重复、严重度取高者，
  沿用稳定 id 或从下一个 `F#` 单调分配；两视角冲突按证据裁决，不搞多数通过。`review.md` 的
  `Rounds` 里记 `Mode: fan-out (requirements, engineering)` 与两条 `LensCandidate`，之后再记
  `Candidate` / `Verdict`，账本仍 append-only、旧账本无需迁移。
- **降级与无效轮**：任一视角缺失、失败、超时或部分覆盖，该轮不能判绿——重试缺失视角、改派单 check
  完成本轮，或记 red 重跑。视角写了文件或 diff 在轮中变化，该轮无效：记 red、丢弃结果，待工作树
  稳定后重开新轮，不得同轮改派单 check 洗成有效轮。小改动、单一维度、inline 或宿主不能并发时走
  单 check，禁止两个视角顺序跑一遍冒充并行。

非目标：不新增超过两个视角或无界 fan-out、可写多 check 并发、同任务多 implement 并行、调度器、
队列或文件锁；并发仍归宿主工具。技能侧的执行清单与派发模板见 `specrune-review`，触发与降级同文见
`workflow.md` 2.2。

守护：`scripts/check-repo.mjs` 的契约 token 规则要求两份 workflow 与 `specrune-review` 都保留
`Fan-out read-only check`、`Mode: fan-out`、`LensCandidate`（req:consistency#skill-format-gate）。

## 工件 {#artifacts}

任务目录里的四种文件，各有承重职责：

| 文件 | 何时写 | 承重结构 |
|---|---|---|
| `prd.md` | 每个任务都写 | 七节：Goal / Confirmed Facts / Requirements / Acceptance Criteria / Deliverables / Out of Scope / Open Questions。标题必须恰好是 `## Acceptance Criteria`（或 `## 验收标准`）与 `## Deliverables`（或 `## 交付物`）——拆分闸门只数这两个标题下的条目 |
| `design.md` | 复杂任务 | 必须含 `## Alternatives considered`（或 `## 备选方案`）。从没写下被否掉的方案的设计只是描述，不是决定。有真实技术决策时必须写结构化决策摘要（选择、原因、代价/权衡、影响范围、重新评估条件）——它是受控提升的唯一输入（req:task-model#decision-summary-promotion） |
| `implement.md` | 复杂任务 | 有序清单 + 验证命令 + 风险文件/回滚点 |
| `implement.jsonl` / `check.jsonl` | 复杂任务；实现开始前要有真实条目 | 一行一个 JSON 对象 `{"file": ".specrune/spec/<layer>/index.md", "reason": "..."}`，只列规范与调研产物，不列源码路径 |

两个 manifest 是**子 Agent 的上下文清单**：列了什么它就读什么，空清单等于让它按模型习惯写代码。
这是决定而不是意外——跳过时要在交接里说明。

轻量任务可以只写 `prd.md`；复杂任务三件齐。判据不是文件多少，而是"另一个人能不能只靠这些
文件验收"。精确的文件名、JSON 行格式与档案落盘见 req:data/disk-format#artifacts-and-manifest。

## 决策摘要的受控提升 {#decision-summary-promotion}

任务 `design.md` 的结构化决策摘要（选择、原因、代价/权衡、影响范围、重新评估条件）才是提升候选的输入。review 只在该轮的 `Promote:` 行记录 `<summary> → <spec>#<slug>` 候选，写入归 finish-work：逐条检查跨任务、长期有效、可验证、当前仍有效四项条件；目标 spec、冲突结果和取代关系也必须明确。合格摘要通过既有 `specrune-update-spec` 流程以最小补丁写入现行 spec，并保留来源任务及 `取代：req:<file>#<slug>`；不安全或写入失败时留在任务记录并写会话记录，不阻断归档。不得复制或过滤整份 design、创建 ADR/decisions，或回溯已归档任务。

## 拆分 {#decomposition}

写需求之前先决定形态，三选一：

| 形态 | 什么时候 | 长什么样 |
|---|---|---|
| 单任务 | 一个会话能做完，验收标准可一次核完 | 一个目录 |
| 父 + 有序子 | 有明确的先后依赖 | 父目录 + `children` 列子，子有 `parent` 与 `depends_on` |
| 无父子 | 互相独立，可并行 | 几个平级目录，`parent` 都是 null |

**默认阈值**：单个任务承载超过 **5 条**验收标准，或超过 **3 个**交付物，必须拆分，或写
`decompose_reason` 说明为什么不拆。

计数规则：数 `## Acceptance Criteria` 下的 `- [ ]` 条目，与 `## Deliverables` 下的列表项。
标题写错或缺失都算零条，因此**永远不会因为数不出来而拦住你**——理由要么写清楚，要么承认没拆。

单个任务可以用 `"meta": {"decompose_threshold": "6/4"}` 覆盖默认阈值。

**这条没有机械闸门。** 旧形态由 `task start` 拒绝超阈值的任务；现在它只写在 `workflow.md` 与
`specrune-brainstorm` 里，靠执行者遵守。这是 pull 语义下所有"闸门"的共同形态
（req:architecture#pull-semantics）：能机械判的（引用能否解析）有脚本，判不了的（该不该拆）只有纪律。

## 父子与依赖 {#parent-child}

- 子任务的 `parent` 存**父任务的目录名**；父任务的 `children` 列出子任务的目录名。两个方向都要写
  ——单向链接比没有链接更糟，读者会以为另一半不存在。
- `depends_on` 列出必须先完成的任务目录名。被依赖的任务处于 `canceled` 时**不满足依赖**：
  取消意味着那件事不会发生，后面等它的任务应当重新评估而不是直接开工。
- 父任务只能在所有子任务都 `completed` 之后进入 `completed`。有一个子还在 `in_progress`，
  父任务就是 `in_progress`；父任务不得先归档。
- 父任务只跟踪进度，不写自己的产物（`prd.md` 之外的）。父任务有 `design.md` 通常说明拆分错了
  ——设计属于具体的子任务。
- `depends_on` 指向不存在的目录、跨父依赖、成环，都是**手工编辑才能造成的**错误：没有校验器，
  唯一防线是写完后 `cat` 一遍相邻任务的 `task.json` 核对。

## 归档 {#archiving}

归档 = 把目录移到 `.specrune/tasks/archive/<YYYY-MM>/<原目录名>/`，把 `status` 改成终态，
清掉 `.active-task`。

- `completed` 的任务写真实的 `completedAt`（`YYYY-MM-DD`，写上就不再覆盖）；`canceled` 的保持
  `completedAt: null`。
- 归档月份取 `completedAt` 的年月；取消的任务取归档当天的年月（它没有完成时间可用）。
- 顺序是**先写会话记录，再归档**：会话记录的 `task:` 字段从活跃指针解析，归档会清指针，
  反过来的话记录里就没有任务名了（req:sessions#record-contract）。
- 除移动目录与清指针外不动别的文件。任务目录就是记录；删掉等于把决策过程一起删了。

`tasks/` 下留着一堆已完成的任务是没人会读的任务树；完成即归档。
