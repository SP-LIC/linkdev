# Ledger - <change-name>

The single record of questions, decisions, waivers, issues and temporary changes for this change. Record each thing once, here; other documents refer to it by ID. Search before adding. Keep a row to one or two sentences, the conclusion and its anchor: the detail is in the report that raised it.

## Waiting for the owner

Open questions only. When answered, move the row to "Answered questions" and record the answer as a decision.

| ID | Question | Raised at | Blocks |
|---|---|---|---|
| Q-1 | | <stage, date> | <gate or task it blocks, or nothing> |

## Decisions

Type: answer (to a question), amendment (changes what the owner confirmed at G5: the contract, the behavior, the design), deviation (departure from the plan that the owner accepted).

| ID | Type | Decision | Decided by, date | Replaces wording | Affects |
|---|---|---|---|---|---|
| D-1 | | | | <exact old phrases, separated by `;`, or none; never an ID> | <files or sections to update> |

## Waivers and deferrals

Kind: waiver (skipped for this change) or deferral (postponed; name who does it and when).

| ID | Kind | What is not done | Covers | Reason | Decided by, date | Follow-up |
|---|---|---|---|---|---|---|
| W-1 | | | <gates, tasks, case IDs or an environment> | | | <for a deferral: who, when; for a waiver: none> |

## Issues

Findings of reviews and QA, and defects. Status: open, fixed (awaiting re-verification), closed, accepted (by the owner, as it is; not for a blocking issue, which is fixed or withdrawn), withdrawn (judged to be no problem by a re-verification round or the owner, never by the fixer; "Closed by" names the round or the decision). "Fixed by" is filled by whoever made the fix, worded as that context would name itself in the `by` field of a report header, with the end when it is an implementing context; "Closed by" names the report file and round that re-verified it.

| ID | Severity | Raised at | Description | Anchor | Owner | Status | Closed by | Fixed by |
|---|---|---|---|---|---|---|---|---|
| I-1 | blocking / high / medium / low | <stage, round> | | <file and line, section, or case ID> | <which end, the contract, the cases> | | <report file and round that re-verified it> | <who made the fix> |

## Temporary changes

Code changed only to make verification possible. Every such line carries a `LINKDEV-TEMP` comment.

| ID | Files | What and why | Removed |
|---|---|---|---|
| T-1 | <{end}/path, ...> | | no / yes, <date> |

## Answered questions

| ID | Question | Answer |
|---|---|---|
| | | see D-n |
