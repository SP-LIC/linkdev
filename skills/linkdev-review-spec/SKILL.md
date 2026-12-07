---
name: linkdev-review-spec
description: Independently review the proposal documents of a cross-end change (proposal, contract, design, specs, tasks, testcases) - check completeness, determinism, consistency and feasibility, verify that every end understands the contract the same way and complies with its own rules, and produce review-spec.md. Use after the proposal and test cases are written and before human confirmation.
---

# Proposal review (gate G4)

Judge whether this set of documents is sufficient to guide every end's implementation. Review only; do not modify the documents under review.

Read `../linkdev/references/principles.md` first and load the manifest. Report template: `../linkdev/templates/review-report.md`, header `stage: review-spec`.

## Preconditions

G2 and G3 are ticked. Confirm this session did not write the proposal; if it did, suggest a fresh session, and if the user insists, continue and set `independent: false`.

## Input

Every document in the change directory; the rule files listed under `rules` for every end; the existing code of each end and the contract source when the current state must be checked.

## Dimensions

| Dimension | What to check |
|---|---|
| Scope and goals | Whether background and goals are clear; whether what is out of scope is stated |
| Completeness | Missing message definitions, states and sequencing, error handling, migration or compatibility notes |
| Determinism | Vague wording with no decision rule |
| Consistency | Contradictions between terms, between tables and prose, between files |
| Feasibility | Whether it can be built within each end's existing structure; missed engineering details such as lifecycle, async behavior, resource release |
| Risk and verification | Whether the verification approach is executable; mark what has no means of verification as a risk |

## Cross-end contract checks

Check each item. This is the main difference from a single-end review.

1. Every message and field in `contract.md` is used the same way in the design of every end it concerns: meaning, unit, nullability, default.
2. Every error code has a trigger condition on the producing side and a handling on the receiving side.
3. On sequencing, all ends assume the same order of responses and pushes.
4. Every piece of data names its authoritative end; no end trusts input it should not trust.
5. The handling of repeated requests, timeouts and reconnects lines up across the ends' designs.
6. Config fields: who fills them, who reads them, and all ends interpret them the same way.
7. The design contains no cross-end agreement that is absent from `contract.md`.
8. Every open question marked blocking has an answer.

## Traceability checks

- Every requirement has at least one scenario and at least one test case.
- Every design item has a task; tasks are ordered contract → each end → integration, with ends in the manifest's `order`.
- Every step a person must do is marked `[manual]`.

## Rule compliance

For each end, compare the design against every mandatory item in that end's rule files and record, in the rule compliance table of the report, whether it complies, conflicts, or does not apply, naming the rule. A conflict with a rule for which the documents give no exemption is a blocking issue.

## Steps

1. Read all input.
2. Work through the four parts above, recording issues with severity and an anchor each.
3. Behavior, interfaces or states the documents do not state are not filled in on the author's behalf and passed; list them as open questions.
4. Derive the verdict and write `review-spec.md`. If `roles.publish` is registered, also publish it.
5. With no blocking issues, tick G4 and tell the user the next step is human confirmation of the proposal (G5). With blocking issues, return the report to the proposal author; re-verify after the fixes.

## Human confirmation of the proposal (G5)

After G4 passes, summarize for the user: the contract delta, the scope of change in each end, remaining high-severity issues, manual tasks. When the user explicitly agrees, write the confirmer and the date on the G5 line of `gates.md`. Do not tick it without explicit agreement.
