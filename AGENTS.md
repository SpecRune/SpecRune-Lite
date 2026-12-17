# SpecRune Lite 仓库约定（给 Agent）

仓库约定的权威在 `.specrune/spec/`；本文件只保留需要每个 Agent 首先看到的硬约束。

- **工具视角**：开发任何功能都先假设使用者是**其他仓库/下游项目**，不要把本仓库的 dogfood 需求、目录布局或语言假设写进产品默认行为；本仓库专属策略放在本仓库配置、测试或 CI 里。
- **产品形态**：这里是**一组 markdown skill + 两个零依赖 Node 脚本**，没有 CLI、没有守护进程、没有插件、没有 npm 包。任何"需要装个二进制才能成立"的设计都是在倒退。
- **零依赖**：`*.mjs` 只能用 Node 内置模块，不引入 `package.json`、不引入第三方包。CI 只装 Node。
- **门禁**：改完跑 `task check`（先 `--self-test`，再跑仓库检查与规格引用检查）；检查项清单的唯一权威是 `.specrune/spec/consistency.md` 的 `skill-format-gate` 节。
- **数据层是文件**：`.specrune/` 下的所有格式（`task.json`、session record、manifest）都是人和 Agent 直接编辑的，没有写入器。改格式就是改约定，必须同时改 `.specrune/spec/` 与 `specrune-setup/assets/`。

## SpecRune Lite

本仓库自己也用这套流程：工作经 `.specrune/workflow.md` 路由。非平凡改动前先跑 `specrune-next` skill，它读 `.specrune/.active-task` 并指出你在哪一步。`.specrune/spec/` 是本仓库代码写法的契约。

没有注入也没有 CLI，所以会话被压缩后、或者对话与 `.specrune/` 不一致时重跑 `specrune-next` 是正常的，不是修复。

