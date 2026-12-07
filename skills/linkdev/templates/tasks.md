# Tasks - <change-name>

Do them in order and tick each one the moment it is done. Each task names the file paths it touches and is sized to one change that builds and can be verified. Mark tasks a person must do with `[manual]`.

## 1. Contract rollout

- [ ] 1.1 Change the protocol source as `contract.md` says: <files>
- [ ] 1.2 Change the config structure as `contract.md` says: <files> (mark `[manual]` when a person fills in config data)
- [ ] 1.3 Run generation for every end
- [ ] 1.4 Check that every end's generated output matches the contract source, and that every end builds

## 2. <end name, first in the manifest's order>

- [ ] 2.1 
- [ ] 2.x Self-test: <which means verified what>

## 3. <end name, next in the manifest's order>

- [ ] 3.1 
- [ ] 3.x Self-test: <which means verified what>

## 4. Integration

- [ ] 4.1 Start and connect the ends as the manifest describes
- [ ] 4.2 Run the main flow and the normal path of every P0 case
- [ ] 4.3 Fill in `integration.md`

## 5. Wrap-up

- [ ] 5.1 Remove temporary files created by this change
- [ ] 5.2 Convert automatable P0 cases to the project's automation format (when the manifest registers one)
