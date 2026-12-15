# Change directory

Each cross-end feature has one change directory at `changes/<change-name>/` under the manifest's `spec.root`. Use a short kebab-case change name.

## Contents

| File | Content | Produced by |
|---|---|---|
| `gates.md` | The "Now" block and the gate checklist; the single record of progress | Created at proposal, updated by every session |
| `ledger.md` | Questions, decisions, waivers and deferrals, issues, temporary changes | Created with `gates.md`, written by every stage |
| `intake.md` | Requirement intake review report | Intake |
| `proposal.md` | Why, what, what is out of scope, requirement source | Proposal |
| `contract.md` | Cross-end contract: protocol, error codes, sequencing, config structure | Proposal |
| `design.md` | Design per end, one section each, and the existing behavior it relies on | Proposal |
| `specs/` | Behavior specs; each requirement has WHEN/THEN scenarios | Proposal |
| `tasks.md` | Task list, sections tagged with the gate they belong to | Proposal; ticked during implementation |
| `testcases.md` | Test cases; an index plus `testcases/<module>.md` when large | Test cases |
| `review-spec.md` | Proposal review report, one section per round | Proposal review |
| `integration.md` | Integration record | Implementation |
| `review-code.md` | Code review report, one section per round | Code review |
| `qa-report.md` | QA report, one section per round | QA |
| `evidence/` | Screenshots, logs and command output cited by reports, and the records `linkdev state` saves. Save a screenshot only where words cannot carry what it shows. Screenshots and other binary files are never committed and are deleted at archive, so the report says in words what each one showed | Integration, QA |

This is the full path. The light path uses fewer files: `gates.md`, `ledger.md`, one `proposal.md` that holds the contract and the acceptance checklist, `tasks.md`, `acceptance.md` and `evidence/`; see `light-path.md`.

Templates are in this skill's `templates/` directory. `intake.md`, `review-spec.md` and `review-code.md` share `review-report.md`; the others have a template of the same name.

## What goes where

- Progress: `gates.md` and `tasks.md`.
- Anything to answer, decide, waive, fix or remove: a short row in `ledger.md`. See "The ledger" in `principles.md`.
- Reports say what was checked, the verdict, which ledger IDs they raised, and under each ID the detail its ledger row leaves out: evidence, reasoning, steps to reproduce.
- `gates.md` has no notes section.

Each kind of content is written in full in one document. The others cite the section or the name and do not copy the values, because a copy has to be found and changed at every amendment:

| Content | Written in full in |
|---|---|
| Messages, fields, error codes, sequencing, config fields and rows | `contract.md` |
| Observable behavior | `specs/` |
| How each end implements it | `design.md` |
| Steps of work | `tasks.md` |
| Steps and expected results of checks | `testcases.md` |

In these documents cite existing code by file and function or other name, not by line number: lines move with every edit. The anchor of an issue may name a line.

## Gates and task sections

Sections of `tasks.md` carry a gate tag in their heading. A gate's condition is "every task under headings with this tag is ticked or covered by a waiver":

| Tag | Sections |
|---|---|
| `[G6]` | Contract rollout |
| `[G7]` | One section per end: implementation tasks and that end's verification tasks |
| `[G8]` | Integration, including error-path and reconnect tasks |
| `[G11]` | Delivery |

On the light path, contract rollout, the ends and integration are all tagged `[G8]`.

A ticked implementation task means the code is written and builds. Whether it works is shown by the verification task that names it, ticked only with evidence written under it.

## Spec engine

- `spec.engine` is `openspec`: create the change and the base documents (proposal, design, specs, tasks) with OpenSpec's own skills or commands and follow its project configuration. Put the other files of this workflow into the same change directory.
- `plain`: create the directory and files as listed above. On archive, move the directory to `archive/<date>-<change-name>/` under `spec.root` and merge `specs/` into `specs/` under `spec.root`.

## Report header

Review and QA reports begin with a header so that any tool can read the latest verdict:

```
---
stage: intake | review-spec | review-code | qa | accept
verdict: pass | conditional | fail
round: 1
independent: true | false
by: <who ran it: tool or model name with what it did, such as "review sub-agent of <session>", or a person>
date: <YYYY-MM-DD>
blocking: <number of open blocking issues>
waived: <ledger IDs the verdict relies on, or none>
---
```

Two contexts never go by the same words in `by`: `linkdev check` compares it with "Fixed by" in the ledger. The header describes the latest finished round and is updated when a round ends. Earlier rounds stay below as their own sections.

## IDs

Ledger IDs are `Q-n`, `D-n`, `W-n`, `I-n`, `T-n`. Test cases are `TC-<module>-<n>`. IDs are unique within a change and never reused. `NEW-n` is a temporary ID for a finding that a stage run in parallel left in its own output; the entry session replaces it when it moves the finding into the ledger.

## Consistency check

Run `linkdev check <change-directory>` after any amendment, before a review or acceptance starts, and before archive. It reports:

- wording that a decision replaced but that still appears in other files, matched as whole words; a decision that names only IDs as replaced wording, and replaced wording too short to be safe, as notes;
- ledger IDs that are referenced but not defined;
- gates ticked while tasks under their tag are unticked and not waived;
- temporary changes not yet removed, and `LINKDEV-TEMP` markers still present in the repositories;
- JSON blocks that do not parse;
- fixed values in the ledger written in another language or misspelled;
- issues marked closed that name no report under "Closed by", issues fixed or closed that name nobody under "Fixed by", and issues whose "Fixed by" equals the `by` of the report that closed them; an issue withdrawn that names no report or decision; a defect QA raised that only a code review closed, as a note;
- reports whose header says `independent: false`, and report headers with an unknown `stage` or `verdict`;
- a report whose header has no verdict yet or that holds a round section later than its header's round, and an amendment dated after the latest round of a code review, QA or acceptance report whose gate is ticked, as notes;
- findings with a temporary ID `NEW-n` not yet merged into the ledger;
- ledger rows long enough to hold detail that belongs in a report, as a note;
- open questions.

The marker search reads only files that are changed, untracked, in commits not yet pushed, or listed in the ledger. Before a code review or acceptance starts and before archive, run `linkdev check --full <change-directory>`: it searches every file of every repository, so it also finds a marker that was committed and pushed without a ledger entry. It takes longer on a large repository. Where even the default is slow because the working tree is on a shared or network file system, `linkdev check --listed` skips changed and untracked files for a quick check between gates; it does not replace the `--full` run.

`linkdev state <change-directory>` records what the repositories hold uncommitted and compares with a record; see "The state a round ran against" in `procedures.md`.

The command needs Node.js and the `linkdev` command where it runs. If the AI's environment does not have them, hand the command to the owner and work from the output they return; when that is the normal situation on this machine, record it once under `unavailable` in `linkdev.local.yaml`. Do not skip the check, and do not replace it with reading the files by eye.

## Finding the current stage

Read the "Now" block of `gates.md`, then the checklist: the first unticked gate is the current stage. Read the open questions at the top of `ledger.md`. Read the header of the latest report to confirm the previous gate's verdict. A session that takes up a change in progress first follows "Taking up a change again" in `procedures.md`.

## Changes started under an earlier version

A change without `ledger.md` was started before the ledger existed. Create `ledger.md` when the next entry is needed and record new items there; do not migrate old notes wholesale. Continue to honor decisions and waivers written in its `gates.md`.
