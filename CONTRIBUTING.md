# 参与开发

用户请读 [README.md](README.md)。这里是改这个仓库本身要知道的事。

## 环境

| 工具 | 版本 | 说明 |
|---|---|---|
| Node.js | >= 22（CI 用 24） | 唯一的运行时。脚本必须零依赖，不引入 `package.json` |
| [go-task](https://taskfile.dev) | 3.x | 可选，只是 `node scripts/check-repo.mjs` 的入口 |

```bash
# Windows
scoop install go-task
# ArchLinux
paru -S go-task
```

没有 Go、没有 golangci-lint、没有 npm。上一个形态（Go CLI + 5 套插件安装器）不在这个仓库里——它是拆出本仓库的前身，代码留在旧仓库，这里只有 skill 与两个脚本。

## 仓库布局

```text
.agents/skills/specrune-*/  产品：12 个 skill（SKILL.md + references/）
  specrune-update-spec/scripts/spec-check.mjs   规格闸门，零依赖、只读
  specrune-update-spec/scripts/mem.mjs          OpenCode 会话检索，零依赖、只读
  specrune-setup/assets/                        项目模板（复制到别人的仓库）
  specrune-board/assets/specrune-board.html     离线看板
scripts/check-repo.mjs      仓库门禁
.github/workflows/ci.yml    只跑 task check
.specrune/spec/             本仓库的规范（权威）
.specrune/tasks/            任务（首次建任务时出现）
.specrune/sessions/         会话记录（首次收尾时出现）
```

`.specrune/spec/` 是权威：改产品行为前先读相关契约，改完行为要同步改它。

## 门禁

`task check` 跑 `scripts/check-repo.mjs`，四件事：

1. 每个 `specrune-*` 目录都有 `SKILL.md`，frontmatter 的 `name` 等于目录名，`description` 非空且不超过 1024 字节。
2. skill 里的相对 markdown 链接都指向真实文件（包括 `specrune-setup/assets/` 下的模板资产——模板里的死链会被复制进别人的仓库）。
3. skill 正文不再出现 `specrune <子命令>`——CLI 已经不存在，提到它就是错的。
4. `spec-check.mjs` 对 `.specrune/spec/` 的检查没有 error 级发现。

单独看规格：

```bash
node .agents/skills/specrune-update-spec/scripts/spec-check.mjs --verbose
```

## 改 skill 的规矩

- **每条命令都必须是能照抄执行的**。skill 里写的命令不是示意，是执行步骤；路径用相对仓库根的写法，变量用占位符写清楚。
- **不写做不到的承诺**。没有 hook 就别说「每轮注入」；没有 CLI 就别留 `specrune task start`。
- **加一条规则，先找它属于哪个文件**：项目无关的行为进 skill，项目相关的约定进 `.specrune/spec/`。两处都写就会漂移。
- `references/` 只放一层，正文控制在 500 行内；超了说明该拆 skill 而不是拆文件。

## 提交与 PR

- 不从 `main` 直接提交；从 `main` 开 `feat/<slug>` / `fix/<slug>` / `docs/<slug>`，走 PR。
- 建 PR 前先在本地跑 `task check`。CI 只是第二次确认。
- 提交信息用 `feat:` / `fix:` / `docs:` / `chore:` 前缀；任务归档用 `chore(task): archive <slug>`。

## 工作流

本仓库自己也跑这套：`.specrune/workflow.md` 是路由权威，`.specrune/spec/` 是契约。开工跑 `specrune-next`。

## 来源

本项目是 clean-room 重写：只借鉴对标项目的公开理念与目录约定，不复制其代码、文档文案与模板内容
（对标项目与许可判断见 `.specrune/spec/scope.md`）；本仓库许可为 MIT。
