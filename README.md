# linkdev: cross-end development workflow

A workflow that lets an AI develop, review and verify one feature across several ends (for example client and server) against a single contract. It is independent of any project, language or AI tool.

## Design

**Rules are separate from project information.**

- The workflow (this repository): rules only. It defines stages, gates, output files and pass criteria, and contains no project's paths, commands or language.
- The project manifest `linkdev.yaml`: the facts of one project. Which ends exist, each end's rule entry points, generation and verification commands, integration and QA conditions. Shared by everyone; contains no machine paths.
- The machine setup `linkdev.local.yaml`: where each repository is on this machine. One copy per user.

The last two live in the project's workspace and are produced by onboarding. Switching projects regenerates the manifest; a new person or machine regenerates only the machine setup; the skills never change.

**The environment is not fixed.** On the same project one person works on Windows, another on Linux or inside a virtual machine. The environment is not written in any file: the AI checks it at the start of each session; commands that depend on a particular environment state their condition in the manifest, and the AI runs them when the condition holds and hands them to a person when it does not.

**The contract is the hub.** The agreement between ends (protocol, error codes, sequencing, config structure) is written in `contract.md` in the change directory and settled before any end's code.

**Tool-independent.** Skills are plain Markdown with only the `name` and `description` header fields and rely on no tool-specific mechanism. All progress is recorded in files, so the work can continue after switching tools or people.

**Language.** The skills are written in English. Documents the workflow produces are written in the language set by `project.doc_language` in the manifest.

## Stages

| Gate | Stage | Skill | Output |
|---|---|---|---|
| — | Onboard the project (once per project) | `linkdev-onboard` | `linkdev.yaml`, `linkdev.local.yaml` |
| G1 | Requirement intake | `linkdev-intake` | `intake.md` |
| G2 | Proposal | `linkdev-propose` | `proposal.md`, `contract.md`, `design.md`, `specs/`, `tasks.md` |
| G3 | Test cases | `linkdev-testcases` | `testcases.md` |
| G4 | Proposal review | `linkdev-review-spec` | `review-spec.md` |
| G5 | Human confirms the proposal | — | |
| G6 | Contract rollout | `linkdev-apply` | Contract source changes, generated output for every end |
| G7 | Implementation per end | `linkdev-apply` | Code |
| G8 | Integration | `linkdev-apply` | `integration.md` |
| G9 | Code review | `linkdev-review-code` | `review-code.md` |
| G10 | QA | `linkdev-qa` | `qa-report.md` |
| G11 | Human approves archiving | `linkdev-archive` | Archive |

Intake, test cases, both reviews and QA run in a fresh session that did not produce the work, and may use a different tool or model.

The entry skill `linkdev` works out which stage a change is in and what comes next.

## Install

linkdev is used the way OpenSpec is: install the command once, then run `linkdev init` in the directory where you start your AI tool. It needs Node.js 16 or later and has no dependencies.

```
npm install -g github:<owner>/<repo>     # once per machine; reinstall the same way to upgrade
cd <the directory where you start your AI tool>
linkdev init
```

`linkdev init` copies the skills into that directory's tool folders. Then start the AI tool and ask it to use linkdev.

| Command | What it does |
|---|---|
| `linkdev init [DIR]` | Install the skills into `DIR` (default: the current directory). Installs for every tool folder that already exists there (`.claude`, `.agents`); if none exists, for both |
| `linkdev init --tools claude,agents` | Install only for the named tools |
| `linkdev init --target <skills-dir>` | Also install into another skills directory, for a tool not listed above |
| `linkdev init --workspace <path>` | Link this directory to a project workspace that lives in another repository |
| `linkdev update [DIR]` | Reinstall the current version wherever linkdev is already installed in `DIR` |
| `linkdev status [DIR]` | Show what is installed and whether the project workspace is found |
| `linkdev remove [DIR]` | Remove the linkdev skills and the workspace link from `DIR` |

The command touches only skill directories named `linkdev` and `linkdev-*`; other skills in the same folders are left alone.

**The project workspace.** The directory holding `linkdev.yaml`. By default it is `linkdev/` in the repository where the project was onboarded, next to directories such as `openspec/`. If you also start an AI tool in another repository of the same project, run `linkdev init --workspace <path-to-that-linkdev-directory>` there; it writes a one-line `.linkdev-workspace` link so the skills find the same manifest. The AI tool must be able to reach the workspace and every end's directory.

For a tool without skill support, see `skills/linkdev/references/without-skills.md`.

## Onboarding a project

1. In the repository where you start the AI tool, run `linkdev init`.
2. Start the AI tool there and have it run `linkdev-onboard`. It explores every end and the shared contract source, creates `linkdev/` with `linkdev.yaml` and `linkdev.local.yaml`, and gives a solution for every gap. The AI tool must be able to reach every end's directory.
3. Review and confirm the manifest. Answer the gaps that need your decision one by one; for gaps left open, the affected stage follows the interim practice and says so.

## Several people, several projects

| What | Where | Shared by |
|---|---|---|
| The workflow (this repository) | Installed as the `linkdev` command | All projects, everyone |
| The workspace: `linkdev.yaml`, cross-end change documents | `linkdev/` in the repository where the project was onboarded | Everyone on that project |
| `linkdev.local.yaml` | In the workspace | One copy per user, not shared |
| Installed skill copies | In each directory where `linkdev init` was run | That directory |
| Code of each end, and the contract source | Their own repositories | Unchanged |

- **Another member of the same project**: install the command, get the repository that holds the workspace, run `linkdev init` there, then have the AI run the "Machine setup" section of `linkdev-onboard` to generate their own `linkdev.local.yaml`.
- **Another project**: run `linkdev init` in that project's repository and have the AI run `linkdev-onboard`. Nothing in this repository changes.
- **Daily use**: start the AI tool in a directory where `linkdev init` was run, with access to every end's directory.

## Layout

```
skills/
  linkdev/                 entry point; references/ holds shared principles and conventions,
                           templates/ holds templates for the manifest and each output file
  linkdev-onboard/         onboard a project, set up a machine
  linkdev-intake/          requirement intake
  linkdev-propose/         proposal
  linkdev-testcases/       test cases
  linkdev-review-spec/     proposal review
  linkdev-apply/           contract rollout, implementation per end, integration
  linkdev-review-code/     code review
  linkdev-qa/              QA
  linkdev-archive/         archive
bin/linkdev.js           the linkdev command: init, update, status, remove
package.json             package definition; holds the version number
```

## The project's own review, test-case and QA definitions

When a project already has its own review criteria, test-case generation rules or test automation, the skills need no change: register the file locations under `roles` and `qa` in the manifest, and the workflow applies them on top of the generic practice.

## Spec engine

`spec.engine` in the manifest is one of:

- `openspec`: base documents (proposal, design, specs, tasks) and archiving are handled by OpenSpec; the other files of this workflow go into the same change directory.
- `plain`: no tool dependency; files are managed by the directory convention.

## Changing the workflow

Edit the files in this repository and raise `version` in `package.json`. Users reinstall the command and run `linkdev update` in each directory where the skills are installed. Do not edit the installed copies: `linkdev update` overwrites them.
