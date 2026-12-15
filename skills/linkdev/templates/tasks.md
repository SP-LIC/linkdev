# Tasks - <change-name>

Do them in order and tick each one the moment it is done. Each task names the file paths it touches and is sized to one change that builds. Mark tasks a person must do with `[manual]`.

What a tick means:

- An implementation task is ticked when the code is written and builds; the tasks of contract rollout follow 1.4. It does not claim the code works.
- A verification task names the tasks it verifies and is ticked only with the evidence written under it: the means used and what was observed. If it cannot be done, leave it unticked and cite the waiver that covers it.

Each section heading carries the gate it belongs to. A gate is met when every task under its tag is ticked or covered by a waiver. On the light path, tag sections 1 to 4 `[G8]`.

## 1. Contract rollout [G6]

- [ ] 1.1 Change the protocol source as `contract.md` says: <files>
- [ ] 1.2 Change the config structure as `contract.md` says: <files> (mark `[manual]` when a person fills in config data)
- [ ] 1.3 Run generation for every end
- [ ] 1.4 Verify: every end's generated output matches the contract source. Build every end: one that fails only where existing code uses what the contract changed or removed is expected here; list those places, and the first task of that end's section restores its build
  - Evidence:

## 2. <end name, first in the manifest's order> [G7]

- [ ] 2.1 
- [ ] 2.9 Verify 2.1–2.x: <what is checked>
  - Evidence:

## 3. <end name, next in the manifest's order> [G7]

- [ ] 3.1 
- [ ] 3.9 Verify 3.1–3.x: <what is checked>
  - Evidence:

## 4. Integration [G8]

- [ ] 4.1 Start and connect the ends as the manifest describes
- [ ] 4.2 Main flow and the normal path of every P0 case
- [ ] 4.3 Error paths: every error code in the contract
- [ ] 4.4 Request failure, timeout, repeated request, reconnect
- [ ] 4.5 Fill in `integration.md`
- [ ] 4.6 [manual] Owner walkthrough: show the owner what `integration.md` lists under "Owner walkthrough"; record what they ask to change as decisions and make the changes

## 5. Delivery [G11]

- [ ] 5.1 Remove temporary files and every temporary change (`T-n` in the ledger)
- [ ] 5.2 Commit in each repository, when the owner asks: <repository: what goes into the commit>
- [ ] 5.3 Ship what the code depends on outside the repositories: <config data, remote config, published resources, or none>
- [ ] 5.4 Convert automatable P0 cases to the project's automation format (when the manifest registers one; under `[G8]` instead when `qa.automation` says they are replayed before QA)
