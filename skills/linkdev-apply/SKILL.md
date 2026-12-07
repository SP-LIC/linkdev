---
name: linkdev-apply
description: Implement a confirmed cross-end proposal - change the shared contract source and generate code for every end, implement and self-test each end in order, then connect the ends, run the integration and record it. Use when the proposal has passed review and been confirmed by a human, to start or continue implementation.
---

# Contract rollout, implementation per end, integration (gates G6–G8)

Follow `tasks.md` strictly in order and tick each task the moment it is done.

Read `../linkdev/references/principles.md` first and load the manifest.

## Preconditions

G4 and G5 are ticked in `gates.md`. If not, stop and tell the user which step is missing. Do not change any end's code or the contract source early on the grounds of "getting a head start".

## How commands run

Commands in the manifest come in four forms; handle them as described under "Environment and commands" in `../linkdev/references/principles.md`. In short: a command with `needs` runs directly when the current environment satisfies the condition and is handed to the user when it does not. Do not skip it, and do not force it to run in an environment that does not satisfy it.

## 1. Contract rollout (G6)

1. Change the contract source exactly as `contract.md` says: nothing more, nothing less.
2. Run generation for every end.
3. Inspect the generated output: additions and changes match `contract.md`; nothing unexpected changed.
4. Check, by the manifest's `contract.version_stamp`, that every end's output matches the contract source. If the project has no such check, record the contract source version each end was generated from. If the check reports mismatches outside this change, tell the user; do not handle them yourself.
5. Tick G6 once every end builds.

Generated output and anything under an end's `readonly_paths` must not be edited by hand. If the generated result is wrong, fix the contract source or the generator's input.

## 2. Implementation per end (G7)

Go end by end in the manifest's `order`. For each end:

1. Read the rule files listed under its `rules` and its section of `design.md`.
2. Implement the tasks in order, following the end's rules. New code matches the end's existing style.
3. After each task, run the end's build or static check; tick the task when it passes.
4. Self-test, choosing means by the priority in the end's `verify`:
   - The side that provides the protocol: if a protocol test client exists, send a request for every new message, covering the normal path and each error code. If not, verify with the end's tests or logs and state that no protocol-level self-test was done.
   - The consuming side: it builds, and the data flow and UI state are verified with the means available to that end.
   - A verification means marked `required:` must actually be used. If it is unavailable, stop and tell the user, and leave the task unticked.
5. After the self-test task, write which means were actually used and what they verified.

Tick G7 once every implementation task is ticked.

## 3. Integration (G8)

1. Start and connect the ends as `integration.start` describes.
2. Prepare preconditions with `integration.state_setup`.
3. Run the main flow and the normal path of every P0 case in `testcases.md`, watching every end's logs.
4. Fill in `integration.md` from `../linkdev/templates/integration.md`: environment and versions, scenarios run, verification means actually used, what was not verified, problems found and which end owns each.
5. Tick G8 once the main flow passes.

Integration shows only that the flow runs. It does not replace QA.

## Rules during the work

- **The contract or design needs to change**: stop, update `contract.md` or `design.md`, and tell the user. If the contract changed, untick G5 and wait for the user to confirm again before continuing. Regenerate any output already generated.
- **Scope**: change only the files this change's tasks cover. Record problems found outside the scope under problems found in `integration.md`; do not fix them in passing.
- **Blocked**: when a task cannot proceed, leave it unticked and explain why. Do not skip it.
- **Temporary files**: handle temporary files added for verification as the end's rules say; where the rules are silent, delete them after verification.

## When done

Summarize for the user: tasks completed, verification means actually used, what was not verified, remaining manual tasks. Say that `linkdev-review-code` and `linkdev-qa` come next, each in a fresh session.
