---
name: linkdev-archive
description: Archive a finished cross-end change - check every gate, merge the specs into the permanent documents once a human approves, and record manifest gaps and process problems found along the way. Use when QA has passed and a cross-end feature is being wrapped up.
---

# Archive (gate G11)

Read `../linkdev/references/principles.md` and `../linkdev/references/change-layout.md` first and load the manifest.

## Steps

1. **Check the gates.** Read `gates.md`: G1 through G10 are all ticked or carry a skip the user agreed to. Also check:
   - every task in `tasks.md` is ticked, including `[manual]` tasks;
   - the latest round of `review-code.md` and of `qa-report.md` has verdict `pass`;
   - every case handed to a person in section 5 of `qa-report.md` has a result.
   If anything is not met, tell the user what is missing and stop.
2. **Summarize and ask for approval.** List for the user: what was implemented, how the contract changed, remaining medium and low issues, what was not verified because a capability was missing. When the user explicitly approves, write the confirmer and the date on the G11 line.
3. **Archive the specs.**
   - `openspec` engine: use its own archive skill or command.
   - `plain`: merge the content of `specs/` into `specs/` under `spec.root`, then move the change directory to `archive/<date>-<change-name>/` under `spec.root`.
4. **Check contract documents.** The contract source itself is the final authority on the contract. If the project also keeps protocol or config documentation, confirm it was updated with this change; tell the user about anything that was not.
5. **Update the manifest.** Where this change showed the manifest out of step with reality, or a gap was closed, update `linkdev.yaml` and tell the user what changed.
6. **Record process problems.** Collect, as a few suggestions, the places where the workflow itself worked poorly in this change (a stage's instructions were unclear, a kind of check was missing) and give them to the user to feed back into the workflow. Do not edit the installed skill copies: `linkdev update` overwrites them.

## Do not

- Archive while gates are incomplete.
- Archive without the user's explicit approval.
