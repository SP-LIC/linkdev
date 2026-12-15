---
name: linkdev-testcases
description: Generate step-level functional test cases from the requirement, specs and cross-end contract, covering single-end, protocol-level and end-to-end scenarios, plan which environment and accounts each case needs, and produce testcases.md. Use after the proposal is written and before implementation starts, or when the user asks to design or update test cases for a change, including the targeted update after a contract amendment.
---

# Test cases (gate G3)

Full path only. On the light path the acceptance checklist in `proposal.md` takes the place of this stage.

Fix the acceptance criteria before code is written. Design test cases only; give no development advice.

Read `../linkdev/references/principles.md` first and load the manifest. Template: `../linkdev/templates/testcases.md`.

## Input

`specs/`, `contract.md`, `proposal.md` and `ledger.md` in the change directory, plus the requirement document. Do not read the internals in `design.md`: cases target behavior, not implementation.

## One format, small files

- Keep cases in one format only: the table in the template. Do not also keep them as JSON or any second copy. If the project's own definition or automation needs another format, it is generated from these tables when something consumes it (a delivery task), not maintained alongside.
- When the change covers more than one module, put each module's cases in `testcases/<module>.md` from the start and keep `testcases.md` as the index with the plan, coverage table and missing information. A file should stay small enough to read whole when a case in it changes.
- An update touches only the affected cases. Do not rewrite or re-read the whole set to change a few.

## Every case has

| Item | Requirement |
|---|---|
| ID | Unique, `TC-<module>-<n>` |
| Title | Action + object + expectation |
| Level | Protocol (send and receive messages directly), single-end (verifiable in one end), end-to-end (verified with all ends connected) |
| Environment | One of `integration.environments` in the manifest: where this case can be run |
| Preconditions | Account state, data state, config requirements; say if the case consumes one-time state |
| Steps | Numbered; each step executable. Not "verify feature X works" |
| Expected result | One per step, stated as something observable |
| Priority | P0 smoke, run every time; P1 core flows; P2 full coverage, run on demand |
| Execution | Automatic, semi-automatic (the AI sets up state, then observes), or manual |
| Source anchor | The spec item, contract section or requirement paragraph it comes from |

Set environment and execution by what the manifest actually provides: a protocol-level case can be automatic only if a protocol test client exists; a case that needs a disconnect belongs to an environment where `fault_injection` can cause one; a case that waits on a timer or a day change says how `time_control` shortens it; visual quality and feel are manual.

Keep P0 cheap, because it is run again after fixes: order the P0 cases so that one account walks through them in one go, and write in the plan how long that walk takes. A case that needs its own fresh account or a long setup is P1, unless the main flow cannot be shown without it.

## Minimum coverage

Go through the coverage self-check table in the template item by item. For a cross-end feature, never omit:

- behavior of each end when a request fails or times out
- state restoration after reconnect
- repeated requests
- data consistency across ends: what one end shows equals what another stores
- at least one case for every error code in the contract
- for every config field: the owner's real sample value, a boundary value, and empty
- every combination of old and new ends that will exist while the ends go live, as the compatibility section of the contract lists them

If an item truly does not apply, write the reason in the table.

## Steps

1. Confirm this context did not write the proposal under test; see "Sessions" in `principles.md`.
2. Read the input and list every entry point, flow, branch, state and error code.
3. Write a case for each.
4. For behavior that is not stated: write cases for the part that is certain; record the uncertain part as a question in the ledger and list it under missing information. Do not guess the implementation. When the entry session said this stage runs in parallel with another, leave `ledger.md` and `gates.md` alone and write the questions as the template says.
5. **Fill in the execution plan**: which cases run in which environment; how many fresh accounts or one-time states the P0 and P1 cases consume and how state is reset between runs; which cases need fault injection the project does not have. Whatever cannot be run in the main environment is raised now as one question to the owner: defer those cases to another environment, or waive them. The answer becomes a waiver or deferral that QA will cite. Do not leave this to be discovered at QA.
6. If `qa.case_format` is registered, note in the plan which P0 cases suit conversion to the project's automation format. The conversion is a delivery task in `tasks.md`.
7. Self-check before writing the file:
   - no case with a title but no steps;
   - steps and expected results correspond;
   - every row of the coverage table is filled in;
   - no missing information was guessed.
8. Write the files, tick G3, update the "Now" block of `gates.md`, and stop. Do not tick G3 while a question of blocking severity about the cases is open.

## Later changes

- After an amendment (`D-n`): update only the cases that state the replaced behavior, add cases for new behavior, keep existing IDs, continue the numbering. Note the decision ID in the affected cases' source anchor.
- When QA finds a case itself is wrong, it is fixed here, not in QA.
