# 实施清单：文本纪律的机器侧

## 开工前检查

- [ ] `node scripts/check-repo.mjs` 在当前树上退出 0（拿到干净的基线，否则分不清是谁弄红的）
- [ ] `node .agents/skills/specrune-update-spec/scripts/spec-check.mjs --json` 记录 stats（体积基线要用）
- [ ] 逐组实测当前占用：`.agents/skills` 单文件最大值与总量、`.specrune/spec` 单文件最大值与总量、
      `AGENTS.md` 字节数

## 步骤

1. **先在纸上定基线。** 用上一步的实测值，向上取整成常量，写进 `check-repo.mjs` 顶部并注明「定基线
   当天的实测值」。不要先写检查再量——顺序反了会得到一个刚好卡死自己的上限。
2. **实现 `checkLiveLineAnchors()`。** 最简单的一条，先打通「读文件 → 推 problems」的路径。
3. **实现 `checkPlaceholders()`**（占位符条目 + 空标题）。需要 fence 状态机与 `headingLevel()`；从
   `spec-check.mjs` 抄形状，但**不要 import 它**——两个脚本各自独立，下游项目可能只装了其中一个。
4. **实现 `checkAbsenceReports()`**（剥引号后判开头）。
5. **实现 `checkTextBudgets()`**（分组遍历 + 两个上限）。
6. **加 `--self-test`。** 每条检查至少一抓一放，含上游踩过的坑：表格里的 `TBD`、同级标题紧挨的空
   标题、围栏内的真实行号、引号内的缺席话术（必须放过）。
7. **先跑红，再跑绿。** 把第 2–5 步任一检查的抓取逻辑临时改坏，确认 `--self-test` 退出非 0 并点名
   该检查；改回来再确认退出 0。这一步的留痕写进会话记录。
8. **写两份 references。**
   - `agent-text-budget.md`：三条结论 + 来历（盲评对照实验，不是口味）+ 两个指路（审核存量 →
     spec-health；写新块 → update-spec）。
   - `prose-audit.md`：照上游结构，但改三处——审核面改成「本仓 `.agents/skills/` 是面，下游项目的副本
     不是」；`specrune specs --verbose` 改成 `spec-check.mjs --json` 的 `stats`；删掉「installer 会重写
     技能」的 CLI 措辞，换成「整份替换，改了会被覆盖」。
9. **改三个 SKILL.md。** `meta` 加一行指路；`spec-health` 信号表加 `Unguarded rule`、Process 加一步、
   description 补触发词（注意 1024 字节上限）；`update-spec` 加「能写成检查的规则不进散文」段。
10. **同步 `consistency.md#skill-format-gate`。** 追加新项，保留原五项文字；写明为什么这些进
    `check-repo.mjs` 而不是 `spec-check.mjs`。
11. **`Taskfile.yml` 加 `self-test` 任务**，并在 `check` 的 desc 里点明它已包含文本检查。
12. **跑门禁。** `task check` 退出 0；`node scripts/check-repo.mjs --self-test` 退出 0。

## 验证命令

```bash
node scripts/check-repo.mjs --verbose
node scripts/check-repo.mjs --self-test
node .agents/skills/specrune-update-spec/scripts/spec-check.mjs --json
task check
```

## 风险文件与回滚点

| 文件 | 风险 | 回滚 |
|---|---|---|
| `scripts/check-repo.mjs` | 现有四项被顺手改动，导致 CI 行为漂移 | 新检查是追加函数，`git diff` 里不应出现现有四项的改动 |
| `.agents/skills/specrune-spec-health/SKILL.md` | description 超 1024 字节会被 `checkSkills()` 自己报错 | 先量再写，留 100 字节余量 |
| `.specrune/spec/consistency.md` | 重写整节会丢失原五项的理由文字 | 只追加，不动既有段落 |
| `Taskfile.yml` | `check` 与 `self-test` 的关系写错，CI 只跑一半 | 保持 `check` 是唯一入口，`self-test` 由 `check` 内部调用或并列 |

## 收尾前

- [ ] 五条检查的自检夹具各有一抓一放
- [ ] 基线常量旁边写着实测值与日期
- [ ] 两份 references 里没有 `specrune <子命令>`（`checkCliSurface()` 会报）
- [ ] `consistency.md#skill-format-gate` 的项数与脚本一致
- [ ] 新检查报告里的路径用 POSIX 分隔符（照 `rel()` 的做法），否则 Windows 上输出与 Linux 不一致，夹具也跟着分叉
