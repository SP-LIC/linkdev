---
stage: accept
verdict: <pass | conditional | fail>
round: 1
independent: <true | false>
by: 
date: 
blocking: 0
waived: none
---

# Acceptance - <change-name>

Light path: code review and the acceptance checklist in one pass. The header describes the latest finished round and is updated when a round ends. Add a new "Round" section when a round starts; keep earlier rounds.

## Round 1

### Scope

- Kind of round: <full | re-verification of I-n, or after amendment D-n: what the fix or the amendment touches, the checks rerun, and whether every P0 check ran>
- Brief received: <the brief this stage was started with, word for word>
- Time budget, and time taken:
- Code reviewed: <the diff of each end and of the contract source>
- State: <the label saved with `linkdev state --save` when the round started; what `linkdev state --since` listed since the round before, and before this round ended>
- Environment and accounts used:
- How paths and states were reached: <the manifest's means, runtime inspection, or temporary changes T-n>
- Fallback used: <none | which means was unavailable and why; what the fallback checked and each result; what was therefore not verified. The checks it left out are under "Checks not executed here">
- Not covered, and why:

### Verdict

<pass | conditional | fail>. <one sentence>

### Code review

| Check | Result | Ledger IDs |
|---|---|---|
| Each claim under "Existing behavior relied on" matches the code | ok / issue | |
| Each end follows its own rules (name the rules checked) | ok / issue | |
| All ends treat every field, error code and sequence the same way | ok / issue | |
| The code handles the owner's sample value of every config field | ok / issue / not applicable | |
| Repeated request and reconnect are safe | ok / issue / not applicable | |
| Nothing outside the tasks was changed; no generated output edited by hand | ok / issue | |
| No temporary change remains | ok / issue | |

### Checklist results

Counted over checks not covered by a waiver or deferral. Evidence files go in `evidence/`.

| ID | Result | Evidence |
|---|---|---|
| | passed / failed / cannot execute | <the value read or the log excerpt, in words; a file in evidence/ only where words cannot carry it; "injected" when judged by injection> |

### Ledger entries from this round

Each ID has a short row in `ledger.md`.

- Raised: <I-n, Q-n, ...>
- Re-verified and closed: <I-n, ...>
- Relied on: <W-n, D-n, local: name>

### Details

Under each ID, what its ledger row leaves out: evidence, reasoning, steps to reproduce. Omit an ID whose row says everything.

### Findings to merge

Only when the entry session said this stage runs in parallel with another. Findings are then listed here with temporary IDs `NEW-n` and not written to `ledger.md`; the entry session moves them into the ledger and replaces the IDs.

| Temporary ID | Kind and severity | Finding | Anchor | Owner |
|---|---|---|---|---|
| | | | | |

### Checks not executed here

| IDs | Why | Covered by |
|---|---|---|
| | <manual, another environment, missing capability> | <W-n, or the person who will run them> |
