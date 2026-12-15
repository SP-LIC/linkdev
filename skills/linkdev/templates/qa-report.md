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

The header describes the latest finished round and is updated when a round ends. Add a new "Round" section when a round starts; keep earlier rounds.

## Round 1

### Environment

- Kind of round: <first | regression after I-n or after amendment D-n: the scope the review of the fix set, and whether every P0 case ran | every P0 case after the last fix>
- Brief received: <the brief this stage was started with, word for word>
- Time budget, and time taken:
- Version of each end, and whether generated output matches the contract source:
- State: <the label saved with `linkdev state --save` when the round started; what `linkdev state --since` listed before it ended>
- Environment and accounts used: <which account for which cases; who confirmed the environment was free>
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

One row per executed case, written when the case finishes. Evidence files go in `evidence/`.

| Case ID | Execution | Result | Evidence |
|---|---|---|---|
| | automatic / semi-automatic / manual | passed / failed / cannot execute | <the value read or the log excerpt, in words; a file in evidence/ only where words cannot carry it; "injected" when judged by injection, "stand-in" when an end that is not there yet was stood in for> |

### Ledger entries from this round

Each ID has a short row in `ledger.md`.

- Defects raised: <I-n, ...>
- Re-verified and closed: <I-n, ...>
- Relied on: <W-n, local: name>
- Questions raised: <Q-n, ...>

### Details

Under each ID, what its ledger row leaves out: evidence, reasoning, steps to reproduce. Omit an ID whose row says everything.

### Findings to merge

Only when the entry session said this stage runs in parallel with another. Findings are then listed here with temporary IDs `NEW-n` and not written to `ledger.md`; the entry session moves them into the ledger and replaces the IDs.

| Temporary ID | Kind and severity | Finding | Anchor | Owner |
|---|---|---|---|---|
| | | | | |

### Cases not executed here

| Cases | Why | Covered by |
|---|---|---|
| <IDs or range> | <manual, another environment, missing capability> | <W-n, or the person who will run them> |
