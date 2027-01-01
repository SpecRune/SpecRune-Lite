# 范围与目标

## 背景与目标 {#background-and-goals}

SpecRune 是一份**可复制的 skill 发行物**：12 个 markdown skill、两个零依赖 Node 脚本、一份项目模板。
没有 CLI、没有守护进程、没有插件、没有 npm 包。全部机制是「读文件 + 按文件里的判据做事」。
发行物清单与三层结构见 req:architecture#architecture。

### 对标项目的现状（历史记录）

2026-09-23 实测，2026-10-25 复核：

| 指标 | 数值 |
|---|---|
| Star / Fork / 开放 issue | 14,784 / 841 / 64（复核时 15,017 / 871 / 86） |
| 贡献者 | 56，绝大多数提交来自单一作者 |
| 代码规模 | CLI 源码 26,835 行 TS；测试 41,855 行；Python 脚本 11,568 行 |
| 平台适配 | 25 个适配器文件、226 个模板文件 |
| 许可 | **AGPL-3.0** |

月度提交数：9 → 203 → 298 → 258 → 256 → 128 → 119 → 87 → 8（2026-08-20 止）。
**结论：从高速扩张期降为低频维护**，瓶颈是单点主导与平台适配税。复核时 `main` 最后一条提交是
2026-09-29，issue 仍在涨（80 → 86）——代码静止，社区没有。

这段数字留着是因为它是「平台适配税」这个判断的唯一证据：56 个贡献者做 25 个适配器，
每个适配器都要跟着宿主版本走。SpecRune 的产品形态就是从这个观察里推出来的。

### 为什么重写而不是 fork

对标项目是 AGPL-3.0，fork 后的修改必须同样 AGPL 开源，包括对外提供网络服务的场景。
本项目要求可闭源、可自主演化，因此采用 **clean-room 重写**：只借鉴公开理念与目录约定，
不复制其代码、文档文案与模板内容（同类核查的方法见 req:scope#naming）。

### 目标

让一个普通仓库在没有安装任何东西的前提下，做规范驱动的开发：契约写在 `.specrune/spec/`，
任务写在 `.specrune/tasks/`，每步该做什么写在 `.specrune/workflow.md`，Agent 按需加载
`specrune-*` skill 执行。安装动作就是复制 `.agents/skills/`（req:architecture#distribution）。

## 已确认的决策 {#confirmed-decisions}

| 决策 | 理由 |
|---|---|
| **产品形态 = skill 分发**，不是 CLI | skill 是唯一同时满足「宿主无关」「Agent 能真正执行」「零安装」的形态。任何"需要装个二进制才能成立"的设计都是在倒退 |
| **2026-11 放弃 CLI**（Go 单二进制 + 5 套宿主插件安装器 + npm 包） | 三份机器契约（阶段索引解析、breadcrumb、`#### N.M` 解析）只为"让注入正确"而存在；编译器删掉后它们不是被简化，而是可以直接删除。而 5 套安装器加生命周期代码是 `plugins/*/src`、`plugins/*/bin` 下 12 个 JS/TS 文件、约 7,000 行，对工作流本身零贡献 |
| **推送改拉取** | 旧形态每轮由 hook 注入阶段提示；现在 Agent 主动跑 `specrune-next`（req:architecture#pull-semantics） |
| **两个脚本零依赖、只读** | `*.mjs` 只用 Node 内置模块；检查器一旦能写就会把 bug 扩散成 commit（req:consistency#spec-ref-check） |
| **任务状态是文件，不是数据库记录** | 手改 `task.json`、移动目录；没有写入器，也就没有版本冲突之外的失败模式（req:task-model#task-json-keys） |
| **模板放 `specrune-setup/assets/`** | 每个项目的 `spec/` 与 `tasks/` 都不同，`workflow.md` 形状固定，直接当资产复制 |
| **不做升级器** | 装的是文件；改动落在本地，重装即覆盖，没有 merge 语义（req:architecture#pull-semantics） |
| **命名 SpecRune** | 三个平台均无同域撞名（req:scope#naming） |

## 外部项目优先 {#external-project-first}

**判据：任何 skill 里的一条指令，都要能在「只有 `.agents/` + `.specrune/` 的仓库」里执行。**

这条比旧版本更字面：不是"外部项目也受益"，而是**逐条指令可执行**。具体到三类：

1. **不假设语言与工具链。** 出现 `go test`、`npm run`、`core/`、`src/` 就是把本仓的 dog food
   写进了产品。需要验证时写「跑这个项目自己的测试命令」，而不是写死某一条。
2. **不假设安装了什么。** `mem.mjs` 只认 OpenCode 的 sqlite；在别的宿主里，措辞必须让 Agent
   说出"这个宿主的会话库没有脚本支持"，而不是假装搜过（req:sessions#host-session-search）。
3. **不假设 `.specrune/` 里有历史。** 全新初始化后只有模板铺出来的文件；任何"读一下上次迁移的
   结果""沿用已有 `.template-hashes.json`"的指令都是本仓专属捷径。

**本仓库只是 dog food，不是需求来源。** 两种现场的证据地位不同：

| 现场 | 能证明 | 不能证明 |
|---|---|---|
| 本仓库 | 问题真的会发生；修复在本仓有效 | 「全新 `setup` 后也对」——本仓带着外部项目没有的历史状态 |
| 外部项目 | 契约在真实生命周期里成立 | 不能替代本仓复现；没有现场描述就无法定位 |

反例：本仓升级后 `.agents/skills` 残留旧文件，于是加一条只清这个路径的补丁——其他项目的同类残留
继续存在。正例：把残留当成"这次迁移漏了什么"的证据，修通用规则。

## 在范围内 {#what-is-in-scope}

1. **12 个 skill**（`.agents/skills/specrune-*/`）：`next`、`brainstorm`、`research`、
   `before-dev`、`review`、`finish-work`、`update-spec`、`setup`、`spec-health`、`board`、
   `retro`、`meta`。
   每个是 `SKILL.md` + 可选一层 `references/`。
2. **`spec-check.mjs`**：规格引用闸门，只读，五个 error 类、两个 warning 类、一个 example 类
   （req:consistency#finding-severity）。
3. **`mem.mjs`**：只读检索 OpenCode 会话库，四个子命令（req:sessions#host-session-search）。
4. **`specrune-setup/assets/`**：`workflow.md`、`config.yaml`、`gitignore`、
   `agents-snippet.md`、`spec/layer-index.md`——`specrune-setup` 负责复制它。层骨架与层名
   无关：层名由 setup 从项目自身的目录推出，模板只给块形状（req:index#index-rules）。
   setup 的交互式补全只落两个文件：`.developer` 一行与 `config.yaml` 里取消注释的 `packages:`
   ——没有写入器，也没有 `--type` 或 `external_tracker:`。
5. **`scripts/check-repo.mjs`**：本仓库门禁，清单见 req:consistency#skill-format-gate。
   它是本仓库的 CI 策略，不是产品的一部分。
6. **本仓库自己的 `.specrune/spec/`**：这份规格树自身。

## 明确了不做的事 {#not-in-scope}

- **不做 CI 强制的语义规格断言。** 旧形态的 `assert` fence（`has-count` / `has-symbol`）已删除：
  能执行代码的断言需要执行器、沙箱、超时策略，维护成本超过它抓到的问题。闸门只判引用能否解析。
- **不做 LLM 判定闸门。** "这段话是否还成立"由人 / Agent 读，不进 CI——一个偶发红的语义闸门
  唯一确定的产出是所有人学会忽略它（req:consistency#check-non-goals）。
- **不做跨宿主记忆读取。** 只有 OpenCode 有脚本；其他宿主不假装搜过（req:sessions#host-session-search）。
- **不做自动升级 / 卸载 / 迁移。** 装的是文件，重装即覆盖。唯一的例外是 `specrune-setup` 的
  Legacy refresh：CLI 时代铺下的 `workflow.md` 会让外部项目的 Agent 判定"要装二进制"，
  那不是可选的清理，而是安装没跟上（req:data/disk-format#workflow-shape）。
- **不做任务生命周期的机械闸门。** 拆分阈值、完成条件、归档都是纪律；想强制就写自己项目的脚本。
- **不做自动 commit。** 写 `.specrune/` 的动作从不顺手提交。

## 命名 {#naming}

命名决策与撞名核查记录在 req:naming-review#naming-review：名字从 `SpecForge` 换到 `SpecRune`
的原因是前者已被同域项目占满，继续用等于放弃被搜到的可能。改名的代价在发布后线性上升——
`specrune-*` 出现在 12 个目录名、每个 `SKILL.md` 的 frontmatter 与全部交叉引用里。

## 里程碑 {#milestones}

| 阶段 | 目标 | 验收标准 |
|---|---|---|
| M0 分发成立 | 复制 `.agents/skills/` 到一个只有 `.agents/` + `.specrune/` 的仓库就能跑 | 该仓库里 `cat .specrune/.active-task` → 跑 `specrune-next` → 得出正确的下一步；全程没有 Go、没有 npm、没有除 Node 外的依赖 |
| M1 闸门成立 | 两个脚本 + 仓库门禁覆盖全部机械事实 | `node scripts/check-repo.mjs` 退出 0；`spec-check.mjs` 在干净树上 0 error |
| M2 生命周期可手跑 | 一个任务从建到归档全程手改文件完成 | 建目录 → 写 PRD → 激活 → 改代码 → 两轮 review → 写会话记录 → 归档；过程中不需要任何命令（`git` 除外） |
| M3 外部移植 | 另一个真实项目用 `specrune-setup` 初始化后跑满一个任务 | 该项目自己的开发者独立完成一次任务生命周期，没有回头问本仓的问题 |

M0 是唯一的硬门槛：它失败说明产品形态不成立，其余里程碑都没有意义。
