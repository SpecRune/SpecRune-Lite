<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SpecRune/logo/refs/heads/main/v2/golden-ratio/SpecRune-E2-Dark-Lockup.svg">
    <img src="https://raw.githubusercontent.com/SpecRune/logo/refs/heads/main/v2/golden-ratio/SpecRune-E2-Lockup.svg" alt="SpecRune">
  </picture>
</p>

<p align="center">面向 AI 编码代理的轻量规格驱动工作流</p>

# SpecRune Lite

[SpecRune](https://github.com/SpecRune/SpecRune) 的轻量形态：一组 markdown skill + 两个零依赖 Node 脚本。
契约写 `.specrune/spec/`，任务写 `.specrune/tasks/`，非平凡改动按 `.specrune/workflow.md` 走，
Agent 通过 `specrune-*` skill 按需加载执行。

没有 CLI、没有守护进程、没有插件、没有 npm 包，安装就是复制 `.agents/skills/`。

代价是明确的：没有每轮上下文注入，长会话压缩后 Agent 可能忘了自己在哪个任务上——重跑 `specrune-next`
即可恢复；任务生命周期也不由机器保证，`task.json` 是普通文件。

### 完整版还是 Lite？

| | [SpecRune](https://github.com/SpecRune/SpecRune) | SpecRune Lite |
| --- | --- | --- |
| 形态 | CLI + 宿主插件 + skill | 纯 skill + 两个 Node 脚本 |
| 上下文 | 每轮自动注入 | Agent 主动跑 `specrune-next` 拉取 |
| 宿主 | Pi、OpenCode、Codex、DSH | 能读 skill 的宿主：Codex、Pi、OpenCode v2、DSH、Claude Code |
| 任务生命周期 | CLI 管理 | 直接编辑文件 |
| 会话检索 | 多宿主原生会话库 | `.specrune/sessions/` 全宿主可 grep；OpenCode 可用 `mem.mjs` 查原生会话库 |
| 安装 | CLI + 插件 | Skill |

## 核心特性

| 能力 | 说明 |
| --- | --- |
| 规格驱动工作流 | 需求先写成规范，实现对照清单推进，任务进度真实可见 |
| 按需拉取上下文 | 开工跑 `specrune-next`，读 `.specrune/` 找到当前任务与下一步，无需反复交代背景 |
| 全程可回查 | 任务阶段、评审结论与会话记录都落在仓库文件里，可回查 |
| 任务管理 | `task.json` 描述阶段与归属，复杂工作可拆分子任务 |
| 子代理协作 | 调研、实现、检查各司其职，只拿到与当前工作相关的上下文 |
| 规格闸门 | `spec-check.mjs` 只读检查引用、锚点与文件收录 |
| 技能与命令 | 直接说需求或用 `/specrune-*` 命令唤起完整工作流程 |
| 记忆与检索 | `.specrune/sessions/` 是仓库内 markdown，任何宿主直接 grep；OpenCode 还可用 `mem.mjs` 只读检索原生会话库；经验通过 `specrune-update-spec` 沉淀回规范 |
| 纯文件 | markdown + 两个零依赖 Node 脚本，没有 CLI、守护进程、插件和 npm 包 |

## 1. 安装

```mermaid
flowchart TD
    A[开始安装] --> B{安装范围}
    B -- global 推荐 --> C["npx skills add SpecRune/SpecRune-Lite -g<br/>装到宿主自己的全局 skill 目录"]
    B -- project --> D["把 .agents/skills/ 复制进项目的 .agents/skills/"]
    C --> E["对 agent 说：初始化 SpecRune"]
    D --> E
    E --> F["specrune-setup 生成 .specrune/<br/>并在 AGENTS.md 追加启动说明"]
    F --> G[每次开工跑 specrune-next]
```

### 安装范围

| 模式 | 适用场景 | 技能落点 | 项目里有什么 |
| --- | --- | --- | --- |
| **global**（`-g`） | 一台机器多个项目共用，只给该宿主 | 宿主自己的全局 skill 目录（见下表） | 只有 `.specrune/` |
| **project** | 项目锁版本 / 跨宿主共享 | `<项目>/.agents/skills/` | `.specrune/`、`.agents/skills/` |

全局安装不跨宿主共享，各宿主读自己的目录：

| 宿主 | 全局 skill 目录 | 项目目录 |
| --- | --- | --- |
| Codex | `~/.agents/skills/` | `.agents/skills/` |
| Pi | `~/.pi/agent/skills/` | `.agents/skills/` |
| OpenCode v2 | `~/.config/opencode/skills/` | `.agents/skills/` |
| DSH | `<DSH_HOME>/skills/`（默认 `~/.dsh/skills/`） | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |

### 初始化项目

1. 装技能：`npx skills add SpecRune/SpecRune-Lite -g`，或把 `.agents/skills/` 复制进项目。
2. 对 Agent 说“初始化 SpecRune”：`specrune-setup` 复制 `assets/` 生成 `.specrune/`，并在 `AGENTS.md` 追加一段启动说明。`npx skills` 不认模板和这段话，这步必须由 Agent 在本机跑一次。
3. 之后每次开工跑 `specrune-next`。

触发靠两条路：`AGENTS.md` 那段话（每轮必读，可靠）、`specrune-next` 的 description（看宿主技能发现策略）。别删那段话。项目根放 `.specrune-disabled` 可整体停用，删除即恢复。

唯一运行时是 Node：两个脚本只用 Node 内置模块，其中 `mem.mjs` 需要 Node >= 22.13（`node:sqlite`）。

## 2. 使用

```mermaid
flowchart TD
    A[安装技能并初始化 .specrune/] --> B[生成项目 spec]
    B --> C{本次改动值得建任务?}
    C -- 否 --> D[直接修改或回答]
    C -- 是 --> E["Plan：创建任务，收敛需求与设计"]
    E --> F[启动任务]
    F --> G["Execute：实现 → 独立检查 → 修复"]
    G --> H{检查通过?}
    H -- 否 --> G
    H -- 是 --> I["Finish：更新 spec、提交并开 PR"]
    I --> J[记录会话并归档]
    J --> B
```

`.specrune/spec/` 是权威契约：行为改变先更新 spec 再改代码。收尾用 `specrune-update-spec` 沉淀跨任务规则，`specrune-spec-health` 按需做语义体检，改完跑 `spec-check.mjs` 校验引用。已有规范时 `specrune-setup` 只补充或修正，不整篇重写。

### 宿主入口

| 你说 | 加载的 skill |
| --- | --- |
| 接着做 / 继续 / 开始会话 | `specrune-next` |
| 先帮我理清这个需求 | `specrune-brainstorm` |
| 继续推进当前任务 | `specrune-before-dev` → 实现 → `specrune-review` → `specrune-finish-work` |
| 初始化 SpecRune / 刷新项目 spec | `specrune-setup`（仅用户显式发起） |
| 检查规范 / 把这条记进 spec | `specrune-spec-health` / `specrune-update-spec` |
| 打开看板 / 复盘这个问题 | `specrune-board` / `specrune-break-loop` |
| 修改这套机制 | `specrune-meta` |

### 12 个 skill

| skill | 干什么 |
| --- | --- |
| `specrune-next` | 会话入口：读绑定任务，核对进度，路由回 workflow |
| `specrune-brainstorm` | 模糊需求 → `prd.md` / `design.md` + 任务目录 |
| `specrune-research` | 单问题取证，报告写进任务 `research/` |
| `specrune-before-dev` | 动手前的边界声明与上下文清单 |
| `specrune-review` | 独立评审，Candidate/Verdict 分离，只读 fan-out，3 轮换思路 |
| `specrune-finish-work` | 会话记录、收尾、归档 |
| `specrune-update-spec` | 把学到的契约写进规范，带 `spec-check.mjs` 闸门 |
| `specrune-setup` | 初始化项目 / 刷新项目 spec（仅显式发起） |
| `specrune-spec-health` | 规范体检：矛盾、过期断言、缺失页面 |
| `specrune-board` | 离线看板，`file://` 打开，只读 |
| `specrune-break-loop` | 修过的 bug 为何复发，防同类再来 |
| `specrune-meta` | 这套东西的组成、修改、升级 |

## 3. 可定制功能

`.specrune/` 下全部是人和 Agent 直接编辑的普通文件：

| 想改什么 | 改哪里 |
| --- | --- |
| 阶段、步骤顺序、分诊规则 | `.specrune/workflow.md`（保留 `## Phase N` 与 `#### N.M` 编号，skill 会按编号引用） |
| 编码约定、契约、检查清单 | `.specrune/spec/` |
| 任务阶段、归属、分支 | `.specrune/tasks/<task>/task.json` |
| 需求、设计与验收标准 | `.specrune/tasks/<task>/prd.md`（按需加 `design.md` / `implement.md`） |
| 单仓/多包与规范检查阈值 | `.specrune/config.yaml`（`packages`、`default_package`、`spec_check`） |
| 会话记录格式 | `.specrune/workflow.md` 的 Session records 节 |

重装 skill 会覆盖 skill 目录（没有 merge）；`.specrune/` 是项目数据，升级 skill 不会动它。

## 参与开发

```bash
task check     # = node scripts/check-repo.mjs，先跑 --self-test，再跑仓库检查与规格引用检查
```

开发环境、仓库布局、PR 门禁见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)

[MIT + No Capture License (MITNC-1.1)](LICENSE)，SPDX：`LicenseRef-MITNC-1.1`。这是 source-available 许可，不是 OSI 开源许可（`NC` 指 No Capture）；许可正文与适用条件见 [LICENSE](LICENSE)，上游模板见 <https://github.com/the-shop/mitnc>。
