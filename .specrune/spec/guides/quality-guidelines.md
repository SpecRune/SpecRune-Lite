# 质量规范

> 覆盖本仓库的工程约定：门禁怎么跑、脚本怎么写、依赖怎么加、技能怎么改、分支与提交纪律。
> 不覆盖：任务生命周期（req:task-model）与会话记录（req:sessions）。

## 零依赖门禁 {#node-gate}

```bash
task check
# 等价于（没有 go-task 时）：
node scripts/check-repo.mjs
```

它先跑 `--self-test`（每条规则一抓一放的反例），再跑仓库检查与规格引用检查，任一不过即退出码 1。
检查项清单的唯一权威是 req:consistency#skill-format-gate。

**为什么只有一条命令**：清单写两处，就会有一处漏跑。CI（`.github/workflows/ci.yml`）调的也是这一条，
本机与 CI 不存在"我本机跑过"与"CI 漏跑一步"的差异。

**为什么坚持零依赖**：分发出去的那份脚本要能在任何装了 Node 22.13+ 的机器上直接跑。所以 `*.mjs` 只用
`node:` 内置模块：不建依赖清单、不加 lockfile、不装第三方包；CI 也只装 Node（`setup-node` 步，
`package-manager-cache: false`）。装依赖就等于要求网络与版本协商，而这两样正是"复制一个目录就能用"
的反面。

`task check` 不检查的东西，就是本仓库真的没有的东西：没有编译、没有独立测试框架、没有跨平台矩阵。别在
PR 描述里暗示跑过它们。

## 脚本纪律 {#script-discipline}

三个脚本，全部零依赖、零构建、只用 Node 内置模块：

| 脚本 | 位置 | 职责 |
|---|---|---|
| `check-repo.mjs` | `scripts/` | 仓库门禁（清单见 req:consistency#skill-format-gate） |
| `spec-check.mjs` | `.agents/skills/specrune-update-spec/scripts/` | 规格引用校验，只读报告 |
| `mem.mjs` | 同目录 | 只读检索宿主会话库（目前只有 OpenCode） |

规则：

- **只用 `node:` 前缀的内置模块**。不引第三方包、不建 npm 工程、不加 node_modules。
- **默认只读**。会写盘的脚本必须在用法行里写明写什么、写到哪里；目前一个都没有。
- **找不到东西要能区分"没有"与"读不到"**。`mem.mjs` 打不开数据库时以非零码退出并打印原因，
  不返回空列表——空结果会被读成"没聊过这件事"。
- **Node 版本下限 22.13**（`node:sqlite` 在该版本去掉实验开关；CI 用 24）。用到这类新 API 时在用法注释里写明版本要求。
- 脚本改完必须能在一个干净 clone 上直接跑：没有 `npm install` 这一步，也没有"先构建"。

## 依赖克制 {#dependency-discipline}

**默认答案是"不引"。** 这条仓库的卖点之一就是"装好 Node 就能用"，任何第三方依赖都会让这句话
变成谎话。需要新能力时按这个顺序找：**Node 内置模块 → 几十行手写 → 才考虑依赖**。

真走到第三步，依赖要同时满足两条才算合格：**零安装**（装完仓库不需要多一步）与**无版本冲突**
（不和下游项目的 lockfile 打架）。两条同时成立的包基本不存在，所以这条路径实际等于不允许。

一个实例：`spec-check.mjs` 扫 markdown 引用是逐行手写的，没有用 markdown AST 库——它只需要
**行号与锚点**，不需要语法树；引一个解析器换来的只是更少的代码行，代价是版本与安装。

要引一个包，先回答三个问题：

1. 标准库/内置模块为什么不够？（能写出"差在哪一行"才算回答）
2. 它坏了谁修？没有维护者的包等于把门禁挂在一个陌生人身上。
3. 它把安装步骤变成了几个？（`npm install` 出现的那一刻，这个项目就不再是"复制一个目录"）

已被否的选型（防重犯）：

| 被否方案 | 原因 |
|---|---|
| 用 bundler 打包脚本 | 输出变成构建产物，`git diff` 看不出改了什么；零依赖脚本本来就没有可打包的东西 |
| 用 YAML 库解析 `config.yaml` | 只读三个键，正则或逐行扫描够用；引一个解析器换来的只是更少的代码行 |
| 用 glob 库遍历文件 | `node:fs` 的 `readdirSync(dir, {withFileTypes:true})` 递归十行写完 |
| 用测试框架（vitest/jest）跑门禁 | 门禁是"跑脚本看退出码"，CI 里一行命令即可；框架带来的只是配置与依赖 |

## 技能写作纪律 {#skill-writing-rules}

技能是 prompt，不是代码。写错的代价不是编译失败，是**agent 照着做了一件错事**。

- **命令必须能照抄执行**。写 `rg -n '<token>' .specrune/spec/` 而不是"搜索一下规格"；写了
  `--json` 就必须真支持 `--json`。不能执行的命令等于让 agent 即兴发挥。
- **不写做不到的承诺**。没有 hook 就不要写"每轮注入会提醒你"，没有闸门就不要写"会被拒绝"。
  读者信了这句话，就不会自己检查。
- **一条规则只有一个家**。规则要么在技能里（agent 执行时读），要么在 `.specrune/spec/`（人写
  规格时读）。两处都写，就一定会分叉；技能里指个路，别复制正文。
- **references 只下一层**：技能入口 → `references/*.md`，不再往下。正文控制在 500 行内；
  超了说明该拆成两个技能，或者该把细节搬到 `.specrune/spec/`。
- **frontmatter 的 `description` 是发现契约**：宿主靠它决定要不要加载这个技能，写清"什么时候用"
  而不是"这是什么"。

## 文档按读者分面 {#doc-audience}

文档必须分清读者再下笔：`README.md` 只面向使用 SpecRune 的人（及其宿主 agent），写用户能看到的
价值、安装与使用流程，不写源码仓库开发流程或内部指标；贡献与开发流程归 `CONTRIBUTING.md`，
宿主安装细节归 `.agents/skills/specrune-meta/references/hosts.md`，行为契约归 `.specrune/spec/`。面向用户的
操作流程以用户/agent 可做的动作表述，不要求用户手敲命令；实现机制与命令细节留在对应文档。

## 分支纪律：禁止直接在 main 提交 {#branch-discipline}

**不在 `main` 上直接提交。** 直接提交没有主题边界，不能按分支审查，也不能整体回滚。

- 从 `main` 开分支，命名 `feat/<slug>` / `fix/<slug>` / `docs/<slug>`。
- **成果一律走 PR 合入 `main`**，不做本地合并后直推。建 PR 前先在本地跑 `task check`——CI 只是
  第二次确认，fork PR 还要维护者 approve 才会执行。
- 提交前缀 `feat:` / `fix:` / `docs:` / `chore:`；任务归档用 `chore(task): archive <slug>`。
- **规格变更跟随所在分支**，不另开分支：规格更新是某次改动的后果，不是独立主题。同批提交，
  提交信息标 `docs(spec):` 与实现提交区分。
- 一个提交一件事：`feat:` 改行为、`docs(spec):` 改规格、`chore(task):` 归档任务。

改完才发现站在 `main` 上：`git switch -c <branch>` 会把未提交改动一并带过去，先切再提交。

## 提交前自查 {#pre-commit-checklist}

```bash
# 0. 分支闸门：站在 main 上就停下
[ "$(git branch --show-current)" != "main" ] || { echo "在 main 上：先 git switch -c <branch>"; exit 1; }
# 1. 门禁
task check
# 2. 规格树的完整报告（含 warning 与 example，不影响退出码）
node .agents/skills/specrune-update-spec/scripts/spec-check.mjs --verbose
```

`--verbose` 那一步不是形式：error 会让门禁红，但 warning（退役块超 10%、写了行号）与 example
（占位符路径）只在完整报告里出现。看一眼，确认它们是**已知的**而不是新长出来的。

四条硬要求：

1. `task check` 绿——对着**要推的那份提交**跑，不是对着工作区里没提交的改动。
2. `spec-check.mjs --verbose` 没有**新增** error 级 finding：老的先修掉或明确记账，别混进新改动。
3. **改了行为就改了对应规格条目**：`.specrune/spec/` 是权威，代码与它同批提交。
4. 提交信息前缀对：`feat:` / `fix:` / `docs:` / `chore:`，归档是 `chore(task): archive <slug>`。

**没有 CI 闸门能替你判断"这条规格还是不是真的"。** 脚本只查引用能不能解析（req:consistency#spec-ref-check），
句子是否仍然成立靠写入时检索（req:write-time-conflict）与代码本身。
