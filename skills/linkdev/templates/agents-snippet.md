## Cross-end development workflow (linkdev)

Features that need several ends to change, or that change a shared contract (protocol, config structure), follow the linkdev workflow.

- Project manifest: `linkdev.yaml` holds which ends exist, their rule entry points, and the generation and verification commands. `linkdev.local.yaml` holds where each repository is on this machine and what this machine cannot do. Do not assume what they do not state.
- Entry point: use the `linkdev` skill. If the tool in use does not support skills, read `linkdev/references/without-skills.md` in the skills directory.
- A change that touches one end and leaves the contract alone follows that end's own process.
- Until the owner has confirmed the proposal (gate G5), do not modify any end's code or the shared contract source.
- Reviews and QA run in a fresh context, not the one that did the implementation, and never fix what they review.
- Only the session the owner talks to starts the next stage. A session started for one stage finishes that stage, writes its output, and stops.
- Questions, decisions, waivers and issues go into the change's `ledger.md`, not only into the conversation.
