---
name: specrune-research
description: Investigate one question and write a source-backed research report for a SpecRune task. Use when planning needs five or more files, answers from outside the repository, or reading that would crowd out the main session; works in a dispatched sub-agent or inline.
---

# specrune-research

> **Project gate**: stop if the repository root lacks `.specrune/`; do not run any step of this skill.

Answer one question from evidence, and leave the answer in a file. A finding that
only exists in a conversation dies at the next compaction, which is why the
report is the deliverable and the summary is the notification.

## Who this skill is for

- **Main session** — dispatch a sub-agent with this skill named in the prompt, or
  do the investigation yourself when the question is small.
- **Dispatched research sub-agent** — you exist to answer this one question and
  write it down. Do not dispatch further agents, do not edit code, do not touch
  the task's other artifacts.

Any generic sub-agent will do: `specrune-research` is the role, and the host does
not need a dedicated agent definition for it beyond pointing at this skill.

## The question

The parent names the task directory and one question. If the question is too
large for one pass, it should have been split — say so before answering, because
three deep passes over the parts beat one shallow pass over the whole.

## Where the report goes

Create the directory:

```bash
mkdir -p .specrune/tasks/<MM-DD-slug>/research      # PowerShell: New-Item -ItemType Directory -Force .specrune/tasks/<MM-DD-slug>/research
```

Write `.specrune/tasks/<MM-DD-slug>/research/<slug>.md` — one file per topic,
plain `<slug>.md`, no subdirectories. Name the slug after the topic
(`punctuation-handling.md`), not after the task.

- Take the task directory from the prompt and write only there. `.specrune/.active-task`
  is not your input: a child session is not the parent session, and one pointer
  cannot describe both. If you notice the pointer disagreeing with the prompt,
  say so in your report and still write to the prompt's path.
- With no task directory, return the findings in the conversation and say there is
  nowhere to file them. Never invent or bind a task directory.
- Never copy source into the task tree. Cite it as `path` plus `lines` in the card,
  and `path:line` in the body — the revision pins both. Specs cannot do that: they
  carry a file path and the rule, and nothing pins a revision.

If the write fails, report the failure. Do not claim a file exists because you
intended it to.

Write the report in the language the project's own `AGENTS.md` or docs use; the
card's keys stay ASCII.

## The evidence card

Every report opens with this header and nothing above it:

```markdown
---
status: VERIFIED            # VERIFIED | INCONCLUSIVE | NOT_FOUND
sources:                    # files the conclusion actually rests on
  - path: src/parser/slug.js
    lines: 42-58
  - path: https://github.com/<org>/<repo>/blob/<rev>/<path>
revision: a1b2c3d           # git rev at investigation time
---
```

Pick exactly one status:

- `VERIFIED` — you read the evidence. `sources` is mandatory; with no `sources`
  entry the claim is not a fact, so cite it, downgrade it, or drop it.
- `INCONCLUSIVE` — the evidence does not settle the question. Say what would.
- `NOT_FOUND` — the thing genuinely is not there. Absence you searched for is a
  result; absence you assumed is not.

A question of the form "what happens if we change X" has no evidence to read. Run
the candidates instead of arguing about them, report the measurements in the body,
and say under `## Unsettled` which choice no source in the repository can rule on.
That stays `VERIFIED` — the measurements are facts — as long as the body keeps
recommendations out.

`sources[].path` is a repository-relative path or an `http(s)://` permalink that
embeds the revision. `revision` is the git rev you read at, so a stale citation
can be re-located later. For an outside repository, its permalink rev goes in
`sources[].path` and its own rev in `revision`.

## How to investigate

1. Start from what the parent's manifest lists; with no manifest yet, start from
   the task's `prd.md` and `task.json` (`relatedFiles`) and say in the report that
   the manifest was absent. Then follow the code and tests those point at.
   `.specrune/spec/` is the contract as written; the code is what actually happens
   — when they disagree, that disagreement is the finding.
2. Search before reading: `rg` for the symbol, the string, the config key. Read
   the file only when the hit is relevant.
3. Answer what exists, not what should change. Recommendations belong to the
   planning session; a research report that recommends is a design document in
   disguise.
4. Report the sources the conclusions use, not the files you happened to open.

## Stay in your lane

Write only `research/<slug>.md` under the task you were given. Do not edit code,
specs, platform config or task files, do not create or archive tasks, do not
commit. Patching is not investigating.

## Report back

List the files you wrote and give a one-paragraph summary per question: the
answer, the status, and what remains unsettled (the same items that close the
report under `## Unsettled`, when there are any). If nothing was wrong or nothing
was found, say that plainly instead of padding.
