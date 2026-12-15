---
name: linkdev-review-code
description: Independently review the code of a cross-end change - check each end against its own rules, verify that all ends implement the same contract consistently (fields, error codes, sequencing, authority, reconnect), check that every spec item is implemented and no temporary change remains, and produce review-code.md. Use after implementation and integration are complete and before QA; also for re-verification after fixes and for reviewing the diff of a defect fix.
---

# Code review (gate G9)

Review only: never modify code, even to fix something obvious.

Read `../linkdev/references/principles.md` first and load the manifest. Report template: `../linkdev/templates/review-report.md`, header `stage: review-code`. Findings go into `ledger.md`; the report lists their IDs. When the entry session said this stage runs in parallel with another, findings go into the report instead; see "Sessions" in `principles.md`.

## Kinds of round

| Kind | When | Scope |
|---|---|---|
| Full | First review, after G8 | Everything below |
| Re-verification | After the implementer fixed review issues | The issues marked fixed, and the diff of the fixes |
| Review of a fix | After a QA defect was fixed, or after an amendment changed code that was already reviewed | The diff of the fix, and whether it follows the contract and the end's rules. Set the regression scope as "Fixing and re-verifying" in `../linkdev/references/procedures.md` says: the row the fix falls in, and the cases it touches, including the P0 cases that pass through the changed code |

Every kind needs a fresh context; see "Sessions" in `principles.md`.

## Input

- `contract.md`, `specs/`, `design.md`, `tasks.md`, `integration.md` and `ledger.md` in the change directory. The contract as amended by the decisions in the ledger is the reference.
- The code diff of every end and of the contract source, obtained through each one's `vcs`. If a diff cannot be obtained, read the files named in `tasks.md` one by one and say so under scope in the report.
- The rule files listed under `rules` for every end.

Do not read the implementation conversation.

## Layer 1: each end

For each end:

1. **Rules**: compare the change against every mandatory item in the end's rule files and fill in the rule compliance table, naming each rule. A violated mandatory rule is a blocking issue.
2. **Correctness**: whether the implementation matches every scenario in `specs/`; whether boundaries, null values and error paths are handled.
3. **Lifecycle and resources**: creation and release are paired; subscriptions are cancelled; async and concurrent code is safe.
4. **Scope**: no files outside the tasks were changed; no generated output or read-only path was edited by hand.
5. **Tests**: the tests the end's rules require are present.
6. **Temporary changes**: every `T-n` in the ledger is marked removed, and no `LINKDEV-TEMP` marker remains in the diff. One that remains is a blocking issue.

## Layer 2: consistency across ends

Check each item against the code of all ends. This is the most important part of the review.

| Check | What to look at |
|---|---|
| Fields | All ends treat each field's meaning, unit, nullability and default the same way |
| Error codes | Every error code the producing side can actually return is handled by the receiving side, not swallowed by a catch-all |
| Sequencing | All ends assume the same order of responses and pushes; the receiver does not rely on an order that is not guaranteed |
| Authority | The authoritative end validates; no end directly trusts data from another end that it should validate itself |
| Idempotency and reconnect | A repeated request does not take effect twice; after a reconnect all ends agree on state, and the reconnect path is safe to run repeatedly |
| Config | All ends interpret the same config field the same way; the code handles the owner's real sample value from the contract; boundary values and empty data are handled |
| Generated version | Every end's generated output matches the contract source |
| Compatibility | An older build of an end behaves as `contract.md` says |
| Agreements outside the contract | The code contains no message, field or implicit agreement that `contract.md` does not record |

Any inconsistency between ends is a blocking issue; point to the code location in each end.

## Layer 3: completeness

- A ticked implementation task was really implemented; a ticked verification task has evidence under it. A verification task ticked without evidence is an issue.
- Unticked tasks under `[G6]`, `[G7]`, `[G8]` are each covered by a waiver or deferral in the ledger.
- Every requirement maps to at least one code location. A requirement with no implementation found is a blocking issue.
- What `integration.md` lists as not verified: say in the report what QA must cover.
- What the code depends on outside the repositories is listed under the delivery tasks.

## Steps

1. Read the input for the kind of round. Save the state as "The state a round ran against" in `../linkdev/references/procedures.md` says; in a re-verification or a review of a fix, compare with the state of the round before and read every file it lists.
2. Search the ledger before raising anything; cite what is already there, including waivers and `local:` entries. Do not raise again what the owner already decided.
3. Work through the layers. Give every issue an anchor (file path and line, contract section) and a severity. When unsure whether something is a problem, record it as a question, not as a blocking issue.
4. In a re-verification, close in the ledger each issue the fix resolved, naming this report and round; reopen what it did not. In a review of a fix, a defect QA raised stays `fixed` when the change resolves it: the report says so, and the regression round closes it. An issue the fixer disputes is kept, or marked `withdrawn` with this report and round under "Closed by".
5. Derive the verdict, add the round to `review-code.md`, and update its header. If `roles.publish` is registered, also publish it.
6. With no open blocking issue, tick G9 (a full round; or the review of an amendment's diff that had unticked it, adding `(after D-n)`). Update the "Now" block of `gates.md` and stop. Do not fix anything and do not start another stage.

## Do not

- Modify code or rewrite it for the implementer.
- Start QA, a fix, or any other stage.
- Comment on existing code unrelated to this change.
- Raise blocking issues out of personal style preference; a difference in style that the end's rules do not require is at most a suggestion.
