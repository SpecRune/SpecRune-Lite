# Review ledger

## Rounds

### Round 1 — 2026-12-30

Diff: working tree vs HEAD on `feat/12-30-sync-upstream`
Reviewer: main session (inline: weaker freshness)
Candidate: green
Verdict: green
New: none
Verified: none

Notes: 逐条核对验收标准与上游 `24d7ef0d..d20e154a`：

- `spec-check.mjs --terms`：实现于只读投影模式，走 `listSpecs` + `fencedLines`；夹具验证两种
  `Avoid` 写法（`**避用**（`Avoid`）：…` 与 `**Avoid**：…`）都能列出，围栏内 `{#term-inside-fence}`
  不计，`--json` 输出 `{terms:[...]}`，退出码 0；本仓干净树输出 `no term blocks recorded.`。
  USAGE、头注释、`consistency.md#check-command-surface` 同步。
- 术语契约：`code-spec-shape.md` 新增 Naming a concept；`write-time-conflict.md` R2 表加两行漂移
  判定 + `#naming-drift`；`before-dev` Step 2、`review` 清单、`update-spec`、`spec-health`（Term drift
  行 + 第 7 步）与两份 `workflow.md` 3.2 触发条件齐全。
- fan-out：两份 `workflow.md` 2.2、`specrune-review/SKILL.md`（边界/账本/green 条件/派发模板/
  专节）、`task-model.md#fan-out-review`、`index.md` 覆盖齐全；受保护小节与模板差异仍只有
  `spec/guides/` 一行（`check-repo` 通过）。
- 全局目录：`hosts.md`、`meta SKILL.md` 与两份 references、两份 `workflow.md` 3.2、`architecture.md`、
  `README.md` 改为宿主原生全局 roots；README review 行改为「只读 fan-out，3 轮换思路」。
- 文档与品牌：`quality-guidelines.md#doc-audience` 新增；看板 html 只替换 favicon 与
  `.brand-logo` 两处（14 行 diff）。
- 门禁：`check-repo.mjs` 新增 `contractTokenProblems` / `checkContractTokens` 与 self-test 一抓
  （缺 token、缺文件）一放；`consistency.md` 门禁清单十四项与体积上限重定（skills 162807 → 163840 B，
  spec 138920 → 139264 B，单文件上限不变，理由写在 `check-repo.mjs` 注释）。
- 验证：`node scripts/check-repo.mjs --self-test` exit 0；`node scripts/check-repo.mjs` exit 0；
  `spec-check.mjs --verbose` 0 error（11 已知 examples）。
