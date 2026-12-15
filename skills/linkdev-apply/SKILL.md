---
name: linkdev-apply
description: Implement a confirmed cross-end proposal - change the shared contract source and generate code for every end, implement and verify each end in order, connect the ends and run the integration including error paths, fix issues that reviews and QA send back, and prepare delivery. Use when the proposal has passed review and been confirmed by the owner, to start or continue implementation.
---

# Contract rollout, implementation per end, integration (gates G6–G8)

Follow `tasks.md` strictly in order and tick each task the moment it is done. This stage belongs to the entry session, which may hand the implementation of an end to an implementing context; see "Who implements" below.

Read `../linkdev/references/principles.md` and, in `../linkdev/references/procedures.md`, "Environment and commands" and "Verification without changing code". Load the manifest.

On the light path (`Path: light` in `gates.md`) the contract is the contract section of `proposal.md`, and G6, G7 and G8 are one gate: tick G8 when every task tagged `[G8]` is ticked or covered. Everything else below applies unchanged.

## Preconditions

Every gate that comes before this stage on the change's path is ticked in `gates.md`: G4 and G5 on the full path, G5 on the light path. If not, stop and tell the owner which step is missing. Do not change any end's code or the contract source early on the grounds of "getting a head start".

Read the ledger: the decisions, and the waivers and deferrals that already apply. Read `unavailable` in `linkdev.local.yaml`. What they settle is not asked again.

## How commands run

Commands in the manifest come in four forms; handle them as described under "Environment and commands" in `procedures.md`.

## What a tick means

- An implementation task is ticked when the code is written and the end builds. That is all it claims.
- A verification task is ticked only with its evidence written under it: which means was used and what was observed. "The code was written" is not evidence.
- A task that cannot be done stays unticked. If the cause is a missing capability, cite the entry that covers it (`W-n` or `local: name`); if nothing covers it yet, raise one question to the owner, record the answer as a waiver or deferral, and cite it from then on.
- A gate is ticked when every task under its tag is ticked or covered that way.

## Who implements

Contract rollout, integration and the owner walkthrough are done by the entry session. Each end's section of `tasks.md` is done by the entry session too, or handed to an implementing context: a session or sub-agent that does that one section and stops. The entry session chooses per end, and no choice is a deviation:

- hand an end on when its section is long, when much existing code must be read for it, or when the tool has already summarized this conversation;
- keep an end that is small, and keep every end on the light path.

When an end is handed on:

- Save the state first (`linkdev state --save`) and compare when the context returns: the files listed are what it changed.
- The brief names the change directory, the end and its section of `tasks.md`. The context reads the contract, that end's section of `design.md` and its rule files, follows this skill for that section, ticks its tasks with their evidence, and returns what it did not finish and why.
- It changes neither the contract nor another end. When the contract or the design must change, or a task is blocked, it stops and returns.
- Ends may be implemented side by side once G6 is ticked. Each context then edits only the lines of its own section in `tasks.md` and leaves `ledger.md` and `gates.md` alone, returning what belongs there: questions, temporary changes, problems found.
- It never reviews what it wrote. Under "Fixed by" it names itself with the end it works on, so that it cannot be taken for another context.

## 1. Contract rollout (G6)

1. Check again that every identifier the change allocates is still free in the latest version of its source: someone else may have taken one since the proposal. Where the project has a way to reserve one, use it now with the owner's agreement. Then change the contract source exactly as `contract.md` says: nothing more, nothing less.
2. Run generation for every end.
3. Inspect the generated output: additions and changes match `contract.md`; nothing unexpected changed. Build each end. Where the contract changed or removed something existing code uses, that end does not build until its code is adapted: list the places under this section's verification task and add them to the first task of that end's section, which restores the build.
4. Check, by the manifest's `contract.version_stamp`, that every end's output matches the contract source. If the project has no such check, record the contract source version each end was generated from. If the check reports mismatches outside this change, tell the owner; do not handle them yourself.

Generated output and anything under an end's `readonly_paths` must not be edited by hand. If the generated result is wrong, fix the contract source or the generator's input.

## 2. Implementation per end (G7)

Go end by end in the manifest's `order`. For each end:

1. Read the rule files listed under its `rules` and its section of `design.md`.
2. Implement the tasks in order, following the end's rules. New code matches the end's existing style.
3. After each task, run the end's build or static check; tick the task when it passes.
4. Do the end's verification tasks, choosing means by the priority in the end's `verify`:
   - The side that provides the protocol: if a protocol test client exists, send a request for every new message, covering the normal path and each error code. If not, verify with the end's tests or logs.
   - The consuming side: verify the data flow and UI state with the means available to that end.
   - A verification means marked `required:` must actually be used. If it is unavailable, stop and tell the owner. When a means is unavailable and the entry after it is marked `fallback:`, use that one and record the substitution; see "Substituted verification means" in `procedures.md`.
   - To reach states and paths, follow "Verification without changing code" in `procedures.md`: the project's own means first, then reading and writing state at runtime, and a temporary code change only as the last resort, marked `LINKDEV-TEMP` and recorded as `T-n`.

## 3. Integration (G8)

1. Start and connect the ends as `integration.start` describes.
2. Do every task tagged `[G8]`: the main flow and P0 normal paths, then each error code, then request failure, timeout, repeated request and reconnect. A task that this environment cannot do is covered by a waiver or deferral, not silently dropped.
3. Confirm at runtime whatever the design marked as observable only at runtime.
4. Fill in `integration.md` from `../linkdev/templates/integration.md`. Problems found are issues in the ledger.
5. Save runtime verification scripts that will be useful again in `tools/` in the workspace and register them in the manifest; do not leave them in a temporary directory.
6. **Owner walkthrough.** Before any review, show the owner the four things `integration.md` lists under "Owner walkthrough": the feature running, the structure of what was authored, where the config went, and which existing files changed. This is the cheapest moment for the owner to say what they would do differently. Record each thing they ask for as a decision, and a convention among them as "Conventions the owner sets" in `procedures.md` says; make the changes, then tick the task. The owner may waive the walkthrough like any other task.

Integration shows only that the flows run. It does not replace QA.

## Fixing what reviews and QA send back

Issues from code review, defects from QA, and issues from acceptance on the light path come back to the entry session. It makes a small fix itself and may hand a larger one to an implementing context for that end, briefed with the issue IDs. The table "Fixing and re-verifying" in `procedures.md` says who re-verifies what.

1. Fix the issue. Mark it fixed in the ledger, with the files changed, and write whoever made the fix under "Fixed by". Do not close it yourself.
2. A fix after code review is re-verified by a fresh context, limited to the issues and the diff of the fix.
3. A fix after QA is first reviewed as a diff by a fresh context, then covered by QA regression.
4. This session does not start those stages in a chain. Report to the owner what is fixed and which stage must run next, or start that one stage if the tool allows and wait for it.
5. An issue this session holds to be no problem, and an issue that keeps coming back, are handled as "When the fixer disagrees" and "When it does not converge" there say. Do not withdraw an issue yourself.

## Delivery

The tasks tagged `[G11]` are prepared here and finished at archive.

- Do not commit unless the owner asks. When they ask, list for each repository what goes into the commit, following that end's `commit` conventions.
- Before the commits, bring each repository and the contract source up to date as far as its conventions and the manifest's `constraints` allow, check the allocated identifiers once more, rerun `contract.version_stamp` and build each end. A clash is an issue; changing an identifier is an amendment. A file of this change that the update altered was changed after it was tested: have it reviewed as a fix is.
- Commit in the manifest's `order`, the contract source first. Then run `linkdev state --since` with the label of the last passing round and tell the owner which files differ from what was tested, and which repository is not committed yet, with what someone who has only the others will meet. A repository that cannot be committed now is the owner's call: wait for it, or commit the others and defer it with a `W-n`.
- State what the code depends on that is not in any repository and must ship with it: config data, remote config, published resources, feature switches (`delivery.outside_repositories`). Code committed without what it depends on does nothing visible; say so plainly.
- Remove every temporary change and mark its `T-n` removed before code review (before acceptance on the light path).

## Rules during the work

- **The contract or design needs to change**: stop. Follow "Changing what was confirmed" in `procedures.md`.
- **An end cannot be changed now**: follow the section of that name in `procedures.md`.
- **Scope**: change only the files this change's tasks cover. Record problems found outside the scope as issues; do not fix them in passing.
- **Blocked**: when a task cannot proceed, leave it unticked and explain why. Do not skip it.
- **Temporary files**: handle temporary files added for verification as the end's rules say; where the rules are silent, delete them after verification.

## When done

Update the "Now" block of `gates.md`. Summarize for the owner: tasks completed, verification done and the evidence, what is covered by waivers or deferrals, remaining manual tasks. Say whether the owner walkthrough is done, and what comes next in a fresh context: `linkdev-review-code` and then `linkdev-qa` on the full path, `linkdev-accept` on the light path.
