# Where a learned fact goes

| Learned | Target |
|---------|--------|
| implemented a feature | relevant spec file |
| design decision (X over Y) | spec, design-decisions section |
| subtle bug fix | spec, common-mistakes section |
| reusable pattern | spec, patterns section |
| gotcha ("X must happen before Y") | spec, warning callout |
| team convention | quality guidelines |
| thinking trigger ("don't forget X") | a short checklist file in the layer it concerns |

- "How to **write** the code" → a spec layer file.
- "What to **consider** before writing" → a checklist that points at specs and
  never duplicates them. `spec/guides/` is where a project usually keeps them;
  the scaffold does not create that directory.



chosen by hand via `implement.jsonl` / `check.jsonl`.
