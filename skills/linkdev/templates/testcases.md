# Test cases - <change-name>

- Basis: <specs, contract, requirement document>
- Written by, date:
- Brief received: <the brief this stage was started with, word for word>

Cases are kept in one format only: the tables below. When the change covers more than one module, keep this file as the index (plan, coverage, missing information) and put the cases in `testcases/<module>.md`, one file per module, so an update touches one small file.

## Execution plan

| Environment | Cases | What is needed |
|---|---|---|
| <e.g. editor with local servers> | <count or ID range> | <accounts, state, tools> |
| <e.g. real device> | | |

- P0 walk: <the order in which one account runs every P0 case, and how long it takes>
- Fresh accounts or one-time state needed: <how many, and which cases consume them>
- How state is reset between runs: <the manifest's means, or none>
- Cases that need fault injection the project does not have: <IDs, and the waiver or environment they move to>

## Cases

| Case ID | Module | Title | Level | Environment | Preconditions | Steps | Expected result | Priority | Execution | Source anchor |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-XXX-001 | | action + object + expectation | protocol / single-end / end-to-end | | | 1) <br>2) | 1) <br>2) | P0 | automatic / semi-automatic / manual | |

## Coverage self-check

| Coverage item | Covered | Cases | Reason if not covered |
|---|---|---|---|
| Every entry point | | | |
| Normal main flow | | | |
| Key branches (condition met and not met) | | | |
| Recoverable errors (retry after interruption, cancel and return) | | | |
| State transitions and rejection of illegal states | | | |
| Interaction constraints (enabled and disabled, repeated action, back and close) | | | |
| Observable results (UI, state, messages) | | | |
| Every error code in the contract | | | |
| Request failure and timeout | | | |
| State restoration after reconnect | | | |
| Repeated requests | | | |
| Data consistency across ends | | | |
| Every config field: a real value, a boundary value, empty | | | |
| Old and new ends together, each combination the contract lists | | | |

## Missing information

Each item is a `Q-n` in the ledger. List the IDs and the cases they hold back. When the entry session said this stage runs in parallel with another, write each question here in full with a temporary ID `NEW-n` and leave `ledger.md` alone; the entry session moves it into the ledger.

| Ledger ID | Cases that cannot be designed until it is answered |
|---|---|
| | |
