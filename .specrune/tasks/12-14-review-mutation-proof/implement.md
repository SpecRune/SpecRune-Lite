# 实施清单：Proof 规则

## 开工前检查

- [ ] `12-14-agent-text-gate` 已 `completed`（棘轮已落地，才知道真实余量）
- [ ] `node scripts/check-repo.mjs` 在当前树退出 0
- [ ] 记录 `specrune-review/SKILL.md` 当前字节数与 skills 组上限

## 步骤

1. 从上游 `53ba1fb5` 的 `references/mutation-proof.md` 取文本，去掉 CLI 措辞（原文无 CLI 依赖，主要是
   删掉指向 tracker 的段落，Lite 没有）。
2. 新建 `references/promotion.md`，把 `SKILL.md` 的 `### Decision promotion check` 全文搬过去，标题保留
   `# Decision promotion check`。
3. 改 `SKILL.md`：
   - `### Decision promotion check` 压成 3 行：一句话规则 + `references/promotion.md` 指针 + 「写入归
     finish-work」。
   - `Status` 规则加 Proof 要求与例外范围（文字见 `design.md` 的数据流一节）。
   - `## Rounds` 示例里 `- Fix1 fixed:` 下加一行 `  Proof: mutation — …`。
   - `### Fix rounds` 段末加一句：修复方记 `Proof:`，它不关 finding。
4. 量字节，确认在上限内。超了就再找一处搬——不要删判据。
5. 跑门禁与自检。

## 验证命令

```bash
node scripts/check-repo.mjs --verbose
node scripts/check-repo.mjs --self-test
node .agents/skills/specrune-update-spec/scripts/spec-check.mjs --json
```

## 风险文件与回滚点

| 文件 | 风险 | 回滚 |
|---|---|---|
| `specrune-review/SKILL.md` | 搬 promotion 判据时漏句，导致受控提升失去判据 | 搬之前 `git show HEAD:...` 存一份对照，逐句核 |
| `references/mutation-proof.md` | 照抄上游会带进 tracker 相关段落 | 写完 `rg -n 'tracker\|specrune '` 一遍 |
| 体积 | 加规则时顺手扩写，把余量吃光 | 先写规则本体，指针留到最后 |

## 收尾前

- [ ] Status 规则的例外范围写全（minor/nit + 无可改坏行为）
- [ ] check 轮「只读证据、不重做变异」写清
- [ ] 还原纪律写清（不用 `git checkout -- .` / `stash` / `reset --hard`）
- [ ] `promotion.md` 与 `SKILL.md` 的指针双向可解析
