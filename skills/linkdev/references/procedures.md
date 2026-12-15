# Procedures

Read the section a stage skill points to; the others are not needed for that stage.

## Environment and commands

The environment is not fixed: on the same project one person works on Windows, another on Linux or inside a virtual machine. At the start of a session that runs commands, check which operating system this is, whether every path in `linkdev.local.yaml` is reachable, what it lists under `unavailable`, and whether each verification means marked `required:` is connected.

Handle each command in the manifest by its form:

| Form | Handling |
|---|---|
| A plain command | Run it and check the result |
| `run` with `needs` | If the environment satisfies `needs`, run it. If not, and `unavailable` holds the owner's decision for it or the end's `verify` has a `fallback:` entry for the missing means, follow that without asking. Otherwise hand the command to the owner as written, wait for the result, then check the output |
| `manual` | Give the owner the steps as written, wait for them to confirm, then check the output |
| `none` | Follow the fallback and state in the output what was not verified |

Replace `{end-name}`, `{contract}` and `{workspace}` with the paths from `linkdev.local.yaml`. When handing a command to the owner, write paths the way their system writes them. When unsure whether the environment satisfies `needs`, probe with a command that has no side effects. Do not guess, and do not force a command to run where it cannot.

Do not assume how many machines there are: one person has a single machine, another works only inside a virtual machine, a third uses two environments side by side. Look for a place to run a command in this order: where the AI runs, if the command can run there; another environment the AI can operate, if the command cannot run here or is clearly too slow here; the owner, only when neither works. What this machine does is recorded in `linkdev.local.yaml`.

The same applies to `linkdev check` and `linkdev state`: if neither the AI's environment nor another one it can operate has the command, hand it to the owner and work from the output they return. Do not replace it with reading the files by eye.

## Substituted verification means

Each end's `verify` lists its means in priority order. An entry may carry one of two prefixes:

- `required:` the means must not be replaced. If it is unavailable, stop and tell the owner.
- `fallback:` the owner has already agreed that this entry stands in when the entry before it is unavailable. Use it and continue without asking. The same holds for a command whose `needs` names that unavailable means.

A stage that used a fallback writes into its output, under the heading or line the template has for it:

- which means was unavailable, why (not connected, program not open, tool group not enabled), at which stage and on which date;
- what the fallback actually checked: what was searched or which command was run, and each result;
- what was therefore not verified, item by item.

A fallback proves only what it actually checked. A verification task, case or check that needs the unavailable means stays unticked or is recorded as not executed, is listed among what the report did not cover, and is run when the means is available again. It is never recorded as passed.

## Verification without changing code

To reach a state or trigger a path during self-test, integration, QA or acceptance, prefer in this order:

1. The project's own means in the manifest: `state_setup`, `gm_commands`, `state_reset`, `time_control`, `fault_injection`.
2. Reading and writing state and dispatching events in the running program through `integration.runtime_inspection`. No source file changes.
3. A temporary code change, only when 1 and 2 cannot do it. Put a comment containing `LINKDEV-TEMP` on every changed line, record it as `T-n` with the files, and remove it before code review (before acceptance on the light path). One still present then is a blocking issue.

Scripts for runtime verification that will be useful again go into `tools/` in the workspace and are registered in the manifest, not into a temporary directory.

State altered in a shared running program to reach a path (a shortened timer, a switched setting, an account others rely on) is put back before the round ends. What could not be put back is named in the "Now" block.

## Fixing and re-verifying

| Situation | Who fixes | Who re-verifies | Scope |
|---|---|---|---|
| Proposal review finds issues | The proposal author (entry session) | A fresh context other than the fixer | The issues raised, and every document the fix touched |
| Code review finds issues | The implementing session | A fresh context other than the fixer | The issues raised, and the diff of the fix |
| QA finds a defect | The implementing session | First a review of the fix diff, then QA regression | Fix diff; then the regression scope below, set by the review of the fix |
| Acceptance (light path) finds issues | The implementing session | A fresh context other than the fixer | Fix diff; then the regression scope below, set by that context once it has read the diff |
| The contract is amended after G5 | The entry session | A fresh context | The amended parts and everything that consumes them |

Keep these rounds narrow. The brief names the issue IDs and the files of the fix, and the round reads those, not the whole change. Cases a review only suggests rerunning are not run unless the owner asks.

**Regression scope.** How much is run again depends on what the fix touches, not on how it is described. Whoever reviews the fix diff puts the fix in the last row of the table that applies and names the cases in the report; when unsure between two rows, the later one. The owner may widen the scope.

| The fix touches | The regression runs |
|---|---|
| Only what is shown, where a text comes from, or an asset: no request, no handling of a response, no stored data | The failed cases and the cases it touches, which may be judged by injection (see "Keeping a round short"), and the main flow once |
| The logic of one end | The failed cases, the cases it touches, and the P0 cases that pass through the changed code |
| The contract, data a server stores, or sequencing between ends | The failed cases, the cases it touches, and every P0 case |

A change whose regression ever ran less than every P0 case runs them all once after its last fix and before G11, unless the owner waives that. Where `qa.automation` in the manifest says P0 cases are replayed unattended, every row runs all of them.

The fixer marks an issue `fixed` and writes itself under "Fixed by", in the same words it would put in the `by` field of a report header. Only the re-verification marks it `closed`, naming its report file and round under "Closed by". For a defect QA raised, that re-verification is the regression round that ran its cases again: the review of the fix confirms the change and sets the regression scope, and leaves the issue `fixed`. If a reviewing session fixed something itself, it too writes itself under "Fixed by", records that as a decision of type deviation, and another context re-verifies it. `linkdev check` compares "Fixed by" with the `by` of the report named under "Closed by" and reports an issue that was fixed and re-verified by the same one.

**When the fixer disagrees.** A fixer who holds that an issue is not a problem changes nothing for it, adds the reason to its ledger row in one sentence and leaves it `open`. The next re-verification round covers disputed issues along with fixed ones, and keeps it or marks it `withdrawn`, naming the report and round under "Closed by". When no round is due, or the round keeps it and the fixer still disagrees, the entry session puts it to the owner as a question, and the answer is named there instead. The fixer never withdraws an issue.

**When it does not converge.** When the same issue comes back a second time, from re-verification, from the review of its fix or from regression, or the third round in a row of one report raises a new blocking issue, the entry session stops fixing and puts to the owner, as a question, what keeps failing and where it thinks the cause lies: in the fix, in the document underneath, or in the issue itself.

## The state a round ran against

Where work is not committed as it goes, a commit does not say what a round saw. `linkdev state --save <label>` records, for every repository, its commit and the hash of each file not committed; `linkdev state --since <label>` lists the files whose content differs from that record. It names files, not lines, and touches no repository; files under `integration.state_ignore` in the manifest are left out. It reads the git repositories listed under `paths` in `linkdev.local.yaml`; what is kept elsewhere or under another version control is not covered. Save and compare in the same environment: where there are several, the one commits are made in.

- A code review, QA or acceptance round saves the state when it starts, under a label naming the stage and the round, and writes the label into its report. A QA or acceptance round compares again before it ends. A file that changed during the round, other than through the round's own temporary changes, is reported to the entry session; the change is then reviewed as a fix is, and that review names the cases to run again.
- A re-verification or a review of a fix compares with the state of the round before and reads every file listed, not only the files the fixer named. A changed file that no fix and no decision accounts for is an issue.
- After the commits of delivery, compare with the state of the last passing round. A recorded file whose content differs was changed after it was tested: tell the owner.

## Changing what was confirmed

After G5, what the owner confirmed changes only through a decision of the owner: the contract, the behavior the specs state, the design, or how something authored looks. Each such decision is an amendment, whether or not it touches the contract.

Before recording one, tell the owner what it sets back: the tasks to redo, the gates it unticks, the cases to run again, and roughly how many review and QA rounds that means.

For an amendment that keeps the scope (no message or end added or removed):

1. Record the owner's decision as `D-n`, type `amendment`, with the wording it replaces. Search the documents for the names of the messages, fields, error codes and config fields it touches, and list every place found under "Affects". That entry is the owner's confirmation; G5 stays ticked.
2. Update the document that holds the amended content in full: the contract, the specs or the design.
3. Have a fresh context review only the amended parts and what consumes them. On the full path it appends an amendment round to `review-spec.md`; on the light path the amendment is checked at acceptance. On the full path, code that follows the amendment waits for that round to pass.
4. Update only the places in the other documents that state the replaced behavior; elsewhere, reference `D-n`. On the full path the cases are updated by `linkdev-testcases` in a fresh context. Untick the tasks that must be redone, verification tasks included; add tasks if needed. Evidence under an unticked task, and its row in `integration.md`, no longer counts and is replaced when the task is done again.
5. Untick the gates the amendment sets back, by the table below. Each is ticked again, with `(after D-n)` on its line, when its condition holds once more.
6. Run `linkdev check` on the change and clear what it reports.

| The amendment changes | Set back | Ticked again when |
|---|---|---|
| Documents only, so that they say what the code already does | Nothing | The amendment review is enough |
| Behavior or design of an end; nothing is generated again from the contract source | G7 and G8 as far as their tasks were unticked; G9 and G10 when already ticked | The tasks are done; G9 by a review of the amendment's diff, G10 by a regression whose scope that review sets as "Regression scope" says, the amendment standing where the fix stands |
| Anything generated from the contract source: protocol, config structure or config data | The same, and G6 | The same, after generation ran again and every end's output was checked against the contract source |

On the light path G6, G7 and G8 are the one gate G8, and G10 is ticked again by an acceptance round over the amendment's diff.

An amendment that changes the scope, or that the owner wants to look at as a whole, unticks G5 and goes through review and confirmation again. On the light path, an amendment that breaks the conditions for the light path switches the change to the full path.

A new version of the requirement document is not taken in silently. The entry session lists what differs from the version the proposal names as its source and puts the differences to the owner together: taken into this change, left for a later one, or not adopted. The answer is one decision naming each difference and what becomes of it, and the proposal's requirement source is updated to the new version. Before G5 what is taken changes the proposal; after G5 it is amended in, and the differences taken may share one `D-n`. Intake is not run again unless the owner asks.

## An end that cannot be changed now

When one end cannot be changed for now (it belongs to someone else, it is frozen, this machine has no access to it), the change need not wait. The owner defers that end's tasks, generation for it included when its repository cannot be written, with a `W-n` naming who does them and when; that person gets `contract.md` and the protocol-level cases.

The other ends go on, whatever the manifest's `order`. Their integration tasks and end-to-end cases run against a stand-in: the responses and pushes of the missing end are injected exactly as the contract states them, through `integration.fault_injection` or `integration.runtime_inspection`, and every row judged that way says "stand-in". Where the manifest has neither means, those tasks and cases are deferred with the end. A stand-in shows that one end follows the contract, not that the ends work together. The gates are ticked `(with W-n)`, and the change stays in `changes/` unless the owner archives it with the deferral carried forward.

When the missing end arrives: its tasks, a code review round over it and over the consistency across ends, and the cases judged against the stand-in run again with the real end, before the feature reaches users. The gates stay ticked; what this finds is handled as issues.

## Keeping a round short

For QA, acceptance, and their regression rounds.

- **Budget.** Before executing, write down how long the round should take: `qa.round_budget` in the manifest, or the round's own estimate when that is `none`. When the round passes it, write what is done and what is left into the report and tell the entry session before going on.
- **No waiting on real time.** Do not wait out a timer, a cooldown or a day change. Shorten it with `integration.time_control`. If the manifest has no means for it, stop and tell the entry session before waiting.
- **A free environment.** Before operating programs other people may be using, ask once whether they are free for the length of the round.
- **Injected results.** When a fix changed only what is displayed or where a text comes from, and the review of the fix confirms that, the affected cases may be judged by injecting the response or the state rather than building real state again. Say so in the result row.
- **Evidence in words.** A value read from the running program or a log is the evidence; write it into the result row. Save a screenshot only where words cannot carry what it shows.

## Conventions the owner sets

A review enforces only what is in a rule file. When a decision of the owner states a rule that later changes must follow too (how something is named or structured, where something is put), the entry session proposes, with the decision, the wording and the file to write it into: the end's rule file, or `AGENTS.md` in the workspace when the end's rule files are not the AI's to change. It writes it once the owner agrees and names the file under "Affects".

## Work done ahead of a gate

When a gate's work was done before the gates in front of it were ticked (the owner imported config before confirming the proposal, for example), record it as a decision of type deviation. The gate's checks are not skipped: when the change reaches that gate, check what was done early against the documents as they stand then, and redo what no longer matches.

## Taking up a change again

A session that continues a change it did not just work on, or whose conversation the tool has summarized, does not trust the "Now" block alone: a session that was cut off had no chance to rewrite it. Before anything else:

1. Run `linkdev check` on the change, and `linkdev state --since` with the last saved label when there is one.
2. Compare the files with each other and with the code: a round section later than its report's header was not finished; a task may be done in the code but unticked, or ticked but not in the code; a file may have changed that no task, fix or decision accounts for; a temporary change or altered runtime state may not be put back.
3. When the "Now" block says a stage was started and its report holds no finished round since, find out whether it is still running before starting it again; where that cannot be told, ask the owner.
4. Tell the owner what does not match, and settle it before continuing.

An unfinished round is continued by a fresh context from the rows its report already holds. It does not start over: it adds its own brief and name to the round's scope lines and saves the state under a new label.

## Stopping a change

The owner may stop a change at any gate. Record the decision as `D-n`, type deviation, then list for the owner, per repository, what the change left there: changed files, generated output, config rows, edits to the contract source, temporary changes, and state it altered in shared running programs. The owner decides for each whether it stays or is reverted; revert only what they name, and build each end that was reverted. Write `Stage: stopped` in the "Now" block. A change stopped for good is moved to `archive/` by the entry session without merging its specs, its binary evidence deleted as at archive; its open questions, issues and deferrals lapse with it. One that is only paused stays in `changes/` and is taken up as the section above says.
