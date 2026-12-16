# Recall — session records vs the conversation store

Read this when step 3's search turns into pure recall ("how did we do X last
time", 上次怎么解的, 之前讨论过吗) or when the choice between the two sources
is unclear.

## Two sources, two jobs

| Question | Source |
|---|---|
| What did we do, which task, how did it end, where to pick up? | `.specrune/sessions/` |
| What did we decide, and **why**? | the host's conversation store |
| What rule does the team follow? | `.specrune/spec/` — neither source is normative |

Project files outrank memory: on conflict follow the project file and say the
memory is stale. A project's facts stay in that project's files.

Start with the session records (committed markdown, cheap, deterministic):

```bash
rg -n '<token>' .specrune/sessions/ || true   # the directory may not exist yet
```

Escalate to the conversation store only for reasoning. It is per-host, larger
than the repository, and gone once those stores are cleaned — questions about a
repo should be answerable from the repo.

## The conversation store, one host at a time

`<skills>/specrune-update-spec/scripts/mem.mjs` reads **OpenCode's** SQLite database, read-only:

```bash
node <skills>/specrune-update-spec/scripts/mem.mjs list
node <skills>/specrune-update-spec/scripts/mem.mjs search "锚点失效"
node <skills>/specrune-update-spec/scripts/mem.mjs extract <session-id> --grep "<token>"
```

It takes `--cwd <path>` (default: the current directory) and searches by literal
substring, not semantics. A keyword like `config` matches hundreds of turns and
none may be the one; a distinctive token (`retired-budget`, an error string, a
flag name) is what it is for.

**On any other host this script does not apply.** Claude Code, Codex, Pi, DSH
and the rest keep their logs in shapes it does not parse, and a guessed parser
that silently returns nothing is worse than an honest gap. There, fall back to
the session records and `git log`; say in your answer that the deeper history
was not reachable, rather than implying you searched it.

## Recall modes

Stop after the sources answer the question. Then either quote the session
record inline, fold a load-bearing decision into `prd.md` / `design.md`
(surface the edit first), promote a project-wide rule into the specs, or just
absorb it. Neither source edits files.

Skip the search when the context is already in this turn, `prd.md`, recent
`git log`, or open files — or when you are a sub-agent whose dispatch prompt
already carries the curated manifests.
