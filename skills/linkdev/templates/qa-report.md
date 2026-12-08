---
stage: qa
verdict: <pass | conditional | fail>
round: 1
independent: <true | false>
by: 
date: 
blocking: 0
waived: none
---

# QA report - <change-name>

The header describes the latest round. Add a new "Round" section for each round; keep earlier rounds.

## Round 1

### Environment

- Version of each end, and whether generated output matches the contract source:
- Environment and accounts used: <which account for which cases>
- Noise handled: <known errors ignored, popups closed, and so on>
- How paths and states were reached: <the manifest's means, runtime inspection, or temporary changes T-n>
- Fallback used: <none | which means was unavailable and why; what the fallback checked and each result; what was therefore not verified. The cases it left out are under "Cases not executed here">

### Verdict

<pass | conditional | fail>. <one sentence>

Counted over cases not covered by a waiver or deferral.

| Priority | Total | Passed | Failed | Cannot execute | Waived or deferred | Not executed |
|---|---|---|---|---|---|---|
| P0 | | | | | | |
| P1 | | | | | | |
| P2 | | | | | | |

### Results

One row per executed case. Evidence files go in `evidence/`.

| Case ID | Execution | Result | Evidence |
|---|---|---|---|
| | automatic / semi-automatic / manual | passed / failed / cannot execute | <command output, log excerpt, file in evidence/> |

### Ledger entries from this round

Details are in `ledger.md`; do not repeat them here.

- Defects raised: <I-n, ...>
- Re-verified and closed: <I-n, ...>
- Relied on: <W-n, local: name>
- Questions raised: <Q-n, ...>

### Cases not executed here

| Cases | Why | Covered by |
|---|---|---|
| <IDs or range> | <manual, another environment, missing capability> | <W-n, or the person who will run them> |
