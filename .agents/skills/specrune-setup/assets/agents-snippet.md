<!-- SpecRune — append this block to the project's AGENTS.md (or CLAUDE.md). -->

## SpecRune

Work here is routed through `.specrune/workflow.md`. Before a non-trivial change,
run the `specrune-next` skill: it reads `.specrune/.active-task` and names the step
you are on. `.specrune/spec/` is the contract for how code is written here.

Nothing is injected and there is no CLI, so re-running `specrune-next` — after a
compaction, or whenever the conversation and `.specrune/` disagree — is normal and
expected, not a repair.
