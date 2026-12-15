# linkdev: cross-end development workflow

English | [简体中文](README.md)

> The client sends `count`. The server reads `num`. Both ends compile, both pass their own checks, and nobody notices until the two are connected.

linkdev is a workflow that stops this from happening when an AI writes the code. It lets an AI develop, review and verify one feature across several ends (for example client and server) against a single contract. It is independent of any project, language or AI tool.

## The idea in one picture

```mermaid
flowchart LR
  R[Requirement] --> P[Contract<br/>and proposal]
  P --> C{Owner<br/>confirms}
  C --> G[Contract rollout:<br/>generate code<br/>for every end]
  G --> I[Each end<br/>implements]
  I --> T[Integration]
  T --> V[Review and QA<br/>in a fresh context]
  V --> A{Owner<br/>approves}
  A --> Z[Archive]
```

Three things never change, whatever the size of the feature:

1. **Agree first, code second.** The contract between the ends is written down and confirmed by the owner before any end's code changes.
2. **The one who wrote it does not grade it.** Review and QA run in a context that did not write the code.
3. **Files remember, chats forget.** Every decision and every step of progress is in a file, so another session, another tool or another person can pick the work up.

## What using it looks like

```
You:  Use linkdev. Players get a reward the first time they share each day.

AI:   This needs a new message and a server change, so it is a cross-end change.
      It is small and nothing in it is uncertain: light path, five gates.
      Here is the proposal: the contract, the acceptance checklist, the tasks.
      Two questions for you are in the ledger as Q-1 and Q-2.

You:  Q-1: once per day. Q-2: use the existing reward table. Confirmed.

AI:   Contract rolled out, code generated for both ends, both ends implemented,
      integration run including the error paths.
      I am starting a fresh context for acceptance.

      (a fresh context reviews the code, runs the checklist, writes acceptance.md)

You:  Archive it.
```

You make the decisions; the AI does the rest and writes down what it did.

## Try it in a minute

```
git clone <repository-url> linkdev
npm install -g ./linkdev
cd <your-project>
linkdev init
```

Start your AI tool in that directory and say "use linkdev to onboard this project". The details are under [Install](#install) and [Onboarding a project](#onboarding-a-project).

## Design

**Rules are separate from project information.**

- The workflow (this repository): rules only. It defines stages, gates, output files and pass criteria, and contains no project's paths, commands or language.
- The project manifest `linkdev.yaml`: the facts of one project. Which ends exist, each end's rule entry points, generation and verification commands, integration, QA and delivery conditions. Shared by everyone; contains no machine paths.
- The machine setup `linkdev.local.yaml`: where each repository is on this machine, and what this machine cannot do. One copy per user.

The last two live in the project's workspace and are produced by onboarding. Switching projects regenerates the manifest; a new person or machine regenerates only the machine setup; the skills never change.

**The contract is the hub.** The agreement between ends (protocol, error codes, sequencing, config structure) is written in `contract.md` in the change directory and settled before any end's code. What a config field means is settled by a real sample value from the owner, and claims about existing code carry the code location they were read from.

**Two paths, sized to the change.** A small change (a few fields or up to three messages, no new config table, nothing risky or uncertain) takes the light path: five gates and one fresh context. Everything else takes the full path of eleven gates. Both keep the same three things: the contract is confirmed before code changes, acceptance is done by a context that did not write the code, and progress lives in files.

**One ledger per change.** Questions for the owner, decisions, waivers and deferrals, issues and temporary changes are recorded once, in `ledger.md`; every other document refers to them by ID. A row is a sentence or two, the conclusion and where it applies; the detail stays in the report that raised it. A decision is made once and cited afterwards; a gap is not raised again at every gate.

**Clear sessions.** Only the session the owner talks to starts a stage. Reviews and QA run in a fresh context, never fix what they review, and never start another stage. How a fresh context is started, a new session or a sub-agent, is the choice of the session the owner talks to. Implementation is its work too: when one end is a lot of work it may hand that end to an implementing context, while contract rollout, integration and the owner walkthrough stay with it.

**The paths that go wrong are written down too.** Any change to what the owner confirmed, not only to the contract, is an amendment: it sets back the gates it touches, and they are ticked again when their conditions hold once more. Review rounds that do not converge, an issue the fixer disagrees with, an end that cannot be changed for now, and a change the owner stops each have a section saying what to do. A stage writes its results into its report as it goes, and a session that takes over after an interruption checks the files against the code before it continues.

**The environment is not fixed.** On the same project one person works on Windows, another on Linux or inside a virtual machine. Commands that depend on a particular environment state their condition in the manifest; the AI runs them where it is when the condition holds, in another environment it can operate when it does not, and hands them to a person only when neither works. Nothing assumes how many machines there are. What a machine lacks is recorded once in its `linkdev.local.yaml`.

**Tool-independent.** Skills are plain Markdown with only the `name` and `description` header fields and rely on no tool-specific mechanism. All progress is recorded in files, so the work can continue after switching tools or people.

**A fallback is stated, never silent.** Each end lists its verification means in priority order. One marked `required:` stops the work when it is unavailable; one marked `fallback:` stands in for the entry before it, and the report then says what was unavailable, what the fallback checked, and what was left unverified. A check that needs the missing means is recorded as not executed, never as passed.

**Language.** The skills are written in English. Documents the workflow produces are written in the language set by `project.doc_language` in the manifest.

## Stages

### Light path

| Gate | Stage | Skill | Output |
|---|---|---|---|
| G2 | Proposal: contract and acceptance checklist in one document, plus tasks | `linkdev-propose` | `proposal.md`, `tasks.md` |
| G5 | Owner confirms the proposal | — | |
| G8 | Contract rollout, implementation, integration, owner walkthrough | `linkdev-apply` | Code |
| G10 | Acceptance: code review and the checklist, in one fresh context | `linkdev-accept` | `acceptance.md` |
| G11 | Owner approves archiving | `linkdev-archive` | Archive |

The conditions for taking it, and how to switch to the full path when a change outgrows it, are in `skills/linkdev/references/light-path.md`. The price of the light path is that an error in the proposal is found at acceptance rather than before coding, so a change with anything uncertain about config meaning or existing behavior takes the full path.

### Full path

| Gate | Stage | Skill | Output |
|---|---|---|---|
| — | Onboard the project (once per project) | `linkdev-onboard` | `linkdev.yaml`, `linkdev.local.yaml` |
| G1 | Requirement intake | `linkdev-intake` | `intake.md` |
| G2 | Proposal | `linkdev-propose` | `proposal.md`, `contract.md`, `design.md`, `specs/`, `tasks.md` |
| G3 | Test cases | `linkdev-testcases` | `testcases.md` |
| G4 | Proposal review | `linkdev-review-spec` | `review-spec.md` |
| G5 | Owner confirms the proposal | — | |
| G6 | Contract rollout | `linkdev-apply` | Contract source changes, generated output for every end |
| G7 | Implementation per end | `linkdev-apply` | Code, verified per end |
| G8 | Integration, then the owner walkthrough: the owner sees the feature running, what was authored, where the config went and which files changed, before any review | `linkdev-apply` | `integration.md` |
| G9 | Code review | `linkdev-review-code` | `review-code.md` |
| G10 | QA | `linkdev-qa` | `qa-report.md` |
| G11 | Owner approves archiving | `linkdev-archive` | Archive |

A gate may be ticked with unmet conditions only when each is covered by a waiver or deferral the owner decided, recorded in the ledger.

The entry skill `linkdev` works out which stage a change is in and what comes next.

## Install

linkdev is used the way OpenSpec is: install the command once, then run `linkdev init` in the directory where you start your AI tool. It needs Node.js 16 or later and has no dependencies.

Install the command from a local clone. This works for private and public repositories alike:

```
git clone <repository-url> linkdev
npm install -g ./linkdev
```

The command is linked to that folder: keep it, and upgrade later with `git pull` inside it. If the repository is public, this one line also works and needs no clone:

```
npm install -g github:<owner>/<repo>
```

Then, in the directory where you start your AI tool:

```
linkdev init
```

`linkdev init` copies the skills into that directory's tool folders. Start the AI tool there and ask it to use linkdev.

| Command | What it does |
|---|---|
| `linkdev init [DIR]` | Install the skills into `DIR` (default: the current directory). Installs for every tool folder that already exists there (`.claude`, `.agents`); if none exists, for both. Also makes sure the workspace's `.gitignore` lists `linkdev.local.yaml` |
| `linkdev init --tools claude,agents` | Install only for the named tools |
| `linkdev init --target <skills-dir>` | Also install into another skills directory, for a tool not listed above |
| `linkdev init --workspace <path>` | Link this directory to a project workspace that lives in another repository |
| `linkdev update [DIR]` | Reinstall the current version wherever linkdev is already installed in `DIR` |
| `linkdev status [DIR]` | Show what is installed and whether the project workspace is found |
| `linkdev remove [DIR]` | Remove the linkdev skills and the workspace link from `DIR` |
| `linkdev check [CHANGE_DIR] [--full \| --listed]` | Check a change directory for inconsistencies; see below |
| `linkdev state [CHANGE_DIR] [--save LABEL \| --since LABEL]` | Record what the repositories hold uncommitted, or compare with a record; see below |

The install commands touch only skill directories named `linkdev` and `linkdev-*`; other skills in the same folders are left alone. A directory with such a name that is not a skill (it holds no `SKILL.md`, or it holds `linkdev.yaml`, like the workspace, which is called `linkdev/` by default) is never replaced or deleted: `init` and `update` stop with an error and install nothing, and `remove` leaves it in place.

**The project workspace.** The directory holding `linkdev.yaml`. By default it is `linkdev/` in the repository where the project was onboarded, next to directories such as `openspec/`. If you also start an AI tool in another repository of the same project, run `linkdev init --workspace <path-to-that-linkdev-directory>` there; it writes a one-line `.linkdev-workspace` link so the skills find the same manifest. The AI tool must be able to reach the workspace and every end's directory.

For a tool without skill support, see `skills/linkdev/references/without-skills.md`.

## Checking a change

```
linkdev check                 # every change under changes/ of the workspace and of spec.root in the manifest
linkdev check <change-dir>    # one change: the directory holding gates.md
linkdev check --full          # also search every file of every repository for LINKDEV-TEMP
linkdev check --listed        # search only listed and unpushed files for LINKDEV-TEMP
```

It reads the change's files and reports, with file and line:

- wording that a decision replaced but that still appears in the proposal, contract, design, specs, tasks or test cases, matched as whole words (`I-9` is not found in `I-91`); as notes, a decision that names only IDs as replaced wording, and replaced wording shorter than four characters;
- ledger IDs that are referenced but not defined;
- gates ticked while tasks under their tag are unticked and not covered by a waiver;
- temporary changes not yet removed, and `LINKDEV-TEMP` markers still present in the code of the repositories;
- fixed values in the ledger written in another language or misspelled;
- issues marked closed that name no report, and issues fixed and re-verified by the same one ("Fixed by" equals the `by` of the report that closed them); issues marked `withdrawn` that name no report or decision; as a note, a defect QA raised that only a code review closed;
- report headers with an unknown `stage` or `verdict`, and, as a note, reports that say `independent: false`;
- as notes, a report whose header has no verdict yet or that holds a round section later than its header (that round was not finished), and an amendment dated after the latest round of a code review, QA or acceptance report whose gate is still ticked;
- findings with a temporary ID `NEW-n` that a stage run in parallel left in its report and that are not yet merged into the ledger;
- JSON blocks and files that do not parse;
- open questions, issues awaiting re-verification, and ledger rows long enough to hold detail that belongs in a report, as notes.

The exit code is 1 when it finds problems. It changes nothing.

**Where it looks for `LINKDEV-TEMP`.** In each repository of `linkdev.local.yaml` it reads the files that differ from `HEAD`, the untracked files that are not ignored, the files touched by commits the upstream branch does not have yet, and the files listed in the ledger's temporary-change rows. On a branch without an upstream it takes the commits that no remote-tracking branch reaches; in a repository without any remote-tracking branch it does not read the history and says so, pointing to `--full`. The repositories are read at the same time and once per run. A file that cannot be read, such as a lock file held by a running server, is skipped.

| Mode | Files read | Finds |
|---|---|---|
| `--listed` | files listed in the ledger, files in commits not yet pushed | listed changes not removed; unlisted markers in unpushed commits |
| default | the above, files that differ from `HEAD`, untracked files | also unlisted markers in uncommitted work |
| `--full` | every tracked and untracked file | also a marker that was committed and pushed without a ledger entry |

The default costs one `git status` per repository. That is quick on a local disk and slow where the working tree sits on a network or shared file system (about a minute for a repository of 28,000 files over sshfs); `--listed` reads only `.git` and the listed files and takes a few seconds there, and says in its output what it did not search. `--full` reads whole repositories. Run the check with `--full` before code review or acceptance and before archive.

## Recording the state a round ran against

Where work is not committed as it goes, a commit does not say what a review or QA round saw.

```
linkdev state <change-dir> --save qa-2     # record each repository's commit and the hash of every uncommitted file
linkdev state <change-dir> --since qa-2    # list the files whose content changed since
linkdev state <change-dir>                 # list the saved records
```

A record is written to `evidence/state-<label>.txt` in the change directory; no repository is touched. `--since` lists the files whose content differs from the record, the files commits brought in since, and how many recorded files are unchanged and how many of those are not committed yet. It names files, not lines. Files listed under `integration.state_ignore` in the manifest (runtime data, logs, local settings) are left out.

A code review, QA or acceptance round saves the state when it starts; the review of a fix reads the files it lists; after the commits it is compared once more, to confirm that what was committed is what was tested. Save and compare in the same environment.

## Onboarding a project

1. In the repository where you start the AI tool, run `linkdev init`.
2. Start the AI tool there and have it run `linkdev-onboard`. It explores every end and the shared contract source, creates `linkdev/` with `linkdev.yaml` and `linkdev.local.yaml`, runs the manifest's commands once, and gives a solution for every gap. The AI tool must be able to reach every end's directory.
3. Review and confirm the manifest. Answer the gaps that need your decision one by one; for a capability this machine lacks, decide once what to do instead.

## Several people, several projects

| What | Where | Shared by |
|---|---|---|
| The workflow (this repository) | Installed as the `linkdev` command | All projects, everyone |
| The workspace: `linkdev.yaml`, cross-end change documents | `linkdev/` in the repository where the project was onboarded | Everyone on that project |
| `linkdev.local.yaml` | In the workspace, ignored by git | One copy per user, not shared |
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
  linkdev-accept/          acceptance on the light path
  linkdev-archive/         archive
bin/linkdev.js             the linkdev command: init, update, status, remove, check, state
test/run.js                tests for the command and for the consistency of the skills
package.json               package definition; holds the version number
```

## The project's own review, test-case and QA definitions

When a project already has its own review criteria, test-case generation rules or test automation, the skills need no change: register the file locations under `roles` and `qa` in the manifest, and the workflow applies them on top of the generic practice. Three things hold regardless: gates and output locations do not change, findings go into the ledger, and the same content is not kept in two formats.

## Spec engine

`spec.engine` in the manifest is one of:

- `openspec`: base documents (proposal, design, specs, tasks) and archiving are handled by OpenSpec; the other files of this workflow go into the same change directory.
- `plain`: no tool dependency; files are managed by the directory convention.

## Changing the workflow

Edit the files in this repository, run `npm test`, and raise `version` in `package.json`. Keep `README.md` (Chinese) and `README.en.md` saying the same thing. Users update their clone (or reinstall the command) and run `linkdev update` in each directory where the skills are installed. Do not edit the installed copies: `linkdev update` overwrites them.
