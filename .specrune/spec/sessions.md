# 会话记录

> 会话记录回答"这次做了什么、属于哪个任务、下次从哪接"。它不是代码变更日志——那是 git。
> 它也不是"为什么当初这么决定"的唯一去处——那在 `.specrune/spec/` 的契约与取代链里。

## 为什么存在 {#record-why}

`.specrune/sessions/` 跟着仓库走，宿主会话库不跟。换机器、换宿主、换人接手时，能读到的只有这里。
所以记录必须自己站住：一个不记得这个任务的读者（人或 Agent）只读这一份文件就能知道做了什么、
验过什么、下一步是什么。

代价是它必须**简短且诚实**：写"折腾了很久"没用，写"试了 X，失败因为 Y"有用；
写了没验证的事，六个月后与验证过的事无法区分（这也是归档前要逐条核对验收标准的原因）。

## 记录契约 {#record-contract}

一个会话一个文件，`.specrune/sessions/<UTC 时间戳>-<4hex>.md`：

```markdown
---
schema: 1
id: 20261118T101500-a1b2
session: ses_abc123
created: 2026-11-18T10:15:00Z
developer: Your Name
platform: opencode
branch: feat/migrate-index
task: tasks/11-18-migrate-index
status: completed
title: Migrate the index renderer
---

### Git Commits

| Commit | Message |
|--------|---------|
| `1a2b3c4` | feat(index): rewrite the spec index |

### Summary

Two to five sentences: what the task set out to do, what actually changed, and
anything a reader would otherwise have to rediscover from the diff.

### Main Changes

- `.specrune/spec/index.md` — inventory rewritten around the skill distribution

### Testing

- `node .agents/skills/specrune-update-spec/scripts/spec-check.mjs`
- `未验证：<what was not checked>` — <reason>

### Next Steps

1. The concrete next action, not a topic.
```

### frontmatter 字段

| 字段 | 必填 | 语义 |
|---|---|---|
| `schema` | 是 | 目前恒为 `1`；格式变化时递增 |
| `id` | 是 | 与文件名去掉 `.md` 一致，`YYYYMMDDTHHMMSS-<4hex>` |
| `session` | 否 | 宿主会话 id；拿不到就整行省略，不要编一个 |
| `created` | 是 | RFC3339 UTC |
| `developer` | 是 | 与 `.specrune/.developer` 一致 |
| `platform` | 是 | 写工作流的宿主名 |
| `branch` | 否 | 工作时所在分支 |
| `task` | 否 | 任务目录**相对仓库根**（`tasks/11-18-migrate-index`）；从 `.active-task` 取，没有就不写 |
| `status` | 是 | 这次会话结束时的任务状态：`completed` / `in_progress` / `planning` / `canceled` |
| `title` | 是 | 一句话标题 |

`status` 写小写。仓库里的老记录出现过首字母大写的写法（`Completed`），那是旧写入器的产物；
读侧不要依赖大小写，写侧统一小写。

### 正文章节

固定顺序：`### Git Commits`、`### Summary`、`### Main Changes`、`### Testing`、`### Next Steps`。

- 前两节必写；`### Git Commits` 没有提交时写一行 `No commits — planning session`。
- `### Testing` 的条目原样写：跑过的写命令与它证明了什么；没跑的把未验证明写出来和原因。
  不统一加 `[OK] ` 前缀——自动前缀会把「没跑」也标成通过，六个月后分不清。老记录里的
  `[OK] ` / `[FAILED] ` 前缀是旧约定的产物，读侧不依赖、不回填。
- `### Next Steps` 写具体的下一个动作，不写主题；列几条，第一条就是下次会浮出来的。老记录没有这一节
  是正常的，不回填。

**先记录再归档。** `task:` 字段从 `.active-task` 解析，而归档会清掉指针（req:task-model#archiving）。
顺序反了，记录里就没有任务名，这条记录从此只能靠 `git log` 与目录时间对回去。

## 命名 {#session-record-naming}

文件名 = `<UTC 时间戳>-<4hex>.md`：时间戳格式 `YYYYMMDDTHHMMSS`（取自 `created`），4 位十六进制
是随机后缀，防同秒冲突。文件名与 frontmatter 的 `id` 必须一致。

排序即时间线：按文件名排序就是按时间排序，不需要读文件内容。

## 与宿主会话库的分工 {#host-session-search}

两处记录，回答不同的问题：

| 问题 | 去哪 | 命令 |
|---|---|---|
| 这次改动属于哪个任务、下次从哪接 | `.specrune/sessions/` | `rg -n '<token>' .specrune/sessions/ || true` |
| **别的会话**当初为什么这么决定、争论过什么 | 宿主的会话库 | `node .agents/skills/specrune-update-spec/scripts/mem.mjs search '<token>'` |

第一行的 `|| true` 不是装饰：`.specrune/sessions/` 在首次收尾前不存在，`rg` 此时退出 2 并报
IO error，按"没有记录"处理，不是"搜完了"。

第二行是 pull 语义下唯一保留的"跨会话检索"能力，**只支持 OpenCode**：脚本读
`$XDG_DATA_HOME/opencode/` 或 `~/.local/share/opencode/` 下最新的 `.db`（也可用 `OPENCODE_DB`
指定路径）里的 `session_v2` 与 `session_message` 两张表，默认按当前目录匹配会话。

三条使用常识：

- `mem.mjs list` 列当前目录最近的会话；`projects` 看各目录的会话数分布；`extract <id> --grep <kw>`
  导出单个会话的消息。
- 脚本只读，不写库。schema 变了它会报错退出，不会静默返回空——**空结果和读不到要能区分**。
- 在别的宿主里不要假装搜过：那些会话库没有脚本支持，硬搜等于编造历史。说"这个宿主的会话库
  没有支持，只能看 `.specrune/sessions/`"，然后继续。

## 不写什么 {#session-record-non-goals}

- **不写完整 diff**：git 有。写 `1a2b3c4` 就够。
- **不写待办清单**：待办属于任务，不属于已经结束的会话。`Next Steps` 只写"下次接手第一件事"。
- **不写过程情绪**：见 req:sessions#record-why。
- **不合并多个会话**：一个会话一个文件；跨会话的东西属于任务目录。
- **不在任务目录里写会话记录**：`sessions/` 是唯一被检索的地方，
  落盘位置见 req:data/disk-format#session-record-file。
