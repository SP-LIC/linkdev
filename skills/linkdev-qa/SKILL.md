---
name: linkdev-qa
description: Independently execute the test cases of a cross-end change and give an acceptance verdict - plan accounts and environments first, run each case automatically, by setting up state and observing, or by handing it to a person, honor the waivers and deferrals the owner already decided, record evidence and defects, and produce qa-report.md. Use after code review passes and before archiving, and for regression after defects are fixed.
---

# QA verification (gate G10)

Full path. On the light path G10 is `linkdev-accept`.

Execute the test cases and record what happened. Do not fix code, do not change cases to make them pass, and do not start another stage.

Read `../linkdev/references/principles.md` first and load the manifest. Read "Keeping a round short" in `../linkdev/references/procedures.md`. Report template: `../linkdev/templates/qa-report.md`. Defects and questions go into `ledger.md`; the report lists their IDs. When the entry session said this stage runs in parallel with another, findings go into the report instead; see "Sessions" in `principles.md`.

## Preconditions

G9 is ticked, and this context meets the conditions for a fresh context in "Sessions" of `principles.md`.

## Input

`testcases.md` (and `testcases/` when split), `specs/`, `contract.md`, `integration.md`, `review-code.md`, and `ledger.md`: the decisions that amended the contract, and the waivers and deferrals that apply.

## Before executing

1. **Scope of this round.** From the execution plan in `testcases.md` and the ledger, list which cases run here, which are covered by a waiver, a deferral or a `local:` entry, and which belong to another environment. Cases already covered are not executed and not counted as failures. If cases cannot run here and nothing covers them, put one question to the owner before starting, not one per case, and not after the fact.
2. **Accounts, state and time.** Work out how many fresh accounts or one-time states the round consumes and how state is reset between runs (`integration.accounts`, `state_reset`), which cases wait on a timer or a day change and how each wait is shortened (`integration.time_control`), and how long the round should take. Ask the owner once for everything needed, including whether the environment is free for that long. Order the cases to reuse accounts, and to share one expiry where several cases need one.
3. **How states and paths are reached.** Follow "Verification without changing code" in `../linkdev/references/procedures.md`. Reuse the scripts registered in the manifest and in `tools/` in the workspace before writing new ones. A temporary code change is the last resort; it is recorded as `T-n`, removed when the round ends, and a round that used one says so in the report.

## Steps

1. **Prepare the environment.** Start and connect the ends as the manifest's `integration` describes. Check every end's version and that generated output matches the contract source, and record both in the report. Save the state, and compare with it before the round ends, as "The state a round ran against" in `../linkdev/references/procedures.md` says.
2. **Handle noise.** Follow `qa.noise`: errors known to be ignorable do not count as failures; popups and the like that interrupt flows are dealt with first, in the registered way. Record in the report what was actually handled. Treat every error the manifest does not register as a real problem.
3. **Execute the cases.** P0 first, then P1 and P2. By each case's execution method:
   - Automatic: run the manifest's test command, the protocol test client, or the project's own automation.
   - Semi-automatic: prepare preconditions, operate and observe the running program with the means registered under each end's `verify` and `integration.runtime_inspection`, and judge together with every end's logs. If a means marked `required:` is unavailable, stop and tell the owner; do not substitute another means. If a means is unavailable and the entry after it is marked `fallback:`, follow "Substituted verification means" in `../linkdev/references/procedures.md`: a case that needs the running program is listed under "Cases not executed here", never recorded as passed.
   - Manual: do not execute. List the case under "Cases not executed here" for `qa.manual_owner`.
4. **Record results.** One row per executed case: passed, failed, cannot execute, written into the report when the case finishes, not at the end of the round. A case judged against a stand-in for an end that is not there yet says so. Passed and failed both need evidence: command output, a log excerpt, or a file in `evidence/`. Without evidence a case is not recorded as passed. Write the value read or the log line into the row; save a screenshot only where words cannot carry what it shows, and then also write in the row what it shows: screenshots are deleted at archive and the row must still stand without them.
5. **Record defects.** Search the ledger first. One issue per failure: case ID, what happened, what was expected, evidence, the suspected owner (which end, the contract, or the case itself), severity. A failed P0 case is of blocking severity; a failed P1 case is at least high, to be resolved or accepted before G10.
   - If the case itself is wrong, set the owner to the cases; it is fixed in `linkdev-testcases`, not here.
   - If the spec is unclear, set the owner to the contract and raise a question.
6. **Derive the verdict**, counting only cases not covered by a waiver, a deferral or a `local:` entry:
   - `pass`: every P0 case in scope passed, every P1 case in scope passed or failed only on an issue the owner accepted, and no blocking issue is open. Cases deferred to another environment or to a person do not prevent `pass`; list the entries relied on in the header's `waived` field.
   - `conditional`: no blocking issue is open, but cases in scope were not executed and the owner has not yet decided about them, each an open question; or a P1 case failed and its issue is neither closed nor accepted.
   - `fail`: a blocking issue is open, or a P0 case in scope cannot be executed.
7. **Complete the round** in `qa-report.md` and update its header. If `roles.publish` is registered, also publish it.
8. **Tick and stop.** On `pass`, tick G10, naming the waivers and deferrals it relies on. Update the "Now" block of `gates.md` and stop. A defect is fixed by the implementing session, not here and not by a session started from here.

## Regression

After defects are fixed and the fix diff was reviewed, or after an amendment unticked G10 and its diff was reviewed, add a new round. Its scope is the one the review of the fix set by "Regression scope" in `../linkdev/references/procedures.md`: the failed cases, the cases the review names, and the P0 cases its row calls for. Cases a review only suggests rerunning are not run unless the owner asks. When an earlier round ran less than every P0 case, the entry session asks for all of them once after the last fix, in the last regression round or in a round of its own; a round that fails unticks G10. A regression round reads the defects, the fix diff and those cases, not the whole change, and follows "Keeping a round short" like any round. Close in the ledger each defect the round confirms fixed, naming this report and round: a defect QA raised is closed here and nowhere else.

## Do not

- Modify any end's code, beyond a recorded temporary change that is removed when the round ends.
- Change a case to make it pass, or lower an expectation.
- Record a case as passed when it was not executed or has no evidence.
- Count as failed, or ask again about, what the owner already waived or deferred.
- Wait out a real timer, or run past the budget, without telling the entry session first.
