# Subagent Dispatch Thinking Guide

> A sub-agent's report is its product. The run's exit status is not.

SpecRune's workflow dispatches long-running sub-agents for the implement
(`specrune-before-dev`), check (`specrune-review`) and research
(`specrune-research`) roles. They burn minutes and tokens. The
expensive failure is not "the sub-agent found a bug" — it is "the sub-agent
**did its job and you could not tell**", because the run ended in a state you
read as failure while its actual output sat on disk, complete.

---

## When to Use This Guide

- [ ] You are about to dispatch a sub-agent.
- [ ] A sub-agent run reported `timeout`, `failed`, or "ended without a
      readable outcome".
- [ ] You are about to **re-run** a sub-agent because the first run "failed".
- [ ] A tool warning claims a sub-agent's command has been open a long time.

---

## 1. A Timeout Is Not a Verdict — Read the Artifacts First

A timed-out sub-agent may have **already produced its full report** and simply
failed to reach the terminal handshake. Re-running from scratch then wastes the
entire budget a second time.

Before treating a timeout as failure:

```bash
# the run directory the harness printed in the failure notice
ls <async-subagent-run-dir>/
# the durable artifacts (report body, transcript, metadata)
find . -path '*subagent-artifacts*' -name '*_output.md'
```

If the run's `*_output.md` (or whatever the host names its report artifact)
contains a complete report, **consume it** — the check did its job. Only
re-dispatch when the artifact is genuinely empty or truncated.

Most hosts keep these under their own session directory, so the exact path
differs per host: read the run directory from the failure notice instead of
assuming a layout. What matters is that the artifact outlives the process.

**Paid for this**: a check run wrote its full Review Report, then hung before
terminating and hit the dispatch deadline. The report was intact in the run's
artifact directory; reading it recovered the entire review with zero re-work.

### Before blaming the harness, check the model

A sub-agent that stops responding after producing its report is most often a
**slow or quantized model** that stalled — not a harness defect. Check the run's
provider and model before theorising about tooling:

```bash
grep -o '"provider":[^,]*\|"model":"[^"]*"' events.jsonl | sort -u
```

If the model is a local or small quantized build and the event stream shows
**no** `error`/`retry`/`abort` records, the failure is on the **model side**.
Remedy: run heavy steps (check / implement) on a stable provider, or split long
tasks so a fragile model never holds a session long enough to stall. Do not
file it as a harness bug.

---

## 2. Tool Warnings Are Heuristics — Falsify with the Event Stream

A "command has been open for N seconds" warning does **not** prove the command
is stuck. A sub-agent generating a long final report can keep its tool channel
looking "open" while every command has in fact finished.

Confirm with the event stream before acting on the warning:

```bash
# in the run directory
python3 - <<'PY'
import json
for line in open('events.jsonl'):
    e = json.loads(line)
    if e.get('type') in ('tool_execution_end','turn_end','subagent.run.timed_out'):
        print(e.get('type'), e.get('toolCallId',''), e.get('ts',''))
PY
```

If the last `tool_execution_end` shows success and a `message_end` follows with
report text, the commands were never stuck — the work is **done**. Where the
run then stalled (model side vs harness) is a separate question; see the
model check in §1.

---

## 3. Give Every Dispatch an Explicit Timeout

The default dispatch timeout is generous. For a bounded review step, set it to
what the work actually needs so a stalled run costs minutes, not half an hour:

```
dispatch the check sub-agent with a 15-minute timeout
```

Pair it with §1: a shorter timeout is safe **because** the artifacts survive it.

---

## 4. The Report Is the Final Message

A check/implement sub-agent should end its run **at** the report — the report
body is the last assistant message. Do not append a trailing "let me run one
more confirmation command" step; every extra round-trip is another chance for
a stalled model to eat the remaining budget after all value has been produced.

**Paid for this**: across four consecutive implement dispatches on a provider
that degraded over a long session, every run hit the wall and **three of the
four had already finished the work** — code on disk, tests green, sometimes even
committed — and only the final report was lost. Two habits made the loss near
zero:

1. **Commit-per-step rhythm instructed in the dispatch prompt** ("每完成一步跑
   验证并 git commit 一次"): a timeout then costs one `git log` check instead of
   the whole run. Enforce it in the prompt — sub-agents without push rights will
   leave the tree staged for the parent to commit, which is fine; the artifacts
   are the product.
2. **`git status` before re-dispatch**: if the working tree has the change,
   dispatch a *continuation* (read the diff, finish the remaining step), never a
   re-run from scratch.

When the provider rate-limits entirely, stop dispatching — the parent session
implementing directly is cheaper than waiting out the quota.

---

## Quick Reference

| Symptom | Do this | Not this |
|---|---|---|
| Sub-agent run timed out | Read the run's `*_output.md`; consume if complete | Re-run from scratch |
| Tool "open N seconds" warning | Check `<runDir>/events.jsonl` last `tool_execution_end` | Assume the command hung |
| Report looks complete but run "failed" | Trust the artifact, proceed | Treat as no result |
| Long session stalls on a weak model | Move heavy work to a stable provider | Blame the harness |
| Dispatching any sub-agent | Set an explicit timeout | Leave the default |
| Timed-out implement run | `git log` + `git status` first; continue from the diff | Re-run the same step |
| Dispatch prompt for multi-step work | Require commit-per-step | Let the run end with everything uncommitted |
| Provider rate-limited | Parent implements directly | Queue dispatches against the quota window |
