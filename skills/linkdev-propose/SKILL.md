---
name: linkdev-propose
description: Write the proposal for a cross-end feature - first settle the contract between ends (protocol, error codes, sequencing, config structure), then each end's design with code evidence for every claim about existing behavior, behavior specs, and tasks tagged by gate. Use when the requirement is clear and a feature that touches several ends or changes a shared contract is about to start; also to amend a proposal after review or after the owner changes a decision.
---

# Proposal (gate G2)

Produce one set of documents shared by all ends. This stage writes no code and does not touch the contract source.

Read `../linkdev/references/principles.md` and `../linkdev/references/change-layout.md` first and load the manifest. Templates are in `../linkdev/templates/`.

## Which path

If the change has no `gates.md` yet, choose the path by the conditions in `../linkdev/references/light-path.md` and tell the owner which and why. On the **light path**, follow that file's "Proposal" paragraph: one `proposal.md` from `../linkdev/templates/light-proposal.md` plus `tasks.md`, with every rule below about the contract, config sample values and code evidence still applying. The steps below describe the full path.

## Preconditions

- Every gate that comes before this stage on the change's path is ticked: G1 on the full path. The light path has no gate before the proposal.
- Check `changes/` under `spec.root` for a related change in progress. If there is one, continue it; do not create another.

## Steps

1. **Read the basis.** The requirement document, `intake.md` and the ledger; the rule files listed under `rules` for every end; the existing protocol and config in the contract source that relate to this feature; the existing code in each end that relates to it.
2. **Create the change directory** as described in `change-layout.md`, if intake did not. With the `openspec` engine, create it with OpenSpec's own skills or commands and follow its project configuration; otherwise create it from the templates. `gates.md` and `ledger.md` come from the templates.
3. **Write `proposal.md`.** Requirement source; why; what; which ends are involved, whether each is new work or a change to existing behavior, and the impact; for a feature with UI, the layout source for each screen and where its entry point is, from the owner; and an explicit statement of what is out of scope.
4. **Write `contract.md` first.** This is the core of the workflow. Fill in every section of the template:
   - Protocol messages: direction, protocol code, and for each field its type, whether it is required, meaning and unit, value range.
   - Error codes: trigger condition, which end produces it, how the other end handles it.
   - Sequencing: the order of request, response and server push.
   - Authority and validation: who decides each piece of data, and where it is validated.
   - Idempotency and reconnect: repeated requests, timeouts, how state is restored after a reconnect.
   - Config: every field with its real sample value from the owner and its precedent, as intake established. A field without a sample value is a blocking question, not something to define here. Also which source table each new row goes into, the identifiers the change allocates, checked against the latest version of the source, and the mechanism text shown to the user goes through, each with its precedent. When `contract.config.ai_editable` is `false`, state the need only; do not plan for the AI to change config data.
   - Other agreements that this change touches, from `contract.others`.
   - Compatibility: how an older build of an end behaves, the order in which the ends go live (`delivery.release` in the manifest), and what a user meets between the first and the last.
   - Anything that cannot be settled becomes a question in the ledger, marked with what it blocks. Do not assume.
5. **Write `specs/`.** Start from externally observable behavior, not internals. Each requirement has at least one WHEN/THEN scenario. Requirements that involve cross-end interaction must cover: request failure or timeout, state restoration after reconnect, repeated requests.
6. **Write `design.md`.** One section per end, written according to that end's own rules: which files are added or changed, what each is responsible for, how data flows, how it fits the end's existing structure. Every end's use of the contract must match `contract.md`; cite its sections and names, do not copy its values (see "What goes where" in `change-layout.md`).
7. **Back every claim about existing behavior with the code.** The design relies on how the existing code behaves: what the framework does on a failed response, what the network layer reports when a send fails, how a resource path is loaded. End `design.md` with a table "Existing behavior relied on":

   | Statement | Evidence: file and function that was read, or what was run and observed | How the design uses it |
   |---|---|---|

   - A statement goes in only after the code was read. Without evidence it is a guess; guesses are not allowed in the design.
   - Where the design depends on how a shared component or another module behaves when it runs, reading is often not enough. Run the smallest check that shows it, with `integration.runtime_inspection` or the end's `verify` means and without changing any source file, and record what was run and what was observed. Do this now, not at integration.
   - Whatever can be established by reading code is established now. "To be confirmed during integration" is permitted only for behavior that can be observed solely at runtime; say why reading the code cannot settle it, and add a task tagged `[G8]` that confirms it.
8. **Write `tasks.md`** from the template. Keep the gate tags on the section headings, with ends in the manifest's `order`. Each task names its file paths. When the contract changes or removes something existing code uses, the first task of each end's section adapts that code so that the end builds again. Mark tasks a person must do with `[manual]`, including generation steps whose command is `manual` and filling in config data. Each end's section ends with verification tasks that name the tasks they verify and the means from the manifest. The integration section lists the error paths and reconnect cases as their own tasks. The delivery section lists, per repository, what will be committed and what the feature depends on outside the repositories (see `delivery` in the manifest).
9. **Self-check.** Every message and every error code in the contract appears in the design of every end it concerns; every requirement has a scenario; every design item has a task; every config field has a sample value and a precedent; every statement about existing behavior has its evidence. Four things are each either settled with the owner or listed under out of scope as "undecided, not implemented", with no task that builds on them: the layout of each screen, where the entry point is, which table each new config row goes into, and the mechanism for text shown to the user. Run `linkdev check` on the change directory.
10. **Tick G2, update the "Now" block, and stop.** Give the owner the key points: the contract, the scope of change in each end, open questions, what is undecided and therefore not implemented, manual tasks, and what a capability this machine lacks (`unavailable`) will mean for this change, so it is decided once. Say that `linkdev-testcases` and `linkdev-review-spec` come next, each in a fresh context, followed by the owner's confirmation (G5).

## Changing the proposal

- **Fixing review findings**: this session, as the author, makes the fixes. Mark each issue fixed in the ledger and write this session under "Fixed by"; a fresh context re-verifies. The reviewer does not edit the proposal.
- **After G5**: follow "Changing what was confirmed" in `../linkdev/references/procedures.md`. The decision is written once, in the ledger; update only the places that state the replaced behavior, and run `linkdev check` to find leftovers.
