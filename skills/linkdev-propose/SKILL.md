---
name: linkdev-propose
description: Write the proposal for a cross-end feature - first settle the contract between ends (protocol, error codes, sequencing, config structure), then each end's design, behavior specs, and tasks ordered contract, then each end, then integration. Use when the requirement is clear and a feature that touches several ends or changes a shared contract is about to start.
---

# Proposal (gate G2)

Produce one set of documents shared by all ends. This stage writes no code and does not touch the contract source.

Read `../linkdev/references/principles.md` and `../linkdev/references/change-layout.md` first and load the manifest. Templates are in `../linkdev/templates/`.

## Preconditions

- G1 is ticked, or skipped with the user's agreement.
- Check `changes/` under `spec.root` for a related change in progress. If there is one, continue it; do not create another.

## Steps

1. **Read the basis.** The requirement document and `intake.md`; the rule files listed under `rules` for every end; the existing protocol and config in the contract source that relate to this feature; the existing code in each end that relates to it.
2. **Create the change directory** as described in `change-layout.md`. With the `openspec` engine, create it with OpenSpec's own skills or commands and follow its project configuration; otherwise create it from the templates. Create `gates.md` at the same time.
3. **Write `proposal.md`.** Requirement source; why; what; which ends are involved, whether each is new work or a change to existing behavior, and the impact; and an explicit statement of what is out of scope.
4. **Write `contract.md` first.** This is the core of the workflow. Fill in every section of the template:
   - Protocol messages: direction, protocol code, and for each field its type, whether it is required, meaning and unit, value range.
   - Error codes: trigger condition, which end produces it, how the other end handles it.
   - Sequencing: the order of request, response and server push.
   - Authority and validation: who decides each piece of data, and where it is validated.
   - Idempotency and reconnect: repeated requests, timeouts, how state is restored after a reconnect.
   - Config structure: table, field, who fills it in, which ends read it. When `contract.config.ai_editable` is `false`, state the need only; do not plan for the AI to change config data.
   - Other agreements that this change touches, from `contract.others`.
   - Compatibility: how an older build of an end behaves.
   - Put anything that cannot be settled under open questions, marked blocking or not. Do not assume.
5. **Write `specs/`.** Start from externally observable behavior, not internals. Each requirement has at least one WHEN/THEN scenario. Requirements that involve cross-end interaction must cover: request failure or timeout, state restoration after reconnect, repeated requests.
6. **Write `design.md`.** One section per end, written according to that end's own rules: which files are added or changed, what each is responsible for, how data flows, how it fits the end's existing structure. Every end's use of the contract must match `contract.md`.
7. **Write `tasks.md`.** Use the template's sections, with ends in the manifest's `order`. Each task names its file paths. Mark tasks a person must do with `[manual]`, including generation steps whose command is `manual` and filling in config data. The last task of each end is its self-test, stating which verification means from the manifest checks what.
8. **Self-check.** Every message and every error code in the contract appears in the design of every end it concerns; every requirement has a scenario; every design item has a task.
9. **Tick G2 and stop.** Give the user the key points: the contract delta, the scope of change in each end, open questions, manual tasks. Say that `linkdev-testcases` and `linkdev-review-spec` come next, each in a fresh session, followed by human confirmation (G5).

## Changing the proposal

When review comments or user feedback require changes, edit the affected files and keep all files consistent with each other. If `contract.md` changes after G5 was ticked, untick G5 and ask for confirmation again.
