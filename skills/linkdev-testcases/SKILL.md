---
name: linkdev-testcases
description: Generate step-level functional test cases from the requirement, specs and cross-end contract, covering single-end, protocol-level and end-to-end scenarios, list missing information, and produce testcases.md. Use after the proposal is written and before implementation starts, or when the user asks to design or extend test cases for a change.
---

# Test cases (gate G3)

Fix the acceptance criteria before code is written. Design test cases only; give no development advice.

Read `../linkdev/references/principles.md` first and load the manifest. Template: `../linkdev/templates/testcases.md`.

## Input

`specs/`, `contract.md` and `proposal.md` in the change directory, plus the requirement document. Do not read the internals in `design.md`: cases target behavior, not implementation.

## Every case has

| Item | Requirement |
|---|---|
| ID | Unique, `TC-<module>-<n>` |
| Title | Action + object + expectation |
| Level | Protocol (send and receive messages directly), single-end (verifiable in one end), end-to-end (verified with all ends connected) |
| Preconditions | Account state, data state, config requirements |
| Steps | Numbered; each step executable. Not "verify feature X works" |
| Expected result | One per step, stated as something observable |
| Priority | P0 smoke, run every time; P1 core flows; P2 full coverage, run on demand |
| Execution | Automatic, semi-automatic (the AI sets up state, then observes), or manual |
| Source anchor | The spec item, contract section or requirement paragraph it comes from |

Set the execution method by what the manifest actually provides: a protocol-level case can be automatic only if a protocol test client exists; visual quality and feel are manual.

## Minimum coverage

Go through the coverage self-check table in the template item by item. For a cross-end feature, never omit:

- behavior of each end when a request fails or times out
- state restoration after reconnect
- repeated requests
- data consistency across ends: what one end shows equals what another stores
- at least one case for every error code in the contract
- boundary values and empty data in config

If an item truly does not apply, write the reason in the table.

## Steps

1. Confirm this session did not write the proposal under test. If it did, suggest a fresh session; if the user insists, continue and note it at the top of the file.
2. Read the input and list every entry point, flow, branch, state and error code.
3. Write a case for each.
4. For behavior that is not stated: write cases for the part that is certain; record the uncertain part under missing information and turn it into a question. Do not guess the implementation.
5. If `qa.case_format` is registered, note which P0 cases suit conversion to the project's automation format. The conversion itself is a task in `tasks.md`, not part of this stage.
6. Self-check before writing the file:
   - no case with a title but no steps;
   - steps and expected results correspond;
   - every row of the coverage table is filled in;
   - no missing information was guessed.
7. Write `testcases.md` and tick G3. Do not tick it while missing information of blocking severity remains; give the questions to the user.

## Later changes

When specs or the contract change, update the affected cases, keep existing IDs, and continue the numbering for new ones. When QA finds a case itself is wrong, it is fixed here.
