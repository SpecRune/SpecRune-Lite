# 设计：文本纪律的机器侧

## 架构与边界

新增的检查全部落在 `scripts/check-repo.mjs`，一行都不进 `spec-check.mjs`。这条边界是产品边界，不是
代码组织偏好：`spec-check.mjs` 随技能下发给每个下游项目（`architecture.md#distribution`），而下游项目
里的 `specrune-*` skill 是整份替换的副本——在那儿查它的文本，等于给一份会被覆盖的文件立规矩。

`check-repo.mjs` 的结构保持现状：`checkSkills()` / `checkLinks()` / `checkCliSurface()` /
`checkWorkflowTemplates()` 之后追加四个函数，统一往 `problems` 数组推，末尾一次汇总退出码。新增的
`--self-test` 是同一文件里的第二个入口，跑内联夹具，不依赖仓库内容。

```
check-repo.mjs
├── 现有四项（不动）
├── checkTextBudgets()      体积棘轮：分组 + 单文件 + 总量
├── checkPlaceholders()     占位符条目 / 空标题
├── checkAbsenceReports()   缺席自述
├── checkLiveLineAnchors()  裸行号（围栏内也扫）
├── selfTest()              --self-test：每条检查的抓/放样本
└── runSpecCheck()          （不动）
```

## 数据流与契约

**体积棘轮的分组与基线**

| 组 | 目录 | 单文件上限 | 总量上限 | 定法 |
|---|---|---|---|---|
| `skills` | `.agents/skills` | 向上取整到 4 KiB | 向上取整到 8 KiB | 按本仓现状 |
| `spec` | `.specrune/spec` | 向上取整到 4 KiB | 向上取整到 64 KiB | 按本仓现状 |
| `root` | `AGENTS.md` | 4 KiB | 4 KiB | 固定，根指令是每轮都读的 |

**取整粒度是 4 KiB，不是 1 KiB。** 这条不是随手选的：本仓最大文件是 `specrune-setup/assets/
workflow.md` 19425 B，1 KiB 粒度向上取整得 19456 B，只留 31 B 余量——后面两个子任务（review 的 Proof
规则、收尾纪律进 workflow）都写不进去，等于用一个刚好的上限把后续改动判死刑。4 KiB 粒度给到 20480 B，
留 1 KB 余量，正好够那两处改动。

基线用脚本现算后写死成常量，并在注释里写明「定基线那天的实测值」。棘轮只许往下调：任何上调必须
在同一次改动里给出理由，否则下一个人会把上限当橡皮筋。

**裸行号的判定要窄。** 只有「基路径在仓库里真实存在」才报。`src/foo.go:42`、`path.go:123` 这类示意
路径不报——它们是写作规则的例句，报了就没人愿意写反例了。仓库文件索引只收带已知扩展名的文件，
跳过 `.git` / `node_modules`。

**缺席自述要剥引号。** 写作规则本身必须把禁用话术引起来当反例（`"not yet reviewed"`）。判定前先剥掉
`"…"`、`「…」`、`` `…` `` 三段，再判条目是否以缺席话术开头。本仓现有 3 处命中全部落在引号里，剥了
就绿。

**围栏算正文。** 与 `spec-check.mjs` 的 fence 状态机相反：那里围栏是「引用原文」不校验，这里围栏里的
`cli/context.go:461` 同样改一行就指错。所以裸行号扫围栏，占位符与空标题也扫围栏（围栏行标记为
`fenceMark`，参与标题下正文的判定，但不参与占位符匹配）。

## 决策摘要

**选择 1：检查放 `check-repo.mjs`，不进 `spec-check.mjs`。**

- **原因**：`spec-check.mjs` 随技能下发；下游项目里 skill 是整份替换的副本，在那里查文本没有意义，且会
  让产品脚本依赖本仓库的目录布局（`req:architecture#layers` 说脚本分属两层）。
- **代价/权衡**：本仓库的检查分成两个脚本，读的人要记「哪个是产品、哪个是本仓库」。已在
  `consistency.md#skill-format-gate` 与 `architecture.md#layers` 各写一句指路。
- **影响范围**：`scripts/check-repo.mjs`、`consistency.md#skill-format-gate`。
- **重新评估条件**：如果哪天 Lite 决定把本仓库门禁也下发给下游（例如提供 `specrune-doctor`），这条边界
  要重画。

**选择 2：自检夹具内联在 `--self-test`，不写成独立脚本。**

- **原因**：上游用 Go subtest（`TestAgentDocProblemsDetectsViolations`）钉住「每条规则至少一抓一放」。
  Lite 没有测试框架，`--self-test` 是最小等价物：同一文件、同一进程、零依赖，且 CI 里能加一行。
- **代价/权衡**：夹具与实现同文件，文件会更长（约 +120 行）。收益是「检查自己有没有退化」这件事有了
  可执行的证据，而不是靠人读代码。
- **影响范围**：`scripts/check-repo.mjs`、`Taskfile.yml`（加 `self-test` 任务）。
- **重新评估条件**：`check-repo.mjs` 超过 800 行时，把夹具拆成 `scripts/check-repo.selftest.mjs`。

**选择 3：体积基线按本仓现状向上取整，不照抄上游。**

- **原因**：上游 skills 类上限 12288 B，本仓 `specrune-setup/SKILL.md` 14481 B、`specrune-review/SKILL.md`
  12751 B——照抄会立刻红，而「一上来就红」的闸门会被关掉。上游自己的规则也是「按当前占用向上取整，
  只允许往下收紧」。
- **代价/权衡**：棘轮比上游松，短期内约束力弱。用「只许下调」补回来。
- **影响范围**：`scripts/check-repo.mjs` 常量、`consistency.md#skill-format-gate`。
- **重新评估条件**：任何一次上调上限时，必须在同一改动里说明为什么。

**执行时的修正：基线必须定在本次文本落地之后，不是之前。** 第一次实现时基线取的是改动前的 140821 B
（向上取整 143360），随后两份 references 落地把它撑到 148531 B，门禁当场红——这个任务会死于自己的
闸门。改成「本次文本全部落地后再量一次」就对了：148531 → 151552。这不是放宽，是定基线的时机错位：
基线量的是「从此不再增长的那个点」，而那个点在改动之后。

## 备选方案

- **不设体积棘轮，只做四条语义检查。** 否掉：体积是 Lite 唯一的物理约束，没有它「只增不减」的形态
  不会被任何人发现。上游的实验结论里，这条是唯一能让纪律自我维持的机制。
- **把五条检查写进 `.specrune/spec/` 让 `spec-check.mjs` 执行。** 否掉：`spec-check.mjs` 不执行规格里
  的文本，它只校验引用；让它读规格再执行等于自举一个断言求值器——那正是 `scope.md#not-in-scope` 里
  明确删掉的旧形态。
- **照搬上游的五个分组（root / agents / prompts / skills / spec）。** 否掉：Lite 没有 `.pi/agents` 与
  `prompts` 目录。分组可以照抄形状，项必须按本仓目录定。
- **把 `prose-audit.md` 整篇搬过来。** 否掉：它的 surface 定义与两处命令都是上游形态（`specrune specs
  --verbose`、`specrune update` 会重写技能）。Lite 要改写成本仓口径，否则读的人会去找不存在的命令。

**执行时新增的第 11 项：下发面路径。** 写两份 references 时把本仓库的 `scripts/check-repo.mjs` 写进了技能文本，
而技能是整份下发给下游的——这正是上游 K12 契约拦的形状，Lite 之前没有对应检查。新增一条：技能树里不得
点名只存在于本仓库的路径（当前清单只有 `scripts/check-repo.mjs`，每加一条都要能说出「下游不可能有它」）。
先让检查红在那 4 处、再改文本、再绿，顺序照 `prose-audit.md` 第 4 节。

## 兼容性与回滚

- 新检查是纯新增，不改现有四项的判定；回滚 = 删掉四个函数与 `--self-test` 入口，`Taskfile.yml` 去掉
  对应任务。
- 两份新 references 是新增文件，回滚 = 删文件 + 撤销三个 SKILL.md 的指针行。
- `consistency.md#skill-format-gate` 是现行契约页，改动要保留原五项的文字，只追加——别重写整节，
  否则回滚时要人工比对。
