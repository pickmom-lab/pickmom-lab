<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## PICKMOM LAB travel development rules

Before modifying travel topic planning, search, research, writing, images or publication, read `docs/TRAVEL_TOPIC_STABILITY_SPEC.md`. Preserve existing approved data, screens and behavior; separate travel-specific decisions from shared orchestration and product-specific policy. Keep title-only BP evidence distinct from body analysis and verified conversion. Treat search seeds as hypotheses. Run existing travel regressions and the audience-policy tests before merging. Record changed requirements, tests actually run, and limitations. Do not deploy or publish without separate user approval.


## PICKMOM LAB integrated development governance v7 (2026-12-06)

The root `../AGENTS.md` applies in addition to this file. Do not remove the Next.js-generated block above. Read `docs/MASTER_SPEC.md`, `docs/ROADMAP.md`, `docs/FEATURE_MATRIX.md`, `docs/ACCEPTANCE_TEST.md`, `docs/DECISIONS.md` and `docs/TRAVEL_TOPIC_STABILITY_SPEC.md` before work.

- Begin by checking branch/PR/CI and the actual implementation, the active roadmap step and feature/test IDs. Do not assume a conversation or design equals deployed functionality.
- Capture new approved requirements in the applicable spec and decisions before coding; preserve v6/existing features and prior approved data. New specific decisions override only the affected older requirement.
- Build through the entire workflow: discovery → destination/product selection → optional experience/assets → demand-based topics → approved brief → real entities/evidence → draft → photos → review → verified Naver draft → performance. Protect approved, edited, queued and published content.
- Travel: one pasted list or authorized latest source; skip registered cities; select a new city then explicitly choose automated research or personal experience/photos. No forced activity checkboxes; no mandatory audience or hotel inputs for general research. No invented first-person experience. Keep only current trend data and selected project evidence.
- Reuse existing UI and data contracts; mobile-first, few clicks, bounded API calls/storage, retry/idempotency and compatibility. Separate travel, product and education policies. Never bypass source permissions or fabricate search volumes, price, bookings, photo rights or savings.
- Run related and existing tests, typecheck/build, and actual browser/external checks as appropriate. Track code, automatic checks, real verification and deployment separately. Record tests not run and why. Never declare unimplemented or unverified integrations complete.
- Before finishing, update feature matrix and roadmap with precise status, remaining work and next task; update decisions when requirements change. PR report must link feature/test IDs, evidence, limitations, data migration/compatibility, cost/storage and rollback considerations.
- Production merge/deploy requires separate explicit approval for this release. Blog automation stops at verified draft saving; no automatic publication.

