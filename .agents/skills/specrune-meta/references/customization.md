# Customization Entry Points

Match the request to the file, then read it: local content is authoritative.

| Want to change… | Open |
|---|---|
| phases, step order, triage rules | `.specrune/workflow.md` (keep `#### N.M` numbering) |
| coding conventions, contracts | `.specrune/spec/<package>/<layer>/*.md`; cross-cutting checklists, if you keep any, in `spec/guides/` |
| what a sub-agent reads | `implement.jsonl` / `check.jsonl` in the task, plus the agent definition in the host |
| skills | the skill directory itself — but read "Upgrading" below first |
| what the gate checks | `<skills>/specrune-update-spec/scripts/spec-check.mjs` and `config.yaml` |
| how sessions are recorded | `specrune-finish-work/SKILL.md` — the template is inline there |
| spec layout | `<package>/<layer>/index.md` trees; layers are whatever directories the code has. `rg --files .specrune/spec` shows what exists |
| which host picks SpecRune up | `references/hosts.md` |

## Upgrading

Skills are installed files, not a fork. A local edit to an installed
`specrune-*` skill directory (project `.agents/skills/` or the host's global
skill root) is overwritten the next time the skill is reinstalled, and there is
no merge and no warning. So:

- a **project rule** → `.specrune/spec/`, where it travels with the repository;
- a **team-wide deviation** → your own skill that says so, or a fork of this one
  under a different id;
- a **bug in a skill** → fix it upstream, or copy the skill into the project and
  own it knowingly.

`.specrune/.template-hashes.json` used to answer "did the user edit this?".
Nothing reads it now: there is no three-way merge, so there is nothing to
reconcile. Leave it or delete it.

## Before you edit

1. Read the file you are about to change, and the skill that points at it.
2. Separate ownership: skills are regenerable; `spec/`, `tasks/`, `sessions/`
   are the project's.
3. For a workflow change, check that steps you renumber are not referenced
   elsewhere: `rg -n '2\.1|Phase 2' .specrune .agents/skills`.

## After you edit

- If you changed reference shapes or gate semantics, run the gate on the
  repository: `node <skills>/specrune-update-spec/scripts/spec-check.mjs`.
- If you changed `workflow.md` step numbering, update the skills that name those
  steps in the same change. Nothing will fail if you forget — that is exactly
  why it is easy to forget.
