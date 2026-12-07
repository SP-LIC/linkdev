# Shared principles

Every stage follows these. Stage skills describe only what is specific to that stage and do not repeat this file.

## Twelve principles

1. **The manifest is the only source of project knowledge.** The workflow contains rules only and no project information. Project information lives in two files: `linkdev.yaml` holds project facts (which ends exist, their rules, commands, verification means), is shared by everyone, and contains no machine paths; `linkdev.local.yaml` holds where each repository is on this machine, one copy per user. "The manifest" below means both together. Do not assume anything the manifest does not state: ask the user, or record it as a gap.
2. **Contract first.** Anything that crosses ends (protocol messages, protocol codes, error codes, sequencing, config structure) is written into `contract.md` and confirmed by a human before any end's code changes. Generated output is read-only; never edit it by hand.
3. **No guessing.** Behavior that the requirement or spec does not state is not filled in on the author's behalf and treated as defined. List it as missing information and turn it into a question the author can answer directly.
4. **Verdicts derive from the issue list.** If the list of blocking issues is not empty, the verdict is fail. Do not decide by overall impression.
5. **Every issue carries an anchor.** Point to something locatable: a document section or quoted fragment, a file path and line, a test case ID.
6. **State lives in files.** Progress is what `gates.md` and `tasks.md` say; decisions are written in `contract.md` and `design.md`. Do not rely on session memory. Anyone, with any tool, can pick up the work by reading the files.
7. **Review is separate from implementation.** Reviews and QA run in a fresh session that did not produce the work, reading only the specs and the result, not the implementation conversation. When that is not possible, proceed anyway and mark the report header as not independent.
8. **Human gates cannot be skipped.** A gate marked as waiting for human confirmation stops the work. No reply does not mean approval.
9. **Capabilities may degrade, but say so.** When the manifest declares a capability absent, follow the fallback and state in the output which path was actually taken and what was therefore not verified. Exception: when the manifest marks a verification means as `required:`, stop and tell the user if it is unavailable. Do not degrade and do not skip.
10. **Minimal scope.** Do only what belongs to this change. Record problems found outside its scope; do not fix them in passing.
11. **Design changes flow back.** When implementation shows that the contract or design must change: update the documents first and tell the user; a contract change needs human confirmation again; only then change code.
12. **Describe capabilities, not tools.** Documents and instructions say "read the file" or "run the command", never a call that only one AI tool has.

## Language

These skills are written in English. Write every document the workflow produces in the language given by `project.doc_language` in the manifest, translating template headings and table labels into that language. Keep these unchanged in any language: file names, front-matter keys and values, gate IDs (`G1` … `G11`), item IDs (`B-001`, `TC-…`), the task marker `[manual]`, and code identifiers.

## Environment and commands

The environment is not fixed: on the same project one person works on Windows, another on Linux or inside a virtual machine. So the environment is not written in the manifest. Check it at the start of each session:

- which operating system this is;
- whether every path in `linkdev.local.yaml` is reachable;
- whether each verification means marked `required:` is connected.

Handle each command in the manifest according to its form:

| Form | Handling |
|---|---|
| A plain command | Run it and check the result. |
| `run` with `needs` | First confirm the current environment satisfies `needs` (operating system, installed programs, connected tools). If it does, run the command. If it does not, hand the command to the user as written, wait for them to run it and report back, then check the output. |
| `manual` | Stop, give the user the steps as written, wait for them to confirm completion, then check the output. |
| `none` | Follow the fallback and state in the output what was not verified. |

Replace `{end-name}`, `{contract}` and `{workspace}` in commands with the paths from `linkdev.local.yaml`. When handing a command to the user, write the paths the way their system writes them. When unsure whether the environment satisfies `needs`, probe with a command that has no side effects (for example, print a program's version). Do not guess. Do not skip a command because the environment does not satisfy it, and do not force it to run there.

## Issue severity

| Severity | Meaning | Handling |
|---|---|---|
| Blocking | The next stage cannot start until this is resolved: cannot be implemented, ends understand the contract differently, a mandatory rule is violated without an exemption, a key flow is missing, a P0 test case fails | Must be fixed and re-verified |
| High | Work can continue, but this must be resolved, or explicitly accepted by a human, before a named gate | State the deadline gate |
| Medium | Should be handled; does not block | Record |
| Low | Suggestion | Record |

## Verdicts

| Verdict | Condition |
|---|---|
| `pass` | No blocking issues, and no high-severity issue that must be clarified before the next stage |
| `conditional` | No blocking issues, but there are high-severity issues or unfinished human items, each with a stated follow-up |
| `fail` | At least one blocking issue |

## Re-verification

After fixes, re-verification does two things only: confirm item by item that the previous round's issues are resolved, and check that the fixes introduced nothing new. Increase `round` in the report header by one and keep the previous round's content.

## Project-specific definitions

When the manifest registers the project's own review, test-case or QA definition under `roles`, read the generic skill first, then the project definition, and apply the project definition on top. Where they conflict the project definition wins, but gates and the location of output files do not change.
