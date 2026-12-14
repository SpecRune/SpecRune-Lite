# Proof that a test catches the bug

> For the fixer of a blocker/major finding that changed runtime behavior. The
> check role only reads the proof; the rule itself is in SKILL.md under `Status`.

## Two ways to prove it

- **Red first** — you wrote or adjusted the test before the fix and watched it
  fail for the expected reason.
- **Mutation** — with the fix in place and the suite green, break the fix in the
  smallest way that re-creates the bug, run the narrowest test that should catch
  it, and watch it go red **on an assertion**. A red build does not count: it only
  proves the code refers to itself.

A green suite alone proves nothing — the fixture may avoid the broken shape, the
assertion may never run, or the change meant to break it may not have landed. If
every relevant test stays green under the mutation, the finding stays `fixed` and
the too-weak test becomes a new finding.

Not required: `minor` / `nit`, and fixes with no behavior to break — a rename, a
comment, a help string, an unused parameter, a spec sentence.

## Mutation, step by step

1. Save the reference state: `git diff` and `git diff --cached`, to files or hashes.
2. Change only the lines the fix touched, in the smallest way that re-creates the bug.
3. Run the narrowest test that should catch it. Note the `file:line` you broke,
   the test name, and the assertion that went red.
4. Restore exactly what you changed. Never `git checkout -- .`, `git stash` or
   `git reset --hard`: the fix is often an uncommitted change and those wipe it.
5. If anything fails midway, restore before you continue. Never leave a broken tree.
6. `git diff` and `git diff --cached` must match the reference **byte-for-byte**.
   If they do not, you changed something besides the mutation.

One mutation can settle several findings that share a fix; give each finding its
own `Proof:` line.

## What the check does

It never breaks a fix. It reads each `Proof:` line and checks that the named test
exists, that the `file:line` is the fix, and that the suite is green now; it may
re-run the suite, not the mutation. A line that does not convince reopens the
finding, with the reason recorded.

A `Proof:` line without a red test is not evidence.
