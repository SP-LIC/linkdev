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

The header describes the latest finished round and is updated when a round ends. Add a new "Round" section when a round starts; keep earlier rounds.

## Round 1

### Scope

- Kind of round: <full | re-verification | amendment D-n | review of a fix for I-n, or of the code D-n changed>
- Brief received: <the brief this stage was started with, word for word>
- Reviewed: <files, or the range of the code diff>
- State (code review only): <the label saved with `linkdev state --save` when the round started; in a re-verification or review of a fix, what `linkdev state --since` listed since the round before>
- Regression scope (review of a fix only): <what the fix touches, the row of "Regression scope" it falls in, and the cases to run>
- Checked against: <specs, contract, each end's rule files>
- Fallback used: <none | which verification means was unavailable and why; what the fallback checked and each result; what was therefore not verified>
- Not covered, and why:

### Verdict

<pass | conditional | fail>. <one sentence>

### Ledger entries from this round

Each ID has a short row in `ledger.md`.

- Raised: <I-n, Q-n, ...>
- Re-verified and closed: <I-n, ...>
- Still open: <I-n, ...>
- Relied on: <W-n, D-n, local: name>

### Details

Under each ID, what its ledger row leaves out: evidence, reasoning, steps to reproduce. Omit an ID whose row says everything.

### Findings to merge

Only when the entry session said this stage runs in parallel with another. Findings are then listed here with temporary IDs `NEW-n` and not written to `ledger.md`; the entry session moves them into the ledger and replaces the IDs.

| Temporary ID | Kind and severity | Finding | Anchor | Owner |
|---|---|---|---|---|
| | | | | |

### Dimensions

| Dimension | Result | Ledger IDs |
|---|---|---|
| | ok / issue / not applicable | |

### Statements about existing behavior (proposal review only)

| Statement in the documents | Evidence given | Checked against the code |
|---|---|---|
| | <code read, or run recorded> | confirmed / wrong: I-n / no evidence: I-n |

### Rule compliance

| End | Rule | Result | Ledger IDs |
|---|---|---|---|
| | | complies / conflicts / not applicable | |

### Suggestions (not blocking)

- 
