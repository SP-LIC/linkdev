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

The same applies to `linkdev check`: if neither the AI's environment nor another one it can operate has the command, hand it to the owner and work from the output they return. Do not replace it with reading the files by eye.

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

The fixer marks an issue `fixed` and writes itself under "Fixed by", in the same words it would put in the `by` field of a report header. Only the re-verification marks it `closed`, naming its report file and round under "Closed by". If a reviewing session fixed something itself, it too writes itself under "Fixed by", records that as a decision of type deviation, and another context re-verifies it. `linkdev check` compares "Fixed by" with the `by` of the report named under "Closed by" and reports an issue that was fixed and re-verified by the same one.

## Changing the contract after confirmation

After G5 the contract changes only through a decision of the owner. For an amendment that keeps the scope (no message or end added or removed):

1. Record the owner's decision as `D-n`, type `amendment`, with the wording it replaces. Search the documents for the names of the messages, fields, error codes and config fields it touches, and list every place found under "Affects". That entry is the owner's confirmation; G5 stays ticked.
2. Update the contract.
3. Have a fresh context review only the amended parts and what consumes them. On the full path it appends an amendment round to `review-spec.md`; on the light path the amendment is checked at acceptance.
4. Update only the places in the other documents that state the replaced behavior; elsewhere, reference `D-n`. Untick tasks that must be redone; add tasks if needed.
5. Run `linkdev check` on the change and clear what it reports.
6. Regenerate anything generated from the contract source.

An amendment that changes the scope, or that the owner wants to look at as a whole, unticks G5 and goes through review and confirmation again. On the light path, an amendment that breaks the conditions for the light path switches the change to the full path.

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
