# The light path

The full path has eleven gates and five stages in a fresh context. A small change does not need all of that. The light path keeps the three things that matter and drops the rest:

- the contract is written and confirmed by the owner before any code changes;
- acceptance is done by a context that did not write the code;
- progress and decisions live in files.

Everything in `principles.md` applies on both paths.

## Choosing the path

The entry session chooses when a change starts, says which path and why in its first reply, and proceeds unless the owner objects. The owner may choose either path at any time. Record the choice on the `Path:` line of `gates.md`.

Take the **light path** only when all of these hold:

- the change adds or modifies at most three protocol messages, or only fields of existing messages;
- it adds no protocol source file and no config table (new fields in an existing table are fine);
- it involves at most two ends and changes no agreement between servers (`contract.others`);
- it does not touch payment, account data, or data migration;
- after reading the code, nothing about what a config field means or how existing code behaves is still uncertain.

Otherwise take the **full path**. When in doubt, take the full path: an error in the proposal is found before coding there, and only at acceptance here.

## Gates

| Gate | Stage | Skill | Context |
|---|---|---|---|
| G2 | Proposal: one document holding the contract and the acceptance checklist, plus tasks | `linkdev-propose` | Entry session |
| G5 | **Owner confirms the proposal** | — | |
| G8 | Contract rollout, implementation, integration, owner walkthrough | `linkdev-apply` | Entry session |
| G10 | Acceptance: code review and the acceptance checklist in one pass | `linkdev-accept` | Fresh |
| G11 | **Owner approves archiving** | `linkdev-archive` | Entry session |

There is no separate intake, test case file, proposal review or code review gate. Their essential checks move as follows:

| Full-path check | Where it happens on the light path |
|---|---|
| Intake: real sample value and precedent for every config field | In the proposal; a field without a sample value from the owner blocks G2 |
| Test cases | The acceptance checklist inside the proposal |
| Proposal review: claims about existing code checked against the code | The author must give the code location for each claim; acceptance checks them |
| Code review, QA | `linkdev-accept`, in one fresh context |

## Documents

| File | Content |
|---|---|
| `gates.md` | From `../templates/light-gates.md` |
| `ledger.md` | Same as the full path |
| `proposal.md` | From `../templates/light-proposal.md`: why and what, the contract, existing behavior relied on, the acceptance checklist |
| `tasks.md` | From `../templates/tasks.md`, with every implementation section tagged `[G8]` and delivery tagged `[G11]` |
| `acceptance.md` | From `../templates/acceptance.md`: the acceptance report |
| `evidence/` | Files cited by the acceptance report |

`proposal.md` is the contract on this path: wherever a skill or the principles say `contract.md`, read the contract section of `proposal.md`.

## What each stage does differently

**Proposal (`linkdev-propose`).** Write `proposal.md` from the light template and `tasks.md`. All rules of the full proposal about the contract, config sample values, code evidence and what must be settled before confirmation apply; only the number of documents changes. Keep the acceptance checklist to what the change can break: usually ten to thirty checks, each with steps, an expected result, a priority and the environment it runs in, the P0 checks ordered so that one account walks through them in one go. Decide now, with the owner, what cannot be checked in the main environment, and record it as a waiver or deferral. Run `linkdev check`, tick G2, and ask the owner to confirm (G5). There is no independent review before G5, so point out to the owner the claims about existing behavior the proposal relies on.

**Implementation (`linkdev-apply`).** As on the full path, except that the entry session implements every end itself. G6, G7 and G8 are one gate here: tick G8 when every task tagged `[G8]` is ticked or covered. The owner walkthrough is one of those tasks; what the change does not have (no UI, no config) is written as not applicable. Remove temporary changes before acceptance.

**Acceptance (`linkdev-accept`).** One fresh context reviews the code and runs the checklist. See that skill.

**Archive (`linkdev-archive`).** As on the full path, checking the five gates above.

## Switching to the full path

Switch when the conditions for the light path stop holding, when acceptance finds that the contract itself was wrong, or when the owner asks. To switch:

1. Record the switch as a decision in the ledger and change the `Path:` line.
2. Replace the checklist of `gates.md` with the full template's, ticking the gates whose conditions are already met.
3. Split `proposal.md`: move the contract section to `contract.md`, each end's design to `design.md`, and turn the acceptance checklist into `testcases.md` and `specs/`.
4. Continue from the first unticked gate. A proposal review (G4) is required before more code is written.
