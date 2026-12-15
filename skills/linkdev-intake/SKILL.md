---
name: linkdev-intake
description: Requirement intake review - judge whether a requirement document is sufficient for every end to start design and development, confirm what every config field means with a real sample value, find blocking issues, missing information and risks, and produce intake.md. Use before writing a cross-end proposal, or when a new requirement or game design document arrives.
---

# Requirement intake review (gate G1)

Decide whether the requirement can enter development. Do not design on the requirement owner's behalf.

Read `../linkdev/references/principles.md` first and load the manifest. Report template: `../linkdev/templates/review-report.md`, header `stage: intake`. Findings go into the change's `ledger.md` (template `../linkdev/templates/ledger.md`); the report lists their IDs. When the entry session said this stage runs in parallel with another, findings go into the report instead; see "Sessions" in `principles.md`.

## Input

The requirement document as text, a path, or a link.

- If it is a link or lives on a document platform, read the body the way `spec.requirement_sources` describes.
- If the body cannot be read, produce a failing report whose blocking issue states that no reviewable body could be obtained, and why. Do not review from a title or summary.
- If the requirement is only spoken, or the change is very small, you may propose skipping this gate. Record the owner's agreement as a waiver and tick G1 with it. The config check below is still done, in the proposal.

## Pass criterion

Can the developers of every end start designing from this document without asking further questions? If not, it fails.

## Dimensions

| Dimension | What to check |
|---|---|
| Completeness | Missing flows; undefined states, branches, error cases |
| Determinism | Wording with no decision rule, such as "as appropriate", "depending on the situation", "most likely"; whether each rule has a clear input, condition and output |
| Consistency | Contradictions; conflicting numbers, rules, trigger conditions |
| Feasibility | Whether it can be built given each end's stack in the manifest and the limits stated in each end's rules; reliance on high-risk capabilities |
| Ownership | Whether it is clear which end is responsible for each rule and whose data is authoritative; what needs config support |
| UI and entry | For a feature with UI: whether there is a layout for each screen and a stated place for its entry point; which mechanism text shown to the user goes through. Each one missing is a question that says which part it holds back |
| Config fields | See below |
| Scope | Over-design; whether a minimal version that proves the core loop can be cut out |

## Config fields

Misreading one config field is the most expensive mistake this workflow has seen: it surfaces after QA. For every config field the feature reads or adds:

1. List the field: table, name, and what the document says it means.
2. Require a **real sample value** from the owner, exactly as it will be filled in. A description is not a sample. Without one, raise a blocking question.
3. Find the **precedent**: an existing field of the same kind in the project. Read how it is filled in (the generated config data) and how the code resolves and loads it (`contract.config.loading` in the manifest, and the code itself). Record the file and function.
4. Check the sample against the precedent: would the existing loading path handle this value as it stands? If not, say so now: either the format or the code must change, and that is the owner's decision.
5. Establish **where it goes**: the source table each new row is written into, with a precedent row. Check every identifier the feature allocates (a feature number, a table ID, a protocol code) against the latest version of the source, not the local copy; if this session cannot bring the copy up to date, ask the owner to confirm the identifiers are free.

Never settle the meaning or format of a field by your own reading, however natural it seems.

## Steps

1. Confirm this context did not help write the requirement. If it did, suggest a fresh one; if the owner insists, continue and set `independent: false`.
2. If the change directory does not exist yet, create it as described in `../linkdev/references/change-layout.md`, with `gates.md` and `ledger.md` from the templates.
3. Read the whole body and check each dimension, including every config field.
4. Record the findings in the ledger:
   - Blocking issues: design cannot start until resolved. State the issue, its anchor, the reason, and what to add.
   - Missing information: what the document does not say. Each item is a question (`Q-n`) the requirement owner can answer directly.
   - Risks: buildable, but cost or quality is uncertain. Give a severity.
   - Suggestions and scope cuts: not blocking. Say only what can be removed; do not redesign.
5. Derive the verdict by the rules in `principles.md` and write `intake.md`: scope, verdict, the dimension table, the config field table, and the ledger IDs raised.
6. If `roles.publish` is registered, also publish the report that way. A failed publish does not affect the report itself; state the reason.
7. On `pass`, tick G1. Update the "Now" block of `gates.md` and stop. Open questions are put to the owner by the entry session; re-verify once the document is updated or the questions are answered.

## Do not

- Brainstorm ideas or add design detail.
- Assume missing content on the author's behalf.
- Modify the requirement document.
