# SpecRune Lite

把「规范驱动开发」变成一组 Agent Skill：契约写在 `.specrune/spec/`，任务写在
`.specrune/tasks/`，每个非平凡改动按 `.specrune/workflow.md` 的三段走。

这是 SpecRune 的 Lite 版：只保留 skill 层与两个零依赖脚本，不带 CLI、不带宿主插件。

这里**没有 CLI，没有守护进程，没有插件，没有 npm 包**。整个发行物是：

| 东西 | 是什么 |
|---|---|
| `.agents/skills/specrune-*/` | 12 个 skill（`SKILL.md` + 一层 `references/`），Agent 按需加载 |
| `spec-check.mjs` | 零依赖 Node 脚本，只读地检查规格引用是否还能解析 |
| `mem.mjs` | 零依赖 Node 脚本，只读地搜 OpenCode 的会话库 |
| `specrune-setup/assets/` | 项目模板：`workflow.md`、`config.yaml`、`spec/` 骨架 |

## 为什么没有 CLI

工作流真正被机器解析的只有三样：阶段索引、breadcrumb、`#### N.M` 步骤号。去掉编译器之后这三样就不必维护了——它们是「为了让注入正确」而存在的，注入没了，它们只剩维护成本。

换来的代价是明确的：没有每轮注入，长会话被压缩后 Agent 可能忘记自己在哪个任务上，恢复手段是重跑 `specrune-next`（它会读 `.active-task` 并核对进度证据）。也没有「靠机器保证」的任务生命周期——`task.json` 是文件，改它的是跑工作流的人。

## 装到自己的项目

1. 装技能，两种都行：
   - `npx skills add SpecRune/SpecRune-Lite -g` —— 装到 `~/.agents/skills/`，所有项目共用一份；
   - 或把 `.agents/skills/` 复制到项目里（`<repo>/.agents/skills/`），版本跟着仓库走。
2. 在项目里跑 `specrune-setup`：它复制 `assets/` 生成 `.specrune/`，并在 `AGENTS.md` 里追加一段启动说明。
3. 之后每次开工跑 `specrune-next`；它在没有任务时做分诊，有任务时告诉你落在哪一阶段。

`npx skills` 只搬技能目录，不认 `.specrune/` 模板和 `AGENTS.md` 那一段——第 2 步必须由 Agent 在本机跑一次。两个脚本（`spec-check.mjs`、`mem.mjs`）跟着技能目录一起过来。

触发有两条路：`AGENTS.md` 里那段话是每轮都会被读到的那句；`specrune-next` 的 description 也可能让宿主自己唤醒它。前者可靠，后者看宿主的技能发现策略——所以不建议删掉那段话。

## 12 个 skill

| skill | 干什么 |
|---|---|
| `specrune-next` | 会话入口：读出绑定任务，核对已完成到哪一步，路由回 workflow |
| `specrune-brainstorm` | 把模糊需求变成 `prd.md` / `design.md` 与任务目录 |
| `specrune-research` | 单个问题的取证调查，报告写进任务 `research/`，带证据卡 |
| `specrune-before-dev` | 动手前的边界声明与上下文清单 |
| `specrune-review` | 独立评审，Candidate/Verdict 分离，最多 3 轮 |
| `specrune-finish-work` | 写会话记录、收尾、归档 |
| `specrune-update-spec` | 把学到的契约写进规范，带 `spec-check.mjs` 闸门 |
| `specrune-setup` | 初始化项目 / 重建规格 |
| `specrune-spec-health` | 规范体检：矛盾、过期断言、缺失页面 |
| `specrune-board` | 离线看板，`file://` 打开，只读 |
| `specrune-break-loop` | 修过的 bug 为什么复发，防止同类再来 |
| `specrune-meta` | 这套东西由什么组成、怎么改、怎么升级 |

## 开发本仓库

```bash
task check     # = node scripts/check-repo.mjs
```

见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可

[MIT](LICENSE)。
