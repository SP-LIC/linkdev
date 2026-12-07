---
name: linkdev-onboard
description: Onboard a project to the linkdev cross-end workflow - explore each end and the shared contract source, generate the project manifest linkdev.yaml and the machine setup linkdev.local.yaml, and give a concrete solution for every onboarding gap. Use the first time a project uses the workflow, when switching projects, when a new team member or a new machine starts using it, or when the project structure changed and the manifest needs updating.
---

# Onboard a project

Goal: an accurate manifest, so that later stages need no prior knowledge of the project.

Read `../linkdev/references/principles.md` first. Templates: `../linkdev/templates/linkdev.yaml` and `../linkdev/templates/linkdev.local.yaml`.

## What goes in which file

| File | Content | Used by |
|---|---|---|
| `linkdev.yaml` | Project facts: which ends exist, rule entry points, generation and verification commands, integration and QA conditions, gaps | Everyone |
| `linkdev.local.yaml` | Where each repository is on this machine | One copy per user |

`linkdev.yaml` contains no machine paths. Where it must refer to a repository location it uses the placeholders `{end-name}`, `{contract}` and `{workspace}`. The environment (operating system, installed programs) is not written in any file, because users of the same project work in different environments; when a command needs a particular environment, write it as `run` with `needs`.

## Constraints

- Read each end's code; do not modify it. This stage writes only into the workspace: `linkdev.yaml`, `linkdev.local.yaml`, tools and documents that resolve gaps, and an `AGENTS.md` once the user agrees.
- Fill what cannot be found with `unknown` and record it under `gaps`. Do not guess.
- Project-specific content goes into the workspace only, never back into the workflow's own files.
- When resolving a gap needs a change in one of the repositories, propose the change and wait for the user's agreement before making it.

## Steps

1. **Locate every part.** Find out which ends exist, the directory of each, and the directory of the shared contract source. If a part is not reachable from the directories available now, ask the user where it is and ask for access. The workspace is, by default, a directory named `linkdev/` under the directory where the AI tool was started; create it there unless the user wants it elsewhere. Other repositories reach it through a `.linkdev-workspace` link, written by `linkdev init --workspace <path>` run in that repository. Write the locations into `linkdev.local.yaml`; prefer relative paths when the repositories sit at fixed positions relative to the workspace, so the file stays valid across operating systems.
2. **Explore each end.** Record for each:
   - Rule entry points: files in the root or subdirectories written for people or for AI, such as `AGENTS.md`, contribution guides, coding standards, review criteria.
   - Stack; how it is built or statically checked; how it is tested; how it is started locally; where its logs are.
   - Verification means and what each covers, in priority order. Mark a means the user insists on with the prefix `required:`.
   - Paths the AI must not modify: generated output, config maintained by others.
3. **Explore the shared contract source.**
   - Format and location of the protocol source; conventions for protocol codes, naming, error codes. When conventions are not written down, derive them from the existing files, write them into the manifest, and note that they are derived.
   - Format and location of the config source; whether a schema description exists; who maintains config data.
   - The generation entry point for each end: read the generator's source or documentation to learn the exact command it runs, the programs it needs, and the operating systems it works on.
   - Where each end's generated output is; whether there is a way to check that every end's output matches the source.
   - Agreements other than protocol and config: with more than two ends, look for message formats between servers, keys and structures in shared storage, and the like. Register them under `contract.others`.
4. **Explore specs and requirement sources.** Whether the project already uses a spec tool such as OpenSpec; where cross-end changes should live; where requirement documents usually are and how to read them. Watch for rules in any end that conflict with keeping cross-end changes in the workspace.
5. **Explore integration and QA conditions.** How the ends are started and connected; where test accounts come from; whether there is a way to set up data and state; whether there is a protocol test client that does not depend on the UI; whether there is built-in test automation, a case format, a list of errors known to be ignorable, popups that interrupt flows.
6. **Register project-specific definitions.** Put the location of any existing review, test-case generation or QA definition under `roles`. Register only; do not copy.
7. **Write `linkdev.yaml`.** Fill in the template. Write real commands wherever possible: a plain command when it runs anywhere; `run` with `needs` when it depends on an operating system or program; `manual` only when a person must do it. Do not turn a command into a manual step merely because the current machine cannot run it.
8. **Trial run.** Run once each command that has no side effects and whose `needs` the current environment satisfies, and tell the user the results. Do not run commands with side effects; confirm their wording with the user instead.
9. **Give a solution for every gap.** Listing gaps is not enough. For each one:
   - If it can be solved inside the workspace, solve it now: write a read-only check script, derive a written convention from existing files, consolidate scattered commands into one. Verify the result against the project's real files and register its usage in the manifest.
   - If it needs a change in a repository, write exactly what to change, where, and why, and wait for agreement.
   - If it needs a one-time preparation by a person (installing a program, connecting a tool), write the exact steps.
   - If it cannot be solved for now, write the interim practice and what it costs.
   Record each gap with the four fields of the template: what is missing, which stage it affects, the solution, the status.
10. **Write the workspace entry.** Ask the user whether to create `AGENTS.md` in the workspace from `../linkdev/templates/agents-snippet.md`, followed by the project's own conventions for this workflow (who starts programs, which verification is required, when a change counts as cross-end). Write it after they agree.
11. **Stop and wait for confirmation.** Explain section by section what was filled in, what is `unknown`, which gaps are resolved and which await the user's decision. Do not enter any other stage before the user confirms.

## Machine setup

Run this for a new team member, a new machine, or whenever `linkdev.local.yaml` is missing or a path in it no longer exists. The full onboarding is not repeated.

1. Read `linkdev.yaml` and list the repositories to locate: every end and the contract source.
2. Look at the usual relative positions first; ask the user about any that cannot be found.
3. Write `linkdev.local.yaml` and confirm each path is reachable.
4. Show the user every `needs` in the manifest, stating which ones the current environment satisfies and which it does not, and that the unsatisfied ones will be handed to a person to run.

## Updating the manifest

When the project structure changes, a gap is closed, or a stage finds the manifest out of step with reality, repeat the relevant steps and update the corresponding fields. Tell the user what changed.
