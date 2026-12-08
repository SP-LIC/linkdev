# Integration record - <change-name>

## Environment

- Version of each end (commit or version number):
- Contract source version, and whether every end's generated output matches it:
- How the ends were started: <the steps actually taken>
- Test accounts and initial state:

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

## Problems found

Recorded as issues in `ledger.md`: <I-n, ...>
