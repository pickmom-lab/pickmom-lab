# PICKMOM LAB — repository development rules

These rules apply to all work in this repository. For application work, also read `pickmom-web/AGENTS.md`, including its Next.js instructions.

## Start every development session
Read the following tracked documents before changing code or proposing a new implementation:
- [MASTER_SPEC](pickmom-web/docs/MASTER_SPEC.md) — approved end-to-end product requirements.
- [ROADMAP](pickmom-web/docs/ROADMAP.md) — sequence and next task.
- [FEATURE_MATRIX](pickmom-web/docs/FEATURE_MATRIX.md) — actual implementation, tests, real-world verification and deployment state.
- [ACCEPTANCE_TEST](pickmom-web/docs/ACCEPTANCE_TEST.md) — acceptance criteria.
- [DECISIONS](pickmom-web/docs/DECISIONS.md) — changes and their rationale.
- [Travel detailed spec](pickmom-web/docs/TRAVEL_TOPIC_STABILITY_SPEC.md) — existing travel-specific constraints.

Check the actual branch, open PRs, current source and CI; never infer completion from prior chat, roadmap or a screenshot. State the affected feature/test IDs and current step. If a requirement conflicts, follow the latest explicitly approved decision for that specific scope; preserve all unaffected behavior. Ask only for material unresolved decisions. Treat inferred implementation details as proposals, not user approval.

## Non-negotiable constraints
- Preserve existing screens, approved functionality, projects, user edits, photos, publication/queue/metrics records and storage compatibility. No unrelated redesign or removal.
- Optimize the complete workflow, not one screen in isolation. Prefer minimal clicks, mobile-first and bounded data/API usage. Separate travel, product and education domain policies, sharing only common orchestration contracts.
- Real data vs search suggestions, verified sources vs AI candidates, personal experiences vs external research, and approved vs unverified content must remain distinguishable.
- Travel default: paste/current trend → deduplicate cities → choose destination → explicitly choose automated research or add experience/photos → plan. Never force activity buttons or audience input; never start research merely on destination selection. Keep only the needed latest discovery data and selected project evidence.
- Do not invent experience, prices, claims, source data or success metrics. Respect rights and platform restrictions. Never automatically publish a blog article. Verify actual draft-save result before reporting it.
- Do not merge or deploy production changes without explicit user approval. A prior deployment approval does not authorize a later release.

## Required work loop
1. Read the above documents and inspect implementation. Select a small roadmap task.
2. Record changed requirements and rationale in the spec/decisions before implementation; identify acceptance tests. Maintain earlier detailed constraints.
3. Implement on a feature branch, keep backwards compatibility and test failures/retries, real data and mobile workflows.
4. Run relevant and existing regressions, typecheck and build; record actual results (not assumed). External API, browser and live integrations require separate real checks.
5. Update FEATURE_MATRIX, ROADMAP and DECISIONS as appropriate before finishing; document unresolved items, cost/storage impact, compatibility, actual test evidence and exact next task in PR. Never mark a feature complete solely because code compiles.
6. Verify the actual merged SHA and deployment state after authorized release; preserve rollback path. No publication.

The tracked documents are the project memory. Conversation history is supplementary, not the source of truth. If a document has not been merged to the active branch, identify that explicitly and use the corresponding reviewed branch when authorized.
