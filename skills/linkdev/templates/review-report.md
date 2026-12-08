---
stage: <intake | review-spec | review-code>
verdict: <pass | conditional | fail>
round: 1
independent: <true | false>
by: 
date: 
blocking: 0
waived: none
---

# <Requirement intake review | Proposal review | Code review> - <change-name>

The header describes the latest round. Add a new "Round" section for each round; keep earlier rounds.

## Round 1

### Scope

- Kind of round: <full | re-verification | amendment D-n | review of a fix for I-n>
- Reviewed: <files, or the range of the code diff>
- Checked against: <specs, contract, each end's rule files>
- Fallback used: <none | which verification means was unavailable and why; what the fallback checked and each result; what was therefore not verified>
- Not covered, and why:

### Verdict

<pass | conditional | fail>. <one sentence>

### Ledger entries from this round

Details are in `ledger.md`; do not repeat them here.

- Raised: <I-n, Q-n, ...>
- Re-verified and closed: <I-n, ...>
- Still open: <I-n, ...>
- Relied on: <W-n, D-n, local: name>

### Dimensions

| Dimension | Result | Ledger IDs |
|---|---|---|
| | ok / issue / not applicable | |

### Statements about existing behavior (proposal review only)

| Statement in the documents | Evidence given | Checked against the code |
|---|---|---|
| | <file and line> | confirmed / wrong: I-n / no evidence: I-n |

### Rule compliance

| End | Rule | Result | Ledger IDs |
|---|---|---|---|
| | | complies / conflicts / not applicable | |

### Suggestions (not blocking)

- 
