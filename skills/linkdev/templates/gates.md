# Gates - <change-name>

Path: full

## Now

Rewritten by every session before it stops, and by the entry session before it starts a stage or hands a step to the owner. Keep it to these four lines.

- Stage: <current gate and stage>
- Just done: <what the last session finished>
- Next: <the next action>
- Who acts: <owner | entry session | fresh context for <stage>, started <date and time>>

Open questions for the owner are at the top of `ledger.md`.

## Checklist

The first unticked gate is the current stage. When ticking, append the date; for human gates also who confirmed. A gate ticked with unmet conditions lists the waivers that cover them, written as `(with W-n)` using the real ID. A gate that an amendment set back and that was earned again says `(after D-n)`. This file holds no notes: record anything else in `ledger.md`.

- [ ] G1 Requirement intake: `intake.md` verdict is pass
- [ ] G2 Proposal complete: `proposal.md`, `contract.md`, `design.md`, `specs/`, `tasks.md` present; `linkdev check` clean
- [ ] G3 Test cases complete: `testcases.md`
- [ ] G4 Proposal review: `review-spec.md` verdict is pass
- [ ] G5 **Owner confirms the proposal** (confirmed by:  date:  )
- [ ] G6 Contract rollout: every task tagged `[G6]` ticked
- [ ] G7 Implementation per end: every task tagged `[G7]` ticked, including each end's verification tasks
- [ ] G8 Integration: every task tagged `[G8]` ticked, including the owner walkthrough; `integration.md` filled
- [ ] G9 Code review: `review-code.md` verdict is pass; no temporary change left
- [ ] G10 QA: `qa-report.md` verdict is pass
- [ ] G11 **Owner approves archiving** (confirmed by:  date:  ); every task tagged `[G11]` ticked
