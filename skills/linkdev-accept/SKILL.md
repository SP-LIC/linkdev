---
name: linkdev-accept
description: Acceptance on the linkdev light path - in one fresh context, review the code of a small cross-end change against its contract and each end's rules, then run the acceptance checklist from the proposal, record evidence and issues, and produce acceptance.md. Use after implementation and integration of a change whose gates.md says "Path: light"; also to re-verify after the issues it raised are fixed.
---

# Acceptance (light path, gate G10)

One pass that stands in for both code review and QA on a small change. Review and test only: never modify code, never change a check to make it pass, never start another stage.

Read `../linkdev/references/principles.md` and `../linkdev/references/light-path.md` first and load the manifest. Report template: `../linkdev/templates/acceptance.md`. Issues and questions go into `ledger.md`; the report lists their IDs.

## Preconditions

- `gates.md` says `Path: light` and G8 is ticked. On the full path use `linkdev-review-code` and `linkdev-qa` instead.
- This context did not write the proposal or the code, and a re-verification is not run by the fixer. See "Sessions" in `principles.md`.

## Input

`proposal.md` (its contract section is the contract), `tasks.md`, `ledger.md`; the code diff of every end and of the contract source, obtained through each one's `vcs`; the rule files listed under `rules` for every end. Do not read the implementation conversation.

## Part 1: the code

Work through the code review table of the report:

1. **Existing behavior.** Check every row of "Existing behavior relied on" in the proposal against the code at the location given. On this path nothing checked them before coding. A claim the code contradicts is a blocking issue; if it invalidates the contract, say so: the change must switch to the full path.
2. **Each end's rules.** Compare the diff against the mandatory items in that end's rule files; name the rules checked. A violated mandatory rule is a blocking issue.
3. **Consistency across ends.** Every field, error code and sequence in the contract is treated the same way by all ends: meaning, unit, nullability, default; every error code the producing side can return is handled by the receiving side; no end trusts data it should validate.
4. **Config.** The code handles the owner's real sample value of every config field as it stands, and an empty value.
5. **Repeated request and reconnect.** A repeated request does not take effect twice; after a reconnect the ends agree on state.
6. **Scope.** Nothing outside the tasks was changed; no generated output or read-only path was edited by hand; every end's generated output matches the contract source.
7. **Temporary changes.** Every `T-n` is marked removed and no `LINKDEV-TEMP` marker remains in the diff.
8. **Tasks.** A ticked verification task has evidence under it; an unticked task is covered by a waiver or deferral.

## Part 2: the checklist

1. **Scope of this round.** From the checklist in the proposal and the ledger, list which checks run here and which are covered by a waiver, a deferral or a `local:` entry. If checks cannot run here and nothing covers them, put one question to the owner before starting.
2. **Accounts, state and time.** Work out what the round consumes, which checks wait on a timer and how each wait is shortened, and how long the round should take; ask the owner once for everything needed. Follow "Keeping a round short" in `../linkdev/references/procedures.md`.
3. **Prepare the environment** as the manifest's `integration` describes; handle noise as `qa.noise` says. Save the state, and compare with it before the round ends, as "The state a round ran against" in `../linkdev/references/procedures.md` says.
4. **Run the checks**, P0 first. Reach states and paths as "Verification without changing code" in `../linkdev/references/procedures.md` says, reusing scripts in `tools/` of the workspace. A means marked `required:` must be used; if it is unavailable, stop and tell the owner. If a means is unavailable and the entry after it is marked `fallback:`, follow "Substituted verification means" in `procedures.md`: a check that needs the running program is listed under "Checks not executed here", never recorded as passed.
5. **Record results** with evidence, each when its check finishes. Without evidence a check is not recorded as passed.

## Verdict

Counted over what is not covered by a waiver, a deferral or a `local:` entry:

- `pass`: no blocking issue is open, every P0 check in scope passed, and every P1 check in scope passed or failed only on an issue the owner accepted.
- `conditional`: no blocking issue is open, but checks in scope were not executed and the owner has not decided about them, each an open question; or a P1 check failed and its issue is neither closed nor accepted.
- `fail`: a blocking issue is open, or a P0 check in scope cannot be executed.

## Steps

1. Search the ledger before raising anything; cite what is already there.
2. Do Part 1, then Part 2. Record each issue in the ledger with severity, anchor and owner end. A failed P0 check is of blocking severity; a failed P1 check is at least high, to be resolved or accepted before G10.
3. In a re-verification round, check only the issues marked fixed and the diff of the fixes, which is every file changed since the state of the round before; in a round after an amendment unticked G10, the amended text of the proposal and the code it changed. Set the regression scope from that diff as "Fixing and re-verifying" in `../linkdev/references/procedures.md` says, rerun the checks it calls for, and close in the ledger what is confirmed, naming this report and round.
4. Derive the verdict, add the round to `acceptance.md`, and update its header. If `roles.publish` is registered, also publish it.
5. On `pass`, tick G10, naming the waivers and deferrals it relies on. Update the "Now" block of `gates.md` and stop. Issues are fixed by the implementing session, not here and not by a session started from here.
