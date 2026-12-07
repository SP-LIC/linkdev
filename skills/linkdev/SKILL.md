---
name: linkdev
description: Entry point of the linkdev workflow for developing one feature across several ends (for example client and server) against a shared contract. Use when a feature needs more than one end to change, or changes a contract the ends share (protocol, config structure); also when the user asks where a cross-end change stands or what to do next, or mentions linkdev without naming a stage.
---

# linkdev: cross-end development workflow

A project-independent process that lets an AI develop, review and verify one feature across several ends against a single contract. The workflow holds rules only. Everything about a particular project comes from the manifest in the workspace root.

## Where things live

| What | Where | Shared by |
|---|---|---|
| The workflow (these skills) | Rules only, no project information. Installed by `linkdev init` into the tool folders of the directory where the AI tool is started | All projects |
| The workspace: `linkdev.yaml`, cross-end change documents | One per project. By default the `linkdev/` directory of the repository where the project was onboarded | Everyone on that project |
| `.linkdev-workspace`: a one-line link to the workspace | In any other repository where the skills are installed | That repository |
| `linkdev.local.yaml`: where each repository is on this machine | In the workspace, one copy per user | Not shared |
| Code of each end, and the contract source | Their own repositories | Unchanged |

The workflow writes documents only in the workspace. Code is changed in each end's repository, at the path the manifest gives, and committed there.

## When to use

- Use it when a feature needs two or more ends to change, or changes a shared contract such as protocol or config structure.
- Do not use it for a change that touches one end and leaves the contract alone. That change follows the end's own process.

## At the start of every session

1. Read `references/principles.md`.
2. Find the workspace, the directory that holds `linkdev.yaml`:
   - starting at the current directory and going upward, look in each directory for `linkdev.yaml`, then for `linkdev/linkdev.yaml`;
   - if there is none, search upward for a file named `.linkdev-workspace`. Its single line is the path to the workspace, absolute or relative to the directory the file is in;
   - if neither exists, the project is not onboarded: go to `linkdev-onboard`.
   Read `linkdev.yaml` there. `{workspace}` in the manifest means this directory. If the workspace has an `AGENTS.md`, read it too: it holds the project's own conventions for this workflow.
3. Read `linkdev.local.yaml` in the workspace to learn where each repository is on this machine. If the file is missing, or a path in it does not exist here, follow the "Machine setup" section of `linkdev-onboard`, then continue.
4. Check the current environment as described under "Environment and commands" in `references/principles.md`. If a verification means marked `required:` is not connected, tell the user now rather than when it is first needed.
5. If the user named a change, read `gates.md` in its directory: the first unticked gate is the current stage. If not, list the changes in progress under `changes/` in `spec.root` and let the user choose; if there are none, start from intake or proposal.
6. Tell the user the current stage, the verdict of the previous gate, and which skill comes next.

## Stages

| Gate | Stage | Skill | Output | Session |
|---|---|---|---|---|
| — | Onboard the project (once per project) | `linkdev-onboard` | `linkdev.yaml`, `linkdev.local.yaml` | |
| G1 | Requirement intake | `linkdev-intake` | `intake.md` | Fresh |
| G2 | Proposal | `linkdev-propose` | proposal, contract, design, specs, tasks | |
| G3 | Test cases | `linkdev-testcases` | `testcases.md` | Fresh |
| G4 | Proposal review | `linkdev-review-spec` | `review-spec.md` | Fresh |
| G5 | **Human confirms the proposal** | — | | |
| G6–G8 | Contract rollout, implementation per end, integration | `linkdev-apply` | Code, `integration.md` | |
| G9 | Code review | `linkdev-review-code` | `review-code.md` | Fresh |
| G10 | QA | `linkdev-qa` | `qa-report.md` | Fresh |
| G11 | **Human approves archiving** | `linkdev-archive` | Archive | |

Stages marked "Fresh" run in a session that did not produce the work under review; see principle 7.

## Going back

- A review or QA fails: return to the stage that produced the work, fix it, then re-verify. Do not restart the whole flow.
- Implementation shows the contract must change: return to the proposal, change `contract.md`, have the human confirm again (G5), then continue.
- Tick a gate only when its condition is met. Skipping a gate needs the user's agreement and a written reason in `gates.md`.

## Reference

- `references/principles.md`: shared principles, environment and commands, severity, verdicts
- `references/change-layout.md`: change directory, report header, IDs
- `references/without-skills.md`: how to follow the workflow in a tool without skill support
- `templates/`: templates for the manifest and for each output file
