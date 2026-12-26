# 同步 SpecRune 12-16 之后的改动

## Goal

把上游 SpecRune `bbd88914..9198029a`（12-16 到 12-26）里对 Lite 成立的四项改动同步进来：
薄活规格边界、语义体检的变更范围与 findings 台账、初始化不再生成 `00-bootstrap-guidelines`
引导任务、许可证改为 MITNC-1.1。上游 CLI/插件/decide/jev 类改动在 Lite 无对应物，不吸收。

## Confirmed Facts

- 本仓上次同步基线是上游 `bbd88914`（`12-16-absorb-upstream-discipline`）。此后上游触及
  `.agents/skills/` 的提交里，语义变化只有：`dcef27bf`（薄活规格边界、影响/验证报告、全仓规格迁移）、
  `cf646bdc`（移除 `00-bootstrap-guidelines` 引导任务生成）、`c43f8251`（技能压缩，内容多为措辞压缩）。
- 上游 `specrune-update-spec` 的 `What a spec may say` 改成「薄行为契约」：不抄签名、字段表、env 键、
  错误码、数量、符号、版本、行号、内部流程；删掉一段只剩事实就删；能由检查判定的规则先落测试再在
  块里留验证指针。
- 上游 `specrune-finish-work` 补：只提升行为规则（behavior rule），机械事实路由到测试/断言并在
  规格块里留验证指针。
- 上游 `specrune-spec-health` 补：默认只审当前变更涉及的规格；逐项报告写双方证据、代码/测试证据与
  影响；findings 记入 `.specrune/.state/spec-health/findings.jsonl`（键 spec+anchor+issue；状态
  accepted/false-positive/deferred/fixed；evidence；date），先查台账，无新证据不重开已判误报/暂缓项；
  停在 0 个 accepted 矛盾；data gap / unguarded rule 靠把事实移到代码/测试/断言解决，不靠加散文。
- 上游 `cf646bdc` 后 `init` 不再生成 `00-bootstrap-guidelines` 任务，setup 直接跑 Spec workflow；
  Lite 的 `specrune-setup` 现在手动铺这个任务并带 `assets/bootstrap-prd.md`。
- 上游 `1862e957` 把 LICENSE 从 MIT 换成 MITNC-1.1（MIT + No Capture，source-available）；
  Lite 的 LICENSE 仍是 MIT。用户 2026-12-26 裁定同步为 MITNC-1.1。
- 上游删除 Claude Code / ZCode / Devin / Grok 宿主支持是 CLI/插件安装器与 mem 适配器的事；
  Lite 的 `specrune-meta/references/hosts.md` 写的是技能文件放哪、各宿主读哪，Claude Code 确实读
  `~/.claude/skills/`，不改。
- 当前门禁全绿（`node scripts/check-repo.mjs` 退出 0）。体积余量：skills 组 153770 / 155648 B，
  spec 组 130758 / 131072 B（只剩 314 B）。

## Requirements

1. `specrune-update-spec` 的 `What a spec may say` 与 `references/code-spec-shape.md` 采用薄行为
   契约口径：列明不抄版本、行号、内部流程；删事实测试；机械规则先落检查再留验证指针；保留 Lite 原有
   「无源码的数据格式其字段表就是契约」例外。
2. `specrune-finish-work` 的受控提升段改成「行为规则」并补「机械事实路由到测试/断言、块里留验证指针」。
3. `specrune-spec-health` 补变更范围默认、证据与影响报告、findings 台账规则、data gap/unguarded rule
   处置与停止条件。
4. `.specrune/spec/` 与 `specrune-setup/assets/` 同步：`.state/` 进机器本地忽略清单（嵌套、模板、
   根 `.gitignore`）；`spec-health.md` 记 findings 台账格式；`disk-format.md` 的机器本地表与布局加
   `.state/`；`index.md` 覆盖范围同步。
5. `specrune-setup` 不再创建 `00-bootstrap-guidelines`：删 `assets/bootstrap-prd.md`、Initialize 表、
   `task.json` 模板与相关幂等条目；`.specrune/` 缺失时 Initialize 后接 Spec workflow；`scope.md` 的
   资产清单同步。
6. LICENSE 换成 MITNC-1.1；README 许可段与 CONTRIBUTING 的来源句同步。
7. `task check` 退出 0（含 self-test 与 `spec-check.mjs`）；按实测重定或守住体积上限。

## Acceptance Criteria

- [ ] `update-spec`、`code-spec-shape.md`、`finish-work`、`spec-health` 的规则与上游语义一致且无 CLI 残留
- [ ] `.specrune/spec/` 记清 findings 台账格式与 `.state/` 机器本地位置，`index.md` 覆盖范围同步
- [ ] `specrune-setup` 及其资产不再生成引导任务，Initialize 后直接进入 Spec workflow
- [ ] LICENSE 为 MITNC-1.1，README 与 CONTRIBUTING 不再声称 MIT
- [ ] `task check` 退出 0，`spec-check.mjs` 0 error / 0 warning

## Deliverables

- `.agents/skills/specrune-update-spec/`、`specrune-finish-work/`、`specrune-spec-health/`、`specrune-setup/` 的改动
- `.specrune/spec/` 与 `.specrune/.gitignore`、根 `.gitignore` 的改动
- `LICENSE`、`README.md`、`CONTRIBUTING.md`

## Out of Scope

- 上游 decide / jev / codex hooks / cloud-mirror / 技能提示面压缩棘轮（Lite 无对应机制）
- 上游 `specs --impact` / `--verify` 命令（Lite 没有 CLI）
- 删除 Claude Code / ZCode / Devin / Grok 宿主支持

## Open Questions

- 无。许可证同步已由用户 2026-12-26 确认。
