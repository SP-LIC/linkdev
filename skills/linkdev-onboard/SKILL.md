---
name: linkdev-onboard
description: Onboard a project to the linkdev cross-end workflow - explore each end and the shared contract source, generate the project manifest linkdev.yaml and the machine setup linkdev.local.yaml, actually run the manifest's commands once, and give a concrete solution for every onboarding gap. Use the first time a project uses the workflow, when switching projects, when a new team member or a new machine starts using it, or when the project structure changed and the manifest needs updating.
---

# Onboard a project

Goal: an accurate manifest, so that later stages need no prior knowledge of the project and do not rediscover the same gaps.

Read `../linkdev/references/principles.md` and "Environment and commands" in `../linkdev/references/procedures.md` first. Templates: `../linkdev/templates/linkdev.yaml` and `../linkdev/templates/linkdev.local.yaml`.

## What goes in which file

| File | Content | Used by |
|---|---|---|
| `linkdev.yaml` | Project facts: which ends exist, rule entry points, generation and verification commands, integration and QA conditions, delivery, gaps | Everyone |
| `linkdev.local.yaml` | Where each repository is on this machine, and what this machine cannot do | One copy per user |

`linkdev.yaml` contains no machine paths. Where it must refer to a repository location it uses the placeholders `{end-name}`, `{contract}` and `{workspace}`. When a command needs a particular environment, write it as `run` with `needs`.

## Constraints

- Read each end's code; do not modify it. This stage writes only into the workspace: `linkdev.yaml`, `linkdev.local.yaml`, `.gitignore`, tools and documents that resolve gaps, and an `AGENTS.md` once the owner agrees.
- Fill what cannot be found with `unknown` and record it under `gaps`. Do not guess.
- Project-specific content goes into the workspace only, never back into the workflow's own files.
- When resolving a gap needs a change in one of the repositories, propose the change and wait for the owner's agreement before making it.
- Before proposing to add something to a repository, search it for an existing way to do the same thing.

## Steps

1. **Locate every part.** Find out which ends exist, the directory of each, and the directory of the shared contract source. If a part is not reachable from the directories available now, ask the owner where it is and ask for access. The workspace is, by default, a directory named `linkdev/` under the directory where the AI tool was started; create it there unless the owner wants it elsewhere. Other repositories reach it through a `.linkdev-workspace` link, written by `linkdev init --workspace <path>` run in that repository. Write the locations into `linkdev.local.yaml`; prefer relative paths when the repositories sit at fixed positions relative to the workspace, so the file stays valid across operating systems. Create `.gitignore` in the workspace containing the line `linkdev.local.yaml`, unless it is already ignored.
2. **Explore each end.** Record for each:
   - Rule entry points: files in the root or subdirectories written for people or for AI, such as `AGENTS.md`, contribution guides, coding standards, review criteria.
   - Stack; how it is built or statically checked; how it is tested; how it is started locally; where its logs are.
   - Verification means and what each covers, in priority order. Mark a means the owner insists on with the prefix `required:`. When the owner agrees that another means may stand in for one that is unavailable, list it right after that one with the prefix `fallback:` and say what it checks.
   - Paths the AI must not modify: generated output, config maintained by others.
   - Commit conventions: message format, hooks, what must go into a commit together; whether generated output and exported config are committed in this repository, by whom and in which flow, and which of them must go in as a complete set.
3. **Explore the shared contract source.**
   - Format and location of the protocol source; conventions for protocol codes, naming, error codes. When conventions are not written down, derive them from the existing files, write them into the manifest, and note that they are derived.
   - Format and location of the config source; whether a schema description exists; who maintains config data.
   - How config values that name a resource are resolved and loaded at runtime, with the code location (`contract.config.loading`). Proposals will check new config fields against this.
   - The generation entry point for each end: read the generator's source or documentation to learn the exact command it runs, the programs it needs, and the operating systems it works on.
   - Where each end's generated output is; whether there is a way to check that every end's output matches the source.
   - Agreements other than protocol and config: with more than two ends, look for message formats between servers, keys and structures in shared storage, and the like. Register them under `contract.others`.
4. **Explore specs and requirement sources.** Whether the project already uses a spec tool such as OpenSpec; where cross-end changes should live; where requirement documents usually are and how to read them. Watch for rules in any end that conflict with keeping cross-end changes in the workspace.
5. **Explore integration and runtime verification.** Fill every field of `integration`; each one left as `none` or `unknown` costs time at every later change, so ask the owner rather than leave it:
   - how the ends are started and connected;
   - test accounts: how to get one, how many can be had, what a run consumes;
   - the debug or GM commands: where the list is and the syntax of the ones used most;
   - how to bring an account into a given state, and how to reset one-time state so a flow can be run again;
   - how to shorten or skip waiting for a timer, a cooldown or a day change;
   - how to cause request failure, timeout, disconnect and reconnect;
   - how to read state and trigger actions in the running program without changing code, with a working example;
   - the environments tests run in, and what only each one can show.
6. **Explore QA and delivery.** Built-in test automation and its case format, errors known to be ignorable, popups that interrupt flows, how long a QA round may take; when commits are made and who decides; how each end reaches users and whether the ends can go live at the same moment; which uncommitted files change while the programs run or must not be read (`integration.state_ignore`); what a feature usually depends on outside the repositories (config data, remote config, published resources) and who ships it.
7. **Ask for the standing constraints.** What no session may run, touch or commit in this project, and what to do instead: a script that must not be used, a working copy that must not be updated, files that belong to someone else. Write them under `constraints`, one line each; those that hold only on this machine go under `constraints` in `linkdev.local.yaml`. Every stage reads them, so they are never repeated in a brief.
8. **Register project-specific definitions.** Put the location of any existing review, test-case generation or QA definition under `roles`. Register only; do not copy.
9. **Write `linkdev.yaml`.** Fill in the template. Write real commands wherever possible: a plain command when it runs anywhere; `run` with `needs` when it depends on an operating system or program; `manual` only when a person must do it.
10. **Run every command once.** For every command in the manifest:
   - no side effects and the environment satisfies its `needs`: run it now and record the result;
   - the environment does not satisfy its `needs`: say exactly what is missing and how to install it, and ask the owner to choose between installing it now and a standing decision. Record the decision under `unavailable` in `linkdev.local.yaml`;
   - it has side effects: do not run it; confirm its wording with the owner.
   A command that was never run successfully by anyone is a gap, not a fact.
11. **Give a solution for every gap.** Listing gaps is not enough. For each one:
    - If it can be solved inside the workspace, solve it now: write a read-only check script, derive a written convention from existing files, consolidate scattered commands into one. Verify the result against the project's real files and register its usage in the manifest.
    - If it needs a change in a repository, write exactly what to change, where, and why, and wait for agreement.
    - If it needs a one-time preparation by a person (installing a program, connecting a tool), write the exact steps.
    - If it cannot be solved for now, write the interim practice and what it costs.
    Record each gap with the four fields of the template: what is missing, which stage it affects, the solution, the status.
12. **Write the workspace entry.** Ask the owner whether to create `AGENTS.md` in the workspace from `../linkdev/templates/agents-snippet.md`, followed by the project's own conventions for this workflow (who starts programs, which verification is required, when a change counts as cross-end). Write it after they agree.
13. **Stop and wait for confirmation.** Explain section by section what was filled in, what is `unknown`, which commands ran and which did not, which gaps are resolved and which await the owner's decision. Do not enter any other stage before the owner confirms.

## Machine setup

Run this for a new team member, a new machine, or whenever `linkdev.local.yaml` is missing or a path in it no longer exists. The full onboarding is not repeated.

1. Read `linkdev.yaml` and list the repositories to locate: every end and the contract source.
2. Look at the usual relative positions first; ask the owner about any that cannot be found.
3. Write `paths` in `linkdev.local.yaml` and confirm each path is reachable. Make sure the workspace's `.gitignore` lists `linkdev.local.yaml`.
4. Probe every `needs` in the manifest on this machine, including whether the `linkdev` command itself can be run here. For each one not satisfied, tell the owner what is missing and how to install it, get their decision, and record it under `unavailable`. Later stages follow these entries and do not ask again.
5. Ask whether any constraint holds on this machine only, and record it under `constraints`.
6. Record under `fresh_context` whether the AI tool used on this machine can start a fresh context, a separate session or a sub-agent, by itself: `self`, or `owner` when it cannot and the owner has to open a session. Look at what the tool offers; ask the owner only if that does not settle it.

## Updating the manifest

When the project structure changes, a gap is closed, a missing capability is installed, or a stage finds the manifest out of step with reality, repeat the relevant steps and update the corresponding fields. Tell the owner what changed.
