# Shared principles

Every stage follows these. Stage skills describe only what is specific to that stage. Procedures needed only at certain moments are in `procedures.md`; a stage skill says when to read them.

"The owner" means the person responsible for the change: the user.

## Twelve principles

1. **The manifest is the only source of project knowledge.** The workflow holds rules only. `linkdev.yaml` holds project facts and no machine paths; `linkdev.local.yaml` holds where each repository is on this machine and what this machine cannot do. Do not assume what they do not state: ask the owner, or record a gap. Loading the manifest means reading both files and, when the workspace has one, its `AGENTS.md`. What they list under `constraints` binds every session, stage sessions and sub-agents included, without being repeated in a brief.
2. **Contract first.** Anything that crosses ends is written into the contract and confirmed by the owner before any end's code changes. Generated output is never edited by hand.
3. **No guessing.** What the requirement does not state, including what a field means, is a question for the owner, not something to fill in. A statement about how existing code behaves is a guess until it carries the code it was read from or the record of a run that showed it.
4. **Verdicts derive from the issue list.** An open blocking issue means fail. Do not decide by impression.
5. **Every issue carries an anchor**: a document section, a file and line, or a case ID.
6. **State lives in files.** Progress is `gates.md` and `tasks.md`; questions, decisions, waivers and issues are `ledger.md`. Do not rely on session memory or a conversation summary.
7. **Review is separate from implementation.** Reviews, QA and acceptance run in a context that did not produce the work, and never edit what they review.
8. **Human gates cannot be skipped.** No reply does not mean approval.
9. **Decide once.** A check that cannot be done is put to the owner once, recorded as a waiver or deferral, and cited afterwards; no later stage raises it again. A verification means the manifest marks `required:` is the exception: if it is unavailable, stop. A means with a `fallback:` entry after it is already decided: use the fallback and state it in the report, as `procedures.md` says.
10. **Minimal scope.** Record problems found outside the change; do not fix them in passing.
11. **Design changes flow back.** The contract changes only through the owner's decision, and a convention the owner sets for later changes too is written into a rule file; see `procedures.md`.
12. **Describe capabilities, not tools.** Write "read the file", "run the command", never a call only one AI tool has.

## Language

These skills are in English. Write every document the workflow produces in the language of `project.doc_language`, translating template headings and labels. Keep unchanged in any language: file names; front-matter keys and values; gate IDs and the gate tags in `tasks.md`; ledger IDs; the fixed values in ledger tables (type, kind, severity, status, `yes`/`no`); the order of sections and columns in `ledger.md`; test case IDs; the temporary IDs `NEW-n`; `[manual]`; `LINKDEV-TEMP`; code identifiers. `linkdev check` relies on these.

## The ledger

Each change has one `ledger.md`, the single place for what would otherwise be scattered across reports and notes:

| Kind | ID | What it records |
|---|---|---|
| Question | `Q-n` | Something only the owner can answer. Open ones sit at the top |
| Decision | `D-n` | The owner's decision: an answer, an amendment to the contract, or an accepted deviation |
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
- A question for the owner is written to the ledger before the session stops. The entry session relays it and records the answer as a decision.
- Only one session at a time writes `ledger.md` and `gates.md`. When the entry session runs stages side by side, it says so in each brief. Such a stage leaves both files alone: it lists its findings in its own output under "Findings to merge" with temporary IDs `NEW-n`, and names the issues it confirmed fixed. When the stages end, the entry session moves the findings into the ledger, replaces the temporary IDs, and rewrites the "Now" block.
- Before stopping, every session rewrites the "Now" block: current stage, what was just done, what is next and who does it. That block plus the ledger must be enough for a session with no history to continue.

A stage that must be independent needs a **fresh context**, one that has not seen the producing conversation:

| Stage | Acceptable context |
|---|---|
| Full proposal review, full code review, QA round 1, acceptance round 1 | A new session |
| Intake, test cases and their updates, amendment reviews, re-verification rounds, review of a fix | A new session or a sub-agent |

How fresh stages are started with the tool in use is recorded under `fresh_context` in `linkdev.local.yaml`; follow it. A stage that needs a new session checks before it starts that it is running in the kind of context `fresh_context` asks for; if it is not, it reports that to the entry session and stops. Where it allows a sub-agent in place of a new session, the same conditions apply: the sub-agent is not a fork of the producing session, and its brief contains file paths and the stage skill, not a description of the work or of the expected result. Record who ran the stage in the report header. When independence could not be achieved, proceed and set `independent: false`.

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
| `conditional` | No open blocking issue, but something is unmet and not yet decided by the owner; each item is an open question |
| `fail` | At least one open blocking issue |

A blocking issue is closed only by re-verification in a context other than the fixer's, never by the fixer's own statement.

## Project-specific definitions

When the manifest registers the project's own review, test-case or QA definition under `roles`, apply it on top of the generic skill. Where they conflict the project definition wins, except that gates and output locations do not change, findings go into the ledger, and the same content is not kept in two formats.
