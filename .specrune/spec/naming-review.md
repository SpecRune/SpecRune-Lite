# 命名核查记录

> 2026-09 的核查结论，至今仍是产品名。这里只留**决定与它的证据**；核查过程没有留在
> 本仓库的归档里，只剩结论与下列实测数据。

## 命名核查记录 {#naming-review}

**结论：采用 `SpecRune`。** 三个投放面都无冲突：npm 与 crates.io 的 `specrune` 均空闲，
GitHub 仅 2 个无关仓库（最高 1★）。

**为何弃用曾用名 `SpecForge`**：GitHub 检索命中 354 个仓库，其中至少 7 个与「AI / 规范驱动开发」
直接同域（最重的 MingYuePop/SpecForge 268★，同为中文 AI 开发工作流，与本项目「中文优先」定位
高度重叠）；npm 侧 `specforge` 及 4 个 scope 包均被占用。该名在赛道内已被通用化、无法独占，
对外发布时会持续「搜不到自己」。

**可复用的经验**：在 AI 编程工具赛道，`Spec*` 前缀的好名字基本已被耗尽。备选 `SpecAnvil` /
`SpecKeel` / `SpecVault` / `SpecMill` 当时实测均可用；`anvil` / `kiln` / `cairn` / `runestone` /
`whetstone` / `lodestar` / `quench` / `runeforge` 在三大平台均被大量占用，
`specsmith` / `specloom` / `specweave` / `ruleforge` 的 npm 包名已被占用。

**这个结论现在还成立吗**：产品形态从 CLI 变成了 skill 分发（req:scope#confirmed-decisions），
名字本身不受影响——它不是包名、不是可执行文件名、不需要注册。真正需要独占性的只有
"用户之后去搜能否搜到"，而 `SpecRune` 在这件事上仍然比 `SpecForge` 好得多。

> crates.io 空闲一项是当时的旁证，本项目从未用 Rust 发布；保留它只是说明核查覆盖了三个面。
