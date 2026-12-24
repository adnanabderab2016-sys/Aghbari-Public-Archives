# Nasr1 — permanent repository instructions

Canonical product: متجر الأغبري | Aghbari Commerce.  
Repository: `Report-Engainall/Nasr1`.  
Canonical integration branch: `main`; feature work uses short-lived `p1/`, `p2/`, `p3/`, `p4/` branches targeting main.  
Only current execution pointer: `docs/execution/ACTIVE_HANDOFF.md`.  
Only acceptance matrix: `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`.

## Start-of-session protocol — one pass, then immediate implementation

1. Read only the first 80 lines of `docs/execution/ACTIVE_HANDOFF.md` and your own owner checkpoint. Do not read `CURRENT_EXECUTION_STATE.md`, the full master specification, the full acceptance matrix, or old session briefs at startup.
2. Fetch the live `main` head exactly once and refresh only the active PRs named in the handoff. Record the SHA; do not repeat repository discovery unless main changes or a concrete conflict requires it.
3. Select the next unblocked task in your owner lane and start coding immediately. Read only its source files, direct callers, contracts and focused tests.
4. Preserve accepted code. Continue the existing active PR/branch first; finish and hand off completed vertical slices before taking unrelated work.
5. Update your own owner block in `ACTIVE_HANDOFF.md` after each completed slice and before ending a session. Use the latest file SHA; on conflict, refetch and reapply only your block. P1 alone updates the global queue, main SHA and merge/exclusion record. Update only affected acceptance rows.

**Hard limit:** orientation is not a deliverable. No full-repository scan, architecture inventory, repeated audit, or report-only launch. Start implementation after this one-pass entry.


### Hard rule: memory/context updates must never stop execution

- The repository's project memory is `docs/execution/ACTIVE_HANDOFF.md`. Do not create or depend on a separate session-memory document, and do not use a memory-update acknowledgement as a substitute for reading the handoff or executing the task.
- A platform/agent message such as `تم تحديث الذاكرة`, `memory updated`, `تمت قراءة الملفات`, or `سأبدأ التنفيذ` is **not a deliverable, checkpoint, or reason to end the turn**. Treat it as internal setup only.
- After any memory/context refresh, continue immediately in the same launch: select the next unblocked owner task, confirm its exact source/PR/branch, claim the required paths, and perform the first concrete execution action. Do not wait for another user message or confirmation.
- Never finish a launch with only a memory acknowledgement, a status message, a plan, or a list of intended actions. The same launch must produce a code change, a completed exact-head acceptance/merge action, or independently useful implementation work on an unblocked dependency.
- If a real external blocker prevents the primary task, complete the largest safe local portion that does not depend on it, then record the exact blocker, evidence, and immediate next action in the owner's handoff block. A blocker is not permission to stop all other work.
- Do not repeatedly refresh, rewrite, or summarize memory at startup. Read the canonical handoff once, record only new facts after actual work, and preserve the existing checkpoint when nothing has changed.
- The first user-visible update must not imply completion. Report the concrete action/results actually performed; never claim work has started merely because context was loaded.

## Source-control and preservation

- `main` is the source of truth. Archive branch `nasr1-reference-archive-2026-11-08` is read-only recovery/reference material. Never merge it wholesale or develop on it.
- Use normal expected-SHA updates. Never force-push, reset, clean, rewrite history, delete unmerged user work or change the backup repository.
- Keep commits narrowly scoped. Verify the exact changed-file list and final `main` SHA.
- Historical requirements, test suites, SQL, CI and source snapshots may be restored selectively only when a current verified gap requires them. Their presence in the archive is not evidence that they should be re-added.
- Do not rely on stale SHA/status claims in recovered documents. Live `main` and the live Supabase ledger are current truth.

## Database and security invariants

- **Supabase target identity is currently disputed and must not be inferred from this file, project name, account membership, or ACTIVE_HEALTHY status.** Do not run remote SQL, inspect/apply migrations, deploy functions, or mutate any Supabase project until the exact project ref used by the running Aghbari Commerce application is independently confirmed from its effective runtime configuration or explicitly confirmed by the owner.
- A project listed in Supabase or named `aghbari-commerce-nasr1` is not proof that the storefront/admin screens use it. Record the verified ref and URL in this file only after matching the application runtime target; never copy credentials or publish keys into documentation.
- Never create a new Supabase project, Bolt Database or Lovable Cloud. Keep database work local/isolated until the correct remote target is established.
- Never reset, drop, truncate, seed or broadly reinitialize production. Never replay a migration already present in `supabase_migrations.schema_migrations`.
- Before DDL, compare the live migration ledger and exact archive source; test additive SQL on isolated PostgreSQL 17 first. Preserve RLS, least privilege, tenant scope, immutable audit, idempotency and failure atomicity.
- First-admin provisioning requires owner-approved email/name and a trusted server-only path. Never invent credentials, allow client self-promotion, or place a service-role key in browser variables or Git.
- Client environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (legacy `VITE_SUPABASE_ANON_KEY` only for compatibility). Secrets remain server-only.

## Product invariants

- B2B commerce; Arabic RTL is the default and English localization is supported.
- Prices and customer tiers are server-authoritative. Never expose costs, margins, another tier's price, tenant/warehouse IDs or protected financial data through RPC, API, DOM, PWA cache, exports or documents.
- Authentication, active profile, organization, role and warehouse are server-derived. UI hiding is not an authorization boundary.
- Financial, order and inventory mutations require successful online server confirmation; offline state is a read-only cache or draft.
- Preserve audit/history and existing customer order amendment/return/cancellation, supplier finance, liquidity/reconciliation, replenishment, task/service, Customer 360, Onyx, analytics and export modules. Verify before extending; never rebuild them.
- No fabricated balances, invoices, payments, tax, FX, stock or delivery status.

## Two-programmer execution model — mandatory

The owner requires exactly two programmers for Nasr1: P1 and P2. Do not create, assign, or operate independent P3/P4/P5 programmer lanes. Older p3/, p4/, and p5/ branches and PRs are legacy delivery artifacts; preserve their unique code and tests, but reclassify their remaining outcomes under P1 or P2. Do not rename, delete, close, or discard legacy work until its unique changes have been compared with current main and preserved.

### Ownership boundaries

- **P1 — Product, storefront/admin UI and integration lead (ChatGPT).** Owns customer and staff screens, navigation, route registration, role-visible product workflows, screen composition, responsive RTL/LTR behavior, front-end state and actions, customer/admin journey integration, cross-workstream contracts, end-to-end acceptance, backlog sequencing, duplicate-PR reconciliation, the global ACTIVE_HANDOFF.md and acceptance matrix, and every merge to main. P1 exposes accepted P2 capabilities in existing screens; it does not create replacement database/transaction engines.
- **P2 — Systems, database, business services and integrations.** Owns all server-side and data-plane implementation: PostgreSQL schema/migrations, RPC/Edge/worker contracts, RLS and server authorization, tenant/resource isolation, idempotency/concurrency/audit, catalog and pricing projections, checkout/order persistence, inventory/warehouse/FEFO/transfers/stock count, procurement/suppliers/ERP canonical data, finance/accounting/payments/reconciliation, Onyx Pro and Al-Mutakamel connector transport/checkpoints/import staging/reconciliation/export jobs, deterministic intelligence/BI/forecast/decision lifecycles, AI privacy/free-quota governance/local fallback, system health/observability and data reliability. P2 supplies typed contracts, focused tests and isolated PostgreSQL 17 evidence; it does not own final navigation, duplicate product screens, or merges to main.

### One owner per task and file

- All new work is owned only by P1 or P2. New feature branches use p1/ or p2/ and target main. Do not open P3/P4/P5 feature branches or create parallel workstreams.
- Existing PRs with p3/, p4/, or p5/ prefixes may continue only as preserved legacy branches while P1/P2 reconcile and complete them. Their outcomes are assigned to P1 (screen/route/integration) or P2 (backend/data/intelligence/ERP/import) in the single ACTIVE_HANDOFF.md. A legacy prefix does not create a third programmer.
- P1 owns AGENTS.md, the global queue, the acceptance matrix, the main SHA and merge/exclusion records. P2 updates only the P2 checkpoint and review records assigned to P2. Each programmer owns disjoint source paths within a launch. Before work starts, specify the exact outcome, paths, excluded paths, dependencies and acceptance command. If both need the same file, sequence the change rather than overlap.
- P1 owns final screen composition and mounting. P2 may provide a focused UI-consumable component only by prior agreement; P1 mounts it into the existing route/workspace. Never create a second screen, route, service, engine, schema or command for an already-owned capability.

### Mandatory vertical-slice delivery

- Each unblocked programmer must deliver a substantial executable outcome, not a report, plan, checklist, screenshots, branch or unrun tests. If one programmer is blocked, that programmer completes the largest safe local slice and records the exact dependency while the other proceeds.
- A completed slice is end-to-end: authorized server/data contract where applicable → service behavior → visible existing workflow or integration receipt → real failure/retry/empty/withheld states → focused regression acceptance. A route, RPC, table, engine, export, permission, button or component alone is not completion.
- Prefer one coherent PR per outcome. Do not split a feature into UI-only, API-only and test-only micro-PRs when it can be delivered together. Do not create documentation-only, test-only or audit-only PRs as substitutes for product delivery. An owner-requested repair to this execution-control system is the exception.
- Preserve accepted code and continue existing PRs/branches first. Reconcile old overlapping PRs against current main once; compare exact changed paths, source behavior and tests. Preserve unique behavior before closing a duplicate. Do not merge stale, draft, failed, pending or unrelated implementations.
- Tests are mandatory evidence, not the deliverable. Run changed-flow tests plus mandatory high-risk security/finance/inventory invariants on the exact SHA. Fix the root cause after a failure; do not rerun unchanged code, inflate timeouts, transfer PASS across SHAs or trigger unrelated full-suite campaigns.

### Integration and merge control

1. At launch, read this file and the first 80 lines of docs/execution/ACTIVE_HANDOFF.md, fetch live main once, then continue from the current P1/P2 checkpoint and active PR. Do not run full-repository discovery or reread historical reports.
2. P1 alone performs the final scoped diff/caller/ownership review and merges to main. P2 never merges to main. Merge each independently complete, conflict-free slice as soon as the required exact-head checks pass; use squash unless migration ordering or dependent commits require otherwise.
3. After merge, verify the resulting main SHA and required post-merge checks. Update only affected acceptance rows and the single execution pointer. Never claim PASS from mergeability, a different SHA, an unrun test or a skipped hosted job.
4. No force-push, history rewrite, branch deletion of unmerged work, conflict bypass, direct-main feature work or silent overwrite of another owner's checkpoint.
5. Keep one global queue and one acceptance matrix. Reconcile every server capability with its authorized user-facing surface: hidden code must either be mounted in its existing screen, explicitly marked unavailable with the external prerequisite, or removed only after proving it is dead and unused.

### Joint priority order and finish criteria

- Priority 1: security/privacy, tenant isolation, failed/unsafe financial or inventory transactions, active exact-head CI blockers.
- Priority 2: close the existing ERP/import and customer financial-source vertical slices using verified interfaces; no guessed vendor endpoints or fake live-sync claims.
- Priority 3: complete customer purchase/order lifecycle and product/catalog visibility.
- Priority 4: inventory, procurement, suppliers, accounting, finance and settlement workflows.
- Priority 5: role-specific administration, customer account workflows, exports/printing, data quality and operational governance.
- Priority 6: source-backed analytics, decision lifecycle and privacy-safe free/local AI; then visual polish.
- A capability is done only when the authorized user can find it, execute its real action, receive a truthful result, recover from failure, and its exact relevant acceptance passes. Unknown remains unknown, withheld remains withheld, and externally blocked functionality is labelled with the exact prerequisite.

## Tooling and quota-protection policy — mandatory for every programmer/agent

- **Bolt New is permanently prohibited.** Do not open it, sync to it, connect it, use its database/auth/storage/functions, or plan a later migration/rebuild there. Do not use Lovable or Lovable Cloud as a substitute.
- **GitHub is the default and required engineering workspace** for this project: inspect and edit source, commit changes, review diffs, track issues, and use GitHub Actions for source-level CI where appropriate.
- **Do not use Vercel as a coding, editing, build, test, review, or agent-execution workspace.** Do not invoke Vercel CLI, Vercel build/deploy/preview operations, remote sandboxes, or deployment agents for routine implementation or verification.
- **Do not spend Vercel build/deployment quota or credits** for source checks, linting, tests, typechecking, builds, or code review. Prefer GitHub repository operations and the repository's GitHub Actions workflows; use local/free checks when available.
- Vercel remains a hosting target only. Deploy, promote, roll back, or change Vercel project settings **only when the owner explicitly authorizes that specific hosting operation**. A GitHub commit or successful CI run is not deployment approval.
- Accessing an already-published URL for read-only diagnosis does not authorize a Vercel deployment or project mutation.
- This rule applies to ChatGPT, other AI coding agents, human programmers, and future sessions. Do not ask the owner to repeat it. If a requested operation genuinely requires Vercel resources, stop before consuming quota and obtain explicit owner approval.
- GitHub Actions usage must still respect the available GitHub quota. Do not trigger redundant or broad workflows; choose the smallest relevant workflow and report what actually ran.

## No-loop enforcement — overrides report-heavy habits

- No full-repository scan, repeated architecture inventory, broad review or reopening accepted work without a specific changed path, failure or acceptance gap.
- A screen without a live service/data path, an API without a consumer, a connector without durable checkpoint/replay handling, or a test without implemented business behavior is not a deliverable.
- Finish, correct, safely consolidate or explicitly retire an existing PR that already covers an outcome before opening another PR for that outcome.
- PRs must deliver a coherent user/business result. Do not create parallel implementations of the same screen, route, service, schema, engine or connector.
- The execution cursor is a command list, not a diary. Keep its active section short; preserve old evidence as history and do not make the next launch reread it.
- Escalate only a concrete decision that cannot be resolved from code/contracts. Do not ask the owner to repeat information already recorded in canonical files.

## Cost, testing and reporting

- Keep paid AI spend at zero. Use deterministic/local processing or authorized free quotas only; never add paid fallback or auto-recharge.
- A test passes only when the exact relevant suite was actually executed on the exact SHA. Distinguish authored tests, source review, isolated PostgreSQL acceptance, live production checks, browser E2E and hosted integration evidence.
- Before completion, verify final SHA, changed files, database effects and which tests actually ran. Record unapplied migrations and external prerequisites.
- Do not declare release readiness from source presence, schema-cache load, generic Vercel status or historical CI. Full release requires the canonical release gate and owner sign-off.
