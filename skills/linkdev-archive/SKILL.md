---
name: linkdev-archive
description: Archive a finished cross-end change - check every gate and the ledger, confirm delivery, carry open deferrals forward, delete the evidence screenshots and merge the specs into the permanent documents once the owner approves, and record manifest gaps and process problems found along the way. Use when QA has passed and a cross-end feature is being wrapped up.
---

# Archive (gate G11)

Read `../linkdev/references/principles.md` and `../linkdev/references/change-layout.md` first and load the manifest. This stage runs in the entry session.

## Steps

1. **Check the gates and the ledger.** Run `linkdev check` on the change directory. Then confirm:
   - every gate of the change's path before G11 is ticked (G1 through G10 on the full path; G2, G5, G8 and G10 on the light path), each unmet condition covered by a waiver or deferral named on the gate line;
   - the latest round of `review-code.md` and of `qa-report.md` has verdict `pass` (on the light path: of `acceptance.md`);
   - no question is waiting for the owner, no blocking or high issue is open, and every temporary change is removed;
   - every issue marked fixed was closed by a re-verification, not by the fixer;
   - when a regression or re-verification round ran less than every P0 case, a round after the last fix ran them all, or a waiver covers that;
   - no finding with a temporary ID `NEW-n` is left in a report;
   - no round is left unfinished, and every gate an amendment set back was earned again.
   If anything is not met, tell the owner what is missing and stop.
2. **Confirm delivery.** Go through the tasks tagged `[G11]` with the owner:
   - what is committed in each repository and what is not yet, and which files `linkdev state --since` lists as different from the state of the last passing round;
   - which ends have reached users and which have not, in the order the contract's compatibility section gives; an end still to be released is a deferral;
   - what the feature depends on outside the repositories (config data, remote config, published resources, switches) and whether it has shipped. If it has not, say plainly that the feature will not work or not appear until it does.
   Commit only when the owner asks, following each end's `commit` conventions.
3. **Carry deferrals forward.** Every deferral still open is copied to `deferred.md` in `spec.root`: what remains to be done, for which change, who does it and when. A deferred check is not finished work; say so in the summary.
4. **Summarize and ask for approval.** List for the owner: what was implemented, how the contract changed including amendments, what was waived, what is deferred and to whom, remaining medium and low issues. When the owner explicitly approves, write the confirmer and the date on the G11 line.
5. **Clean up the evidence files.** Delete the screenshots, recordings and other binary files in `evidence/` (in an older change the directory may have another name, such as `qa-evidence/`). They were working material for the reports and are not kept or committed. First make sure each report row that cites such a file also says in words what the file showed; add the missing words from the file before deleting it. Leave the file names in the reports as they are, and keep text evidence such as log excerpts and command output. Tell the owner how many files were deleted.
6. **Archive the specs.**
   - `openspec` engine: use its own archive skill or command.
   - `plain`: merge the content of `specs/` into `specs/` under `spec.root`, then move the change directory to `archive/<date>-<change-name>/` under `spec.root`.
7. **Check contract documents.** The contract source itself is the final authority on the contract. If the project also keeps protocol or config documentation, confirm it was updated with this change; tell the owner about anything that was not.
8. **Update the manifest and the rule files.** Whatever this change had to find out for itself belongs in the manifest for the next one: a GM command, a way to reset state, a runtime verification script, a capability this machine lacks, a closed gap, a constraint that had to be repeated in briefs (`constraints`). Update `linkdev.yaml` or `linkdev.local.yaml` and tell the owner what changed. Then:
   - go through the decisions of this change: each convention the owner set for later changes too must be in a rule file ("Conventions the owner sets" in `../linkdev/references/procedures.md`). List for the owner the ones that are not, with the wording to add;
   - if the ledger shows the same kind of temporary change (`T-n`) more than once, propose making it a standing debug means of the project and registering it in the manifest, or record it under `gaps` with the owner's answer.
9. **Record process problems.** Collect, as a few suggestions, the places where the workflow itself worked poorly in this change and give them to the owner to feed back into the workflow. Give with them the numbers of this change, counted from the ledger and the reports: issues by the stage that raised them and by the document they concern, rounds per report, the time each QA or acceptance round took, and which ends were handed to an implementing context. Do not edit the installed skill copies: `linkdev update` overwrites them.

## Do not

- Archive while gates are incomplete or the ledger has open questions. A change the owner stopped is not archived here: see "Stopping a change" in `../linkdev/references/procedures.md`.
- Archive without the owner's explicit approval.
- Commit without being asked.
- Commit screenshots or other binary evidence files, or leave them in the archived change.
