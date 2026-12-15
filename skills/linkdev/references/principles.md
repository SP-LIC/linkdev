# Shared principles

Every stage follows these. Stage skills describe only what is specific to that stage. Procedures needed only at certain moments are in `procedures.md`; a stage skill says when to read them.

"The owner" means the person responsible for the change: the user.

## Twelve principles

1. **The manifest is the only source of project knowledge.** The workflow holds rules only. `linkdev.yaml` holds project facts and no machine paths; `linkdev.local.yaml` holds where each repository is on this machine and what this machine cannot do. Do not assume what they do not state: ask the owner, or record a gap. Loading the manifest means reading both files and, when the workspace has one, its `AGENTS.md`. What they list under `constraints` binds every session, stage sessions and sub-agents included, without being repeated in a brief.
2. **Contract first.** Anything that crosses ends is written into the contract and confirmed by the owner before any end's code changes. Generated output is never edited by hand.
3. **No guessing.** What the requirement does not state, including what a field means, is a question for the owner, not something to fill in. A statement about how existing code behaves is a guess until it carries the code it was read from or the record of a run that showed it.
4. **Verdicts derive from the issue list.** An open blocking issue means fail. Do not decide by impression.
5. **Every issue carries an anchor**: a document section, a file and line, or a case ID.
6. **State lives in files.** Progress is `gates.md` and `tasks.md`; questions, decisions, waivers and issues are `ledger.md`. Do not rely on session memory or a conversation summary; after the tool has summarized the conversation, read these files again before going on.
7. **Review is separate from implementation.** Reviews, QA and acceptance run in a context that did not produce the work, and never edit what they review.
8. **Human gates cannot be skipped.** No reply does not mean approval.
9. **Decide once.** A check that cannot be done is put to the owner once, recorded as a waiver or deferral, and cited afterwards; no later stage raises it again. A verification means the manifest marks `required:` is the exception: if it is unavailable, stop. A means with a `fallback:` entry after it is already decided: use the fallback and state it in the report, as `procedures.md` says.
10. **Minimal scope.** Record problems found outside the change; do not fix them in passing.
11. **Design changes flow back.** What the owner confirmed changes only through the owner's decision, and a convention the owner sets for later changes too is written into a rule file; see `procedures.md`.
12. **Describe capabilities, not tools.** Write "read the file", "run the command", never a call only one AI tool has.

## Language

These skills are in English. Write every document the workflow produces in the language of `project.doc_language`, translating template headings and labels. Keep unchanged in any language: file names; front-matter keys and values; gate IDs and the gate tags in `tasks.md`; ledger IDs; the fixed values in ledger tables (type, kind, severity, status, `yes`/`no`); the order of sections and columns in `ledger.md`; test case IDs; the temporary IDs `NEW-n`; `[manual]`; `LINKDEV-TEMP`; code identifiers. `linkdev check` relies on these.

## The ledger

Each change has one `ledger.md`, the single place for what would otherwise be scattered across reports and notes:

| Kind | ID | What it records |
|---|---|---|
| Question | `Q-n` | Something only the owner can answer. Open ones sit at the top |
| Decision | `D-n` | The owner's decision: an answer, an amendment to what was confirmed, or an accepted deviation |
| Waiver | `W-n` | A check the owner agreed to skip (waiver) or postpone (deferral), with exactly what it covers |
| Issue | `I-n` | A finding of a review, QA or acceptance, with severity, owner end and status |
| Temporary change | `T-n` | Code changed only to make verification possible, to be removed |

- Record a thing once, in the ledger. Other documents refer to it by ID and do not restate it.
- A row is one or two sentences: the conclusion and its anchor. The evidence, the reasoning and the steps to reproduce are in the report of the round that raised it, under the row's ID; what a decision changes in detail is in the documents it amends.
- Read the open questions, the decisions and the waivers. Search the issues by ID or keyword; do not read them through. Search before raising anything: if it is there, cite it.
- A decision that replaces earlier wording lists that wording, as the exact phrases and never as an ID, so `linkdev check` can find leftovers.
- `gates.md` holds no notes.

## Sessions

- The **entry session** is the one the owner talks to. Only it, or the owner, starts a stage.
- A **stage session** (a session or sub-agent started for one stage) does that stage, writes its output, updates the "Now" block of `gates.md`, and stops. It never starts another stage and never fixes what it reviewed.
- An **implementing context** is a session or sub-agent to which the entry session hands the implementation of one end, or a larger fix in it. It does that work, ticks its tasks, and stops. Contract rollout, integration and the owner walkthrough stay with the entry session. Where a skill says "the implementing session", it means whichever of the two did the work.
- A question for the owner is written to the ledger before the session stops. The entry session relays it and records the answer as a decision.
- Only one session at a time writes `ledger.md` and `gates.md`. When the entry session runs stages side by side, it says so in each brief. Such a stage leaves both files alone: it lists its findings in its own output under "Findings to merge" with temporary IDs `NEW-n`, and names the issues it confirmed fixed. When the stages end, the entry session moves the findings into the ledger, replaces the temporary IDs, and rewrites the "Now" block.
- Before stopping, every session rewrites the "Now" block: current stage, what was just done, what is next and who does it. The entry session also rewrites it, with the time, before it starts a stage or hands a step to the owner. That block plus the ledger must be enough for a session with no history to continue.
- A stage writes each finding or result into its report when it has it, and the report header when the round ends. A round that was cut off then shows as a round section later than the header, and is continued from what the report holds.

A stage that must be independent needs a **fresh context**. That is a set of conditions on the result, not a way of starting it:

- It has not seen the conversation that produced the work and is not a fork of that session.
- Its brief holds file paths, the stage skill, the scope of the round and whether it runs beside another stage, and nothing about what the work contains or what the result should be. The stage copies the brief it received into its report, word for word.
- The report header records who ran the stage. When independence could not be achieved, proceed and set `independent: false`.
- Whoever fixed an issue does not re-verify it.

How a fresh stage is started is the entry session's choice: a new session or a sub-agent, one stage at a time or several side by side, on which model. It chooses by what the tool in use can do, how long the stage will run and whether the owner wants to watch it. It does not ask the owner, and no choice is a deviation. `fresh_context` in `linkdev.local.yaml` records one fact, whether the AI tool on this machine can start a fresh context itself; where it cannot, the entry session asks the owner to open a session for the stage.

## Waivers and deferrals

- Both are `W-n` entries decided by the owner, each stating which checks, cases or tasks it covers. A deferral also names who will do the check and when.
- A gate may be ticked when every condition it still misses is covered. Write the IDs on the gate line.
- What is covered is not a failure. A verdict is computed over what is not covered.
- A capability this machine lacks is recorded once under `unavailable` in `linkdev.local.yaml` with the owner's decision. Stages cite it as `local: <name>`.

## Severity and verdicts

| Severity | Meaning |
|---|---|
| Blocking | The next stage cannot start: cannot be implemented, ends understand the contract differently, a mandatory rule is violated, a key flow is missing, a P0 case fails. Must be fixed and re-verified |
| High | Must be resolved, or accepted by the owner, before a named gate |
| Medium, low | Recorded; does not block |

| Verdict | Condition |
|---|---|
| `pass` | No open blocking issue, and nothing unmet that is not covered by a waiver or deferral |
| `conditional` | No open blocking issue, but something is unmet: a check not done that the owner has not decided about, which is an open question, or a high issue to be resolved before this gate that is neither closed nor accepted |
| `fail` | At least one open blocking issue |

A blocking issue is closed only by re-verification in a context other than the fixer's, never by the fixer's own statement.

## Project-specific definitions

When the manifest registers the project's own review, test-case or QA definition under `roles`, apply it on top of the generic skill. Where they conflict the project definition wins, except that gates and output locations do not change, findings go into the ledger, and the same content is not kept in two formats.
