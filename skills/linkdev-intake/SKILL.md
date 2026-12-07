---
name: linkdev-intake
description: Requirement intake review - judge whether a requirement document is sufficient for every end to start design and development, find blocking issues, missing information and risks, and produce intake.md. Use before writing a cross-end proposal, or when a new requirement or game design document arrives.
---

# Requirement intake review (gate G1)

Decide whether the requirement can enter development. Do not design on the requirement owner's behalf.

Read `../linkdev/references/principles.md` first and load the manifest. Report template: `../linkdev/templates/review-report.md`, header `stage: intake`.

## Input

The requirement document as text, a path, or a link.

- If it is a link or lives on a document platform, read the body the way `spec.requirement_sources` describes.
- If the body cannot be read, produce a failing report whose blocking issue states that no reviewable body could be obtained, and why. Do not review from a title or summary.
- If the requirement is only spoken, or the change is very small, you may propose skipping this gate. Once the user agrees, write the reason on the G1 line of `gates.md`.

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
| Scope | Over-design; whether a minimal version that proves the core loop can be cut out |

## Steps

1. Confirm this session did not help write the requirement. If it did, suggest a fresh session; if the user insists, continue and set `independent: false`.
2. Read the whole body and check each dimension.
3. Classify the findings:
   - Blocking issues: design cannot start until resolved. State the issue, its anchor, the reason, and what to add.
   - Missing information: what the document does not say. Turn each item into a question the requirement owner can answer directly.
   - Risks: buildable, but cost or quality is uncertain. Give a severity.
   - Suggestions: not blocking.
   - Scope cuts: say only what can be removed; do not redesign.
4. Derive the verdict by the rules in `principles.md` and write `intake.md` in the change directory. If the change directory does not exist yet, create it as described in `../linkdev/references/change-layout.md` and create `gates.md` from the template.
5. If `roles.publish` is registered, also publish the report that way. A failed publish does not affect the report itself; state the reason.
6. On `pass`, tick G1. Otherwise give the questions to the user to pass on to the requirement owner, and re-verify once the document is updated.

## Do not

- Brainstorm ideas or add design detail.
- Assume missing content on the author's behalf.
- Modify the requirement document.
