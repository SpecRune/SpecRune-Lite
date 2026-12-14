# 文本纪律：机器闸门、文本预算与写入闸门

## Goal

Lite 的产品就是 markdown 文本，但它的门禁只查两件事：链接能不能解析、有没有残留的 CLI 命令。上游这
半个月用盲评对照实验补上了另一半——**哪些话该写成检查、哪些话值得写、写完怎么守体积**。这个子任务把
那三条结论变成 Lite 自己的检查与写入闸门。

价值判断：Lite 的每一次改动都在往 Agent 的上下文里塞字节，而它没有任何机制阻止「只增不减」。上游实测
661 个契约块里 4.3% 的标识符引用指向已不存在的符号，就是这条缺失的代价。

## Confirmed Facts

- 上游结论来源是 `735ff444`（`agenttext_gate_test.go`，五条检查 + 体积棘轮）与 `5458be5c`
  （`prose-audit.md`、`agent-text-budget.md`、update-spec 写入闸门），两者都是盲评对照实验的产物，
  写在 `.specrune/tasks/12-08-agent-text-audit/eval/` 的预注册与评分卡里。
- 五条检查在本仓当前树上是绿的（实测：占位符 0、缺席自述 3 处全在引号内、裸行号 10 处全是示意路径）。
- 本仓体积现状：skills 树 32 个 `.md`，单文件最大 `specrune-setup/SKILL.md` 14481 B；`spec-check.mjs`
  报 spec 树 18 文件 / 128099 B / 2380 行 / 139 块 / 0 error / 0 warning / 10 example。
- `check-repo.mjs` 现在跑四项：技能 frontmatter、技能内链接、CLI 残留、workflow 模板指纹；随后调
  `spec-check.mjs`。新增检查与它同形，不引第三方包。
- `consistency.md#skill-format-gate` 现在写的是「五项」，新增检查必须同步这一页——它就是这个脚本的
  契约页。
- `spec-check.mjs` 是随技能下发的产品脚本，`check-repo.mjs` 是本仓库门禁。agent 文本闸门属于后者：
  下游项目的 skill 是整份替换的副本，在那里改文本会被覆盖，所以不该由产品脚本去查。

## Requirements

1. `check-repo.mjs` 新增五条检查，全部零依赖、纯正则/文件系统：
   - **体积棘轮**：按组（skills / spec / root）设单文件与总量上限，超限报文件与字节数。
   - **占位符条目**：条目本身以 `TODO`/`TBD`/`FIXME`/`待补充`/`待填写` 开头即报。
   - **空标题**：标题下直到下一个同级或更高级标题之间没有正文即报。
   - **缺席自述**：条目本身是「not yet reviewed / to be filled / 尚未复核」即报，引号与围栏内不算。
   - **裸行号**：`file.go:123` 形态且基路径在仓库里真实存在即报（围栏内同样扫）。
2. 每条检查带自检夹具：至少一个必须抓到、一个必须放过的样本，用 `--self-test` 跑。夹具是检查自身的
   反例证据，先红后绿的顺序要在会话记录里留痕。
3. 体积棘轮基线按本仓现状向上取整重定，不照抄上游的 12288 / 112640。
4. `specrune-meta/references/agent-text-budget.md` 落地三条结论与来历；`specrune-spec-health/references/
   prose-audit.md` 落地审核协议，其中「随安装器下发的 bundled skill 不是审核面」改写成 Lite 口径
   （整份替换，本仓 `.agents/skills/` 才是审核面），`specrune specs --verbose` 改成 `spec-check.mjs --json`。
5. `specrune-update-spec/SKILL.md` 加写入闸门（能写成检查的规则不进散文）；`specrune-spec-health/SKILL.md`
   信号表加 `Unguarded rule`，并在 description 里补 agent 文本审核的触发词。

## Acceptance Criteria

- [ ] `task check` 在干净树上退出 0，且输出里能看出新增检查已跑过（而不是静默跳过）
- [ ] `node scripts/check-repo.mjs --self-test` 退出 0；把任一检查的抓取逻辑故意改坏后它退出非 0 并点名该检查
- [ ] 体积棘轮对当前树不报错，且人为把任一文件撑过上限时报出文件与字节数
- [ ] 五条检查各有一个必须抓到、一个必须放过的样本，写在自检夹具里
- [ ] `consistency.md#skill-format-gate` 的项数与脚本实际检查项一致，且逐项说明为什么它值得机器检查

## Deliverables

- `scripts/check-repo.mjs`：五条新检查 + `--self-test` 夹具
- 新增 `specrune-meta/references/agent-text-budget.md` 与 `specrune-spec-health/references/prose-audit.md`，
  并改 `specrune-meta`、`specrune-spec-health`、`specrune-update-spec` 三个 SKILL.md
- `consistency.md#skill-format-gate` 契约更新（项数、判据、为什么不是 `spec-check.mjs` 的事）

## Out of Scope

- 术语块 `{#term-<word>}`（父任务已裁定暂缓）
- 按上游 `agentTextClasses` 的分组照抄阈值：分组可以照抄，数字必须按本仓现状定
- 改 `spec-check.mjs`：它随技能下发，下游项目拿到的是同一份，本仓库的门禁不该塞进去

## Open Questions

- 无。体积基线按「当前占用向上取整」定，理由见 `design.md`。
