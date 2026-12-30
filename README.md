# SpecRune Lite

规范驱动开发的一组 Agent Skill：契约写 `.specrune/spec/`，任务写 `.specrune/tasks/`，
非平凡改动按 `.specrune/workflow.md` 三段走。

没有 CLI、没有守护进程、没有插件、没有 npm 包。发行物只有：

| 东西 | 是什么 |
|---|---|
| `.agents/skills/specrune-*/` | 12 个 skill，Agent 按需加载；含两个零依赖只读脚本 `spec-check.mjs`（规格引用检查）、`mem.mjs`（会话检索） |
| `specrune-setup/assets/` | 项目模板：`workflow.md`、`config.yaml`、`spec/` 骨架 |

代价是明确的：没有每轮注入，长会话压缩后可能忘了自己在哪个任务上——重跑 `specrune-next` 即可恢复；任务生命周期也不由机器保证，`task.json` 是普通文件。

## 装到自己的项目

1. 装技能：`npx skills add SpecRune/SpecRune-Lite -g`（装到宿主自己的全局 skill 目录，路径见 `specrune-meta` 的 hosts 参考），或把 `.agents/skills/` 复制进项目的 `.agents/skills/`。
2. 跑 `specrune-setup`：复制 `assets/` 生成 `.specrune/`，并在 `AGENTS.md` 追加一段启动说明。`npx skills` 不认模板和这段话，这步必须由 Agent 在本机跑一次。
3. 之后每次开工跑 `specrune-next`。

触发靠两条路：`AGENTS.md` 那段话（每轮必读，可靠）、`specrune-next` 的 description（看宿主技能发现策略）。别删那段话。

## 12 个 skill

| skill | 干什么 |
|---|---|
| `specrune-next` | 会话入口：读绑定任务，核对进度，路由回 workflow |
| `specrune-brainstorm` | 模糊需求 → `prd.md` / `design.md` + 任务目录 |
| `specrune-research` | 单问题取证，报告写进任务 `research/` |
| `specrune-before-dev` | 动手前的边界声明与上下文清单 |
| `specrune-review` | 独立评审，Candidate/Verdict 分离，只读 fan-out，3 轮换思路 |
| `specrune-finish-work` | 会话记录、收尾、归档 |
| `specrune-update-spec` | 把学到的契约写进规范，带 `spec-check.mjs` 闸门 |
| `specrune-setup` | 初始化项目 / 重建规格 |
| `specrune-spec-health` | 规范体检：矛盾、过期断言、缺失页面 |
| `specrune-board` | 离线看板，`file://` 打开，只读 |
| `specrune-break-loop` | 修过的 bug 为何复发，防同类再来 |
| `specrune-meta` | 这套东西的组成、修改、升级 |

## 开发本仓库

```bash
task check     # = node scripts/check-repo.mjs
```

见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可

[MIT + No Capture License (MITNC-1.1)](LICENSE)，SPDX：`LicenseRef-MITNC-1.1`。这是
source-available 许可，不是 OSI 开源许可（`NC` 指 No Capture）；许可正文与适用条件见
[LICENSE](LICENSE)，上游模板见 <https://github.com/the-shop/mitnc>。
