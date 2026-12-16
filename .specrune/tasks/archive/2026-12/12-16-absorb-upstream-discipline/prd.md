# 吸收上游 workflow 纪律与 Testing 条目去前缀

## Goal

同步 SpecRune `bbd88914`（12-16，`12-16-absorb-global-agents-discipline`）里对 Lite 成立的四处改动：
workflow 模板的 Core Principles 补上「用户指令优先、冲突要指出」与「破坏性操作先确认」；finish-work
只声称实际跑过的验证；recall 写明项目文件优先于记忆；session 记录的 Testing 条目去掉
`[OK] ` / `[FAILED] ` 前缀，由记录者原样写（用户 2026-12-16 裁定）。

## Confirmed Facts

- 上游基线：本仓上次同步到 `22b877fe`（顶栏 logo，对应 `8c0a940`）。此后上游只有 `bbd88914` 触及
  `.agents/skills/` 与 workflow 模板；mem 的 Node 桥接（`241a6c31`）、tracker（`c3334647` /
  `ac12e54b`）、安装器（`32367687`）在 Lite 无对应物。
- 上游两份 workflow 新增第 5、6 条 Core Principles（`core/internal/specrune/scaffold.go`、
  `workflowtemplates.go`）；Lite 现有 5 条，最后一条是 `Files are the state`，新增条目应编为 6、7。
- 上游 finish-work 的改动是：「Verify every acceptance criterion ... Claim only checks you ran; an
  unverified criterion is recorded as unverified with the reason.」Lite 的
  `.agents/skills/specrune-finish-work/SKILL.md` 只有前半句，缺「只声称跑过的」。
- 上游 recall.md 新增：「Project files outrank memory: on conflict follow the project file and say
  the memory is stale. A project's facts stay in that project's files.」Lite 的
  `.agents/skills/specrune-update-spec/references/recall.md` 无此段。
- 上游删除了写入器自动加的 `- [OK] ` 前缀（`sessionrecord.go`，附测试「Testing 段不应自动加
  `[OK]` 前缀」）。Lite 无写入器，但 `.specrune/spec/sessions.md` 把 `- [OK] ` / `- [FAILED] `
  定为 Testing 条目的强制前缀与唯一机械线索，finish-work 与两份 workflow 的示例也写 `- [OK]`。
- 用户 2026-12-16 裁定：照上游去掉前缀，Testing 条目原样写（跑过的写命令与证明了什么，没跑的写
  「未验证：原因」）。老记录里的前缀是历史，不回填。
- 体积余量：`assets/workflow.md` 19658 B（上限 20480，加两条约 +577 B），skills 组总量 152241 B
  （上限 155648）。

## Requirements

1. 两份 workflow（`specrune-setup/assets/workflow.md` 与 `.specrune/workflow.md`）的 Core Principles
   各加两条，两份措辞一致：用户指令 > 验收标准 > 项目惯例，与 spec 冲突要指出并更新；
   删除/批量重命名/覆盖非己产出/重写历史/force-push/改生产配置前先说明影响并取得同意，workflow
   自身要求的自动提交豁免。
2. `.agents/skills/specrune-finish-work/SKILL.md` 的验收核对句补「只声称实际跑过的检查；未验证的
   验收项写明未验证和原因」；会话模板的 Testing 示例去掉 `[OK]` 前缀。
3. `.agents/skills/specrune-update-spec/references/recall.md` 加一段：项目文件优先于记忆，冲突时
   以项目文件为准并指出记忆过期；单个项目的事实留在该项目文件里。
4. `.specrune/spec/sessions.md` 删掉 Testing 前缀规则，改为原样书写规则（含未验证的写法），示例同步；
   老记录的前缀是旧约定产物，读侧不依赖、不回填。
5. 两份 workflow 模板的 Testing 示例同步去掉 `[OK]`。

## Acceptance Criteria

- [ ] 两份 workflow 的 Core Principles 都含新增两条且措辞一致
- [ ] `finish-work/SKILL.md` 含「只声称实际跑过的检查，未验证项写明原因」，模板 Testing 示例无 `[OK]`
- [ ] `recall.md` 含项目文件优先于记忆那段
- [ ] `.specrune/spec/sessions.md` 不再要求 `[OK]` / `[FAILED]` 前缀，示例与规则一致
- [ ] `task check` 退出 0（含 `--self-test`、`spec-check.mjs` 0 error）

## Deliverables

- 两份 `workflow.md`
- `.agents/skills/specrune-finish-work/SKILL.md`
- `.agents/skills/specrune-update-spec/references/recall.md`
- `.specrune/spec/sessions.md`

## Out of Scope

- 回填老会话记录的 Testing 前缀
- 上游 mem Node 桥接、tracker、安装器改动（Lite 无对应物）
- 收紧体积上限（收尾时按实测重定，单开一步）

## Open Questions

- 无。Testing 前缀已由用户裁定去掉。
