# Hosts — making a host pick SpecRune up

Skills are the entire integration. A host needs two things: the skill files,
and a way for the agent to read them (its own skill tool, or plain file reads).
There are no plugins, no hooks, no daemons, no host command files, and nothing
writes to a host's configuration behind your back.

## Where the skills go

| Scope | Path | Use when |
|---|---|---|
| Project | `.agents/skills/specrune-*/` | the project pins a version, or you want it in the repo |
| Global | the host's own skill root (table below) | one install, every project (recommended) |

Project skills are shared: Pi, OpenCode v2, Codex and DSH all read
`.agents/skills/`. Global installs are not shared across hosts — each host reads
its own native skill root:

| Host | Global skill root | Project |
|---|---|---|
| Codex | `~/.agents/skills/` | `.agents/skills/` |
| Pi | `~/.pi/agent/skills/` | `.agents/skills/` |
| OpenCode v2 | `~/.config/opencode/skills/` | `.agents/skills/` (`.opencode/skills/` stays empty: a skill with the same id there would shadow it) |
| DSH | `<DSH_HOME>/skills/` (default `~/.dsh/skills/`) | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |

A project copy shadows nothing globally — an agent that reads the project file
gets the project's version, which is usually what you want when you put one
there.

Skills and `workflow.md` write script paths as
`<skills>/specrune-update-spec/scripts/spec-check.mjs`. `<skills>` is whichever
directory above contains the installed skills, so the same text works for a
project copy and a global one. Resolve it before running the command; if none
has the file, say so instead of skipping the gate.

## Per host

| Host | Reads skills from | Notes |
|---|---|---|
| OpenCode v2 | `.agents/skills/` (project) and `~/.config/opencode/skills/` (global) | nothing to configure; `.opencode/skills/` stays empty |
| Pi | `.agents/skills/` (project) and `~/.pi/agent/skills/` (global) | this is why the extension used to exist; the files alone are enough now |
| Codex | `.agents/skills/` (project) and `~/.agents/skills/` (global) | the agent reads `SKILL.md` with its file tools |
| Claude Code | `.claude/skills/` (project) or `~/.claude/skills/` (global) | link or copy the `specrune-*` directories there; it does not read `.agents/` |
| DSH | `<DSH_HOME>/skills/` | same — link or copy; project layer `.agents/skills/` |

The one thing that used to need a plugin was telling the agent *which* skill to
load at the start of a session. Two things carry that now, and they fail
differently:

- `specrune-next`'s own description says to run it at the start of a non-trivial
  change. Skill discovery may surface it on its own; if the repository has no
  `.specrune/`, the skill stops silently, so a global install does not nag every
  other project.
- The project's `AGENTS.md` says it out loud, which is what actually makes it
  happen: discovery is a maybe, a line the host reads every session is not.

The block is worth having and cheap, but it is not load-bearing: without it the
workflow still runs whenever someone asks what is next or invokes `specrune-next`
through the host's native skill entry, and it degrades to "the agent may not
think of it" rather than "the agent cannot".
It is also weaker than the old per-turn injection in one real way — a long
compacted session can forget it — and the recovery is the same sentence: run
`specrune-next` again.

## Sub-agents

Role boundaries are prompts, so they live in the role skill. A host that has
sub-agents needs no dedicated definition per role — a generic one works, because
the prompt names what to load:

```text
Skill: specrune-before-dev      # implement role
Skill: specrune-review          # check role
Skill: specrune-research        # research role
Task: .specrune/tasks/<MM-DD-slug>
```

The first three lines are the whole agent definition. Each role skill also carries
the assignment template to paste into the dispatch prompt — the implement one
starts with `Skill: specrune-before-dev`, the check one with `Skill: specrune-review`,
the research one with `Skill: specrune-research`. Do not copy workflow
instructions into a host's agent file: the skill owns them, and a copy drifts the
first time a skill changes.

A dedicated definition is still worth it when the host lets you restrict tools —
a check role that cannot write, or a research role with read-only access, is
cheaper to trust than an instruction asking it not to. Role names
(`specrune-implement`, `specrune-check`, `specrune-research`) are conventions:
the parent may pass the role in the prompt instead, and with no sub-agents at all
the main session takes the role and the same boundaries.

## Verify it works

1. Start a session in a project with `.specrune/`.
2. Ask it to run `specrune-next`.
3. It should read `.specrune/.active-task` and name a `#### N.M` step from
   `.specrune/workflow.md`.

If it invents a `specrune` command instead, the host is serving an old skill
copy — check which path it loaded.
