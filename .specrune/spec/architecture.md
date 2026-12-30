# 系统架构

## 系统架构 {#architecture}

产品只有三层，每层都是文件：

```
.agents/skills/specrune-*/       第一层：技能层（随仓库分发，按需加载）
  SKILL.md                          frontmatter: name / description
  references/*.md                   一层引用，SKILL.md 需要时才读
  scripts/spec-check.mjs            规格引用闸门（零依赖，只读）
  scripts/mem.mjs                   OpenCode 会话检索（零依赖，只读）
  assets/                           项目模板（specrune-setup 负责复制）

<项目>/.specrune/                第二层：数据层（每个项目自有）
  workflow.md                       路由权威：三段、编号步骤
  config.yaml                       可选：packages、spec_check
  spec/                             契约（散文 + <layer>/ 实现约束）
  tasks/                            任务（活跃 + archive/）
  sessions/                         会话记录
  .active-task                      绑定的任务目录，一行（不提交）
  .developer                        开发者身份，一行（不提交）

scripts/check-repo.mjs           第三层：本仓库门禁（不是产品的一部分）
```

**没有第四层。** 旧形态里的 daemon、IPC、注入链、平台注册表、五套插件安装器、npm 包装都没有
替代品：功能要么被文件约定吸收，要么被明确放弃（req:architecture#replacement-table）。

## 三层职责 {#layers}

| 层 | 谁写 | 谁读 | 变更方式 |
|---|---|---|---|
| 技能层 | 本仓维护者 | Agent（宿主 skill loader 按需加载） | 改 markdown；重装即覆盖 |
| 数据层 | 跑工作流的人 / Agent | Agent、人、`spec-check.mjs`、`specrune-board` | 直接编辑文件 |
| 仓库门禁 | 本仓维护者 | CI、人 | 改 `scripts/check-repo.mjs` |

**技能层不假设项目是什么语言、什么目录结构。** 任何 `specrune-*` skill 里出现 `go test`、`core/`、
`src/` 之类的具体假设，就是把 dog food 需求写进了产品（req:scope#external-project-first）。
项目专属的东西——`spec/` 内容、`config.yaml`、模板之外的额外规则——一律留在数据层。

第三层只属于本仓库：`scripts/check-repo.mjs` 检查的是「这 12 个 skill 本身是否自洽」，
外部项目没有它也能工作。把它当成产品的一部分会导致"用 SpecRune 要先装它的 CI"这种荒谬结论。

## 数据契约 {#data-contract}

`.specrune/` 下每个文件的形状都是**约定**，不是某个写入器的输出：

- **没有写入器。** `task.json`、`prd.md`、manifest、会话记录都由人或 Agent 直接编辑。
  因此格式错误不会在写入时报错，只会在读的时候变成误读。
- **改格式 = 改约定。** 必须同时改这份规格与 `specrune-setup/assets/`——模板是外部项目拿到
  的唯一副本，两边不一致时外部项目永远拿到旧形状。
- **读者只有三类**：Agent（照 skill 里的命令读）、`spec-check.mjs`（只读 `spec/` 的引用与体积，
  以及 `config.yaml` 的 `spec_check` 设置）、`specrune-board`（只读 `spec/`、`tasks/` 与
  `sessions/` 生成 HTML）。没有第四个读者会替你校验。
- **磁盘形状的权威**是 req:data/disk-format#directory-layout；语义（状态、指针、拆分）的权威
  是 req:task-model#task-model。

`.developer`、`.active-task`、`.agents/`、`.state/` 是机器本地的，进 `.specrune/.gitignore`
（req:data/disk-format#machine-local）。其余提交进仓库——它们是团队共享的状态。

## pull 语义 {#pull-semantics}

旧形态是 **push**：宿主插件每轮把当前阶段的提示注入上下文，Agent 不需要主动做什么。
现在是 **pull**：**没有人加载 skill、没有人跑脚本，就什么都不发生。**

由此产生四条推论：

1. **触发器有两层**：`specrune-next` 的 description 让宿主有机会自行唤醒它；项目 `AGENTS.md`
   里那段话（模板见 `specrune-setup/assets/agents-snippet.md`）才是每轮都会被读到的那一句。
   没有 AGENTS.md 时流程没死，只是退化成"Agent 可能想不起来"——不是缺陷，是零安装的代价。
2. **长会话会忘记。** 上下文被压缩后 Agent 可能不记得在哪个任务上。恢复手段是重跑
   `specrune-next`：它读 `.specrune/.active-task`、核对进度证据、把路由指回 `workflow.md`。
3. **没有强制。** 绕过 `workflow.md` 直接改代码在技术上完全可行；闸门只查引用能否解析，
   不查流程是否走过。要强制就写自己项目的脚本，SpecRune 不提供。
4. **会话边界靠人划线。** 旧形态由 hook 判定"这一轮属于哪个会话"；现在由 `.active-task` 与
   worktree 承担：一个 checkout 一个任务（req:task-model#active-task-pointer）。

两个脚本也同样是被动的：`spec-check.mjs` 只在被调用时读一次 `spec/`，`mem.mjs` 只在被调用时
打开一次 sqlite（只读连接）。没有后台进程、没有定时器、没有监听。

## 与旧形态的逐项对照 {#replacement-table}

这张表是迁移账本，写在这里是为了让后来者知道"某个能力不是丢了，是被换了或被放弃了"。

| 旧能力 | 旧实现 | 现在 | 性质 |
|---|---|---|---|
| `init` | Go 生成模板 + 版本戳 + 哈希清单 | `specrune-setup` 复制 `assets/` | 换成 prompt |
| 任务生命周期（create / start / finish / archive） | `task` 子命令写 `task.json` 与目录 | 手改 `task.json` + 移动目录 + 清指针 | 换成文件编辑 |
| `task current` 六层回退 | `active.go` 864 行 | `.specrune/.active-task` 单行 + 一条纪律 | 缩小并显式化 |
| 每轮上下文编译与注入 | `context` + `inject` + `hook-serve` | `specrune-next` 拉取 | 推改拉 |
| `session record` | 子命令写 journal | `finish-work` 里的模板（req:sessions#record-contract） | 换成 prompt |
| `specs --check --fix` | Go 检查器 + 自愈 + 自动 commit | `spec-check.mjs`，只报告 | 去掉自愈与提交 |
| 规格断言 `assert` fence | `has-count` / `has-symbol` 求值 | 不做（req:consistency#check-non-goals） | 放弃 |
| `mem` 跨会话检索 | 7 个宿主读取器 | `mem.mjs`，只读 OpenCode | 缩窄 |
| 5 套插件安装器 | `plugins/` 109 个文件 | 无 | 删除 |
| npm 分发 | `npm/` 12 个文件 | 无（复制目录） | 删除 |
| 升级 / 卸载 / 迁移 / 自愈 | `update` / `uninstall` / `ablate` / `restore` | 重装 skill | 删除 |
| 已装项目的数据层迁移 | `update` 按哈希清单改自己写过的文件 | `specrune-setup` 的 Legacy refresh：一次判定 + 用户确认后覆盖 `workflow.md` | 缩成一次性 prompt |
| 阶段索引 / breadcrumb / `#### N.M` 解析 | 编译器读 `workflow.md` | 无人解析；`#### N.M` 只作为人和 Agent 的引用锚 | 删除契约 |

最后一行是这次改造最划算的部分：那三份契约存在的唯一理由是"让注入正确"。注入没了，
它们从"必须维护"变成"维护成本"。`#### N.M` 编号保留下来，是因为 skill 与任务记录会写
"下一步见 `#### 2.2`"——人按编号能跳过去，但没有代码在读它（req:data/disk-format#workflow-shape）。

## 发行物 {#distribution}

**复制 `.agents/skills/` 就是安装。** 项目级放 `<repo>/.agents/skills/`；全局按宿主落各自的原生 skill 目录
（Codex `~/.agents/skills/`、Pi `~/.pi/agent/skills/`、OpenCode `~/.config/opencode/skills/`、DSH
`<DSH_HOME>/skills/`、Claude Code `~/.claude/skills/`），不再跨宿主共用 `~/.agents/skills/`；
各宿主读取哪些位置见 `.agents/skills/specrune-meta/references/hosts.md`。

没有版本号文件、没有哈希清单、没有自更新。判断"装的是哪一版"靠 git 历史；改动落在本地就留在
本地，重装会覆盖——没有 merge，也没有"保留用户修改"的承诺（req:scope#not-in-scope）。
