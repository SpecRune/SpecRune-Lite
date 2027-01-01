# 规格引用校验（`spec-check.mjs`）

> 这是**唯一的机械闸门**。它只做一件事：判断规格里的引用还能不能解析。
> 句子是否仍然为真是测试的事，不是它的事——这条边界是刻意的（req:consistency#check-non-goals）。

## 规格引用校验 {#spec-ref-check}

### 目标 {#check-goal}

规格里大量出现三类引用：反引号里的仓库路径、markdown 链接、`req:<file>#<slug>` 锚点标记。
引用一旦悬空，规格就从"权威"退化成"误导"——读者按它去找文件，找不到，然后开始怀疑整份规格。

这个闸门把"引用还能不能解析"变成每次都能跑的机械判断，让腐化在引入的那次提交里就红。

### 命令面 {#check-command-surface}

```bash
node .agents/skills/specrune-update-spec/scripts/spec-check.mjs [--repo <path>] [--terms] [--json] [--verbose] [--quiet]
```

| 旗标 | 作用 |
|---|---|
| `--repo <path>` | 指定仓库根；缺省走 `SPECRUNE_REPO` 环境变量，再缺省从当前目录向上找 `.specrune/` |
| `--terms` | 只读词表投影：列出所有 `{#term-<word>}` 块（文件、行号、标题）及其块内 `避用`/`Avoid` 行（req:write-time-conflict#naming-drift）；围栏内不计；不产生 finding，退出码 0；配 `--json` 输出 `{terms:[...]}` |
| `--json` | 机器可读：`findings` 数组 + `stats` 对象（形状见 req:consistency#json-shape） |
| `--verbose` | 连 example 与 warning 级也逐条打印 |
| `--quiet` | 保留逐条 finding，去掉末尾汇总行 |

退出码三种含义：**0 干净、1 有 error 级 finding、2 用法或查找失败**（参数错误、`--repo` 没给路径、
向上找不到 `.specrune/`）。`-h` / `--help` 打印用法并退 0。

**warning 与 `path-example` 永不影响退出码。** 理由写在脚本头部：一个恒红的闸门训练所有人忽略它。
`path-example` 连"问题"都不算，它是归类——报出来是为了让人确认"这不是漏网的悬空引用"。

脚本**只读**：不写盘、不改文件、不碰 git、不开子进程。旧形态的 `--fix` 自愈与"自愈后自动 commit"
都已删除——一份会自动改内容的检查器，出 bug 时会把腐化扩散成 commit。

### 检查类别与严重度 {#finding-severity}

| code | 严重度 | 计退出码 | 判据 |
|---|---|---|---|
| `index-ref` | error | 是 | `index.md` 文件清单表里链接到的文件必须存在 |
| `path-ref` | error | 是 | 正文反引号里的仓库路径、或 markdown 链接目标必须能解析 |
| `anchor-ref` | error | 是 | `req:<file>#<slug>` 的目标文件与 `{#slug}` 都必须存在 |
| `index-orphan` | error | 是 | 某层有清单，且清单没收录该层的某个直接子 `.md` |
| `anchor-duplicate` | error | 是 | 同一文件里同一 `{#slug}` 在标题行上声明了两次以上 |
| `line-anchor` | warning | 否 | 引用了「文件 + 行号」形式的定位（行号会静默腐烂，改用文件路径） |
| `retired-budget` | warning | 否 | 单文件退役块行数占非空行比例 ≥ 10%（req:spec-health#retired-budget） |
| `path-example` | example | 否 | 形如路径但**解析不出是应该的**：占位符、机器本地路径、Go 包路径、行号锚点、运行期产物 |

三档而不是两档，是因为处置方式完全不同：error 必须修，warning 提醒人该清了，example 只是归类。

**怎么写才不触发误报**：护栏只认「长得像路径」的反引号 token。用 `/` 连起来的词组（比如 `try/catch`）
会被当成路径，含空格的不会——写词组时拆成两段反引号或不括；已删文件的名字不要放进反引号（`foo.md`
会被当成路径），写成散文或不加反引号；占位符用 `<>`（`tasks/<MM-DD>/`）就会归到 example。锚点标记
只写在 `##`/`###`/`####` 标题上，H1 上的 `{#slug}` 不存在。层内文件与散文文件的严格程度不同：
散文（`spec/` 直接子 `.md`）只查链接，层内文件连反引号 token 一起查。

**`retired-budget` 为什么不是 error**：刚退役一个大块是合法的瞬态。做成 error 会逼人为了转绿
去删正文，而那正是这条规则想防的反面。

### 怎么解析一个引用 {#check-resolution}

- **基准链**：先按引用所在文件的目录解析；失败后依次试仓库根、`.specrune/`。基准链只有
  这三个，不再有历史遗留目录——旧 Go 形态的 `core/` 基准已随 CLI 删除。
- **任务工件**：`prd.md` / `design.md` / `implement.md` / `implement.jsonl` / `check.jsonl` /
  `task.json` 这六个文件名，只要任一活跃或归档任务目录里存在同名文件就判真——规格讨论工件时
  本来就不该写死某个任务的路径。**`tasks/` 下一个任务目录都没有时不判**：名字是契约词汇，
  不是路径，空仓库（`setup` 刚铺完、或历史已清）仍要能写「`prd.md` 七个小节」这类句子；
  一旦有任务目录而它缺这个文件，仍报 error。
- **数据树本身**：`tasks/`、`tasks/archive/`、`sessions/` 三个 token 直接判真。它们按需创建，
  git 又不携带空目录，所以「不存在」就是空状态，布局文档必须能在从没写过任务的仓库里点名它们。
- **散文只查链接**：`spec/` **直接子** `.md` 是散文（`isRootProse`），里面的反引号 token 被跳过，
  只有 `[text](path)` 形式的链接参与校验。散文写的是"这类文件通常怎么组织"，不是断言某个路径存在；
  按 token 校验它们会产生大量必然误报。
- **层文件两者都查**：`<layer>/` 下的文件对反引号 token 与链接都校验，但链接只补查含 `..` 的
  ——其余形态已被 token 扫描覆盖，再查一遍就是同一个问题报两次。
- **围栏内不算引用**：三个及以上反引号围成的代码块是引用材料（模板、示例），整块跳过。
  已知边界：**缩进 4 空格形成的代码块没有被识别**，里面的路径照样报错。修复方式是把它写成围栏块，
  不是给检查器加缩进启发式。
- **闸门不看的树**：`.specrune/tasks`、`.specrune/sessions`、`.specrune/.state`、`.git`，加上
  `config.yaml` 里 `spec_check.exclude` 声明的路径前缀。里面的引用没有人校验——任务工件是记录，
  不是契约。
- **链接形态的剔除**：`://`、`mailto:`、`/` 开头、`#` 开头、`?` 开头、`req:` 开头、含 `<>` 的目标
  一律跳过；`?query` 与 `#fragment` 先剥掉再判。

### 孤儿检测 {#index-orphan}

只判**直接子文件**，且**只在清单解析出条目时判**：

- 目录不参与（子目录有自己的 `index.md`）；`index.md` 自身不参与。
- 清单解析规则：`##` 二级标题开启的节，节标题含 `index` / `指南` / `guidelines` 或原文含
  `文件清单` 才进收集态；只有以 `| [` 开头的表格行算条目。因此层骨架
  （`specrune-setup/assets/spec/layer-index.md`）的清单节标题必须带 `index`（现为
  `## Index of files in this layer`）——下游整份照抄，标题一旦落空，index-ref 与孤儿检测
  又会双双静默跳过。
- 空清单意味着"这里没有权威"，不是"全都没收录"——否则一个刚建的空 `index.md` 会把整层报成孤儿。

历史：当时的 `backend/index.md`（该层现已改名 `data/`）曾因为清单标题写的是「文件清单」而
识别面不认它，导致 index-ref 与孤儿检测**双双静默失效**——两个检查都因为"没有清单"而跳过，
输出看起来完全正常。识别面宽到三个关键词，就是因为这次事故。

### 锚点重复声明 {#anchor-duplicate}

同一文件里同一个 `{#slug}` 被声明两次以上即报，报第二次及以后的位置，并给出首次出现的行号。
只认标题行（`##`–`####` 开头，且 `{#slug}` 是完整的标记 token）；围栏内的伪标题不算。

**为什么必须独立成真错误**：`req:` 解析命中第一个就算真，所以 anchor-ref 对重复完全无感——
两类检查全绿，坏处却真实存在：两份正文并排，引用方只看到一份，删任一份都可能改变语义。
这个错误只由复制粘贴产生，没有合法场景。

事故：2026-10-24 合并时 `transport-af-unix-retired` 与 `runtime-directory-retired` 各写了两遍
（两处逐字相同），当时报 0 真错误。

### 引用覆盖面的裁定 {#ref-coverage-rulings}

| # | 问题 | 裁定 | 理由 |
|---|---|---|---|
| 1 | 是否扫描源码注释里的路径 | **不做** | 产品不假设下游是什么语言；旧形态扫 Go 注释的检查随 Go 代码一起删了 |
| 2 | `requirements/` 层是否豁免 path-ref | **无特例** | 本仓库没有这一层；别的项目有也一视同仁。基准链与 example 分类已经吸收了误报 |
| 3 | 子节编号（`#### 2.2`）是否提升为可引用锚点 | **否** | 精度到节。`#### N.M` 是给人读的跳转标记，不是引用目标 |
| 4 | 裸 `§N` 章节号 | **收敛为 `req:`** | 这是本仓的书写约定，不是检查器的规则 |

token 过滤宁漏报不误报：含空格 / 通配 / `..` / `|` / 引号 / 括号的一律不判；含 `:` 且冒号后
不是行号锚的一律不判（`position:absolute/x`）；首段是域名（且后面还跟着 `/`）的不判；带 `/` 的
要求扩展名在已知集合内，裸文件名只认 `.md` / `.yaml` / `.yml` / `.json` / `.jsonl`。
"域名后面必须还有斜杠"这一条是承重的：去掉它，所有裸文件名都会被当成域名跳过。

### 示例的分类与退出码 {#example-classification-exit-code}

早期实测约 57% 的悬空引用是误报，所以引用解析不出时先问五个问题，命中任一即归为 `path-example`：

1. 含 `<>` 占位标记（`tasks/archive/<YYYY-MM>/`）。
2. 机器本地路径：`~/` 开头，或 `$VAR` / `%VAR%` 开头。
3. Go 包路径：无扩展名、末段是 Go 标识符、首段是标准库一级包或 `x`（三个条件都要，
   少一个就会把真正的腐化——脚本注释里举的例子是一个已删除的内部目录——一起放过）。
4. 行号锚点：`scaffold.go:` 后面跟行号，且基路径能解析。基路径解析不出就仍是真错误。
5. 运行期产物：在 `.gitignore` 管辖内**且**当前不存在。两个条件都要——只看"不存在"会放过被误
   gitignore 的源文件，只看"被忽略"会把 `.state` 之类的历史约定写死进检查器。只认目录形态的
   token（以 `/` 结尾）与目录型的 gitignore 规则。

反例必须仍然报 error：`archive/2099-99/`（占位但日期合法——不是占位）、`os/exec.go`（有扩展名，
不是包路径）、被误 gitignore 的源文件。

**"已分类"必须可审计**：默认只报计数，`--verbose` 逐条列出，`--json` 全含。分类是否合理由人复核，
闸门不自我认证。

### JSON 形状 {#json-shape}

```json
{
  "findings": [
    {"code": "anchor-ref", "file": ".specrune/spec/scope.md", "line": 42,
     "message": "req: 标记指向的锚点不存在", "severity": "error",
     "ref": "req:architecture#nope"}
  ],
  "stats": {
    "files": 17, "bytes": 148000, "lines": 2600, "blocks": 190,
    "retiredBlocks": 0, "retiredLines": 0, "largest": ".specrune/spec/consistency.md",
    "largestBytes": 9000, "refs": 210, "errors": 0, "warnings": 0, "examples": 0
  }
}
```

`stats` 是树体积与计数的**唯一出口**：人看的汇总行只报 errors / warnings / examples 与按 code 的
分布，体积类字段只在 `--json` 里出现（req:spec-health#spec-tree-baseline）。

排序是确定的（`file` → `line` → `code` → `ref`），两次运行的输出可以直接 diff。

### 技能格式门禁 {#skill-format-gate}

规格引用只是半个门禁。另一半在 `scripts/check-repo.mjs`（`task check`，本仓库的 CI 入口）。
它检查 12 个 skill 自身的形状，十五项：

1. 每个 `specrune-*` 目录都有 `SKILL.md`，frontmatter 的 `name` 等于目录名。
2. `description` 非空且不超过 1024 字节——超了模型侧的注册会截断，截断后的描述可能不再说明
   这个 skill 什么时候用。
3. skill 里的相对 markdown 链接都指向真实文件。
4. 正文不再出现 `specrune <子命令>`：CLI 已不存在，提到它就是错的。
5. 两份 workflow 模板（`specrune-setup/assets/workflow.md` 与本仓 `.specrune/workflow.md`）
   都不含 CLI 时代指纹：`specrune <子命令>` 与 `[workflow-state:...]`。
6. 体积棘轮：`.agents/skills/`、`.specrune/spec/`、`AGENTS.md` 三组各自的单文件与总量上限
   （只统计 `.md`，两个 `.mjs` 脚本不在其中）。
7. 占位符条目：条目本身以 `TODO`/`TBD`/`FIXME`/`待补充`/`待填写` 开头。
8. 空标题：标题与下一个同级或更高级标题之间没有正文。
9. 缺席自述：条目本身是「not yet reviewed / to be filled / 尚未复核」，引号与围栏内不算。
10. 裸行号：文件名后跟行号（冒号形式）且基路径在仓库里真实存在；围栏内同样扫，因为示例里的行号
    与散文里的一样会腐。
11. 下发面路径：技能文本不得点名只存在于本仓库的路径。技能是整份下发给下游的，点名它会让下游
    agent 去找一个不存在的文件。
12. 受保护小节：两份 workflow 的 `Core Principles` 与 `Phase 3: Finish` 两节逐行一致；`The data
    layer` 允许本仓差异。
13. 旧停点回流：技能文本与两份 workflow 不得再出现自动闭环之前的停句
    （`hands the ledger to the user`、`stop and hand the ledger`、`needs the user's agreement`、
    `otherwise prompt`、`ask once`、`prompt only`、`stop and prompt`）。这些句子让模型停下来问
    用户，而契约要求激活后自动跑到底（req:task-model#autonomous-after-start）。
14. 契约 token：难的重写最容易静默丢的契约句子，按「规则名 → 文件 → 必含 token」逐文件检查，缺任一
    即红；每个 token 都能在 req:task-model#fan-out-review、req:write-time-conflict#naming-drift 里
    找到对应契约：
    - fan-out 只读评审：两份 workflow 与 `specrune-review/SKILL.md` 必含 `Fan-out read-only check`、
      `Mode: fan-out`、`LensCandidate`；
    - 术语块与命名漂移：两份 workflow、`before-dev`、`review`、`update-spec` 必含 `{#term-<word>}`；
    - 词表查询：`before-dev`、`update-spec`、`code-spec-shape.md`、`write-time-conflict.md` 必含
      `spec-check.mjs --terms`；
    - 交互式 setup：`specrune-setup/SKILL.md` 必含 `Interactive setup`。
15. 旧名回流：技能、两份 workflow、规格树与 `README.md` 不得再出现更名前的 `break-loop` 技能名与
    已删除的 `/specrune-*` 斜杠命令（next / start / finish-work）——技能现为 `specrune-retro`，
    宿主命令入口已删除，抄回旧句会让下游去找不存在的技能或命令。

第四项看着像洁癖，实际是最容易退化的地方——重写 skill 时复制旧句子，会带进一条"照抄就失败"
的命令，而读者（Agent）会真的去执行它。第十五项同理，靶子换成更名与命令入口移除后的旧名。

第五项换了个靶子：不是"别写坏句子"，而是"别把旧时代的模板再发出去"。模板是外部项目拿到的
唯一副本（req:architecture#data-contract），它一旦带上 CLI 命令，那个项目的 Agent 就会先判定
要装二进制、再判定工作流不可用，而本仓自己的检查当时看不到——旧门禁只扫 `.agents/skills`，
`workflow.md` 不在扫程里（req:data/disk-format#workflow-shape）。

**6–15 为什么不进 `spec-check.mjs`。** 那个脚本随技能下发，下游项目拿到的是同一份；而在下游项目里
`specrune-*` skill 是整份替换的副本，重装即覆盖（req:architecture#distribution）。在副本上查它的
文本，等于给一份会被覆盖的文件立规矩。所以文本形状只属于本仓库门禁这一层
（req:architecture#layers），产品脚本继续只负责引用能不能解析。

**体积上限只许下调。** 当前上限：skills 167936 B（单文件 24576 B）、spec 143360 B（单文件
20480 B）、`AGENTS.md` 4096 B，都是实测值向上取整到 4 KiB。2027-01-01 同步上游 retro 更名与
交互式 setup 时重定过一次（实测 skills 164242 B / spec 139738 B，单文件上限未变），
上调理由写在 `check-repo.mjs` 的注释里。基线的单位是**一次集中改动**，不是一次提交：
按提交定会得到一个下一刀切不进去的上限——本仓实测连续两次撞在这上面。取整粒度是 4 KiB 而不是
1 KiB：最大文件是 workflow 模板（约 22 KB），1 KiB 粒度只剩约 200 B 余量，等于用一条刚好的上限
把后续改动全部判死刑。
上调必须带理由，且在一次集中改动的收尾时按实测重定一次。

**每条检查都带反例。** `node scripts/check-repo.mjs --self-test` 跑一组内联夹具，每条规则至少
一个必须抓到、一个必须放过的样本。检查自己退化了，后面的绿是没有意义的——所以 `task check` 先跑
self-test，再跑仓库检查。

这个脚本属于本仓库，不是产品的一部分（req:architecture#layers）：外部项目没有它也能用 SpecRune。

### 非目标 {#check-non-goals}

- **不判句子是否为真。** "默认阈值是 5 条"这句话即使约定改成 3 条也照样通过。那是测试与 review 的事。
- **不做规格断言语义求值。** 旧形态的 `assert` fence（`has-count` / `has-symbol`）已删除：一套能执行
  代码的断言需要执行器、沙箱与超时策略，维护成本超过它抓到的问题（req:scope#not-in-scope）。
- **不做语义矛盾检测。** 两个文件对同一契约各说各话，闸门看不到；这靠写入时检索与裁决
  （req:write-time-conflict#write-time-contract）。
- **不自动修复。** 只报告。修是人或 Agent 的判断。
- **不假设项目语言与目录结构。** 解析基准链只认规格树、仓库根与 `.specrune/`。
- **不检查网络引用。** 外链会腐烂，但把可达性塞进 CI 等于把构建绑在别人的可用性上。
