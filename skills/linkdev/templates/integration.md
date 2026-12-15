# Integration record - <change-name>

## Environment

- Version of each end (commit or version number):
- Contract source version, and whether every end's generated output matches it:
- How the ends were started: <the steps actually taken>
- Test accounts and initial state:
- Stand-in for an end that is not there yet: <none | which end, how its responses and pushes were injected, and the W-n that defers it; rows judged that way say "stand-in">

## Execution

One row per task tagged `[G8]`.

| Task | Scenario | Steps | What each end showed | Result |
|---|---|---|---|---|
| 4.2 | Main flow | | | passed / failed |

## How paths and states were reached

<the manifest's means, runtime inspection without code changes, or temporary changes; cite T-n for the last>

## Verification means actually used

<one by one: what was used and what it covered. For a means the manifest lists but that was not used, say why>

Fallback used: <none | which means was unavailable and why, on which date; what the fallback checked and each result. What it could not verify goes under "Not verified">

## Not verified

<what was not verified, and the ledger entry that covers it: W-n, local: name, or an open Q-n>

## Owner walkthrough

Shown to the owner after integration and before code review, so that what they would change is changed before it is reviewed and tested. Write "not applicable" for what the change does not have.

| Shown | Content |
|---|---|
| The feature running | <a screenshot of every new or changed screen, and what each shows> |
| Structure of what was authored | <the tree of each new screen or other authored asset, as the end's tools show it> |
| Config | <for each row added or changed: the source table and the row IDs> |
| Existing files changed | <per end; new files as a count> |

- Looked at by, date:
- Asked to change: <D-n, ..., or nothing>

## Problems found

Recorded as issues in `ledger.md`: <I-n, ...>
