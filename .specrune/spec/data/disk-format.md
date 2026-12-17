# 磁盘格式契约（`.specrune/` 落盘形态）

> `.specrune/` 下每个文件的形状都是**约定**：**没有写入器**，也没有读取器会替你校验。
> 改这里的格式就是改约定，必须同时改 `.agents/skills/specrune-setup/assets/` 与相关 skill。
> 引用闸门（req:consistency#spec-ref-check）只查规格引用能否解析，不查这些文件是否合规。

## 目录布局 {#directory-layout}

```
.specrune/
  workflow.md                        路由权威，按阶段组织
  config.yaml                        可选：packages、spec_check 设置
  .developer                         开发者身份（不提交）
  .active-task                       活跃任务目录，一行（不提交）
  .gitignore                         忽略上面两项与运行期残留
  spec/
    index.md                         规格索引：文件清单 + 引用约定
    <topic>.md                       行为契约（散文）
    <layer>/                         实现约定与写作指南
      index.md                       本层清单（缺这份就不判孤儿）
      <topic>.md
  tasks/
    <MM-DD-slug>/                    活跃任务
      task.json
      prd.md
      design.md                      可选
      implement.md                   可选
      implement.jsonl
      check.jsonl
      research/*.md                  可选
      review.md                      第一次评审后产生
    archive/<YYYY-MM>/<MM-DD-slug>/  归档任务，形状与活跃任务相同
  sessions/<YYYYMMDDTHHMMSS>-<4hex>.md
```

monorepo 在 `config.yaml` 的 `packages:` 里声明包之后，`spec/` 与任务目录下多一层包名。
不声明就是单包，单包不写这一层。

`spec/`、`tasks/`、`sessions/`、`workflow.md` 提交进仓库——它们是团队共享的状态。
`tasks/` 与 `sessions/` 按需创建：git 不携带空目录，所以没有任何任务或会话记录的仓库里
「这两个目录不存在」是正常的空状态，不是缺文件。不要为了保持形状放 `.gitkeep`——
`specrune-setup` 不带占位文件，闸门也把「目录不存在」当空状态处理（req:consistency#check-resolution）。

## `task.json` 的键 {#task-json-keys}

```json
{
  "id": "11-18-migrate-index",
  "name": "11-18-migrate-index",
  "title": "Migrate the index renderer",
  "description": "One or two sentences: what this delivers.",
  "status": "planning",
  "priority": "P2",
  "creator": "Your Name",
  "assignee": "Your Name",
  "createdAt": "2026-11-18",
  "completedAt": null,
  "branch": "feat/migrate-index",
  "parent": null,
  "children": [],
  "depends_on": [],
  "decompose_reason": null,
  "relatedFiles": [],
  "notes": null
}
```

| 键 | 必填 | 语义 |
|---|---|---|
| `id` | 是 | 与 `name` 相同的目录名（`<MM-DD>-<slug>`）；历史任务曾用不含日期的短句柄 |
| `name` | 是 | 目录名，含 `MM-DD-` 前缀 |
| `title` | 是 | 一句话标题 |
| `description` | 是 | 一两句说明；纯空白按空处理 |
| `status` | 是 | `planning` / `in_progress` / `completed` / `canceled`（req:task-model#status-machine） |
| `priority` | 否 | `P0`–`P3` |
| `creator` / `assignee` | 是 | 人名，与 `.developer` 一致 |
| `createdAt` / `completedAt` | 是 | `YYYY-MM-DD`；`completedAt` 一旦写上就不再覆盖 |
| `branch` / `base_branch` | 否 | 有工作分支时写 |
| `dev_type` / `scope` | 否 | 自由标签，本仓库的归档任务里普遍是 `null` |
| `package` | 否 | monorepo 的包名；单包仓库留空 |
| `worktree_path` | 否 | 该任务在 git worktree 里的路径，没有就 `null` |
| `commit` / `pr_url` | 否 | 收尾时的落点；没有就 `null` |
| `parent` | 否 | 父任务**目录名**，与 `children` 双向一致（req:task-model#parent-child） |
| `children` | 否 | 子任务目录名数组 |
| `depends_on` | 否 | 兄弟任务目录名数组；缺键 = 无依赖（req:task-model#parent-child） |
| `subtasks` | 否 | 旧形态的子任务列表，只为读旧数据保留；新写一律用 `children` |
| `decompose_reason` | 否 | 超阈值不拆分时的理由；缺键 = 没判定过（req:task-model#decomposition） |
| `relatedFiles` | 否 | 相关路径数组，给人看的线索 |
| `notes` | 否 | 自由文本，可空串 |
| `meta` | 否 | 自由对象；机器契约放这里，例如 `decompose_threshold`（req:task-model#decomposition） |

**键集不封死。** 上表是"读了会有意义"的键，不是白名单：多出来的键允许存在，读者忽略它们。
反过来说，本仓库的 `specrune-board` 只认其中一部分（`id`、`name`、`title`、`description`、
`status`、`dev_type`、`scope`、`branch`、`commit`、`pr_url`、`parent`、`worktree_path`、`package`、
`priority`、`creator`、`assignee`、`createdAt`、`completedAt`、`base_branch`、`subtasks`、`children`、
`relatedFiles`、`notes`、`meta`），`depends_on` 与 `decompose_reason` 会被它当未知键列出来。
不知道这件事的人会以为自己的键写错了。

**两条读取纪律**：

- 缺键与空值同义，但只有 `depends_on` / `decompose_reason` 的"缺键"带语义（无依赖 / 没判定过）。
  其余键缺了就是空的。
- 归档月份**不从 `task.json` 读**，从目录路径 `archive/<YYYY-MM>/` 读。归档时把月份写进
  `task.json` 没有任何读者会看。

## 任务目录命名 {#task-dir-naming}

`<MM-DD>-<ascii-slug>`：月日两位补零，slug 是小写 ASCII 连字符串。同日同 slug 冲突时在 slug 后
加 `-2`，不要改日期前缀——前缀是排序依据。

归档路径是 `tasks/archive/<YYYY-MM>/<原目录名>/`，年月取自 `completedAt`；从未完成的取消任务
没有 `completedAt`，取归档当天所在的月。移动时**整目录搬移**，不改内部任何文件，
唯一允许的写入是收尾时补 `status` 与 `completedAt`（req:task-model#archiving）。

## 产物与清单 {#artifacts-and-manifest}

`prd.md` 七个小节：Goal / Confirmed Facts / Requirements / Acceptance Criteria / Deliverables / Out of Scope /
Open Questions。其中两个标题**承重**——分解判定数的是 `## Acceptance Criteria`（或 `## 验收标准`）
与 `## Deliverables`（或 `## 交付物`）下的条目；标题拼错等于零条，而且不会报错。

`design.md` 存在时必须含 `## Alternatives considered`（或 `## 备选方案`）。没有这一节的设计文档
只记录了一个方案，读者无法判断另一个方案为什么不选。

`implement.md` 是有序步骤清单 + 每步的验证命令 + 风险文件与回滚点。轻量任务可以没有它。

两个 manifest 是 JSON Lines，一行一个对象：

```json
{"file": ".specrune/spec/<layer>/index.md", "reason": "conventions for the code being changed"}
```

`file` 只放规格与调研产物，不放源码路径——子 Agent 拿这份清单去读上下文，源码路径在那里没有意义。
路径相对仓库根。写侧只用 `file` 与 `reason` 两个键；读侧容忍 `path` / `description` 这类旧别名，
但新数据不要用它们。

看板（`.agents/skills/specrune-board/assets/specrune-board.html` 的 `parseJsonl`）与写侧同口径：只有带**字符串**
`file` / `path` 的行算生效条目；解析失败的坏行与缺键行逐行带行号列出，而不是静默丢弃——
「清单看着是全的」正是最坏的失败形态；含 `_example` 键的行是种子行，单列计数、不计入条目。

## 会话记录文件 {#session-record-file}

文件名 `<YYYYMMDDTHHMMSS>-<4hex>.md`，UTC 时间加四位随机后缀（防同秒碰撞）。
字段与正文章节见 req:sessions#record-contract，命名规则见 req:sessions#session-record-naming。

## 活跃指针的落盘形态 {#active-pointer}

`.specrune/.active-task` 只有一行：任务目录**相对仓库根**的路径，不带 `.specrune/` 前缀，
形如 `tasks/<MM-DD-slug>`。空文件或不存在表示没有绑定任务。不写 JSON，不写多行——单行的形状让
`cat` 就是全部解析逻辑（req:task-model#active-task-pointer）。

## 机器本地文件 {#machine-local}

三样东西只属于某台机器或某个 checkout，进了版本库就会互相打架：

| 路径 | 为什么不能提交 |
|---|---|
| `.specrune/.developer` | 谁在这台机器上干活；两个人 clone 同一仓库会互相覆盖 |
| `.specrune/.active-task` | 这台 checkout 绑了哪个任务；两个 worktree 做不同任务时必然冲突 |
| `.specrune/.agents/` | 旧安装器把 skill 装进项目内部时的落点；skill 现在放哪由使用者决定 |

前两项必须被 `.specrune/.gitignore` 与仓库根的 `.gitignore` **同时**忽略——嵌套 `.gitignore`
不是所有工具都尊重（模板见 `.agents/skills/specrune-setup/assets/gitignore`）。
仓库根的 `.agents/skills/` 是分发物本身，通常提交。

CLI 时代这份文件忽略的是 `.current-task`（旧名）。只忽略了旧名的项目，`.active-task` 实际上
没被忽略：`git status` 会列出它，`git add .specrune` 会把某个开发者的任务指针提交进去。
`git check-ignore -v .specrune/.active-task` 没有输出就是命中这个旧状态。

## `workflow.md` 的形状 {#workflow-shape}

`workflow.md` 是三段结构：`## Phase 1: Plan` / `## Phase 2: Execute` / `## Phase 3: Finish`，
每段下若干 `#### N.M <title>` 步骤，`[required]` / `[optional]` 写在标题行里。

**没有程序解析这个文件**（req:architecture#pull-semantics）。`#### N.M` 编号保留下来，是因为
skill 与会话记录会写"下一步见 `#### 2.2`"，人按编号能跳过去。改编号就要搜一遍引用它的地方
（`rg -n '#### [0-9]' .agents/skills .specrune/spec .specrune/sessions`），否则指针会指到不存在的步骤。

**CLI 时代的 workflow.md 不是一种形状，是安装漏了。** 它有两处指纹：步骤里写
`specrune <子命令>`（`task create`、`context --mode phase`、`session log`），以及
`[workflow-state:...]` breadcrumb 块。当前模板两者都不含，所以命中即证明文件早于 CLI 删除，
不是团队改写。这类文件的危害不在读不到，而在 Agent 照做：它据此判定"要装 CLI"，找不到二进制后
把整个工作流报成不可用（req:scope#external-project-first 的第三类）。

处理归 `specrune-setup` 的 Legacy refresh：用模板覆盖 workflow.md，同时清掉旧安装遗留的这些落点。

```
.specrune/.version                       CLI 时代的版本戳
.specrune/.template-hashes.json          旧升级器的三方比对清单
.specrune/.runtime/                      检查器自己写的报告目录
.specrune/.agents/                       旧安装器把 skill 装进项目内部的落点
.opencode/plugins/specrune.ts            注入插件
.opencode/commands/specrune/             `specrune task current` 之类的旧斜杠命令
.opencode/agents/specrune-*.md           旧注入插件配套的角色 agent
```

完整遗留清单与额外判定（`.current-task` 忽略规则、`config.yaml` 旧键）以 `specrune-setup` 的
Legacy refresh 为准；`spec/`、`tasks/`、`sessions/` 不动——旧会话记录里的空字段是那个年代的事实，不是要补齐的缺陷。

## 反例 {#counterexamples}

- **在 `.active-task` 里写 JSON 或带 `.specrune/` 前缀**：读的人会当路径用，然后 `cat` 出一个不存在
  的目录。
- **把 `completedAt` 改成今天**：归档记录的时间就再也不是完成时间了。
- **`parent` 写了但父任务 `children` 里没有这个子任务**：单向链接比没有链接更糟，读者会以为另一个
  任务不存在。
- **在 `tasks/` 下放非任务目录**：任何遍历 `tasks/*/task.json` 的步骤都会踩到它。
- **把会话记录写在 `tasks/<slug>/` 里**：`sessions/` 是唯一被检索的地方，写在任务目录里等于没写。
- **手写 `subtasks` 而不写 `children`**：board 能显示，但技能只认 `children`；父子双向链接没有机器检查，只能写完后手工核对。
