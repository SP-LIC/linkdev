---
name: linkdev-review-spec
description: Independently review the proposal documents of a cross-end change (proposal, contract, design, specs, tasks, testcases) - check completeness, determinism, consistency and feasibility, verify claims about existing code against the code, verify that every end understands the contract the same way and complies with its own rules, and produce review-spec.md. Use after the proposal and test cases are written and before the owner's confirmation; also for re-verification after fixes and for the targeted review of a contract amendment.
---

# Proposal review (gate G4)

Judge whether this set of documents is sufficient to guide every end's implementation. Review only: never edit the documents under review, even to fix something obvious.

Read `../linkdev/references/principles.md` first and load the manifest. Report template: `../linkdev/templates/review-report.md`, header `stage: review-spec`. Findings go into `ledger.md`; the report lists their IDs. When the entry session said this stage runs in parallel with another, findings go into the report instead; see "Sessions" in `principles.md`.

## Kinds of round

| Kind | When | Scope |
|---|---|---|
| Full | First review, before G5 | Everything below |
| Re-verification | After the author fixed issues | The issues marked fixed, and every document the fixes touched |
| Amendment `D-n` | What was confirmed changed after G5 | The amended parts and everything that consumes them: specs, design sections, tasks, cases; and that the tasks and gates it sets back are unticked, as "Changing what was confirmed" in `../linkdev/references/procedures.md` says |

Every kind needs a fresh context; see "Sessions" in `principles.md`. Set `independent` and `by` in the header accordingly.

## Input

Every document in the change directory, including the ledger; the rule files listed under `rules` for every end; the existing code of each end and the contract source.

## Dimensions

| Dimension | What to check |
|---|---|
| Scope and goals | Whether background and goals are clear; whether what is out of scope is stated |
| Completeness | Missing message definitions, states and sequencing, error handling, migration or compatibility notes |
| Determinism | Vague wording with no decision rule |
| Consistency | Contradictions between terms, between tables and prose, between files |
| Feasibility | Whether it can be built within each end's existing structure; missed engineering details such as lifecycle, async behavior, resource release |
| Risk and verification | Whether the verification approach is executable; mark what has no means of verification as a risk |

## Claims about existing behavior

Open the "Existing behavior relied on" table in `design.md` and check every row against the code named. For a row backed by a run, check that the record says what was run and what was observed, and that the statement follows from it. Fill in the corresponding table of the report.

- The code says otherwise: blocking issue.
- A statement in the documents about existing behavior that has no evidence, in the table or anywhere in the prose: blocking issue.
- Something left "to be confirmed during integration" that reading the code can settle: settle it now and report the result; leaving it was a blocking issue.

## Config fields

For every row of the config table in `contract.md`: there is a real sample value given by the owner, not composed by the author; there is a precedent with a code location; and the existing loading path, read in the code, handles the sample value as it stands. Any of these missing or false is a blocking issue. So is a new row with no source table named, and an identifier not checked against the latest version of the source.

## Cross-end contract checks

1. Every message and field in `contract.md` is used the same way in the design of every end it concerns: meaning, unit, nullability, default.
2. Every error code has a trigger condition on the producing side and a handling on the receiving side.
3. On sequencing, all ends assume the same order of responses and pushes.
4. Every piece of data names its authoritative end; no end trusts input it should not trust.
5. The handling of repeated requests, timeouts and reconnects lines up across the ends' designs.
6. Config fields: who fills them, who reads them, and all ends interpret them the same way.
7. The design contains no cross-end agreement that is absent from `contract.md`.
8. No question that blocks the contract is still open in the ledger.

## Traceability checks

- Every requirement has at least one scenario and at least one test case.
- Every design item has a task; `tasks.md` keeps the gate tags; the integration section has tasks for error paths and reconnect; each end has verification tasks that name what they verify.
- Every step a person must do is marked `[manual]`.
- The test case plan names an environment for every case, and anything that cannot run in the main environment is covered by a waiver or deferral, or is an open question.
- `linkdev check` on the change directory reports nothing.

## Rule compliance

For each end, compare the design against every mandatory item in that end's rule files and record, in the rule compliance table of the report, whether it complies, conflicts, or does not apply, naming the rule. A conflict with a rule for which the documents give no exemption is a blocking issue.

## Steps

1. Read the input for the kind of round.
2. Search the ledger before raising anything; cite what is already there.
3. Work through the parts above, recording each issue in the ledger with severity and anchor.
4. Behavior, interfaces or states the documents do not state are not filled in on the author's behalf and passed; record them as questions.
5. In a re-verification or amendment round, close in the ledger each issue the fix resolved, naming this report and round; reopen what it did not. An issue the author disputes is kept, or marked `withdrawn` with this report and round under "Closed by".
6. Derive the verdict, add the round to `review-spec.md`, and update its header. If `roles.publish` is registered, also publish it.
7. With no open blocking issue, tick G4. Update the "Now" block of `gates.md` and stop. Do not fix anything and do not start another stage: fixes are the author's, and the next stage is started by the entry session.

## The owner's confirmation (G5)

G5 is handled by the entry session, not here: it summarizes for the owner the contract, the scope of change in each end, remaining high-severity issues, what is listed as "undecided, not implemented", manual tasks, and the waivers and deferrals already decided. When the owner explicitly agrees, it writes the confirmer and the date on the G5 line. Never tick it without explicit agreement.
