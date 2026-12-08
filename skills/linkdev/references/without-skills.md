# Using the workflow in a tool without skill support

A skill is a Markdown instruction file organized by stage. When a tool cannot load skills automatically, have it read the file. The effect is the same.

## How

1. Have the tool read `linkdev/SKILL.md` and `linkdev/references/principles.md`.
2. Tell it which stage to enter, have it read that stage's instruction file, and let it follow the steps:

| Stage | Instruction file |
|---|---|
| Onboard a project, or set up a new machine | `linkdev-onboard/SKILL.md` |
| Requirement intake | `linkdev-intake/SKILL.md` |
| Proposal | `linkdev-propose/SKILL.md` |
| Test cases | `linkdev-testcases/SKILL.md` |
| Proposal review | `linkdev-review-spec/SKILL.md` |
| Implementation and integration | `linkdev-apply/SKILL.md` |
| Code review | `linkdev-review-code/SKILL.md` |
| QA | `linkdev-qa/SKILL.md` |
| Acceptance (light path) | `linkdev-accept/SKILL.md` |
| Archive | `linkdev-archive/SKILL.md` |

3. When it is unclear which stage applies, have it read `gates.md` in the change directory: the first unticked gate is the current stage.

## Example request

> Read `<skills-dir>/linkdev/SKILL.md` and `<skills-dir>/linkdev-review-code/SKILL.md`, then follow the steps to review the code of change `<change-name>`.

## With no AI tool at all

The same files work as checklists for people: stages, gates, output files and pass criteria are all written there.
