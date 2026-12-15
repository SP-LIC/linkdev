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
| `linkdev.local.yaml`: where each repository is on this machine, and what this machine cannot do | In the workspace, one copy per user | Not shared |
| Code of each end, and the contract source | Their own repositories | Unchanged |

The workflow writes documents only in the workspace. Code is changed in each end's repository, at the path the manifest gives, and committed there.

## When to use

- Use it when a feature needs two or more ends to change, or changes a shared contract such as protocol or config structure.
- Do not use it for a change that touches one end and leaves the contract alone. That change follows the end's own process.

## Two paths

A change follows one of two paths, chosen when it starts and written on the `Path:` line of its `gates.md`:

- **Light path**: five gates, one fresh context. For a small change: a few fields or up to three messages, no new config table, at most two ends, nothing risky, nothing uncertain. Read `references/light-path.md`.
- **Full path**: the eleven gates below. For everything else, and whenever in doubt.

When a change starts, choose by the conditions in `references/light-path.md`, tell the owner which path and why, and proceed unless they object. The owner may choose either path at any time.

## At the start of every session

1. Read `references/principles.md`.
2. Find the workspace, the directory that holds `linkdev.yaml`:
   - starting at the current directory and going upward, look in each directory for `linkdev.yaml`, then for `linkdev/linkdev.yaml`;
   - if there is none, search upward for a file named `.linkdev-workspace`. Its single line is the path to the workspace, absolute or relative to the directory the file is in;
   - if neither exists, the project is not onboarded: go to `linkdev-onboard`.
   Read `linkdev.yaml` there. `{workspace}` in the manifest means this directory. If the workspace has an `AGENTS.md`, read it too: it holds the project's own conventions for this workflow.
3. Read `linkdev.local.yaml` in the workspace: where each repository is on this machine, and what this machine cannot do. If the file is missing, or a path in it does not exist here, follow the "Machine setup" section of `linkdev-onboard`, then continue.
4. Check the current environment as described under "Environment and commands" in `references/procedures.md`. If a verification means marked `required:` is not connected, tell the owner now rather than when it is first needed. If a means that has a `fallback:` entry is not connected, say that the fallback will be used and what it will leave unverified.
5. If the owner named a change, read the "Now" block and checklist of its `gates.md` and the open questions at the top of its `ledger.md`. For a change already in progress, do the checks under "Taking up a change again" in `references/procedures.md` before continuing it. If not, list the changes in progress under `changes/` in `spec.root` and let the owner choose; if there are none, start from intake or proposal.
6. Tell the owner the current stage, the verdict of the previous gate, the open questions, and what comes next.

## Stages of the full path

| Gate | Stage | Skill | Output | Context |
|---|---|---|---|---|
| — | Onboard the project (once per project) | `linkdev-onboard` | `linkdev.yaml`, `linkdev.local.yaml` | |
| G1 | Requirement intake | `linkdev-intake` | `intake.md` | Fresh |
| G2 | Proposal | `linkdev-propose` | proposal, contract, design, specs, tasks | Entry session |
| G3 | Test cases | `linkdev-testcases` | `testcases.md` | Fresh |
| G4 | Proposal review | `linkdev-review-spec` | `review-spec.md` | Fresh |
| G5 | **Owner confirms the proposal** | — | | |
| G6–G8 | Contract rollout, implementation per end, integration, owner walkthrough | `linkdev-apply` | Code, `integration.md` | Entry session, which may hand an end on |
| G9 | Code review | `linkdev-review-code` | `review-code.md` | Fresh |
| G10 | QA | `linkdev-qa` | `qa-report.md` | Fresh |
| G11 | **Owner approves archiving** | `linkdev-archive` | Archive | Entry session |

"Fresh" means a context that did not produce the work under review; the conditions it must meet are in "Sessions" in `references/principles.md`.

The light path has gates G2, G5, G8, G10 and G11; its G10 is `linkdev-accept`, one fresh context that reviews the code and runs the acceptance checklist.

## Who runs what

This session, the one the owner talks to, is the entry session. It alone starts stages:

- It runs the entry-session stages itself. Within implementation it may hand the work of one end to an implementing context, as `linkdev-apply` says.
- For a fresh stage it starts a session or a sub-agent itself, in the way it judges best; only where `fresh_context` in `linkdev.local.yaml` says the tool cannot, it asks the owner to open a session. It waits for that stage to finish, reads the stage's output from the files, and reports to the owner.
- A brief names the change, the stage skill, the files and the scope of the round, and says nothing about what the work contains or what the result should be. It does not repeat the manifest's `constraints`: every stage reads them. When stages run side by side, each brief says so, and this session merges their findings into the ledger when they end; see "Sessions" in `references/principles.md`.
- A stage session never starts another one. If a review finds issues, they come back here to be fixed; if QA finds a defect, the fix is made here and re-verified as "Fixing and re-verifying" in `references/procedures.md` says.
- Questions a stage raised are in the ledger. Put them to the owner together, and record each answer as a decision.
- When reporting a stage's verdict to the owner, never give the verdict alone. Read the report header and say with it: every entry under `waived`, with what that entry leaves unchecked and who will do it when; whether `independent` is `false`; and whether a fallback verification means was used and what it left unverified. A `pass` reached over waivers and deferrals is reported as exactly that.

## Going back

- A review or QA fails: fix in the entry session, then re-verify in a fresh context, limited to what the principles say. Do not restart the whole flow. When the rounds do not converge, or the fixer disagrees with an issue, see "Fixing and re-verifying" in `references/procedures.md`.
- What the owner confirmed must change after G5, or a new version of the requirement arrives: follow "Changing what was confirmed" in `references/procedures.md`.
- An end cannot be changed now, or the owner stops the change: see "An end that cannot be changed now" and "Stopping a change" in `references/procedures.md`.
- A light-path change outgrows the light path: switch as `references/light-path.md` describes.
- A check cannot be done: ask the owner once, record a waiver or deferral, and continue. Tick a gate only when its condition is met or covered that way.

## Reference

- `references/principles.md`: shared principles, the ledger, sessions, waivers, severity, verdicts. Read at the start of every stage
- `references/procedures.md`: environment and commands, verification without code changes, fixing and re-verifying, the state a round ran against, changing what was confirmed, an end that cannot be changed now, keeping a round short, conventions the owner sets, work done ahead of a gate, taking up a change again, stopping a change. Read the section a stage points to
- `references/light-path.md`: when to take the light path and how it differs
- `references/change-layout.md`: change directory, gate tags, report header, IDs, consistency check
- `references/without-skills.md`: how to follow the workflow in a tool without skill support
- `templates/`: templates for the manifest and for each output file
