# 同步 SpecRune 12-29/30 改动

## Goal

把上游 SpecRune `24d7ef0d..d20e154a` 对 Lite 成立的改动同步进本仓：术语块与命名漂移触发
（含 `spec-check.mjs --terms` 只读词表投影）、review 并行只读 fan-out 检查、全局技能目录按宿主
原生落点、文档按读者分面、看板 E2 品牌标识。上游的 CLI、插件、Go 守护测试在 Lite 没有对应物，
改由本仓的文本门禁守护新契约。

## Confirmed Facts

- 上次同步基线是上游 `24d7ef0d`（`12-27-sync-upstream`）。此后上游语义改动：
  `d20e154a`（术语块由 agent 使用时记录）、`fe2dad36`（并行只读 check）、`d4c813ef`+`4aa36ae1`
  （全局部按宿主原生目录）、`7b800b66`（quality-guidelines 新增 `#doc-audience`）、
  `dc7f0300`/`2c031a67`（看板 E2 品牌）。
- 其余提交只在 CLI/插件/npm 面：DSH 0.4 契约、DSH 自动装技能、全局配置移出 `~/.specrune`、
  v0.19.0 骨架与模板哈希、README 重写与内嵌 logo。
- Lite 的 `spec-check.mjs` 已用 `HEADING_ANCHOR_RE = /\{#([a-z0-9-]+)\}/g` 解析标题锚点，
  `{#term-<word>}` 天然通过；`anchor-duplicate` 只在单文件内比较。
- Lite 没有 `specs --terms`（无 CLI）；词表投影由 `spec-check.mjs --terms` 承担，已有解析器与
  共享的围栏状态机可直接复用。
- Lite 没有 `phase2-review.md` / `subagents.md` / `subagent-dispatch.md` / `skills-commands.md`；
  review 账本契约落在 `spec/task-model.md` 与 `specrune-review` 技能，Lite 的角色是 prompt 约定
  而非随包 agent 模板。
- Lite 当前门禁全绿；体积：skills 151857 / 155648 B，spec 132311 / 135168 B（上次重定）。
- `README.md` 的 skill 表仍写 review「最多 3 轮」，与 12-27 同步后的策略检查点矛盾。

## Requirements

1. 术语块与命名漂移：
   - `spec-check.mjs` 新增 `--terms`：只读列出每个 `{#term-<word>}` 块（文件、行号、标题）及其块内
     `避用`/`Avoid` 行；围栏内不计；不改退出码语义；更新 USAGE、脚本头注释、`consistency.md` 命令面。
   - `code-spec-shape.md` 新增「Naming a concept」术语块约定（`{#term-<word>}`、`Avoid` 是散文不是闸门、
     一概念一块、`term-` 是约定前缀、同词跨 seam 两义要各起一名）。
   - `write-time-conflict.md` R2 表加两行漂移判定 + `#naming-drift` 节：触发权在 agent，不在用户。
   - `before-dev` Step 2 用 `spec-check.mjs --terms` 对齐已有拼法并当场记录命名漂移；`review` 清单加
     命名漂移项（记 `Promote: <term> → <spec>#term-<word>`，轮内不改 spec）；`update-spec` 加术语块写法；
     `spec-health` 加 Term drift 信号与词表检查步；两份 `workflow.md` 3.2 触发条件加命名漂移。
2. 并行只读 fan-out：
   - 两份 `workflow.md` 2.2 加 fan-out 段：触发条件（大改动、跨需求/工程质量、宿主能真并发、非 inline）、
     两个固定 lens（`requirements`/`engineering`）、冻结 diff、严格只读、返回 `LensCandidate`、
     主会话唯一写 `review.md` 并记 `Mode: fan-out (requirements, engineering)`、缺视角/写文件/diff 变动
     不得判绿、降级单 check、禁止顺序跑冒充并行。
   - `specrune-review` 技能同步：lens 派发模板、green 条件、账本 Rounds 字段、单 check 仍为默认。
   - `spec/task-model.md` 新增 `#fan-out-review` 契约块，`index.md` 覆盖同步；`subagent-dispatch-thinking-guide.md`
     不新增并发实现，只指向契约。
3. 宿主原生全局目录：`hosts.md`、`meta SKILL.md`、两份 `workflow.md` 的 `<skills>` 说明、`README.md`、
   `scope.md#distribution` 更新为 Codex `~/.agents/skills/`、Pi `~/.pi/agent/skills/`、OpenCode
   `~/.config/opencode/skills/`、DSH `<DSH_HOME>/skills/`、Claude Code `~/.claude/skills/`；项目仍
   `.agents/skills/`，`.opencode/skills` 保持空。README 的 review 行改为「策略检查点」。
4. 文档与品牌：`quality-guidelines.md` 新增 `## 文档按读者分面 {#doc-audience}`（按 Lite 现实改写）；
   `specrune-board.html` 换 E2 favicon 与顶栏 logo（只搬这两处）。
5. 门禁与规格：`check-repo.mjs` 新增契约 token 规则（fan-out 与术语漂移关键 token 缺失即红）带
   self-test 一抓一放；`consistency.md` 门禁清单与体积上限按实测重定。

## Acceptance Criteria

- [ ] `spec-check.mjs --terms` 列出术语块及其 `Avoid` 行（围栏内的示例块不算），干净树退出码 0；术语块约定落在 code-spec-shape / write-time-conflict / before-dev / review / update-spec / spec-health / 两份 workflow 3.2
- [ ] 两份 `workflow.md` 2.2 与 `specrune-review` 技能、`task-model.md#fan-out-review` 含 fan-out 契约全部要素，且受保护小节仍逐行一致
- [ ] `hosts.md` / `meta SKILL.md` / 两份 workflow 3.2 / `README.md` / `scope.md` 改用宿主原生全局目录，README 不再出现「最多 3 轮」
- [ ] `quality-guidelines.md` 含 `#doc-audience`，看板换上 E2 favicon 与 logo，且构建/引用检查仍绿
- [ ] `task check`（含 self-test）退出 0，`spec-check.mjs --verbose` 0 error，体积上限已按实测重定并写入 `consistency.md`

## Deliverables

- `.agents/skills/`（技能、`spec-check.mjs`、`specrune-setup/assets/workflow.md`、看板 html）
- `.specrune/workflow.md` 与 `.specrune/spec/`
- `scripts/check-repo.mjs` 与 `README.md`

## Out of Scope

- 上游 CLI 面（`skills install/migrate`、`specs --terms` 命令、全局配置、`--help`）、插件与四宿主 agent 模板
- 上游 README 重写与内嵌 logo、v0.19.0 骨架/模板哈希
- 跨仓库/跨 package 词表冲突机械检查（`anchor-duplicate` 仍只比单文件，靠审阅发现）

## Open Questions

- 无。术语块与 `--terms` 已由用户确认并入本次同步；E2 品牌按品牌一致性一并移植。
