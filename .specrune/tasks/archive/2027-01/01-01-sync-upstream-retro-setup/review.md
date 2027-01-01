# Review ledger

## Rounds

### Round 1 — 2027-01-01

Diff: working tree vs `origin/main` on `feat/01-01-sync-upstream`
Reviewer: main session (inline: weaker freshness)
Candidate: green
Verdict: green
New: none
Verified: none
Promote: none

Notes: 逐条核对验收标准与上游 `d20e154a..6f1da42d`：

- 更名：`git mv` 后目录 `specrune-retro`，frontmatter `name`、H1 与 description 换上游文案；
  `specrune-review/SKILL.md`、两份 `workflow.md`（2.2 / 3.1 各一处）、`README.md` 两处、
  `scope.md#what-is-in-scope` 技能清单、`task-model.md#autonomous-after-start` 全部改指 `specrune-retro`；
  全仓 grep 无残留（`consistency.md` 的规则描述用 `break-loop` 半名，`check-repo.mjs` 的反例夹具除外）。
- 去命令入口：`specrune-next/SKILL.md` description 与路由句、`specrune-finish-work/SKILL.md`
  description、`hosts.md` 两处（含新增「no host command files」）、`specrune-setup/SKILL.md` 的
  AGENTS.md 行、`README.md` 特性表改「技能」；仅剩 `specrune-setup` 描述 CLI 时代遗留的两处
  `slash commands` 是历史事实，不是入口。
- 交互式 setup：`specrune-setup/SKILL.md` 新增 `## Interactive setup`（先查后问、一次一问带推荐、
  只补缺失/空字段不覆盖、中断续跑、`.developer` 一行与 `config.yaml` 取消注释 `packages:` /
  `default_package:`、全新项目先收集后由 Initialize 落盘）；State check 三行接入该节；Initialize 表
  两行、Idempotency 新增「先读已存事实」、Done criteria 新增身份与包划分一条。
- 参考文档：`repository-analysis.md` 与 `spec-writing.md` 按上游 `3118fd5e` 压缩，
  `repository-analysis.md` 补回上游 `271d474d` 起就有的 Naming drift 条目；指针改为 **Initialize**
  （Lite 没有上游的 "Which layers" 小节标题，避免悬空指针）。
- 门禁：`check-repo.mjs` 新增 `retiredNameProblems` / `checkRetiredNames`（扫描 skills、规格树、
  两份 workflow 与 `README.md`，抓 `specrune-break-loop` 与 `/specrune-(next|start|finish-work)`）
  带 self-test 一抓（2）一放（1）；`CONTRACT_TOKEN_GROUPS` 新增「交互式 setup」组；
  `consistency.md#skill-format-gate` 改十五项、补第 15 项与第 14 项新组、`6–14` 改 `6–15`，
  体积上限重定 skills 163840→167936 B / spec 139264→143360 B（实测 164242 / 139738，理由写在
  `check-repo.mjs` 注释）。
- 规格：`scope.md#what-is-in-scope` 第 4 条补 setup 只落 `.developer` 与 `config.yaml` 的
  `packages:`，无 `--type`/`external_tracker:`；无其它 spec 句子因此变错。
- 验证：`node scripts/check-repo.mjs --self-test` exit 0；`node scripts/check-repo.mjs` exit 0；
  `node .agents/skills/specrune-update-spec/scripts/spec-check.mjs --verbose` 19 份规格 0 error /
  0 warning / 10 example。
