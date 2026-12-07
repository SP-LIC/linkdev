---
name: linkdev-review-code
description: Independently review the code of a cross-end change - check each end against its own rules, verify that all ends implement the same contract consistently (fields, error codes, sequencing, authority, reconnect), check that every spec item is implemented, and produce review-code.md. Use after implementation and integration are complete and before QA.
---

# Code review (gate G9)

Review only; do not modify code.

Read `../linkdev/references/principles.md` first and load the manifest. Report template: `../linkdev/templates/review-report.md`, header `stage: review-code`.

## Preconditions

G8 is ticked. Confirm this session did not take part in the implementation; if it did, suggest a fresh session, and if the user insists, continue and set `independent: false`.

## Input

- `contract.md`, `specs/`, `design.md`, `tasks.md` and `integration.md` in the change directory.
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

## Layer 2: consistency across ends

Check each item against the code of all ends. This is the most important part of the review.

| Check | What to look at |
|---|---|
| Fields | All ends treat each field's meaning, unit, nullability and default the same way |
| Error codes | Every error code the producing side can actually return is handled by the receiving side, not swallowed by a catch-all |
| Sequencing | All ends assume the same order of responses and pushes; the receiver does not rely on an order that is not guaranteed |
| Authority | The authoritative end validates; no end directly trusts data from another end that it should validate itself |
| Idempotency and reconnect | A repeated request does not take effect twice; after a reconnect all ends agree on state, and the reconnect path is safe to run repeatedly |
| Config | All ends interpret the same config field the same way; boundary values and empty data are handled |
| Generated version | Every end's generated output matches the contract source |
| Compatibility | An older build of an end behaves as `contract.md` says |
| Agreements outside the contract | The code contains no message, field or implicit agreement that `contract.md` does not record |

Any inconsistency between ends is a blocking issue; point to the code location in each end.

## Layer 3: completeness

- Whether every task in `tasks.md` is ticked, and whether the ticked ones were really done.
- Every requirement maps to at least one code location. A requirement with no implementation found is a blocking issue.
- Whether what `integration.md` lists as not verified needs to be covered in QA; say so in the report.

## Steps

1. Read the input and work through the three layers.
2. Give every issue an anchor (file path and line, contract section) and a severity. When unsure whether something is a problem, list it as an open question with the question written out, rather than calling it blocking.
3. Derive the verdict and write `review-code.md`. If `roles.publish` is registered, also publish it.
4. With no blocking issues, tick G9. With blocking issues, return the report to the implementer; after the fixes, re-verify only the previous round's issues and what the fixes changed.

## Do not

- Modify code or rewrite it for the implementer.
- Comment on existing code unrelated to this change.
- Raise blocking issues out of personal style preference; a difference in style that the end's rules do not require is at most a suggestion.
