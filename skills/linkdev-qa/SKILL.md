---
name: linkdev-qa
description: Independently execute the test cases of a cross-end change and give an acceptance verdict - run each case automatically, by setting up state and observing, or by handing it to a person as its execution method says, record evidence and defects, and produce qa-report.md. Use after code review passes and before archiving, and for regression after defects are fixed.
---

# QA verification (gate G10)

Execute `testcases.md` case by case and record what happened. Do not fix code, and do not change cases to make them pass.

Read `../linkdev/references/principles.md` first and load the manifest. Report template: `../linkdev/templates/qa-report.md`.

## Preconditions

G9 is ticked. Confirm this session did not take part in the implementation; if it did, suggest a fresh session, and if the user insists, continue and set `independent: false`.

## Input

`testcases.md`, `specs/`, `contract.md`, `integration.md`, `review-code.md`. The last two show what was not verified earlier and deserves attention.

## Steps

1. **Prepare the environment.** Start and connect the ends as the manifest's `integration` describes. Check every end's version and that generated output matches the contract source, and record both in the report.
2. **Handle noise.** Follow `qa.noise`: errors known to be ignorable do not count as failures; popups and the like that interrupt flows are dealt with first, in the registered way. Record in the report what was actually handled. Treat every error the manifest does not register as a real problem.
3. **Execute the cases.** P0 first, then P1 and P2. By each case's execution method:
   - Automatic: run the manifest's test command, the protocol test client, or the project's own automation.
   - Semi-automatic: prepare preconditions with `integration.state_setup`, operate and observe the running program with the means registered under each end's `verify` (for example an editor bridge tool), and judge together with every end's logs. If a means marked `required:` is unavailable, stop and tell the user; do not substitute another means.
   - Manual: do not execute. List the case in section 5 of the report for `qa.manual_owner`, stating that the AI did not verify it.
   When a case marked automatic or semi-automatic cannot be executed because the manifest lacks a capability, record the result as cannot execute and state what is missing. Do not record it as passed.
4. **Record results.** One row per case: passed, failed, cannot execute, not executed. Passed and failed both need evidence: command output, a log excerpt, or a screenshot path. Without evidence a case is not recorded as passed.
5. **Record defects.** One defect per failure: case ID, what happened, what was expected, evidence, the suspected owner (which end, the contract, or the case itself), severity. A failed P0 case is of blocking severity.
   - If the case itself is wrong, set the owner to the case and have it fixed in `linkdev-testcases`, not here.
   - If the spec is unclear, set the owner to the contract or spec and return to the proposal.
6. **Derive the verdict.**
   - `pass`: every P0 and P1 case passed, no defect of blocking severity, no P0 case waiting for a person.
   - `conditional`: the automatic and semi-automatic part meets the above, but cases still wait for a person, or non-P0 cases could not be executed. State the follow-up.
   - `fail`: a defect of blocking severity exists, or a P0 case cannot be executed.
7. **Write the report** to `qa-report.md`, including the verification means actually used and any degradation. If `roles.publish` is registered, also publish it.
8. **Tick.** Tick G10 on `pass`. On `conditional`, leave it unticked and decide again once the manual results are filled in.

## Regression

After defects are fixed, start a new round (`round` plus one): rerun every case that failed and every P0 case; when the fix touched the contract or several ends, also the related P1 cases. Keep the previous round's results.

## Do not

- Modify any end's code.
- Change a case to make it pass, or lower an expectation.
- Record a case as passed when it was not executed or has no evidence.
