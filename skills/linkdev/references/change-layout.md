# Change directory

Each cross-end feature has one change directory at `changes/<change-name>/` under the manifest's `spec.root`. Use a short kebab-case change name.

## Contents

| File | Content | Produced by |
|---|---|---|
| `gates.md` | Gate checklist; the single record of progress | Created at proposal, ticked by each stage |
| `intake.md` | Requirement intake review report | Intake |
| `proposal.md` | Why, what, what is out of scope, requirement source | Proposal |
| `contract.md` | Cross-end contract delta: protocol, error codes, sequencing, config structure | Proposal |
| `design.md` | Design per end, one section each | Proposal |
| `specs/` | Behavior specs; each requirement has WHEN/THEN scenarios | Proposal |
| `tasks.md` | Task list in the order contract → each end → integration | Proposal; ticked during implementation |
| `testcases.md` | Test cases | Test cases |
| `review-spec.md` | Proposal review report | Proposal review |
| `integration.md` | Integration record | Implementation |
| `review-code.md` | Code review report | Code review |
| `qa-report.md` | QA report | QA |

Templates are in this skill's `templates/` directory. `intake.md`, `review-spec.md` and `review-code.md` share `review-report.md`; the others have a template of the same name.

## Spec engine

- `spec.engine` is `openspec`: create the change and the base documents (proposal, design, specs, tasks) with OpenSpec's own skills or commands and follow its project configuration. Put the other files of this workflow into the same change directory.
- `plain`: create the directory and files as listed above. On archive, move the directory to `archive/<date>-<change-name>/` under `spec.root` and merge `specs/` into `specs/` under `spec.root`.

## Report header

Review and QA reports begin with a header so that any tool can read the verdict:

```
---
stage: intake | review-spec | review-code | qa
verdict: pass | conditional | fail
round: 1
independent: true | false
by: <who ran it: tool or model name, or a person>
date: <YYYY-MM-DD>
blocking: <number of blocking issues>
---
```

## IDs

| Item | ID | Example |
|---|---|---|
| Blocking issue | `B-<n>` | B-001 |
| High-severity issue or open question | `R-<n>` | R-001 |
| Missing information | `MISS-<n>` | MISS-001 |
| Test case | `TC-<module>-<n>` | TC-MAIL-001 |
| Defect | `BUG-<n>` | BUG-001 |

IDs are unique within a change and are kept across re-verification rounds.

## Finding the current stage

Read `gates.md`: the first unticked gate is the current stage. Then read the header of the corresponding report to confirm the previous gate's verdict.
