# 同步 SpecRune 12-31/01-01 改动

## Goal

把上游 SpecRune `d20e154a..6f1da42d` 对 Lite 成立的改动同步进本仓：`specrune-break-loop`
更名为 `specrune-retro`、移除宿主斜杠命令入口（技能成为唯一入口）、`specrune-setup` 改为
先查后问的交互式补全并支持幂等重跑（Lite 无 CLI，落盘靠写文件）、setup 参考文档压缩并按上游
补回命名漂移条目。上游的 CLI 子命令（`workflow` 导出/回执/进度、`init`、`task tracker`、
`decide`）、Go 守护测试与四套宿主插件在 Lite 没有对应物，改由本仓的文本门禁守护新契约。

## Confirmed Facts

- 上次同步基线是上游 `d20e154a`（`12-30-sync-upstream-terms-fanout`）。此后上游 34 个提交里
  对 Lite 成立的只有四项：`a2505d43`（break-loop → retro 更名）、`9d73700c`（移除宿主工作流命令）、
  `036274a5`+`a6ecfe09`+`3118fd5e`+`5aa3081c`（setup 交互式补全、Jev 引导、文本预算压缩、
  初始化边界修正）、README 两处同步（技能入口措辞、retro 更名）。
- 其余提交只在 CLI/插件/Go 面：`workflow` 只读导出与回执、查看器读工作树、按修订核对步骤、
  BOM/制表符标题解析、golangci 规则、版本号、DSH/OpenCode/Pi 插件与命令文件删除。
- `specrune-break-loop` 在 Lite 的出现位置：技能目录自身、`specrune-review/SKILL.md`、
  两份 `workflow.md` 各 2 处、`README.md` 2 处、`.specrune/spec/scope.md` 的技能清单、
  `.specrune/spec/task-model.md#autonomous-after-start`。
- 斜杠命令说法在 Lite 出现 5 处：`specrune-next/SKILL.md`（description 与路由句）、
  `specrune-finish-work/SKILL.md` description、`specrune-meta/references/hosts.md`、
  `specrune-setup/SKILL.md`（AGENTS.md 那行）、`README.md` 特性表。
- 上游 setup 的交互式补全依赖 `specrune init` / `specrune task tracker init` 落盘，Jev 依赖
  `specrune decide`；Lite 没有 CLI，落盘只能是写 `.specrune/.developer` 与取消注释
  `config.yaml` 模板键（req:architecture#data-contract），`external_tracker:` 与 Jev 在 Lite
  无消费方，不入本次同步。
- Lite 的 `.specrune/config.yaml` 与 `assets/config.yaml` 只有 `packages:`/`default_package:`
  与 `spec_check:` 两组键；`spec-check.mjs` 只读 `spec_check:`，`packages:` 由技能按眼读
  （`.agents/skills/specrune-meta/SKILL.md` 的 Key rules 节）。
- 上游 `repository-analysis.md` 自 `271d474d`（12-02）起有 Naming drift 一条，Lite 从未补；
  上游 `3118fd5e` 压缩了两份 setup 参考文档。
- 当前门禁全绿；体积：skills 162807 / 163840 B（余 1033 B），spec 139063 / 139264 B（余 201 B），
  单文件最大 24101 B（workflow 模板，上限 24576 B）。

## Requirements

1. 更名 `specrune-break-loop` → `specrune-retro`：
   - 目录 `git mv`；`SKILL.md` 的 frontmatter `name`、H1 与 description 改为上游新文案；
   - 全仓引用同步：`specrune-review/SKILL.md` 策略检查点、两份 `workflow.md`（2.2 与 3.1）、
     `README.md`、`scope.md#what-is-in-scope`、`task-model.md#autonomous-after-start`。
2. 移除宿主命令入口：
   - `specrune-next/SKILL.md` 的 description 去掉 `/specrune-next`、`/specrune-start`，路由句改为
     「宿主直接加载本 skill」；`specrune-finish-work/SKILL.md` 的 description 去掉
     `/specrune-finish-work`；
   - `hosts.md` 与 `specrune-setup/SKILL.md` 的「有人敲 `/specrune-next`」改为宿主原生技能入口或
     直接说需求；`README.md` 特性表改为「技能 | 直接说需求，或通过宿主原生技能入口唤起完整工作流程」。
3. `specrune-setup` 交互式补全（无 CLI 版）：
   - State check 表把「`.specrune/` 缺失」与「`.specrune/` 已存在」都路由进 **Interactive setup**；
   - 新增 Interactive setup 节：先查后问、一次一个问题带推荐答案、重跑只补缺失/空字段不覆盖、
     中断后从第一个缺失事实继续；
     1. Developer name → 缺失/空则问并建议 `git config user.name`；已存值保留；写 `.developer` 一行；
     2. 包划分 → 仅 `.specrune/spec/` 缺失（全新初始化）时问：从磁盘推断 monorepo 包并与用户确认；
        有包则把 `packages:`/`default_package:` 写进 `config.yaml`（取消模板注释），单仓保持注释；
   - Initialize 表与 Idempotency / Done criteria 与上述事实对齐（不整篇重写用户的 `config.yaml`）。
4. setup 参考文档：`repository-analysis.md` 补 Naming drift 一条并按上游压缩；
   `spec-writing.md` 按上游压缩。
5. 门禁与规格：
   - `check-repo.mjs` 新增负向规则：技能、两份 workflow、规格树与 `README.md` 不得再出现
     `specrune-break-loop` 与 `/specrune-(next|start|finish-work)` 斜杠命令入口；带 self-test 一抓一放；
   - `consistency.md#skill-format-gate` 清单、项数与体积上限按实测重定（上调须带理由）。

## Acceptance Criteria

- [ ] 技能目录为 `specrune-retro`（frontmatter name 与目录一致），全仓再无 `specrune-break-loop`
- [ ] 技能与 `README.md` 不再出现 `/specrune-*` 斜杠命令入口，`README.md` 特性表为「技能」
- [ ] `specrune-setup/SKILL.md` 含 Interactive setup 节（先查后问、只补缺失、`.developer` 与 `packages:` 落盘），Idempotency/Done criteria 对齐
- [ ] 两份 setup 参考文档已压缩且 `repository-analysis.md` 含 Naming drift 条目
- [ ] `task check`（含 `--self-test`）退出 0，`spec-check.mjs --verbose` 0 error，门禁清单与体积上限写入 `consistency.md`

## Deliverables

- `.agents/skills/`（技能更名、`specrune-setup` 技能与参考文档、`hosts.md`、`specrune-review`、`specrune-next`、`specrune-finish-work`）
- `.specrune/workflow.md` 与 `.specrune/spec/`（`scope.md`、`task-model.md`、`consistency.md`）
- `scripts/check-repo.mjs` 与 `README.md`

## Out of Scope

- 上游 CLI 面：`specrune workflow`（只读导出/回执/进度/查看器）、`specrune init` 参数、`specrune task tracker`、
  `specrune decide` 与 Jev 引导（`references/jev-setup.md`）、版本号
- 四套宿主插件与 `prompts/`、`commands/` 文件删除（Lite 从来没有这些文件）
- 上游 Go 守护测试与 golangci 规则（Lite 用 `check-repo.mjs` 的文本规则守护）

## Open Questions

- 无。
