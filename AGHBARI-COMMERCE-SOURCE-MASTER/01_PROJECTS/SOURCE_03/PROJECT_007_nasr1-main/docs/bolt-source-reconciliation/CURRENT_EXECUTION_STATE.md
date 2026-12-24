# ARCHIVED EXECUTION LOG — 2026-11-28

> **Superseded on 2026-12-01. Do not use this file as a live command, session start point, backlog, or source of current SHA/CI status.** The only live execution handoff is `docs/execution/ACTIVE_HANDOFF.md`. This 837 KB file is retained as historical evidence; retrieve only the narrow section required by a current code issue. Do not scan or reread the full log.

---

## Verified repository state

- Repository: `Report-Engainall/Nasr1`; branch: `main`.
- Latest observed `main` HEAD before this cursor rewrite: `0ebc613b190367cbeb14548e94231893fe925aa9` (documentation-only exact-head status refresh).
- Latest code-bearing main commit: `9c51f65f16aad1be300444cc37f5a0457b3dccb1` — PR #679 merge. This execution directive does not change product code.
- PR #679 is **MERGED** at `9c51f65f16aad1be300444cc37f5a0457b3dccb1`: payment chronology and immutable receipt reprint. This is accepted work; do not rebuild it.
- Baseline P1 Vitest/strict TypeScript and P2 critical-path Playwright were SUCCESS on the code-bearing SHA above. They are historical baseline evidence, not acceptance for later PR heads. Hosted customer/order/tenant E2E remained SKIPPED.
- **PR #697 has a confirmed exact-head PostgreSQL 17 migration syntax failure** in `record_customer_financial_source_reconciliation_evidence`, SQLSTATE `42601`, at migration statement 30. This is a code defect to fix, not a reason to run repeated scans. Exact PR head: `e378f4d3e3a08db8d57669f029a037040c5a1494`.
- Release remains **NO-GO**. This directive does not authorize production Supabase writes, remote migrations, ERP writes, deployment, paid AI, Vercel quota use, Bolt New or Lovable.

## Live open-PR queue — GitHub snapshot 2026-11-28

`mergeable` is GitHub mergeability metadata, not a CI result. Only exact-head workflow results count for acceptance.

| Owner | Existing work | Current head | State | Required business outcome |
|---|---|---|---|---|
| P1 | #699 — customer financial-source UI | `8447a3848bd51506233af8b949f093ba092810af` | Open, non-draft, mergeable; 6 files | Complete the customer financial workspace using the server-selected source; show only the customer's own invoices, statements, receipts and confirmed payments; connect real print/reprint flow. Fix a reproduced exact-head failure at root. |
| P2 | #697 — financial-source routing | `e378f4d3e3a08db8d57669f029a037040c5a1494` | Open, draft, mergeable; 12 files | Fix the confirmed migration syntax error by restructuring the long validation into clear, parser-safe statements; prove APP_ONLY/ONYX/MUTAKAMEL source isolation and atomic/idempotent reads on isolated PG17. Supply P4's canonical staging/checkpoint contract. |
| P3 | #700 — intelligence evidence integrity | `3d10287a5b829d66b2a1972f66b82671a6439bac` | Open, non-draft, mergeable; 47 files | Finish one integrated source-backed intelligence delivery on existing engines and command-center surfaces; preserve timestamp, currency and provenance evidence. Exact-head P1 was IN_PROGRESS and P2 QUEUED at the last recorded workflow refresh. |
| P4 | #686 — read-only incremental ERP connector | `3cbea0faa71981b616a0752ddd0766a2fe07d9a2` | Open, draft, mergeable; 4 files | Complete local adapter, read-transport boundary, safe incremental cursor, durable checkpoint/staging handoff with P2, replay protection, retries, receipts and truthful connector health. Exact-head P1/P2 were QUEUED at the last recorded workflow refresh. |

### Other open requests — preserve unique work, do not create a review loop

- #602 and #605 are inventory/Onyx PostgreSQL acceptance guards; GitHub reports both non-mergeable. Preserve their unique data-integrity assertions, synchronize once to current `main`, then run them on the resulting exact SHA. They do not replace product implementation.
- #680 and #698 are P3 currency/evidence fixes; GitHub reports both non-mergeable. Compare their changed paths with #700 once and consolidate only unique, needed behavior. Do not keep competing fixes to the same engine or contract.
- #679 is merged and excluded from the backlog.
- No new PR for a capability already covered by #686/#697/#699/#700 or existing customer finance, Onyx import/export, Integration Hub, DLV-009, returns, liquidity, replenishment and analytics modules.

## Immediate execution — all four owners in parallel

1. **P2:** fix the confirmed #697 SQL syntax failure in source, not by retrying unchanged migration text. Complete source isolation, idempotency and the PG17 acceptance for the changed head.
2. **P4 + P2:** use the P2 canonical contract to finish durable staging/checkpoint persistence and incremental connector behavior in #686. Vendor transport remains disabled until actual version, licence, official interface contract, credentials and sandbox are verified; local code must still be completed.
3. **P1 + P2:** finish #699 end-to-end against the server-selected financial-source contract. Do not wait idle for P2: complete the UI, data states, print behavior and typed integration against the agreed contract, then connect the accepted server implementation.
4. **P3:** complete #700 as one real intelligence outcome, mount it in the existing command center, and fold #680/#698 only when the diff proves they are unique dependencies or duplicate fragments.
5. **P1:** integrate and merge each accepted slice immediately; do not wait for a different owner's independent outcome.

## Hard rules for every new launch

- Every unblocked owner must deliver working code and one usable business/operational result. Plans, scans, test runs, comments, branches and reports alone are not delivery.
- Work from the existing PR and existing implementation first. No re-journaling, full repository scans, architecture inventories or rebuilding accepted features.
- One large coherent vertical slice per owner; no chain of micro-PRs for a single feature and no duplicate screen/service/engine/route.
- Implement first. Run focused tests for changed behavior plus required security/finance/inventory invariants. Fix failures at the root in the same workstream. Do not rerun unchanged code or successful unaffected suites.
- External ERP access blockers do not stop local adapter, mapping, incremental cursor, staging, retry, receipts, reconciliation or UI work.
- Do not invent live sync, API availability, balances, stock, payment or AI success. Keep unverified external capabilities disabled and label the precise missing prerequisite.
- Merge immediately when the relevant exact-SHA checks pass and the diff is conflict-free. No force-push, lost unique work or bypassed safety gates.
- Keep production, secrets, remote database, hosting quotas and paid providers untouched without explicit authorization.

## Four-line handoff — no activity reports

`OUTCOME:` what is now usable.
`CODE:` PR/commit and exact SHA.
`ACCEPTANCE:` focused commands/checks actually run and result.
`NEXT:` the next implementation change.

A blocker must identify one precise missing prerequisite and the local work already completed. No owner ends a launch with a report alone while executable work remains.

---

## Merged during this execution

| PR | Merge commit | Implemented / accepted scope | Exact-SHA evidence and remaining boundary |
|---|---|---|---|
| #678 | `4444d0d54ce4d2ec2f2d8f80dde3d5ff3060a594` | Corrected the shared customer-order Playwright pagination fixture from obsolete `Range` headers to the actual PostgREST `offset/limit` contract; preserved lowercase Latin `ilike` order-number search coverage. | Exact PR head `7fc49f01774eed984895c2cc21970d3dee4a827b`: P1, infrastructure, Chromium and local Supabase/PostgreSQL 17 acceptance SUCCESS (69/69 local steps, zero failures). #677 closed as superseded; its unique lowercase-search assertion was retained in #678. |
| #683 | `f0c911923b785cdaaf6e823b271f538c56fd7cd3` | Added truthful connector-readiness states inside the existing `OnyxProExchangeWorkspace`; corrected the export label to show it exports Aghbari data, not a live Onyx database; no fake sync or ERP-write button. | Exact PR head `c1b2490f2e9096b2a0d15cebdee10e83d8291879`: Vitest/strict TypeScript, production build, infrastructure, public Chromium and local Supabase acceptance SUCCESS. Customer/tenant hosted E2E SKIPPED. |
| #687 | `8605561aaba9fb501f264677abcbf0ccc2b085ad` | Consolidated P3 customer-retention, daily-decision lifecycle/evidence, dead-stock and system-health engine/UI work (11 unique source/test files); did not create parallel engines or add backend/schema writes. #682 intentionally closed by repository owner as superseded by #687. | Exact PR head `329b762d148488b812ede4c67c274bf6bad8ce42`: Vitest/strict TypeScript, infrastructure and public Chromium SUCCESS. Local Supabase/PostgreSQL 17 acceptance is still running on the merged main SHA (job `140736582170`); do not call P3 fully post-merge accepted until it finishes. Hosted customer/tenant E2E SKIPPED. |

## Current exact-SHA gates — re-fetch before every merge

1. **PR #602 — inventory transfer replay / PostgreSQL 17 acceptance.**
   - Current branch head after safe two-parent sync with main: `3af4b250295a87b302fcf7bda839df0d7573f998`; GitHub reports mergeable.
   - Unique paths only: PG17 acceptance workflow, its execution checkpoint, and `supabase/tests/inventory_transfer_replay_endpoint_guard.sql`. No application migration or production mutation.
   - Prior head `0eed9faec12d67283f886c394005526708575109` passed PG17, public Chromium, infrastructure and local Supabase acceptance (69 successful steps, no failed steps). Those results do **not** transfer to the synchronized head.
   - New-head Vitest/strict TypeScript is IN_PROGRESS; public Chromium and PostgreSQL 17 acceptance are QUEUED; local Supabase job has started (43/70 steps at last observation). Merge only after exact new-head required checks become terminal SUCCESS.

2. **PR #605 — Onyx inventory snapshot mutation-window acceptance.**
   - Current branch head after safe two-parent sync with main: `393baeb850cb22b1d814374997104a8789b31feb`; GitHub reports mergeable.
   - Unique paths only: PG17 acceptance workflow, its execution checkpoint, and `supabase/tests/onyx_inventory_reconciliation_as_of_guard.sql`. It proves stale snapshot apply is rejected after inventory mutation and rollback is rejected after later stock movement; the guard preserves quantities, movements and audit evidence.
   - Previous head `a2b758468f9942a38affb0053f5b29dd79c9a929` passed its dedicated PostgreSQL 17 test, public Chromium, infrastructure and local Supabase acceptance (69 successful steps, no failed steps). Those results do **not** transfer to the synchronized head.
   - New-head P1/P2/PG17 checks are QUEUED at last observation. Wait for and review all exact-new-head checks before merge.

3. **PR #679 — customer statement strict timestamps and immutable receipt reprints.**
   - Current branch head after safe two-parent sync with main: `62014c7f189f983aed296543ae32b7793d2dc892`; GitHub reports mergeable.
   - Five unique paths: strict timestamp parser/tests, finance receipt renderer/unit test, and the finance task-print E2E. The parser rejects impossible Gregorian dates, invalid 24-hour times and timezone offsets beyond ISO ±14:00.
   - Root cause fixed: a saved receipt's print header now uses immutable server `paid_at`, not the wall clock on each reprint. The Playwright retry now reuses its one saved fixture receipt instead of posting the same split receipt twice into the same disposable local database.
   - Prior head `3e878e44c5b4bb554e91456b0fb51b3897dcbd69` passed 246 Vitest files / 1,957 tests, P1/P4 strict TypeScript and production build; public Chromium and infrastructure also passed. These results do **not** transfer to the synchronized head.
   - New-head Vitest is IN_PROGRESS (4/10 steps at last observation); P2 and public Chromium are QUEUED. Merge only after new-head Vitest, TypeScript/build, Chromium and local database/print acceptance are successful.

4. **PR #680 — canonical currency identity in anomaly detection.**
   - Old head `e4a6d49c4a3d9f5ff29b6fcd3da3c94244f26605` passed P1, TypeScript and public Chromium but failed the full local P2 print acceptance because the shared customer-receipt print test was not stable across reprints/retries. The failure was isolated to receipt-print chronology and repeated test-fixture posting, not to the currency-identity engine.
   - Keep this PR open and do not merge its failed head. After #679 is merged, synchronize #680 with latest main, preserve only its two unique anomaly-detection source/test files, take the fixed shared finance/E2E files from main, and rerun every required check on the new exact SHA.

## P4 — vendor capability evidence and integration boundary

- **Onyx Pro — official inbound financial import is documented.** Onyx's `Import Financial Data` solution accepts transactions from external applications through text files, Excel or an intermediate database; its published functions include mapping accounts, currencies, cash, banks, customers and vendors, defining external document types, and importing into journal entries or journal vouchers. This is a supported file/intermediate-data integration candidate, subject to the company's installed version, licensed module, approved templates, posting controls and test environment. It is not proof of an available public REST API. Official source: https://onyxproerp.com/en/import-financial-data-solutions/
- **Al-Mutakamel Plus — external integration and first-party apps are documented at product level.** YemenSoft describes configurable integration with external POS/CRM systems; its Operations app is described as online-connected to Al-Mutakamel Plus for receipts and sales invoices; its Ultimate Store claims direct integration with Onyx or Al-Mutakamel Plus for sales and inventory. These statements identify official vendor channels worth evaluating, but do not expose an API schema, protocol, licence status or third-party credentials. Official source: https://yemensoft.com/ar-motakamel-plus-erp-solutions/
- The current Aghbari XLSX/CSV Onyx export reads Aghbari's own database. It is **not** a live Onyx read or automatic two-way sync. The current Onyx workspace says so explicitly.
- **External connector prerequisites still UNKNOWN:** actual Onyx/Al-Mutakamel edition/version at the company, licensed modules, official web-service/API/interface contract, template samples and versioning, endpoint/network access, service account and a vendor-approved sandbox. No endpoint, protocol or credential may be invented. P4 must continue local adapter/mapping/reconciliation work that is already grounded in existing supported file contracts, while keeping real ERP transport disabled until these prerequisites are provided.

## Safety and release boundary

- Keep production database identity/runtime unverified until the exact running application's target is proven. No remote migrations, data writes, RPC deployment or Edge deployment without explicit owner authorization.
- Never expose supplier cost, margins, ledger details or another customer's account through the client.
- `APP_ONLY`, `ONYX`, and `MUTAKAMEL` balances must remain distinct; only the server chooses the source.
- Hosted customer/order/tenant E2E marked SKIPPED is not PASS. QUEUED/IN_PROGRESS tests remain open gates.
- Release remains NO-GO until required business paths, exact-SHA security/financial/inventory checks, post-merge checks and authorized runtime verification are complete.

## Four owners — exact boundaries

- **P1 — Product, customer/admin UX, cross-workstream integration and sole main merger.** Owns customer storefront and workflows, admin screen composition/navigation, the Integration Hub/ERP Sync Console presentation, mounting P2/P3/P4 contracts in existing screens, route/state/accessibility/responsive acceptance, deduplication and final merges to `main`.
- **P2 — Data, database, transactions and security.** Owns PostgreSQL 17 schema/migrations, RPC/Edge contracts, RLS/RBAC enforcement, tenant/branch/warehouse scope, idempotency, canonical ERP staging/mapping persistence contracts, inventory/finance/order mutation safety, reconciliation and local database acceptance. P2 must not build a second connector scheduler or duplicate P4 transport logic.
- **P3 — Intelligence and decision systems.** Owns existing deterministic engines, source-backed metrics, forecasts, decision lifecycle, customer/supplier/inventory analytics, AI privacy/provider governance and focused tests. P3 consumes authorized P2/P4 read models and must not create a parallel ERP connector or invent source data.
- **P4 — Onyx Pro / Al-Mutakamel connector and automated-sync owner.** Owns vendor capability/version discovery, official connection adapters, server-side transport, event/webhook or scheduled incremental reads, sync jobs/checkpoints/watermarks, retry/backoff/dead-letter, mapping execution, external IDs, source receipts, sync health and reconciliation workflow. P4 starts by reconciling #538/#605 and all existing Onyx modules, then implements only the verified missing slice. P4 must not touch P2-owned schema/authorization without an agreed contract and must not build a second admin route or client-facing page.

## Mandatory work in every launch — no report-only sessions

1. Each of P1, P2, P3 and P4 takes one substantial, bounded vertical slice from the currently open backlog. A launch is not complete because commits, files, comments or plans were produced.
2. Choose a group of related outcomes that can be brought from source to use: correct data/contract → server authorization → service/connector behavior → existing screen/visible result → focused acceptance tests.
3. Parallelize disjoint ownership immediately. If a dependency is blocked, complete the independent parts of that same slice and continue the rest; record the exact blocker without stalling the other three.
4. Do not inflate batch size with unrelated changes, nor split one usable workflow into a chain of tiny PRs. Merge each independently verified/conflict-free vertical slice promptly; do not hold a passed slice for the other owners.
5. A programmer who has no safe large slice available must first reconcile current open work and then close the largest missing acceptance leaf on current `main`; no repository-wide audit, rewrite of history or cosmetic-only diversion.

## Highest-priority admin initiative — automatic ERP synchronization

The application must stop depending on staff re-entering product, customer, stock and finance data by hand whenever the source ERP can provide an approved integration. The target is automatic synchronization, not just a manual Excel upload.

### P4 first slice — connector capability and current-work reconciliation

1. Inspect existing `/admin/onyx`, `/admin/import`, `/admin/import-logs`, `/admin/ai/sync`, `/admin/finance-data`, Integration Hub, `supabase/functions`, Onyx import/export services, API-OPS contracts and related migrations/tests.
2. Reconcile open #538 and #605 by exact branch head, changed paths, owner, CI and unique delta. Preserve and finish their useful work; do not create a replacement importer or duplicate inventory-mutation guard.
3. Establish the actual Onyx Pro and Al-Mutakamel product/version/edition and the company's enabled modules, licensed integration capability, network topology, official API/web service/webhook/SDK/connector options, credentials availability and vendor-supported rate limits. Do not infer any of these from marketing pages or a file template.
4. Build one evidence-backed connector capability map: source object, supported read/write direction, official interface, fields, stable external key, branch/warehouse/currency scope, latency/update mode, permissions/license prerequisite, rate limit, error semantics and test environment.
5. Onyx Pro is the first ERP target. Evaluate Al-Mutakamel through the same provider contract in parallel only where the existing source/credentials make it independent. Do not assume both products expose equivalent APIs.

### Required automated data flows

- **ERP → Aghbari, source-authoritative reads:** product masters/SKUs/barcodes; categories/brands; descriptions/specifications and UOM/conversions; active/inactive status; warehouse stock/available balances and reservations where exposed; approved customer-safe prices, price lists/discounts/units; customer/account mapping and permitted customer contacts; customer credit/receivable read models; posted invoices, receipts/payments, due dates and statement lines where licensed and authorized; branches, warehouses, currencies, tax metadata and other reference data required to interpret the above.
- **Aghbari → ERP, controlled writes:** approved customer sales orders/quotes and subsequent status references where the official connector supports them; confirmed invoices/payment receipts only where the accounting workflow explicitly authorizes source posting; returns/credit notes only through the ERP-supported approval and reversal semantics. Never push drafts or simulated transactions as posted documents.
- **Never sync blindly:** supplier cost, purchase prices, gross margins, internal ledger details or another customer's financial data into customer-facing projections. Internal procurement/supplier data remains admin-only and must follow its own role controls.
- **No feedback loops:** record provider, tenant/company, branch, object, external ID, source revision/updated timestamp and idempotency key. A change written by Aghbari and echoed from ERP must be recognized as the same business event, not imported as a second order/invoice/payment.
- **Preferred transport:** official webhook/event subscription for low latency where truly supported; otherwise bounded incremental polling using an authoritative modified-since cursor/watermark with overlap protection. Full snapshot is for initial bootstrap/reconciliation only, not routine repeated full imports.
- **Fallback:** when the provider has no supported API/event channel but has an officially supported export interface, retain the existing controlled import as a clearly labeled manual/assisted fallback. Never claim real-time or automatic sync in this state.

### Onyx Pro capabilities to inventory and exploit — merchant value scope

Onyx's published solution catalogue and mobile-app descriptions identify the following capability groups. This is a **discovery/requirements inventory**, not proof that the Aghbari installation has each module, licence, endpoint or API enabled. P4 must mark every capability AVAILABLE_AND_LICENSED / AVAILABLE_REQUIRES_ENABLEMENT / LICENSE_REQUIRED / NOT_SUPPORTED_IN_INSTALLED_VERSION / UNKNOWN, attach official vendor evidence, and identify its supported integration route before coding against it.

1. **Customer-facing commerce and account self-service**
   - Customer Self Service app: direct online connection to the Onyx server, configurable work-screen names and supported languages; investigate actual customer account, statement, invoice and bill-payment services in the installed release. Onyx states invoice payment requires API activation.
   - Onyx Shopping: product/store browsing, basket/cart and online synchronization so the merchant receives the customer's order.
   - Customer Orders: customer/product/account balance and credit-limit lookup; order lines, prices, tax, discounts and free goods as configured in Onyx; region/representative/salesperson assignment; dated stock reservation and approved payment method.
   - Map the same data into Aghbari's existing catalog, cart, customer account, sales quote/order and financial screens rather than sending customers to a second store.
2. **Sales, customer management and after-sales**
   - Customer master/classification/contacts, sales representatives and territories, credit/receivable exposure and collections.
   - Sales quotations/offers, orders, sales invoices, returns/credit notes, order status, price lists, customer-specific prices, quantity discounts, tax and free quantities—only where the installed sales module provides them and the role is entitled.
   - Sales history and reports by customer/product/representative/region/time; show only customer-safe fields in customer UI and wider metrics only in authorized admin views.
3. **Inventory and warehouse execution**
   - Item/product master, groups/categories, SKU/barcode, warehouse-specific on-hand/available balances, stock movements and permitted reservation states.
   - Warehouse counts (periodic/annual and document-level), barcode-assisted picking/preparation, partial fulfilment, goods-received/receiving workflows and transfer/issue records where supported.
   - Synchronize quantity and fulfilment evidence; never equate physical on-hand with available-to-promise without reservations/holds and the ERP's own availability rule.
4. **Collections, receivables and finance**
   - Customer balances, receivable aging/duedates, receipts/collection history and cheque states when accessible; Collection Mobile documents cash/cheque receipts and reflects them in linked accounts, so Aghbari must never independently post a second receipt for the same collection.
   - Authorized customer statement (summary/analytic), invoices, posted receipts/payments, per-currency balances and due amounts.
   - Internal-only finance dashboards: cash/bank account balances, ledger/posted-document references, financial statements and approved management indicators. Keep general ledger, margins, supplier balances and internal cash details out of the customer account.
5. **Purchasing and supplier operations**
   - Supplier master and balances; purchase requests, vendor quotations and comparisons, purchase orders, delivery dates, partial goods receipt, purchase invoices/returns, supplier discounts/free quantities and cost allocation/landed expenses where present.
   - Keep supplier costs and liabilities admin-only; connect purchase/receipt/invoice references to current Aghbari procurement workflows without duplicating purchase or payable documents.
6. **Distribution, delivery and field operations**
   - Sales/distribution plans, customer visits, assigned representatives, regions/routes, route/visit tracking where enabled, sales/returns/collections by representative, and warehouse preparation-to-delivery handoff.
   - Link ERP order/route/collection references to Aghbari's delivery workflow. Location tracking requires explicit business/legal authorization and must not be exposed to customers or unauthorized staff.
7. **Executive reporting, BI/MIS, approvals and controls**
   - Authorized indicators/reports for net sales, gross margin, customer/supplier performance, inventory balances, cash, purchases, expenses and financial position/cash flow; slice by branch/activity/project/cost centre/warehouse/time only when the source returns a valid scope.
   - Document review/approval queues, user privileges, period closing/locks and audit references.
   - Optional licensed modules to assess for management value: budgets and sales/purchase/collection plans, BI/MIS, fixed assets and maintenance, fleet, projects/settlements, HR/payroll and attendance. These remain admin-only, are not part of customer self-service, and must not displace the core commerce/ERP connector work.

**Critical connector distinction:** Onyx advertises online mobile applications and services that connect to its own server, including Customer Self Service and Onyx Shopping. This does not by itself establish a public third-party API or grant Aghbari permission to call those internal interfaces. P4 must obtain the official API/web-service/connector documentation, enabled endpoint list, licence and credentials from the company/vendor. Do not reverse-engineer private endpoints, scrape the ERP database, or claim automatic integration merely because a separate Onyx mobile app exists. If only file exchange is licensed, label it assisted/manual and use the existing 27-column/snapshot workflow.

### Integration Hub / Admin Sync Console

P1 must expose the existing integration capability in the current admin experience, reusing the current `/admin/onyx` and Integration Hub rather than creating parallel navigation. P4 supplies real connector states/actions; P2 supplies secure contracts.

Required functions and real controls:
- connection profile/provider/version, company and authorized branch/warehouse mappings;
- server-only credential setup/rotation state (never reveal stored secrets), permission scopes and connection test;
- choose supported sync direction and objects; separate read-only inbound from approved outbound commands;
- initial bootstrap preview/dry run, field mapping and conflict policy, duplicate detection, missing reference handling and explicit approval for risky mapping;
- schedule/frequency or event subscription status, last successful sync, next run, last source watermark, source freshness and records in/out;
- per-object and per-record created/updated/unchanged/rejected/conflict totals;
- job history, duration, correlation ID, source receipt and safe error summary;
- retry failed records only, replay idempotently, pause/resume connector, pause one object, reconcile source-to-app counts and drill down to a source record;
- stale connection/quota/permission/clock drift/queue backlog warnings and a health state derived from actual probes;
- audit actor, time, reason, action and resulting job ID.

No decorative buttons. Every control must invoke a real protected command or be disabled with the precise missing prerequisite. A dry run never writes. A read-only sync cannot create ledger postings.

## Unified customer financial source — three non-mixable modes

The server determines the customer's configured financial source. The customer cannot select or override it:
- `APP_ONLY`: invoices/orders/payments created and confirmed inside Aghbari only. Show the app's own ledger with a clear scope label; no invented opening balance and no implication that this is the company's full ERP statement.
- `ONYX`: customer account, posted invoices, receipts, due amounts and statement are read from the authorized Onyx account/branch/currency scope.
- `MUTAKAMEL`: same customer-facing contract from the actual supported Al-Mutakamel read interface.
- Do not auto-merge or sum APP_ONLY, ONYX and MUTAKAMEL values. Source changes require finance approval, external customer-account matching and opening/closing reconciliation before cutover.
- The account statement must disclose source, branch, currency, period, as-of time and last successful synchronization. On connector failure, show unavailable/stale with its last checked time; never label cached balance as current.
- Customer UI provides only the customer's own balance, statements, invoices, receipt/payment history, due dates and authorized payment-review actions. Staff-only costs, supplier ledgers, general ledger, margins and other customer records remain hidden and blocked server-side.
- An unapproved transfer proof is a pending review request, not a receipt/payment. No customer action may create or post a journal directly.

## Delivery and acceptance gates for the ERP initiative

1. **Capability proof:** actual installed ERP version/modules and enabled official interface evidenced; if absent, record precise vendor/license/network blocker.
2. **Security proof:** secrets are server-only; company/customer/branch/warehouse scope is server-derived; unauthorized and cross-tenant access denied with no side effects.
3. **Bootstrap proof:** dry-run preview/counts, stable key mapping, field-level rejects and conflict list; no direct production import.
4. **Incremental sync proof:** initial snapshot then delta sync; restart/retry and replay do not duplicate; out-of-order/stale updates are rejected or reconciled; cursor resumes after process restart.
5. **Operational proof:** sync status/last success/latency/errors/queue state appear in existing admin UI; pause/resume/retry-failed-only controls work.
6. **Parity proof:** sampled product/customer/stock/prices/statements match the ERP source for exact branch/warehouse/currency/as-of; stock and money are never aggregated across incompatible scopes.
7. **Outbound proof:** only an approved sales order/document is transmitted; external acknowledgement/reference is stored; retry does not create duplicates; financial posting remains on approved ERP workflow.
8. **Customer proof:** APP_ONLY, ONYX and MUTAKAMEL customers each see only their own source-backed records and printable statement; foreign account access is denied; multi-currency remains separate.
9. **Degraded-mode proof:** disconnect, 401/403, rate limit, timeout, malformed response and clock drift show accurate status; no stale/current misrepresentation, retry storm or fabricated success.
10. **Exact-SHA proof:** required focused P1 UI, P2 PostgreSQL/RLS/RPC and P4 connector contract/transport tests pass on the same tested head; merge and then run required post-merge checks on the resulting merge SHA. External/live-provider tests remain BLOCKED_EXTERNAL until the vendor-approved sandbox/credentials are available.

## Immediate next actions by owner

- **P1:** reconcile current customer/cart/auth PRs and current admin navigation; then mount the Admin Integration Hub/Sync Console into the existing Onyx screen with accurate disabled/ready/error states; keep customer finance pages role/source scoped.
- **P2:** finish its current exact-SHA order/pagination/finance/inventory blockers; define the single canonical ERP sync staging/read contract, customer financial source resolver, idempotency/audit/tenant boundaries and local PostgreSQL 17 tests with P4.
- **P3:** finish current exact-SHA intelligence/decision/system-health work; add only source-backed ERP freshness/completeness anomalies and inventory/receivable analysis after the canonical read model exists.
- **P4:** reconcile #538/#605 and inspect the current Onyx Integration Hub/import/export paths; establish actual provider/version/API capability; implement the first complete read-only incremental Onyx connector slice with checkpoint, safe mapping, retry/idempotency and admin-visible receipts. Do not wait for ERP write credentials to finish the read-only local adapter and tests.
- Every owner updates only the existing matrix row(s) for the acceptance leaf closed and this pointer's next action; no parallel checklist or status document.

## Merged during the current execution

| PR | Merge commit | Accepted result / remaining boundary |
|---|---|---|
| #654 | `40bb1a53ec6686cfae45a09bb273962387010fab` | Category filter UUID validation; exact-head P1 and local P2/PG17/Chromium SUCCESS |
| #652 | `7934282d09f3a0cff79eb4e5fc06046090eaaf92` | Real customer Auth A→B profile-session isolation; P1/P2 and PG17 feedback SUCCESS |
| #660 | `83a5a3df5e800f19b3e3b49fb0b51823c39d0ad4` | Strict evidence-passport timestamps and calculation-clock lineage; P1/P2 SUCCESS |
| #662 | `11487fda71c1ba145f468ba55ed4250d3542588b` | Demand forecast rejects UTC offsets outside ISO ±14:00; P1/P2 SUCCESS |
| #661 | `c94e8eb67c962e9e265d50f25606ef0b4d283a68` | Anomaly detection rejects invalid UTC offsets; P1/P2 SUCCESS |
| #663 | `63cd257e842cc930552b1d519076482f31072cb5` | Process bottleneck analytics strict timestamps; P1/P2 SUCCESS |
| #653 | `b6fc95431014df101fbfc05a0dcac07281e647da` | Server-side customer-role guard for account-profile RPCs; P1/P2/PG17 SUCCESS |
| #666 | `668e576afba21c311b5657899eef7cb8e25b64cc` | Strict UTC timestamps for task-intelligence reports; exact-head P1/P2 SUCCESS |
| #664 | `3b25afb70b5cf6760b4b52745b152e296378b344` | Unified safe public image URL policy across catalog cards/gallery/product facts; P1 and local PG17/Storage/Chromium P2 SUCCESS |
| #667 | `c8a4a63b448ed53e10b968aa903dea7983d8e500` | Corrected page-two task count; exact-head P1/P2 SUCCESS |
| #633 | `a8847fbb3fe8f5c69c861725d1c99d21da0c01aa` | Task-quality review PostgreSQL 17 acceptance; exact-head P1/P2 SUCCESS, local PG17 authorization/idempotency/tenant/append-only and local Chromium SUCCESS. Hosted authenticated E2E SKIPPED. |
| #641 | `41e6deea00ea2a3e6691ae3bb5a47e7025f990b9` | Supplier-invoice three-way accounting PG17 acceptance runner/workflow; exact PR-head P1 `46053429683` and P2 `46053429870` SUCCESS; no production schema/data write. |
| #674 | `7c20412c77a9c2ef01d99e16a304aaa9e773be37` | Shared desktop/mobile predictive-search image URL privacy guard; exact PR-head P1 `46055085674` SUCCESS and P2 `46055085516` SUCCESS (public Chromium job `140695500765`, local Supabase/PG17/Chromium job `140696553618`). Hosted customer/order/tenant E2E SKIPPED; post-merge exact-SHA push run not independently verified. |
| #673 | `88b74f5259c975f377dab84321867ebbc6d9c173` | Storefront product-facts RPC errors sanitized into safe Arabic permission/validation/duplicate/transport messages; exact PR-head P1 `46055661824` SUCCESS and P2 `46055661904` SUCCESS (P2 public Chromium job `140697407976` 20/20; local Supabase/PG17/Chromium job `140698750095` 69/69, zero failures, cleanup and artifact upload SUCCESS). Hosted authenticated customer/order/tenant E2E SKIPPED; no post-merge run/status surfaced. No SQL/RPC/RLS/schema or production data mutation. |

## Next active gates — do not skip

1. **PR #671 — dead-stock source clock integrity.**
   - Latest P3 head: `de8f0ffc90709de140b5651778e21af11efd1c4a`; only `src/lib/intelligence/dead-stock.ts` and its test are changed. PR base is `85ecac38eb982b68688c48c40fc1cd44e1a7a9d1`; current main is ahead and GitHub reports **NOT_MERGEABLE**. P3 must synchronize safely with current main before review/merge.
   - New exact-head P1 run `46056464557`: **IN_PROGRESS** (6/10 steps; P4 observability strict TypeScript active; no failures). New exact-head P2 run `46056464556`: **IN_PROGRESS** (authenticated infrastructure gate SUCCESS; public UI smoke active at 11/20 steps; hosted customer/order/tenant E2E **SKIPPED**). Local PostgreSQL/Chromium acceptance job is not yet present in the current run snapshot; do not count it as tested. Earlier-head results do not transfer.
   - Current P2 gate remains active; no merge until exact-head P1/P2 become terminal SUCCESS and the branch is synchronized with `main`. P3 retains ownership.

2. **PR #668 — system-health evidence integrity.**
   - Latest P3 head: `ac1cabfca26412af3e291235687808f4cfc4909d`; changed paths are only `SystemHealthEngine.test.ts`, `P4AdminOperationsScreens.test.tsx`, and `system-health.ts`. PR base is `85ecac38eb982b68688c48c40fc1cd44e1a7a9d1`; current main is ahead and GitHub reports **NOT_MERGEABLE**. P3 must synchronize safely with current main before review/merge.
   - New exact-head P1 run `46056452923`: **IN_PROGRESS** (5/10 steps; P1 strict TypeScript active; no failures). New exact-head P2 run `46056452904`: **IN_PROGRESS** (authenticated infrastructure gate SUCCESS; public UI smoke active at 11/20 steps; hosted customer/order/tenant E2E **SKIPPED**). Local PostgreSQL/Chromium acceptance job is not yet present in the current run snapshot; do not count it as tested. Earlier-head results do not transfer.
   - Current P2 gate remains active; no merge until exact-head P1/P2 become terminal SUCCESS and the branch is synchronized with `main`. P3 retains ownership.

3. **PR #670 — verified customer-retention decisions integrated into daily decisions.**
   - Latest P3 head: `fe6f7e42778dbce705f2f11d9efe142ca639ded5`; the PR diff contains only six IntelligenceWorkspace/customer-retention/daily-decisions source and test paths. No canonical pointer, matrix, or workflow checkpoint files are in this head's diff.
   - Exact-head P1 run `46055852281`: **SUCCESS**. Exact-head P2 run `46055852208`: **IN_PROGRESS**; public UI smoke **SUCCESS**, authenticated infrastructure gate **SUCCESS**, local Supabase/PostgreSQL 17 job `140699345199` active at 14/70 steps during isolated service startup, no failed steps; hosted customer/order/tenant E2E **SKIPPED**.
   - PR base is `6647a8cab4805d647c82448f66b7aa2cb16ee59a`; current main has advanced and GitHub reports **NOT_MERGEABLE**. P3 must synchronize safely with current main and repeat exact-head acceptance before merge.

4. **PR #585 — reconciled; do not merge wholesale or rebuild its accepted work.**
   - Main already contains the product-facts server contract, Authorization V2, and relevant PG17 tests/workflow. Its focused database proof is not full DLV-003 acceptance.
   - Preserve the branch as history; isolate only any confirmed missing catalogue workflow against current main with exact-SHA proof.

5. Keep stale PRs #637, #605 and #602 with their owners for scoped synchronization and fresh acceptance; do not merge old-head results or overwrite newer work.

## Verified acceptance boundaries

- #633 merged at `a8847fbb3fe8f5c69c861725d1c99d21da0c01aa`. Exact tested head `c812e8a3a64d9ddcfe21537e2828160f73051467`: P1 run [46047121342](https://github.com/Report-Engainall/Nasr1/actions/runs/46047121342) SUCCESS; P2 run [46047121257](https://github.com/Report-Engainall/Nasr1/actions/runs/46047121257) SUCCESS. Local PostgreSQL 17/Supabase task-quality authorization, idempotency, tenant isolation, stale snapshot, raw-table denial, append-only audit and Chromium acceptance passed. Hosted authenticated customer/order/tenant E2E SKIPPED.
- #641 merged at `41e6deea00ea2a3e6691ae3bb5a47e7025f990b9`. Exact PR head `106f9862517087c6d700197af941ebf3745b8e6a`: P1 `46053429683` SUCCESS and P2 `46053429870` SUCCESS. Supplier invoice acceptance proved exact/concurrent idempotency, physical received quantity ceiling, maker/checker variance approval, balanced journal handoff and tenant/direct-write denial on isolated PostgreSQL 17. No production schema/data changes.
- #674 merged at `7c20412c77a9c2ef01d99e16a304aaa9e773be37`. Exact PR head `fbe332cd195188238c45c2662191610e452dd232`: P1 run [46055085674](https://github.com/Report-Engainall/Nasr1/actions/runs/46055085674) SUCCESS (Vitest, P1 TypeScript, P4 TypeScript, production build); P2 workflow [46055085516](https://github.com/Report-Engainall/Nasr1/actions/runs/46055085516) SUCCESS, including public UI Chromium job `140695500765` and local Supabase/PostgreSQL 17 job `140696553618` (68/70 steps, zero failures). Hosted customer/order/tenant E2E SKIPPED. Main's three changed file blobs match the tested PR head; no exact merge-SHA push-run is claimed.
- #673 merged at `88b74f5259c975f377dab84321867ebbc6d9c173`. Exact tested PR head `ca4259537557932dd3e3db9263994abb4527e1d6`: P1 run [46055661824](https://github.com/Report-Engainall/Nasr1/actions/runs/46055661824) SUCCESS (Vitest, P1 strict TypeScript, P4 strict TypeScript, production build); P2 workflow [46055661904](https://github.com/Report-Engainall/Nasr1/actions/runs/46055661904) SUCCESS. Public Chromium job `140697407976` passed 20/20 steps; local Supabase/PostgreSQL 17/Chromium job `140698750095` passed 69 steps with zero failures, including all repository migrations, authorization/tenant/idempotency, product image Storage lifecycle, price persistence, responsive admin access, category/price/stock privacy, AI four-eyes, exact-SHA proof, cleanup and artifact upload. Hosted customer/order/tenant E2E job `140697446192` was SKIPPED, not PASS. Main helper/test blobs match PR head (`41cc2eac4f09ad6ccf84466ca06feb8abf1246a6` / `3157f46c63a7fb033f34868b5bc29625315e9d64`). Post-merge commit `88b74f...` exposed no separate workflow run or combined status in the available query; do not claim post-merge CI. No SQL/RPC/RLS/schema change, production write, deployment or hosted migration.
- #671's prior head `bcff1a8320b0c4b105162fb5d125bee09ac86544`, #668's prior head `2bcafea26e10e522696a025b43e2cce773781129`, and #670's head `81f39f76ef7040b5ec5e243dc9fd3768e042b327` had P1/P2 SUCCESS after the previous checkpoint. Those results do not transfer to newer or rebased heads.
- DLV-001 requirement-to-route/action/service/RPC/Edge/tenant-scope/migration/exact-SHA crosswalk remains OPEN.
- DLV-002 full route/state acceptance beyond the Auth A→B profile path remains OPEN; preserve its local proof and do not claim hosted tenant isolation.
- DLV-003 original product-image associations remain 0/114 until owner-provided originals are mapped by SKU. Do not fabricate/hotlink. Existing image upload lifecycle, ProductFacts contract and brand/unit/price-display facets are already on main; predictive-search public image policy now has a separate exact PR-head test leaf. Wider catalogue/discovery/detail/admin role-specific acceptance remains OPEN. Hosted Edge/auth acceptance is separate.
- Production Supabase project identity/runtime, hosted Auth/customer tests and hosted Edge deployment/runtime remain unverified. Release remains NO-GO.
- Never equate IN_PROGRESS, QUEUED, SKIPPED, BLOCKED or unavailable evidence with PASS.

## Delivery discipline

- Continue from this cursor and live main; do not repeat accepted work.
- P1 owns product integration and main merges; P2 owns schema/RPC/RLS and financial/inventory operations; P3 owns intelligence and its merge/checkpoint ownership.
- Keep the canonical acceptance matrix and this single execution pointer current; do not create parallel ledgers.
- No production writes, remote migrations, Edge deployment, paid service, Vercel, Bolt or Lovable. Hosted external work remains blocked until its target and authorization are proven.


## HISTORICAL CHECKPOINTS — REFERENCE ONLY

# ACTIVE EXECUTION CONTROL — DATABASE TARGET DISPUTED — 2026-11-17

## IMMEDIATE SAFETY CORRECTION

- Current repository: `Report-Engainall/Nasr1`, branch `main`.
- Current observed main HEAD at checkpoint refresh: `bf9e595149418e75deeed0864bed7b09e2594566`.
- The owner has explicitly rejected the assumption that Supabase ref `tfdwtuwkdddnzgyhcoyy` is the database used by the running Aghbari Commerce application.
- **All prior remote-database findings obtained by querying ref `tfdwtuwkdddnzgyhcoyy` are RETRACTED / NOT APPLICABLE UNTIL TARGET IDENTITY IS PROVEN.** This includes the claimed live tenant RPC field gap, missing publication-readiness RPC, 60 missing migrations, two live-only migration entries, and any conclusions drawn from the queried project schema.
- Supabase account listing showed `tfdwtuwkdddnzgyhcoyy` as an active project called `aghbari-commerce-nasr1`; that proves only that the project exists and is active, not that the application uses it. The retired `mrcyqezbhpncuvaehwgf` listed in older documentation is inactive, and it must not be assumed to be the correct target either.
- No remote database DDL, data write, migration, function deployment, reset, or production mutation was performed in this investigation. The Supabase calls against `tfdwtuwkdddnzgyhcoyy` were read-only metadata/SQL reads.
- Local GitHub Actions acceptance used isolated ephemeral PostgreSQL/Supabase only; its results do not identify or prove the hosted application database.
- Earlier P1 pass on `e92393dd1392c09994b0b29c108754ec13d112a7` and partial local P2 acceptance are exact-SHA source/local evidence only. Do not transfer them to current HEAD `bf9e595149418e75deeed0864bed7b09e2594566` or use them to claim the live screens are fixed.
- The backward-compatible tenant parser and inventory replay guard remain source changes on main; their value for the affected running application is unverified until the actual DB target is confirmed.

## NEXT_ACTION — VERIFY THE REAL APPLICATION DATABASE BEFORE ANY REMOTE DB WORK

1. Establish the effective `VITE_SUPABASE_URL` / Supabase project ref used by the running Aghbari Commerce deployment or the exact preview/runtime exhibiting the errors. Use a trustworthy read-only runtime/configuration source; do not guess from Supabase project names or the repository's former hard-coded ref.
2. Compare that exact ref with Supabase project metadata. If effective runtime configuration cannot be read without a prohibited/paid host operation, ask the owner for the project ref; do not inspect or modify a substitute project.
3. Only after ref equality is proven, re-run a minimal read-only identity check: project ref/URL, migration ledger head, `get_current_tenant_context()` definition and the exact RPCs called by the four failing screens. Do not perform a broad migration inventory first.
4. Then trace each screen's actual failing request and fix the real contract mismatch on the current main SHA. Keep production unchanged absent explicit authorization.

---


## CURRENT CHECKPOINT — TENANT SCOPE / DATABASE CONTRACT DRIFT

- Repository: `Report-Engainall/Nasr1`; branch: `main`; code-bearing SHA: `e92393dd1392c09994b0b29c108754ec13d112a7`.
- P1 exact-SHA run [44016200343](https://github.com/Report-Engainall/Nasr1/actions/runs/44016200343) **SUCCESS**: 176/176 test files, 7/7 tenant-scope parser regressions, strict TypeScript and production build all passed.
- P2 exact-SHA run [44016200168](https://github.com/Report-Engainall/Nasr1/actions/runs/44016200168) **FAILURE overall**: public UI smoke **PASS**; isolated PostgreSQL 17 migrations **PASS**; claim-evidence drill-down **PASS**; order amendment replay **PASS**; Authorization V2 six-role parity and both-warehouse transfer replay guard **PASS** in job `133815585680`; the later immutable decision snapshot acceptance **FAIL** with ranked-snapshot validation. Hosted authenticated tenant E2E is **SKIPPED**, not PASS.
- Shared tenant-scope failure root cause confirmed by read-only SQL: live `get_current_tenant_context()` returns profile/organization/warehouse plus `is_staff` and `can_manage_customers`, but omits `can_view_internal_product_prices`. The client now accepts this older contract and defaults the missing sensitive capability to DENY; malformed identity/scope or malformed supplied capability data still fails closed.
- Source change: parser isolated in `src/lib/tenant-scope.ts`; regression tests in `src/lib/tenant-scope.test.ts`; no client-supplied tenant fallback and no role-derived price grant.
- Independent publication-readiness blocker confirmed: `get_admin_storefront_publication_status()` is absent from the live database; source migration `20261110183000_admin_storefront_publication_readiness.sql` is unapplied. `current_actor_has_capability(text)`, `current_authorization_decision(text)`, `fetch_staff_catalog_products(uuid)`, and `assert_inventory_transfer_scope_v2(uuid,uuid)` are also absent.
- Migration comparison after the current source change: 345 migration files in main; 287 versions in the live ledger; **60 source migrations absent** and **2 live-only versions** (`20261117031723`, `20261117032026`, both named `storefront_cart_product_details`). Do not blanket-apply or replay; reconcile the two live-only entries and validate all pending migrations on isolated PostgreSQL 17 first.
- Added forward migration `20261117240000_inventory_transfer_replay_scope_guard.sql` and strengthened `scripts/test-authorization-capability-registry.mjs` to require both transfer RPCs to validate both warehouse assignments before idempotency locking. The exact-SHA local PostgreSQL 17 Authorization V2 acceptance now **PASSes**, proving six-role parity, deny-by-default, tenant scope and the transfer guard. A separate decision-outcome snapshot acceptance remains **FAIL** and must be repaired independently.
- No production database DDL/write, no Vercel deployment/build/preview, and no hosted integration mutation was performed.

## NEXT_ACTION

1. Repair the decision snapshot validator or its acceptance fixture so the ranked snapshot acceptance passes on isolated PostgreSQL 17; preserve immutable snapshot, append-only event, idempotency and legacy-RPC denial invariants.
2. Reconcile the 60 pending source migrations against the live ledger and the two live-only migration records. Validate dependencies/order on isolated PostgreSQL 17; do not apply them as one blind batch.
3. Obtain explicit owner authorization before any production migration. Until then, keep production untouched and continue source/local work only.
4. After authorized schema synchronization, recheck settings, dashboard metrics, executive analytics, publication readiness and product/catalog RPCs against the live server contracts. Do not claim the screens are live-fixed before an authorized deployment.

---

# ACTIVE EXECUTION CONTROL — SINGLE OWNER / NO BOLT — 2026-11-14

> **Current governing instruction.** Historical P1/P2/P3 labels describe technical work only; ChatGPT is the single accountable programmer for all domains.

## القرار التنفيذي الملزم

- المسؤول والمبرمج الوحيد: **ChatGPT** لجميع مجالات المشروع: واجهات العميل والإدارة، الخدمات، البيانات، PostgreSQL، Migrations، RPC، RLS، المالية، المخزون، الذكاء، الاختبارات، الأمن، مراجعة الفروع والدمج.
- **Bolt New ممنوع نهائياً** وكذلك Lovable وLovable Cloud. لا مزود AI مدفوع، ولا كتابة تجريبية إلى قاعدة الإنتاج.
- `main` هو مصدر الحقيقة الوحيد. لا force-push أو إعادة كتابة تاريخ أو إسقاط عمل. تُحفظ الفروع حتى تتضح حالة دمجها؛ لا حذف للفروع غير اللازمة للتنفيذ.
- Vercel ليس بيئة تطوير. Git auto-deploy ومعاينات الفروع معطلة. لا Deployment أو Preview أو Build تجريبي.

## قاعدة التنفيذ

1. افحص آخر HEAD حي لـ`main` والملفات المرتبطة بالمهمة فقط؛ لا تعِد فحص المستودع كاملاً.
2. تحقق من وجود التنفيذ قبل التعديل. لا تعِد بناء ميزة مدمجة.
3. أكمل المسار الرأسي من الواجهة للخدمة والبيانات والصلاحيات عند الحاجة.
4. اختبر على SHA/شجرة تطبيق معلومة، وافصل PASS/FAIL/SKIPPED/BLOCKED.
5. ادمج الأعمال المقبولة فقط، واحفظ الأدلة في هذا المؤشر ومصفوفة القبول الوحيدة.

## الحالة الحية — 14 نوفمبر 2026 (آخر تحديث بعد قبول #488 وDLV-002 Help Center)

- المستودع الرسمي: `Report-Engainall/Nasr1`; الفرع: `main`.
- **LATEST_ACCEPTED_APPLICATION_SHA:** `5dde9dde14a84dc43580a87aec23885023c261fc`.
- **PR #487 — MERGED:** [P2: prove manager product tier-price editing in Chromium](https://github.com/Report-Engainall/Nasr1/pull/487). تم الدمج بتاريخ `2026-11-14T17:02:24Z` عبر commit `3f72c864b6ce4449879f43a362deb0f1eb5cf96b`. لا force-push ولا إعادة كتابة تاريخ.
- **PR-head P1:** [43617695717 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/43617695717) على `4dafb11bb4fd10d7d33a314e59707191511d9f01`: Vitest، 17 اختباراً لحدود رفع الصور، strict TypeScript والبناء الإنتاجي كلها PASS.
- **PR-head P2:** [43617695718 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/43617695718) على SHA نفسه: PostgreSQL 17 والقبول المحلي المصادق وChromium PASS؛ خطوة تعديل الأسعار الأربع وإعادة تحميلها واستعادة القيم الأصلية PASS.
- **POST-MERGE P1:** [43618892561 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/43618892561) على SHA الدمج `3f72c864b6ce4449879f43a362deb0f1eb5cf96b`: Vitest، strict TypeScript والبناء PASS.
- **POST-MERGE P2:** [43618892449 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/43618892449) على SHA الدمج نفسه. البوابة والبناء/Chromium العام وJob المحلي Supabase/PostgreSQL 17/Chromium كلها SUCCESS؛ Job المحلي `132520603491` PASS، بما في ذلك الطلبات وعزل المؤسسة وXLSX والمرتجعات وOnyx والطباعة وخصوصية مدير العملاء والجلسات وإلغاء الجلسات وتحرير أسعار الشرائح الأربع وحوكمة AI وسجل التدقيق.
- **Hosted external customer/order/tenant E2E — SKIPPED** في Job `132519906011`، وليس PASS. لا يوجد ادعاء باختبار Hosted أو كتابة على قاعدة الإنتاج.
- P1/P2 ما بعد الدمج مرتبطان مباشرةً بـSHA `3f72c864...`; لا تُنقل الأدلة إلى أي SHA لاحق دون إعادة قبول.
- فرع #487 محفوظ ولم يُحذف. لا توجد حاجة لإعادة تنفيذ #455 أو #477 أو #485 أو #486؛ #487 أغلق فجوة إثبات محرر الأسعار وتصحيح schema categories واختبارات handler.
- **PR #488 — MERGED:** [معالجة تهيئة Storage المحلية وإثباتها](https://github.com/Report-Engainall/Nasr1/pull/488). Merge commit: `70b347250d1e94dd1f41099cd68bee89b003142c`. عالجت DDL على جدول `storage.objects` المملوك للمنصة عبر تعديل نسخة الترحيل المؤقتة فقط؛ لم تتغير سياسات الإنتاج أو ملفات الترحيل الأصلية.
- **LATEST ACCEPTED APPLICATION SHA:** `5dde9dde14a84dc43580a87aec23885023c261fc`. هذا هو SHA التطبيق المختبر بعد #488 وإصلاح مدخل مركز المساعدة في تذييل المتجر واختبار Chromium.
- **P1 — PASS:** [run 43635872229](https://github.com/Report-Engainall/Nasr1/actions/runs/43635872229) على SHA نفسه: 125/125 ملف اختبار، 894/894 اختباراً، Strict TypeScript، وبناء الإنتاج كلها PASS.
- **P2 — PASS:** [run 43635872235](https://github.com/Report-Engainall/Nasr1/actions/runs/43635872235) على SHA نفسه. Public Chromium وSupabase المحلي/PostgreSQL 17.6 وStorage API الفعلية وChromium المصادق والقبول المالي/المخزني/المحاسبي وحوكمة Prompts وملفات الإثبات كلها PASS.
- **CAT-IMAGE-001 — LOCAL STORAGE PASS:** ثمانية تأكيدات على Storage API المحلية: إعداد bucket وpublic read، منع كتابة المدير المباشرة، WebP و8 MiB، الرفع عبر service role مع manager-scoped RPC، فشل الربط وتنظيف الملف، وunlink. إثبات `product-image-storage-proof.json` يحمل SHA نفسه وPostgreSQL `17.6` و`noProductionWrites=true` و`hostedSupabaseUsed=false` و`edgeRuntimeDeployed=false`. الأثر المحلي: [artifact 14130144132](https://github.com/Report-Engainall/Nasr1/actions/runs/43635872235).
- **PRICE EDITOR — PASS:** Chromium عدّل وأعاد قراءة أسعار `base/vip/wholesale/retail` من الخادم ثم أعاد قيم fixture الأصلية؛ إثبات SHA مطابق ولا أخطاء متصفح.
- **DLV-002-HELP-CENTER-001 — BROWSER PASS:** اختبار Chromium أثبت `/help` مباشرةً ومن التنقل العام وتذييل المتجر؛ البحث العربي المشكّل، no-results/clear، روابط الإجراءات، keyboard/FAQ، وعدم overflow عند 360px و1280px.
- **Hosted external customer/order/tenant E2E — SKIPPED** في job `132572455758` لغياب الأسرار؛ لا يُسجل PASS. تشخيص الأعطال SKIPPED لأن التشغيل لم يفشل.
- لم تُكتب قاعدة الإنتاج، ولم يُنشر Edge Runtime، ولم يُنفّذ أي Vercel Deployment/Preview/Build. روابط Vercel والنطاقات والإعدادات لم تتغير.

## قضايا الذمم وAI

### #477 — طرح الإشعارات الدائنة المنشورة من أعمار الذمم
- **CLOSED**. P2 run [43606915041](https://github.com/Report-Engainall/Nasr1/actions/runs/43606915041)، local PG17 job `132483990924` PASS.
- أثبتت قاعدة `111.11 - 10.00 - 21.11 = 80.00`، استبعاد draft/reversed، أدلة الدفع والإشعار، fail-closed عند اختلاف العميل/العملة، وفصل UUID وصلاحيات المحاسب ومنع العضو غير المالي.
- لا تُعد تنفيذ ageing RPC. تبقى **immutable decision snapshots** الخاصة بأولوية التحصيل عقداً منفصلاً غير مثبت.

### #455 — AI usage-ledger JSONB scalar
- **CLOSED** بعد قبول P1/P2 للشجرة التطبيقية المدمجة.
- السبب: اختبار postgres.js مرر `JSON.stringify(array)` إلى JSONB، فتحول إلى scalar؛ قيود `ai_usage_ledger_attempts_array_check` و`ai_usage_ledger_attempt_count_matches_check` صحيحة ولا تُضعف.
- التصحيح يستخدم `db.json(providerAttemptFixture)` مع assert للنوع array والعدد. اختبار legacy scalar يعمل داخل معاملة محلية rollback-only، يختبر reader الذي يحجب البيانات المشوهة، ثم يثبت استعادة القيدين وعدم بقاء الصف.
- P2 على SHA `5a21f70...` في Job `132504834919` سجّل الإدراج الطبيعي، legacy scalar reader، admin/manager access، tenant isolation والـallowlist كلها PASS. P1 على `5e15498...` اجتاز 124 ملف/876 اختباراً وTypeScript/build. الفرق بين P1/P2 في مؤشر التنفيذ فقط، لا في التطبيق أو الاختبارات. تعليق الإغلاق: [#455](https://github.com/Report-Engainall/Nasr1/issues/455#issuecomment-6880601574).

## المراقبة وتوزيع الأسعار

- #485 أضاف وأوصل `/admin/system-health`, `/admin/error-log`, `/admin/architecture`, `/admin/engine-status` عبر `ADMIN_NAV_GROUPS` و`ROLE_PAGE_ACCESS` وTanStack route registry وAghbariApp الحالي. الوصول محصور بـadmin/manager؛ لا تبويب إعدادات مكرر ولا routes موازية.
- #486 يحرر السعر الأساسي وشرائح VIP/wholesale/retail عبر save command ذري وعقد السعر الحالي المحمي؛ المخزون ما زال عبر مسار الجرد، وليس كتابة مباشرة.
- لا تعِد بناء هذه الوظائف. لا توجد بعد أدلة Hosted production E2E أو نشر.

## كتالوج الأغبري والصور والمخزون

- آخر قراءة معتمدة: 19 تصنيفاً، 114 منتجاً، 342 tier price، 114 رصيداً افتتاحياً و114 حركة opening_balance، إجمالي 3,235 وحدة.
- 3,235 وحدة تقدير افتتاحي مصرح به، لا جرد فعلي؛ احفظ حالة `OWNER_AUTHORIZED_OPENING_ESTIMATE_PENDING_PHYSICAL_COUNT` حتى جرد واعتماد.
- صور المنتجات المرتبطة: **0/114**. رافع الصور والـEdge handler موجودان ومصادق عليهما: يشتق المؤسسة من الحساب، يقيّد المنتج بالمؤسسة، يفرض WebP/حد 8MB، object path محدداً، atomic image-link RPC وتنظيف الملفات عند فشل الربط. أداة المطابقة تستخدم SKU دون تخمين وتمنع استبدال الصورة الأساسية تلقائياً وتفرض 8 صور معرض كحد أقصى.
- **Storage المحلي مثبت PASS** على SHA `5dde9dde...` عبر Supabase Storage API وimgproxy وPostgreSQL 17.6؛ هذا لا يثبت نشر Edge Function على Hosted. عدد الصور المرتبطة لا يزال **0/114** لأن ملفات صور العبوات الأصلية ومطابقتها المعتمدة من المالك غير متاحة؛ لا ترفع صوراً مصطنعة أو hotlinks. لا يوجد عميل أو مورد حقيقي موثق عند آخر قراءة؛ لا فواتير أو طلبات أو استلامات وهمية.

## حماية Vercel

- المشروع `aghbari-commerce`، ID `prj_EKaGnAcW1KoI9IPqjmBjKWAXFSEC`، فريق Hobby `Injaz / team_7BSJnGvDzIC6bXMakIOeAYle`، Git link إلى `Report-Engainall/Nasr1` محفوظ.
- `vercel.json` على main يحتوي `git.deploymentEnabled: false`، وإعداد المشروع `previewDeploymentsDisabled=true`. لا تغير الربط أو النطاقات أو environment variables.
- لم ينشأ Deployment لـ#485 أو #486 بعد تطبيق الحماية؛ لم يُنفذ نشر أو Preview خلال هذه الدفعة. لا تفعّل Git auto-deploy ولا تنشر قبل مرحلة منتج كبيرة وقبول المالك.

## NEXT_ACTION — تابع دون إعادة

1. **DLV-002-ADMIN-ROLE-ACCESS-COMPARISON-001 — قبول واجهة مصفوفة الصلاحيات في Chromium:** تحقق من صفحة إعدادات الوصول بمستخدم مدير محلي مصطنع ضمن Supabase المحلي فقط، عند 360px و1280px؛ اختبر الجداول الستة، الوصول الأفقي، أسماء الوصول، لوحة المفاتيح وأسباب المنع المقروءة. لا تغيّر مصدر السياسات أو RPC/RLS لتلبية اختبار عرض.
2. **DLV-002 — متابعة قبول المسارات المتبقية:** اختبر أدوار /profile والانتقال customer A → sign-out → B/staff، وسياق سجلات الإدارة، وحالات loading/error/empty/unauthorized/retry، وروابط الإجراءات على SHA محدد. نجاح Help Center يغلق صفه فقط ولا يغلق DLV-002 roll-up.
3. **صور المنتجات:** Storage API المحلي مقبول؛ الصور الفعلية ما زالت **0/114**. المطلوب ملفات عبوات أصلية ومطابقة SKU يعتمدها المالك؛ لا صور توضيحية ولا hotlinks.
4. **DLV-001:** أكمل ربط المتطلبات بالشاشة والمكوّن والخدمة/RPC والصلاحية والترحيل واختبار القبول داخل المصفوفة الحالية فقط.
5. لا تُنشئ عملاء أو موردين أو مستندات تجارية وهمية. 3,235 وحدة رصيد افتتاحي تقدير مصرح به لا جرد ميداني؛ لا تعتمد الكمية نهائياً حتى إكمال الجرد عبر مسار الجرد وتدقيقه.
6. أبقِ محركات AI fail-closed ولا تفعّل مزوداً أو إنفاقاً قبل دليل مجاني موثق قابل للتحقق. قبول حوكمة Prompts المحلي لا يثبت Hosted Edge أو اتصال مزود.
7. الإصدار النهائي ما زال **NO-GO** حتى اعتماد صور المنتجات الأصلية، الجرد الفعلي، الأطراف التجارية، تغطية الشاشات والمسارات، وقبول Hosted/production والمهاجرات والنسخ الاحتياطي/الاستعادة بموافقة المالك. لا نشر Vercel قبل مرحلة كبيرة موحدة وموافقة المالك.


---
---

# EXACT-SHA ACCEPTANCE — AI PROMPT GOVERNANCE HISTORY INTEGRITY — 2026-11-13

- Repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
- Base code SHA before this P3 slice: `8f2605ad9c349b03675f4f6d80b7781b29dae167`.
- P3 implementation commits: `9b47b65bcd9a14ff241a76f263344dd72a26ca11` and final normalization commit `1f3c9990fca3f40d63aed354ad2f29bcdd0845f5`.
- VERIFIED_CODE_SHA: `1f3c9990fca3f40d63aed354ad2f29bcdd0845f5`.
- P1 workflow [#43382275496](https://github.com/Report-Engainall/Nasr1/actions/runs/43382275496) — **SUCCESS on the exact code SHA**.
  - Vitest: **101/101 files passed; 727/727 tests passed**.
  - `src/lib/intelligence/ai-prompt-governance.test.ts`: **15/15 passed**.
  - Strict TypeScript: **SUCCESS**.
  - Production build: **SUCCESS**.
- Implementation:
  - Added runtime validation of prompt history before version creation and activation.
  - Rejects malformed history identities/statuses, case-insensitive duplicate version IDs, duplicate `(organization_id, prompt_key, version)` tuples, and multiple active versions for the same tenant/prompt.
  - Draft IDs are normalized for duplicate checks; unsafe version-number overflow fails closed.
  - Organization UUID casing is normalized when selecting the version sequence and identifying the previously active version; activation deactivates the prior active row within the same tenant/prompt scope.
  - Added cross-tenant duplicate identity, duplicate version sequence, and UUID-casing regression coverage; existing multi-active coverage now uses distinct valid IDs and version numbers.
  - Added both prompt governance source/test files to P1 workflow push and pull-request path filters.
- Proof boundary:
  - This is a pure TypeScript governance engine and regression suite, not persistent prompt-library delivery.
  - No migration, table, RPC, RLS, role, auth, route, provider, or production change was made.
  - No prompt text was connected to the live gateway; no provider key, paid call, quota reservation, external egress, Vercel use, deployment, or hosted/production DB write occurred.
  - The AI gateway remains fail-closed because server-verifiable free-quota/privacy evidence is absent. Do not infer a working external model from source configuration.
- Remaining blockers:
  - Persistent tenant-scoped prompt version storage and append-only audit are absent; P2 must provide the authorized persistence contract and PostgreSQL 17 proof for uniqueness, four-eyes, single-active promotion, atomicity, and safe rollback before UI/P1 connects it.
  - Provider/model verification evidence, free-tier quota/reset/cooldown proof, privacy classification, and a bounded tenant-safe per-attempt read DTO remain missing.
  - Edge gateway source is not proof of a deployed Edge Function or hosted provider connectivity.
  - Existing read-only aggregate budget panel is not a per-attempt audit interface.
- Release status: **NO-GO for production readiness**. This slice closes only in-memory prompt history integrity with exact P1 evidence.

---

# EXACT-SHA ACCEPTANCE — COMMERCE POLICY SIMULATION PARSER — 2026-11-13

- VERIFIED_SHA: `712ade47af5a6a5185800452eb8627a4e946cfd3`.
- P1 workflow: [43371555651](https://github.com/Report-Engainall/Nasr1/actions/runs/43371555651) — **SUCCESS**.
  - Vitest: **691/691 passed across 95 files**.
  - New `commerce-policy-governance-client.test.ts`: **22/22 passed**.
  - Strict TypeScript: SUCCESS.
  - Production Build: SUCCESS.
- P2 workflow: [43371555744](https://github.com/Report-Engainall/Nasr1/actions/runs/43371555744) — **SUCCESS**.
  - Public Storefront Playwright: **19/19 passed**.
  - Fresh local Supabase/PostgreSQL 17 stack: migrations, isolated users/tenants, endpoint guard allow/deny, atomic price rollback/audit/race, cash expense idempotency/concurrency, purchase receipt source linkage/restrictions, exact app build+launch — SUCCESS.
  - Authenticated Chromium: order persistence and cross-tenant denial SUCCESS; HTTP 403 / SQLSTATE 42501 and foreign customer tier unchanged; stock-count and purchase-order XLSX SUCCESS; checkout replay after committed response loss SUCCESS; return/receipt/credit memo SUCCESS; audited Onyx XLSX SUCCESS; financial/task printing SUCCESS; customer-manager financial privacy/audit SUCCESS; device-session authorization and immediate revocation SUCCESS.
  - Proof boundary, local teardown, trace/report/server-log upload SUCCESS.
  - External secret-gated hosted E2E remains SKIPPED; this is not a pass. The local PostgreSQL 17 tests are independent and passed.
- P3 implementation: simulation expected type is runtime allow-listed; history parser self-enforces limit 1..100; sourceRefs must be nonempty and bounded; sourceRefs and history UUID uniqueness are case-insensitive.
- Safety: no migration/RPC/RLS/role changes, no production/hosted Supabase writes, no Vercel, no paid providers, no deployment.
- Evidence artifact: [P2 local authenticated E2E](https://github.com/Report-Engainall/Nasr1/actions/runs/43371555744/artifacts/14012982176); [P2 public smoke](https://github.com/Report-Engainall/Nasr1/actions/runs/43371555744/artifacts/14012344204).

---

# P3 CHECKPOINT — COMMERCE POLICY SIMULATION EVIDENCE INTEGRITY — STAGED 2026-11-13

- Base main SHA: `253dfbe832e433ec1d2f1a9346fe56f4d926f4c3`.
- Matrix task: `REF-POLICY-SIMULATION-EVIDENCE-001`.
- Existing migration verified: `supabase/migrations/20261106030000_intelligence_commerce_policy_governance.sql`; all five simulation types persist non-empty source refs, typed outcomes and `noWrite=true`; history RPC is tenant/role scoped and bounds the read to 1..100.
- Client gaps: exported history parser didn't self-enforce 1..100, accepted empty sourceRefs, duplicate run UUID comparison was case-sensitive, and simulation parser relied only on TS for expectedType allow-list.
- Staged fixes and suite: strict allow-list, parser limit, nonempty sourceRefs, case-insensitive IDs; 22 tests cover all five types, outer/nested noWrite, type parity, UUID/time/fingerprints, history count/limit, source refs, duplicate identity and no-RPC invalid-limit behavior.
- P2 guard: run `43370121093` remains active on growth-radar SHA `1917eece605c1469134eadfefcc4feb30851e65b`; this package is staged but not pushed to avoid interrupting local PostgreSQL acceptance under cancel-in-progress workflow concurrency.
- No SQL/migration change, no data write, no auth/RLS change, no hosted DB, Vercel or deployment.
- Next: wait for P2 terminal status, re-check latest main, then commit/push staged diff with expected-SHA direct-main guard and run P1 exact-SHA.

---

# EXACT P1 ACCEPTANCE CHECKPOINT — TASK QUALITY INSIGHT PACK — 2026-11-13

- VERIFIED_FEATURE_SHA: `bcf0de77a0794e073e562e23ea83ae68746c117e`.
- Implementation SHA: `2ca3cf701486a2e64fdd9db3595cdf91dfbb7b5b`.
- P1 run `43369818794`: **SUCCESS** on exact feature/test SHA.
  - Vitest: 657/657 across 92 files.
  - `task-quality-insights.test.ts`: 13/13.
  - Strict TypeScript: SUCCESS.
  - Production Build: SUCCESS.
- Defect fixed: repeated-cause cards derive confidence from distinct affected tasks; 2–4 LOW_SAMPLE, >=5 READY. EMPTY, RESTRICTED and UNAVAILABLE copy is distinct.
- Test-only repair: Arabic-Indic/Persian digit normalization is used in assertions; product ar-YE formatting was not changed.
- Runtime boundary: existing manager-only quality source RPC/RLS and its migration still require their own local PostgreSQL tenant authorization acceptance. This pure engine commit did not change those contracts.
- Latest main now includes independent Growth Opportunity Radar commit `1917eece605c1469134eadfefcc4feb30851e65b`; its P1/P2 workflows are separate and currently in progress. No code from that delivery was changed in this checkpoint.
- Safety: no production/hosted DB writes, no SQL/RPC/RLS changes, no Vercel, no deployment.
- Next P3 focus: harden missing regression coverage for commerce policy simulation evidence (especially strict `noWrite`, type parity, history identity/source-ref integrity and limit bounds). Do not start a competing push while latest P1/P2 workflow on current main is active.

---

# P3 REPAIR CHECKPOINT — TASK QUALITY TEST LOCALE — 2026-11-13

- FAILED_SHA: `2ca3cf701486a2e64fdd9db3595cdf91dfbb7b5b`.
- P1 RUN: `43369570643`.
- Vitest result on failed SHA: 652 passed / 5 failed across 92 test files; the five failures were all assertions comparing Latin digits to locale-formatted `ar-YE` digits. The other eight new Task Quality Insight assertions passed.
- STRICT TYPESCRIPT AND PRODUCTION BUILD: inspect terminal P1 job before copying their results; do not infer from Vitest.
- ROOT CAUSE: Node formats `ar-YE` counts with Arabic-Indic digits (for example `١٢`), while test assertions used Latin digit literals. This is a test portability issue, not a business formula failure.
- FIX: new test helper normalizes Arabic-Indic and Persian digits to Latin before comparing numeric evidence copy; production locale formatting remains unchanged.
- NEXT: rerun exact-head P1. Require 13/13 Task Quality tests and full Vitest/strict TypeScript/production build before acceptance.

---

# P3 EXECUTION CHECKPOINT — TASK QUALITY INSIGHT CONFIDENCE — 2026-11-13

- REPOSITORY: `Report-Engainall/Nasr1`; canonical branch: `main`.
- BASE_MAIN_SHA: `8ecf74f61157ddbbf4d3f2f927081fd6e24ee5cc`.
- MATRIX TASK: `REF-TASK-QUALITY-INSIGHT-PACK-001`.
- DEFECT: repeated-cause leader was marked READY even with only 2–4 affected distinct tasks, bypassing the engine's own five-observation confidence threshold.
- FIX: derive state from `affectedTaskCount` so 2–4 => LOW_SAMPLE and >=5 => READY. Separate EMPTY/RESTRICTED/UNAVAILABLE explanatory notes so an empty review source is not described as permission-blocked or unavailable.
- REGRESSION SOURCE: new `src/lib/intelligence/task-quality-insights.test.ts` covers source states, six unique read-only insights, sample threshold, deterministic ordering, denominator exclusions, zero-denominator withholding, zero visible tasks and source immutability.
- SAFETY: pure deterministic read-only engine only. No task/decision/policy/alert/stock/credit/finance writes; no migration/RPC/role changes; no hosted Supabase writes; no Vercel or deployment.
- EXACT-SHA STATUS: P1 CI pending for the new commit; do not assign PASS from parent runs.
- NEXT: run exact-SHA Vitest, strict TypeScript and production build; fix any regression without altering server source contracts. Then update this checkpoint and the matrix on the resulting SHA.

---

# P2 PARTIAL ACCEPTANCE CHECKPOINT — 2026-11-13 — LOCAL SUPABASE / FINANCE UI

- VERIFIED_SOURCE_SHA: `880788208fabeb840a6639b38dc133a75f85603d`.
- P1 run `43365691627`: SUCCESS — 638/638 tests in 89 files; strict TypeScript SUCCESS; production build SUCCESS.
- P2 run `43365691641`:
  - Public no-write Storefront smoke: SUCCESS, 19/19 Playwright tests.
  - Authenticated local Supabase PostgreSQL 17 job `131690321848`: local Supabase started, repository migrations applied, isolated users/tenants seeded, endpoint guard allow/deny, atomic price rollback/audit/stale-writer, cash-expense posting/idempotency/concurrency, purchase receipt source-link/restrictions, source build and launch — all SUCCESS.
  - Chromium: authenticated order persistence and cross-tenant denial SUCCESS; warehouse stock-count XLSX SUCCESS; purchase-orders XLSX SUCCESS; checkout replay after committed response lost SUCCESS; return/review/receipt/credit memo SUCCESS; audited Onyx order XLSX export SUCCESS.
  - Current active step at checkpoint: finance document and operational-task print acceptance in Chromium (step 32). Customer-manager authorization/financial privacy/audit, optional device-session fixtures, proof boundary, cleanup/artifact upload are still pending. No final job conclusion yet.
- P2 NOT COMPLETE until the job reaches terminal state and its artifacts/proof boundary are inspected.
- All Supabase activity is on a temporary local PostgreSQL 17 stack; no hosted database is used or modified.
- NO deployment or Vercel builds; no paid provider or secret changes.
- NEXT: inspect finance printing and customer-manager privacy results; verify optional device-session job is either passed or clearly skipped because fixtures are absent; confirm local stack cleanup and trace/report upload; then update matrix on its final status.

---

# EXACT-SHA ACCEPTANCE CHECKPOINT — 2026-11-13 — DECISION MEMORY COLLECTION

- REPOSITORY: `Report-Engainall/Nasr1`; branch `main`.
- VERIFIED_SHA: `880788208fabeb840a6639b38dc133a75f85603d`.
- P1 WORKFLOW: GitHub Actions run `43365691627` — SUCCESS.
  - Vitest regression suite: SUCCESS.
  - Strict TypeScript: SUCCESS.
  - Production Build: SUCCESS.
- P2 WORKFLOW: run `43365691641`.
  - Authenticated E2E infrastructure gate: SUCCESS (environment gate only).
  - Playwright public no-write Storefront smoke: IN_PROGRESS when this checkpoint was written; no PASS until terminal job inspected.
  - Customer order and tenant isolation: SKIPPED; not acceptance. PostgreSQL 17/authenticated browser isolation proof remains OPEN.
- IMPLEMENTED SOURCE:
  - Dedicated engine suite: `src/lib/intelligence/decision-memory.test.ts`.
  - Full stabilized collection wired to `DecisionMemoryBook` independently from the 50-row operational decision register.
  - Existing organization-scoped snapshot DTO and bounded collection loader reused; no duplicate schema/RPC.
  - Partial history, changed totals, duplicate page identities and missing/ambiguous evidence remain visibly partial/withheld.
- REPAIR AUDIT: intermediate `be795e52c1a68281708eb63d6f565ec94129d94d` failed P1 (634/638 tests; three missing `snapshotAt` errors). `8807882...` restored the shared point-in-time clock and corrected the display-page UI test. All three P1 gates now pass on the verified SHA.
- SAFETY: no production DB writes, migrations, RLS/Auth changes, Vercel actions, paid service, secrets or deployment.
- NEXT: obtain terminal P2 public smoke result for exact SHA `8807882...`. Do not promote tenant/order SKIPPED to PASS. Preserve NO-GO for full product release until authenticated order/tenant isolation and other release gates are proven.

---

# LIVE REPAIR CHECKPOINT — 2026-11-13 — DECISION MEMORY UI P1 FAILURES

- REPOSITORY: `Report-Engainall/Nasr1`; branch `main`.
- FAILED_SHA: `be795e52c1a68281708eb63d6f565ec94129d94d`.
- P1 RUN: `43365404509`. Vitest: 634 passed / 4 failed across 89 files; strict TypeScript: 3 errors; production build: SUCCESS.
- ROOT CAUSE 1: an edit removed `snapshotAt` although three other intelligence loaders still use it for their point-in-time request period. Restoring its ref and refresh clock addresses those TypeScript/runtime errors.
- ROOT CAUSE 2: the new workspace test asserted that record 51 was visible before moving past the DecisionMemoryBook's separate 25-record display pages. The test now advances to the final memory page before asserting that the older record is available.
- DATA FINDING: the server snapshot DTO and bounded collection loader already exist in the prior migration/client; integration is UI-only and uses existing authenticated reads.
- CURRENT STATUS: repair is on top of the failed SHA; no P1 PASS is assigned until all tests, strict TypeScript and production build finish successfully on the repaired SHA.
- SAFETY: no DB migration or production data changes; no paid/Vercel use. Authenticated tenant/order E2E remains separate and previously SKIPPED when external fixtures were unavailable.
- NEXT: run exact-SHA P1 and inspect any remaining failures before changing the matrix.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-13 — DECISION MEMORY COLLECTION UI INTEGRATION

- REPOSITORY: `Report-Engainall/Nasr1`; branch `main`.
- PARENT_SHA: `0b15e5a64ab3de9616cb8a9593bbeac25e11b048`.
- PARENT P1 RESULT: Vitest, strict TypeScript and Production Build all SUCCESS on `68da65ecc348d2fcba2f6850fd0b13b525184708`, GitHub Actions run `43364543729`.
- SOURCE CONTRACT VERIFIED: `supabase/migrations/20261105270000_intelligence_decision_memory.sql` creates append-only organization-scoped snapshots/events and returns the latest persisted `memorySnapshot` from `fetch_decision_outcomes` after finance-role and active-organization checks. `src/lib/intelligence/decision-outcome-client.ts` parses the snapshot and exports `fetchDecisionOutcomeCollection()`.
- IMPLEMENTATION: `IntelligenceWorkspace` now loads the bounded historical collection independently from the 50-row decision-operation register, feeds parsed persisted snapshots into `buildDecisionMemoryBook`, carries incomplete-coverage reasons into the memory engine, and refreshes the collection after saved decisions, lifecycle transitions, retry and workspace refresh.
- BOUNDS: collection verifies page size, stable total, unique outcome IDs and first-page fingerprint; maximum read window remains 5,100 rows. Changed/incomplete source remains partial, never represented as complete.
- TESTS: client pagination/coverage tests plus workspace proof that an archive record outside the first 50-row operational page appears in the memory book, and page navigation does not reload the archive. Previous engine regression suite remains.
- SAFETY: reuse of existing authenticated RPC/DTO only; no new migration, SQL, RLS, RPC, data, production DB write, Auth change, Vercel build, paid service or deployment.
- EXACT_SHA: new source/tests/docs commit requires its own P1 result; no PASS is pre-assigned.
- NEXT: inspect exact-SHA P1 (Vitest, strict TypeScript, build); repair failures on current main. Verify P2 no-write public UI smoke separately. Authenticated tenant/order E2E remains SKIPPED until external fixtures are available.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-13 — DECISION MEMORY ENGINE REGRESSION COVERAGE

- REPOSITORY: `Report-Engainall/Nasr1`; source branch: `main`.
- BASE_MAIN_SHA: `5f23cd42e727c631604caacc7cfbca35dba5372d`.
- IMPLEMENTED_PATHS:
  - `src/lib/intelligence/decision-memory.test.ts` — new dedicated Vitest suite for source coverage, immutable snapshot ambiguity, evidence withholding, currency-safe metric comparison, review-suggestion gating and historical precedent bounds.
  - `.github/workflows/p1-admin-context-verification.yml` — added the exact test path to both push and pull-request filters so the full Vitest, strict TypeScript and production-build job is selected for this work.
  - Canonical matrix task: `REF-DECISION-MEMORY-BOOK-001`.
- SCOPE: P3 intelligence engine regression tests only. No changes to Path B issue #422 owned directories, shared admin routing, server contracts, migrations, RLS, Auth, hosted database, production data, Vercel or deployment.
- SOURCE CORRECTION: The immutable tenant-scoped read DTO already exists in `supabase/migrations/20261105270000_intelligence_decision_memory.sql`; `fetch_decision_outcomes` includes the latest snapshot, `decision-outcome-client.ts` strictly parses it, and `fetchDecisionOutcomeCollection()` performs bounded history coverage checks. The remaining bug was that `IntelligenceWorkspace` did not call the collection loader.
- EXACT_SHA: `68da65ecc348d2fcba2f6850fd0b13b525184708`. GitHub Actions P1 completed Vitest, strict TypeScript and Production Build with SUCCESS on this exact SHA: run `43364543729`. The separate UI/tenant E2E gate did not complete all jobs; tenant/order job was SKIPPED.
- ACCEPTANCE: P1 unit tests, strict TypeScript and build are SUCCESS on the exact parent SHA above. This proves regression coverage, not live PostgreSQL or tenant runtime acceptance. Authenticated order/tenant browser proof remains OPEN/SKIPPED.
- NEXT: collection UI integration is implemented in the new commit below; run P1 exact-SHA Vitest, TypeScript and Production Build before changing its status. Keep tenant order browser proof separate and do not infer it from the public read-only smoke.

---

# FINAL P1/P2 ACCEPTANCE UPDATE — 2026-11-13 — CURRENT MAIN SOURCE

- Current documentation HEAD before this update: 2f61d185c4bb4e2180836497953658abe8deee31 (documentation-only child of code SHA 6a7290eb219d906fec7596d125569c5036e0ba9f).
- Exact tested application source SHA: 6a7290eb219d906fec7596d125569c5036e0ba9f; latest main source code is unchanged from this SHA.
- P3 observability implementation remains at code SHA ad97e2a8136edc618c109a130d156edc9b5db598; the later Path A code commit does not modify the isolated P3 observability files.

## Exact-SHA acceptance

- P1 run #43360203647: SUCCESS on exact code SHA 6a7290eb219d906fec7596d125569c5036e0ba9f. Vitest: 85/85 test files and 608/608 tests; strict TypeScript: SUCCESS; production build: SUCCESS. The non-blocking Vite open-handle warning did not fail the job.
- P2 run #43360203606: SUCCESS on exact code SHA 6a7290eb219d906fec7596d125569c5036e0ba9f. Public read-only Storefront Playwright: SUCCESS. Dedicated local Supabase/PostgreSQL 17 + authenticated Chromium acceptance: SUCCESS.
- Local P2 evidence: repository migrations applied to isolated PostgreSQL 17; temporary users and two tenant fixtures created; RPC allow/deny guard tests passed; atomic price-grid write/rollback/audit/stale-writer race passed; cash-expense source posting/idempotency/void-post concurrency passed; purchase receipt source-linked draft/restrictions passed; exact build and local app startup passed; authenticated order persistence and cross-tenant denial passed; stock-count XLSX and purchase-order XLSX downloads passed; checkout lost-response replay passed; returns/receipt/credit memo passed; audited Onyx XLSX passed; finance/task print passed; customer-manager financial privacy/authorization/audit passed; device-session authorization and immediate revocation passed. Local cleanup and evidence artifact upload passed.
- Separate authenticated hosted customer/order/tenant E2E job: SKIPPED because external hosted test accounts/infrastructure were not configured. This does not invalidate the isolated local PostgreSQL/Chromium results, but no hosted-production tenant, cross-device, or deployed-session acceptance is claimed.

## P3 integration state and remaining blockers

- P3 SystemHealthPanel and SourceBoundaryStatusPanel are implemented and unit-tested in issue-owned observability paths; they are still isolated components and not mounted in shared Settings/Admin navigation. Path A owns that shared navigation mount and must perform direct browser UAT after integration.
- `get_ai_gateway_budget` proves only the budget aggregate is readable. Global health and provider connectivity remain UNKNOWN without provider probes and server-issued EvidenceRecord contracts.
- Per-attempt AI audit read remains BLOCKED without a tenant-derived, role-checked bounded RPC; prompt version persistence and permanent error storage remain BLOCKED without verified append-only server contracts; Developer tools remain BLOCKED without a trusted server-side repository read contract.
- Category price/stock tab has P1 source coverage and P2 general tenant/database acceptance, but category-detail-specific authenticated browser UAT has not been separately claimed.

## Release decision

- P1/P2 source and isolated local critical-path acceptance are PASS on the exact code SHA above.
- Product-wide coverage of the 41 reference screens, mounted P3 browser UAT, all missing server contracts, hosted external E2E, and production acceptance are not complete.
- Overall product release remains NO-GO. No production or hosted database change, Vercel deployment, secret use, paid provider, or external AI call was performed in this work.

---
# ACTIVE P3 CHECKPOINT — 2026-11-13 — REFERENCE MODEL OBSERVABILITY

- Repository: Report-Engainall/Nasr1; branch: main.
- Implemented code SHA tested by P1: ad97e2a8136edc618c109a130d156edc9b5db598.
- Ownership: Path B / Issue #422. Eight implementation files plus one test-only correction file remain within issue-owned observability paths.

## Delivered

1. Added an evidence-bounded probe around the existing admin-only `get_ai_gateway_budget` RPC using the current typed client. It distinguishes READABLE, DENIED, UNAVAILABLE and INVALID; a budget aggregate read never proves external provider connectivity or overall system health, so both stay UNKNOWN.
2. Added an isolated read-only `SystemHealthPanel`, with explicit unknown global status, one actual source probe, refresh, session revision invalidation and late-response suppression.
3. Added a source readiness register/panel for the remaining reference-model scopes. The persisted AI usage ledger has no tenant-safe per-attempt read RPC in current source; prompt governance has lifecycle logic but no verified persistence table/RPC; error reporting remains ephemeral/console-only; developer tools lack a trusted server-side repository read contract. Each is shown BLOCKED, not simulated.
4. Added pure and component tests. The first Vitest run identified one text assertion mismatch; commit `ad97e2a8136edc618c109a130d156edc9b5db598` corrected only the assertion to match the actual UI evidence wording.

## Exact-SHA validation

- Initial code commit: c86badc05d9dd972d4f0fa55c6b8a8ea67d62bef (P1 had 1 failing wording assertion; TypeScript and build succeeded).
- Corrected/tested code SHA: ad97e2a8136edc618c109a130d156edc9b5db598. P1 run #43359643353: SUCCESS — 84/84 test files, 598/598 tests, strict TypeScript and production build passed.
- P2 run #43359643254 on the same corrected SHA: public read-only Storefront Playwright smoke IN_PROGRESS at checkpoint. Exact-source build and local servers completed; public browser assertions were still running.
- The separate authenticated customer/order/tenant Playwright job was SKIPPED by the infrastructure gate. It is not isolation acceptance.
- The isolated P3 components are not yet mounted into shared Settings/Admin navigation; Path A owns that integration. Component tests are not browser-UAT for the unmounted panel.

## Boundaries

- No SQL, migration, RPC, RLS, Auth, shared navigation/settings, hosted database, secrets, Vercel actions, deployments, paid model or external AI call was changed or performed.
- No per-attempt AI ledger viewer, persistent Prompt library, permanent error log, or developer patch execution UI is claimed.
- Architecture registry existed already and was not duplicated.
- Release remains NO-GO pending remaining P2/product acceptance and backend contracts.

---
# ACTIVE SESSION CHECKPOINT — 2026-11-13 — CATEGORY PRICE/STOCK DETAIL VIEW

- Repository: Report-Engainall/Nasr1; branch: main.
- Implementation SHA: 49e1684d5b5d64de60ad34c09fe18afacbf88f26 (code-bearing commit).
- Scope: Path A / existing admin catalog UI; no Path B files under Issue #422 changed.

## Delivered

1. Added a read-only «الأسعار والمخزون» tab to the existing AdminCategoryTree detail panel.
2. Reused the current fetchAdminProductsPage data contract and fetch_staff_products RPC. It accepts an optional canonical category UUID, adds an equality filter to the existing category_id, and retains the current tenant scope, active warehouse, product validation and 40-row pagination.
3. Added a read-only projection that fails closed for negative/non-finite values, leaves absent inventory unavailable, and classifies stock only when available quantity and reorder threshold are known.
4. Price is displayed only for the existing admin/manager UI roles; inventory is displayed for roles already allowed to open the catalog. This UI gate is not a replacement for server authorization: the reused admin product RPC remains the existing data contract and no new backend permission is claimed.
5. Product row actions return to the existing product workspace; no second editor or mutation path was created. The minimal admin-category-products preview reader remains unchanged and non-financial.
6. P1 workflow path filters include the new projection module and tests.

## Exact-SHA verification

- P1 Actions #43356766216 (https://github.com/Report-Engainall/Nasr1/actions/runs/43356766216), exact SHA 49e1684d5b5d64de60ad34c09fe18afacbf88f26: SUCCESS — Vitest, strict TypeScript and production build.
- P2 Actions #43356766280 (https://github.com/Report-Engainall/Nasr1/actions/runs/43356766280), exact SHA 49e1684d5b5d64de60ad34c09fe18afacbf88f26: IN_PROGRESS at last observation. Isolated placeholder build and local servers completed; read-only Playwright public UI assertions were still running.
- Separate authenticated customer/order/tenant job: SKIPPED because the external infrastructure gate was not ready. This is not accepted as tenant-isolation proof. The dependent local tenant path had not reached a terminal result at checkpoint time.
- No browser acceptance, live database access-control pass, or production proof is claimed for this feature yet.

## Changed files

- src/components/AdminCategoryTree.tsx
- src/lib/api.ts
- src/lib/product-admin-pagination.ts
- src/lib/product-admin-pagination.test.ts
- src/lib/admin-category-catalog.ts
- src/lib/admin-category-catalog.test.ts
- src/test/admin-category-ui-command-wiring.test.ts
- src/aghbari.css
- .github/workflows/p1-admin-context-verification.yml

## Boundaries

- No migrations, DDL, RPC definitions, RLS policies, hosted Supabase writes, credentials, Vercel actions, deployments or live integration settings were changed.
- Missing inventory remains unavailable, not zero. The panel lists products directly assigned to the selected category; it does not claim to aggregate descendants or show a population-wide count.
- Product release remains NO-GO until all applicable P2 and release gates have terminal, exact-SHA evidence.

---
# ACTIVE SESSION CHECKPOINT — 2026-11-13 — CUSTOMER, SUPPLIER AND SESSION ISOLATION

- Repository: `Report-Engainall/Nasr1`; branch: `main`.
- Code SHA tested: `f90f03e65a77733fbfa4c438757d2a072f856635`.
- Current main at documentation update: `3189298c395a9b0829947ba0709abce04b5ab56c`. The latest commit after the code SHA is documentation-only; the code tested on `f90f03e...` is unchanged.

## Product changes now on main

1. Predictive storefront search merged in PR #427 at `db7a3f1cd69943731824d5654d66907842a844bc`, using the existing paginated catalogue RPC, Arabic RTL suggestions, keyboard interaction and stale-result suppression.
2. Customer account hub exposes existing invoices, quotes, wishlist, product comparison and service-case routes under the existing customer-only role branch. Added role regression test; the route-list syntax regression found in P2 was fixed.
3. Supplier finance hub mounted lazily in the existing supplier directory, reusing payment, invoice capture, variance review and supplier-account activity components. Ledger accounts come from the current tenant-scoped `fetch_general_ledger` RPC; no new payment or posting endpoint.
4. Supplier invoice tables show purchase-order requested quantity by immutable `purchaseOrderItemId`, using the already loaded purchase-order list. No name-based approximation or fake zero; missing source renders `غير متاح`. Accountant does not get an additional purchase-order read.
5. Supplier invoice workspace requests for invoice rows, due dates, evidence and signed evidence URLs are protected against late responses across user/profile/session changes; previous session projections are cleared before the next identity's data is loaded.
6. PurchaseOrdersPage is keyed by authenticated identity/profile/session revision and its async loader invalidates stale responses. This prevents a same-role manager switch from briefly retaining or passing the prior institution's supplier/order data into invoice quantity matching.
7. Arabic-Indic and Persian digits are normalized for product detail and Quick Order Matrix. Existing minimum quantity, package multiple and availability limits remain authoritative; malformed input is rejected. PR #430 merged as `f90f03e...`.

## Exact validation evidence

- P1 exact code SHA `f90f03e...`: run #43355464142 **SUCCESS** — Vitest, strict TypeScript and production bundle.
- P1 documentation head `3189298...` (code unchanged): run #43355622878 **SUCCESS**.
- P2 exact code SHA `f90f03e...`: run #43355464084. Public storefront read-only Playwright smoke **SUCCESS**. The dedicated local Supabase/PostgreSQL 17 acceptance job #131657416408 is **IN_PROGRESS** at step 16, starting isolated local services; no failure recorded. Authenticated external customer-order/tenant job is **SKIPPED** and is not accepted.
- Historical full P2 run #43353568302 completed **SUCCESS** on source SHA `8efe6c1c4a2ed66f305d1818e9adeb955fc25d9b`, with all 44 local-job steps successful (including order persistence/cross-tenant denial, finance print, customer-manager privacy/audit and device-session revocation). This is valid evidence only for that historical source SHA and is not transferred to `f90f03e...`.
- Product release remains **NO-GO** until P2 on the current code SHA reaches terminal SUCCESS and remaining release gates are accepted.

## Ownership, source archive and safety

- Path A in this session: storefront, customer profile, supplier finance, purchase-order context and session isolation.
- Path B remains isolated under Issue #422: `src/lib/reference-model/{observability,prompt-persistence}/**` and `src/components/reference-model/{observability,ai-governance,developer-tools}/**`. The old worker branches were reviewed and not merged because they are stale/behind and change shared files outside the assigned boundary. No newer isolated Path B delivery is evidenced in the issue thread yet.
- The requested Library folder `/Nasr1-Reference-Model-2026-11-12` and `all.rar` were not present in the full Library listing/search. Do not claim the archive was restored. The reconciliation report remains in the repository; the 84 reference images were not reopened.
- No Vercel build/deploy, paid usage, hosted Supabase database, production secret, production migration or live integration was used.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-13 — PREDICTIVE SEARCH, CUSTOMER ACCOUNT HUB, SUPPLIER FINANCE

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Code integration base SHA: `ce01e35912c39a954e30c3917a76aed867cd09c8`.
> This checkpoint supplements and does not replace earlier checkpoints below. Any new Actions result must be tied to its own exact SHA; pending, cancelled, skipped, or failed are not PASS.

## Newly implemented on main

1. **Predictive storefront catalog search** — PR #427 was squash-merged as `db7a3f1cd69943731824d5654d66907842a844bc`. It uses the existing paginated catalog RPC, groups suggestions for phrases/categories/products, supports keyboard navigation, suppresses stale results on query/filter/session changes, and does not expose prices, costs, stock-on-hand, or private customer data. Exact-head P1 run #43352450718 succeeded; P2 run #43352450808 was cancelled and is not acceptance.
2. **Customer account hub navigation** — `src/routes/profile.tsx` now links customers to existing invoices, quotes, wishlist, comparison and service-case screens, within the existing customer-only link set. Existing staff and restricted-role link sets remain unchanged. `src/routes/profile.navigation.test.tsx` tests customer visibility and staff/unclassified denial. Implementation/fix commits: `54f6023ac9f137f6ffd4c10210b779bd80624e1b`, `971f2931be1addd3aa6d43beac67954bee75fa39`; role-test commit: `dedbec0730539fbbc82839635465a45f87c036ec`. The first P2 run exposed a missing comma in the route list; this was fixed at `971f293...`. P1 run #43352876967 passed on exact SHA `860d6e47705f79676c7e1ed2697075a9644048f4`.
3. **Supplier financial workspace hub** — implemented in `d8024dc73228dc98be3aba57430a6703321e8a72` then CI path filters were extended. It mounts existing payment, invoice capture, price-variance review and supplier-account activity workspaces lazily from the existing supplier directory. Finance data is requested only for `admin`, `manager`, and `accountant`; the chart of accounts is validated from the existing tenant-scoped `fetch_general_ledger` RPC; no new ledger or payment endpoint exists. Ordered quantity is matched by immutable purchase-order item ID, using the list already loaded by PurchaseOrdersPage. Only admin/manager may use a fallback PO read; if the source is missing or invalid, UI says `غير متاح`, never zero. Late ledger responses are invalidated on user/session changes. Tests cover the ledger projection, tab wiring, non-finance denial, session changes and exact PO-item ID matching.
4. **CI trigger coverage** — P1 filters now include customer profile navigation and supplier hub/unit tests; P2 filters include supplier finance source files. P1 and P2 workflow files cross-trigger each other so workflow-filter changes are verified on a common head.

## Changed files in the supplier finance batch

- `src/components/SupplierFinancialWorkspaceHub.tsx`
- `src/components/SupplierFinancialWorkspaceHub.test.tsx`
- `src/lib/supplier-invoice-order-quantities.ts`
- `src/lib/supplier-invoice-order-quantities.test.ts`
- `src/components/AdminPages.tsx`
- `src/components/PurchaseOrdersPage.tsx`
- `src/components/SupplierInvoiceWorkspace.tsx`
- `docs/execution/P1_SUPPLIER_FINANCE_HUB_2026-11-13.md`

## Exact verification status at checkpoint creation

- Main code SHA: `d8024dc73228dc98be3aba57430a6703321e8a72`. P1/P2 were cancelled by subsequent workflow-only commits; do not count them as accepted on this code SHA.
- Common CI-head SHA before this checkpoint edit: `ce01e35912c39a954e30c3917a76aed867cd09c8`; P1 run #43353480636 was IN_PROGRESS and P2 run #43353480696 was PENDING at the last observation.
- No exact-head PASS is recorded here for the supplier hub. Await P1 and P2 results on the final CI head and append them only after completion.
- The older P2 local run on `dedbec...` failed because the customer links array had a missing comma. That exact syntax issue was corrected and must not be confused with the current supplier feature.
- Database/tenant/authenticated order workflows remain separate acceptance gates. A successful public UI smoke alone does not establish finance posting, supplier payments, order persistence, or tenant isolation.

## Safety and ownership boundary

- No SQL, migrations, RPC definitions, RLS, tenant policy, hosted Supabase data, credentials, or production settings were changed.
- No Vercel build, deployment, or paid-service usage.
- Path A owns storefront/customer/supplier/product surfaces. Path B remains assigned under Issue #422 to `src/lib/reference-model/{prompt-persistence,observability}/**` and `src/components/reference-model/{ai-governance,observability,developer-tools}/**`. Path B must refresh from the latest main SHA before writing; no ownership overlap is authorized.
- No reference screenshots were reopened or re-indexed.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-13 — CUSTOMER PHONE REGISTRATION LOCALIZED NUMERALS

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Merged implementation commit: `9cfafa028872ce7abe4a476aca3cca118b0e4f66`; PR [#424](https://github.com/Report-Engainall/Nasr1/pull/424) is MERGED.
> Exact source/test SHA before squash merge: `510f58a840c71c4749b59fb3596ce1848e6860d9`.
> Parent `7aee911cda767b66f63ecdde24b8581817fd5396` preserves the concurrent product-media tenant-safe repair; this checkpoint does not replace or revert it.

## Implemented on main

- `src/lib/auth-phone.ts`: added `normalizeAuthDigits` for Arabic-Indic (`٠١٢٣٤٥٦٧٨٩`) and Eastern Arabic-Indic/Persian (`۰۱۲۳۴۵۶۷۸۹`) digits. Applied it before phone/E.164 validation, phone sign-in/signup normalization, and SMS OTP validation.
- `src/components/Login.tsx`: the SMS verification input converts localized digits as the customer types, before numeric filtering and length validation.
- `src/lib/auth-phone.test.ts`: coverage for local/international Yemen numbers, both localized digit sets, Auth signup payload normalization and localized OTP verification.
- `src/components/Login.phone-signup.interaction.test.tsx`: jsdom interactive registration test proving Arabic phone input reaches Auth as `+967...` and localized SMS OTP is submitted as ASCII digits.
- `docs/execution/P1_PHONE_REGISTRATION_LOCALIZED_DIGITS_2026-11-13.md`: implementation and acceptance evidence.

Existing account provisioning, phone-confirmation checks, customer-only role, pending approval, and order-creation gate were left unchanged. No SQL, migration, RPC, RLS, provider configuration, production data, or credentials were changed.

## Exact verification

- P1 Actions [run #43342717323](https://github.com/Report-Engainall/Nasr1/actions/runs/43342717323), source SHA `510f58a...`: **SUCCESS** — 73/73 Vitest files, 552/552 tests, strict TypeScript, and production build.
- P2 Actions [run #43342717284](https://github.com/Report-Engainall/Nasr1/actions/runs/43342717284): public read-only Storefront Playwright smoke **SUCCESS**.
- The same P2 run's isolated PostgreSQL 17/Supabase setup, repository migrations, synthetic tenant fixtures, endpoint guard allow/deny, price-grid atomicity/rollback/audit/stale-writer checks, cash-expense idempotency/concurrency, and purchase-receipt accounting checks all **SUCCESS**.
- The later local browser order/tenant scenarios **FAILED** before any database request: the page displayed `SUPABASE_URL must target the canonical Nasr1 Supabase project ... No database request was sent` because the local loopback URL was rejected by the canonical-project guard. The inspected workflow opts in with `VITE_LOCAL_SUPABASE_E2E=1` during build but does not pass that opt-in in the subsequent preview process. This is a P2-owned CI runtime handoff to confirm/fix; do not weaken the canonical production guard or RLS.
- Downstream XLSX, checkout replay, return, Onyx export, print, customer-manager and device-session browser steps were **SKIPPED** after the critical browser failure. External authenticated order/tenant E2E was also **SKIPPED**. None are PASS.
- Hosted SMS provider delivery and hosted Auth settings were not tested by this source-only change.

## Boundaries / next action

- No Vercel or deployment was run; no hosted Supabase data or migration was touched.
- The registration fix is merged and P1-verified. The product remains **NO-GO** for full release until the loopback P2 preview opt-in is corrected by its owner and the skipped browser suites obtain exact-SHA acceptance.
- Preserve Issue #422 Path B ownership; do not overlap its observability, prompt-persistence, AI-governance or developer-tools paths.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-13 — PRODUCT_MEDIA RLS / STOREFRONT TENANT-SAFE REPAIR

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Implementation commit: `25148524306ed273a98c922de2aa63c3a2944e45`; parent: `efb7d028b0731ca6d9bc7bf79115605c883767dd`.
> P2 exact-SHA run [#43344283616](https://github.com/Report-Engainall/Nasr1/actions/runs/43344283616): **CANCELLED** before terminal browser acceptance.
> P1 exact-SHA run [#43344283676](https://github.com/Report-Engainall/Nasr1/actions/runs/43344283676): **CANCELLED** before terminal acceptance. Neither run supplies PASS evidence for this product-media repair.

## Root cause proven from the failing browser trace

- Prior P2 run [#43341573067](https://github.com/Report-Engainall/Nasr1/actions/runs/43341573067), source SHA `efb7d028b0731ca6d9bc7bf79115605c883767dd`, passed local PostgreSQL 17 migrations/fixtures, endpoint allow/deny checks, atomic price-grid write/rollback/audit/stale-writer race, cash-expense source posting/idempotency/void-post concurrency, and purchase-receipt accounting source-link/restriction checks.
- It failed in the authenticated customer browser path before checkout. The trace shows the customer's `GET /rest/v1/product_media` returned HTTP 403 with PostgreSQL `42501 permission denied for function public_storefront_organization_id`.
- The stale policy `product_media_tenant_read` created by `20261106160000_product_media_gallery_lifecycle.sql` called `public.public_storefront_organization_id()` directly. Later `20261108000200_rpc_surface_lockdown.sql` intentionally revoked EXECUTE on internal storefront tenant and warehouse resolver functions from `anon` and `authenticated`. The intended privacy lockdown was correct; the dependent RLS policy was not updated and therefore broke an authenticated storefront read.
- The cart screen then could not finish loading the product catalogue and remained in its restoration state. This was not a Playwright timeout, fake/missing Auth session, or reason to relax tenant RLS.

## Additive repair on main

- Added `supabase/migrations/20261113090000_product_media_safe_read_policy.sql`.
- Added `public.can_read_product_media(uuid)`, a narrowly scoped `SECURITY DEFINER` boolean helper with an empty `search_path`. It evaluates either (a) an active product in the enabled and active public storefront, or (b) a staff product within the current authenticated tenant. It returns only allow/deny and never returns organization or warehouse IDs.
- Replaced only the stale `product_media_tenant_read` policy to call the boolean helper. The internal `public_storefront_organization_id()` and `public_storefront_warehouse_id()` functions remain revoked from `PUBLIC`, `anon`, and `authenticated`.
- Migration-time assertions verify the helper is SECURITY DEFINER with empty search_path, browser-role EXECUTE is limited to the boolean helper, both internal context functions remain inaccessible to browser roles, the policy uses the new helper, `product_media` RLS stays enabled, and the authenticated restrictive tenant relation policy remains installed.
- Updated `e2e/critical-path.spec.ts` to treat HTTP errors from `/rest/v1/product_media` as critical browser API failures. The authenticated catalog → cart → order flow remains the functional acceptance path; it has not yet passed on the new SHA.

## Coordination and boundaries

- Path B scope remains isolated under Issue #422; Path A sent the proven root cause and the exact migration/E2E ownership boundary to the second programmer. No Path B files were changed by this repair.
- No historic migration was rewritten. No application role gained access to tenant/warehouse identifier resolvers. No service-role key, client bypass, mock result, hosted database, or production data was used.
- No Vercel build/deploy/preview or paid service was used. Migrations were added to the repository only; no hosted migration was applied.
- Release remains **NO-GO** pending exact-SHA P1/P2 completion and the still-unrun downstream order, tenant, stock, export, return, print, customer-manager and device-session browser gates. SKIPPED/QUEUED/IN_PROGRESS are not acceptance.

## Exact next actions

1. Read P2 run #43344283616; require local migration assertion success and the formerly failing `product_media` authenticated read, then follow the real order creation/readback and cross-tenant denial steps.
2. Read P1 run #43344283676; require Vitest, strict TypeScript and production build success on the same code SHA.
3. After the initial gate passes, address each downstream P2 suite independently. Do not mark skipped tests as passed or the release ready.
4. Refresh main HEAD before integrating any Path B delivery. Keep Path A and Path B file ownership separate.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-13 — STOREFRONT PRODUCT CARD ACCESSIBILITY

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Product implementation commit: `bc39fad922bae6802f5c0831d6189e89ec21e9d0` (parent HEAD `55da486475112466e0f456a953ba998daa11acfe`).
> Scope: Path A customer storefront; no Path B-owned directories or issue #422 files were modified.

## Implemented on main

- `src/components/Storefront.tsx`: product image changed from a click-only `div` to a named native button; favorite/compare controls are sibling buttons, with per-product accessible labels and `aria-pressed`; cart action has a product-specific accessible name; product image uses lazy loading and asynchronous decoding.
- `src/aghbari.css`: responsive 4:3 media frame, focus-visible outline, quick actions revealed by hover and `:focus-within`, and persistent action visibility on coarse/touch pointers.
- `src/components/Storefront.product-grid.test.tsx`: added regression tests for focusability, non-nested interactive controls, pressed-state labels, and product-action callback wiring.
- `.github/workflows/p1-admin-context-verification.yml`: P1 push/pull request paths explicitly include the current storefront component and its regression test.
- Created the six required reference-integration documents in `docs/reference-integration/`.

## Exact CI evidence at checkpoint time

- P1 workflow run [#43333792228](https://github.com/Report-Engainall/Nasr1/actions/runs/43333792228), source SHA `bc39fad922bae6802f5c0831d6189e89ec21e9d0`: dependency installation SUCCESS; full Vitest regression suite SUCCESS; strict TypeScript check SUCCESS; production application build SUCCESS. The following docs-only checkpoint does not change application source.
- P2 workflow run [#43333792309](https://github.com/Report-Engainall/Nasr1/actions/runs/43333792309), same application SHA: local build SUCCESS and public read-only Storefront Playwright assertions SUCCESS. Isolated local PostgreSQL 17/Supabase acceptance FAILED at `Test atomic price grid writes, rollback, audit and stale-writer race` before downstream finance/order browser checks. The manager JWT subject was correct, but `current_profile_id()` and `current_organization_id()` returned NULL and the authenticated session saw zero matching `profiles` rows (`own_profile_read` + restrictive `tenant_org_scope_profiles`; `profiles` owner `postgres`, `FORCE RLS=false`). The fixture/service lookup found the manager row. Root cause is not yet proven; keep RLS and role gates unchanged. External authenticated order/tenant E2E remains SKIPPED, not PASS.
- No Vercel, paid build, hosted database write, migration or seed-data operation was used.

## Reference provenance and licensing

- Vercel Shop, MIT: commit `c92f3df11e2fd3c5cf7b870518aa43e5534725eb`, `components/product-card/product-card.tsx`, file blob `3cf8ff5975eafc243891911f42b388c6ce38d3ae`.
- BigCommerce Catalyst, MIT: commit `4cce7bc3d05be54a449140644eb2119dd8d8c821`, `core/vibes/soul/primitives/product-card/index.tsx`, file blob `0f98b768f379c94e364a945c416af595fb667f4f`.
- Radix UI Primitives, MIT: commit `eb3a2b7091293e27df8f9ba906632d8daa3d81a3`.
- Design patterns were independently implemented. No upstream code or assets were copied; no dependency was added.

## Preserved boundaries

Existing catalog RPC, public price privacy, server cart synchronization, tenant/session guards, wishlist/compare state, checkout behavior, RLS and database schema remain unchanged. This commit closes a specific customer product-card accessibility/usability gap; it does not mark the full storefront, merchant platform or intelligence roadmap complete.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-13 — P3 PATH B ROUTER ARCHITECTURE REGISTRY

> Repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
> Exact application-code SHA: `b96a9507eea778b58b3f00ea842a88b7bef0aebd`.
> P1 exact-SHA verification [#43333088811](https://github.com/Report-Engainall/Nasr1/actions/runs/43333088811): **SUCCESS** — 69/69 Vitest files, 530/530 tests, strict TypeScript PASS, production application build PASS. This evidence applies only to the exact SHA above.
> P2 [#43333088841](https://github.com/Report-Engainall/Nasr1/actions/runs/43333088841) was IN_PROGRESS at checkpoint: authenticated infrastructure gate SUCCESS (setup only); public storefront read-only Playwright smoke running; authenticated order/tenant-isolation job SKIPPED. Do not treat SKIPPED or an in-progress browser job as PASS.
> P3 Path B implementation adds a read-only route architecture registry from the actual TanStack Router file tree and existing `ADMIN_NAV_GROUPS`, plus an RTL panel and regression tests. Files: `src/lib/reference-model/observability/architecture-registry.ts`, `src/components/reference-model/observability/ArchitectureRegistryPanel.tsx`, and `src/components/reference-model/observability/ArchitectureRegistryPanel.test.tsx`.
> Code sequence: source base `72e1589e143277d8df7184a1dc205fc067700732`; initial implementation `6ab6dbef6c0cf1aa8402308bc9ba4e4bb10f64ad`; regression fixes `750da72799643acb161c883b2163f157027fe05a`, `ac798a775ed43f026d59c09a2202d91a7a0152de`, and final tested code `b96a9507eea778b58b3f00ea842a88b7bef0aebd`.
> The registry preserves distinct route nodes even when generated route IDs repeat; duplicate object references are skipped and ambiguous IDs produce warnings. It uses the existing admin-navigation group source rather than a second hand-built map. The panel is read-only and explicitly disclaims inference of deployment, authorization, server health or RLS state.
> Integration boundary: the panel is **not yet mounted** in the live admin workspace. P1 owns mounting it inside an existing manager/admin-only view, with no duplicate route/navigation entry, plus responsive/keyboard/browser acceptance. Do not expose internal admin route metadata to customer users.
> No migrations, SQL, RPCs, RLS, authentication, financial, inventory or production data were changed. No Vercel build/deploy or paid service was used. No reference-project code was copied in this batch; no third-party license obligations were introduced.
> Persistent error-log storage and verified system-health probes remain unavailable in the inspected source boundary; no fake errors, health probes or HEALTHY status were created. Prompt persistence remains blocked on an authorized persistence contract.
> Global release remains **NO-GO**; the P2 price-grid/profile visibility, finance/order/tenant authorization and other exact-SHA acceptance blockers below remain open.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-12 — P2 PROFILE VISIBILITY DIAGNOSTIC V2

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Last tested source/test-harness SHA: `db9c4ab60540ba5552d4e634ef831880a2fc3438`.
> Application P1 proof remains on exact application SHA `d6f9421aba00468960bcf2bf0cb9b4f736d0cfd6`: run #43139543761 SUCCESS — 68/68 test files, 524/524 tests, strict TypeScript PASS and production build PASS.
> Latest P2 run [#43143290616](https://github.com/Report-Engainall/Nasr1/actions/runs/43143290616) tests source SHA `db9c4ab...`: infrastructure gate SUCCESS; public read-only UI smoke SUCCESS; local PostgreSQL/Supabase order+tenant job #130936170210 is now IN_PROGRESS at `Start isolated local Supabase services`. External authenticated E2E write path is SKIPPED (no authorized remote non-production credentials); do not treat SKIPPED as PASS.
> Previous local run established that local migrations, canonical tenant/store resolver, user setup, and P2 fixtures can pass, but first real price-grid call was rejected because authenticated manager context resolved no profile/org. JWT subject and `auth.uid()` were correct; `current_profile_id()` and `current_organization_id()` were NULL. Do not weaken the price RPC's admin/manager guard.
> New diagnostic added in `scripts/test-price-grid-atomicity.mjs` by `db9c4ab...` now captures visible profile ID/count/org, function owner and SECURITY DEFINER property, profiles table owner and FORCE RLS flag, and current profile policies, in addition to auth uid, profile/org helper output, database role, JWT subject and same-tenant role existence. No passwords, keys, emails or financial values are logged.
> Current fixture/test stack remains disposable loopback Supabase/PostgreSQL only: canonical org, `P2-LOCAL-E2E` warehouse/product/prices/supplier, and existing storefront publication singleton rebound locally. No hosted Supabase, migrations in production, or production records changed.
> Prior source fixes remain: import-history shortcut `21284b94...`; palette bridge `ad044cf...`; customer-directory financial-field map fix `d6f9421...`; local test fixture alignment `2e5c7e10...`, quantity-tier unique key `bf7f01f...`, diagnostics `d90f4a3...`, storefront publication local bind `fc796399...`, manager identity diagnostic `cb2c77a...`.
> Path B remains coordinated through Issue #422, limited to observability, prompt persistence, AI governance and developer tools. Old category-tree branch is stale and has no unique commits; no new B delivery is verified.
> No Vercel build/deploy/preview, paid services, hosted database mutation, or production migration execution.
> Release remains NO-GO until price-grid transaction/audit/rollback/concurrency, cash/receipt accounting, order persistence, tenant isolation and all remaining permission/browser evidence pass on exact source SHAs.

---
# ACTIVE EXECUTION CHECKPOINT — 2026-11-12 — P2 FIXTURE RECONCILIATION

> Repository: Report-Engainall/Nasr1; canonical branch: main.
> Application UI commit: 21284b94fbc36001588a323f63a87feb97a93832. P1 run #43137987360 SUCCESS: 67/67 files, 516/516 tests, strict TypeScript PASS, production build PASS.
> P2 run #43137987489 FAILED only at local fixture provisioning: after migrations successfully sanitized the demo seed, scripts/seed-p2-local-playwright.mjs still expected the deleted canonical product. The product was absent because migration 20261108000100_remove_initial_demo_seed.sql correctly removes synthetic demo catalogue/warehouse/supplier rows. The fixture step refused to fabricate data; all dependent authenticated, finance, stock and order tests were SKIPPED. No hosted database was contacted.
> Test-harness fix commit: 2e5c7e10d8c3011cb664c1bd60ee9164093daa63. It changes only scripts/seed-p2-local-playwright.mjs, creating explicit deterministic P2-LOCAL-E2E product + tier prices + warehouse + receipt supplier only after loopback URL/port validation. It does not change migrations, application catalogue data, hosted Supabase, or production.
> New exact-head P2 run #43138894163 is IN_PROGRESS (conclusion none); public UI smoke job 130920787657 was in progress at checkpoint. Authenticated local fixture/order test completion has not yet been proved.
> Path B remains owned by programmer #2 via Issue #422 and the isolated folders in the fourth handoff; old worker branch has 0 unique commits and is 66 commits behind main. No stale branch merge.
> No Vercel build/deploy/preview, paid service, production database change, or migration execution was performed.
> Release remains NO-GO pending exact-SHA P2/tenant/finance proofs and remaining product gaps.

---
# ACTIVE EXECUTION CHECKPOINT — 2026-11-12 — PATH A IMPORT HISTORY ENTRY POINT

> Repository: Report-Engainall/Nasr1; canonical branch: main.
> Application-code SHA: 21284b94fbc36001588a323f63a87feb97a93832 (parent fa175b6b2b15476b46f73dfc5ce2ebffeab48c89).
> Path A adds a role-gated shortcut from Data Center to the existing import batch history in UnifiedImportEngine; it adds a stable focus/scroll target to the existing batch section and a regression assertion in the existing Data Center wiring suite. It does not add a table, RPC, query, migration, mock, or duplicate history screen.
> Exact-SHA verification for this application commit: P1 run #43137987360 is SUCCESS (67/67 test files, 516/516 tests, strict TypeScript PASS, production build PASS; job 130917835835). P2 run #43137987489 remains IN_PROGRESS on the same source SHA; the public read-only UI smoke is running, while authenticated order/tenant-isolation job 130918033422 is SKIPPED. No authenticated or full browser acceptance is claimed.
> The immediately preceding application SHA 7325ad53e39dbe9d8487db662101db07ad753e27 had P1 SUCCESS (67/67 files, 515/515 tests, strict TypeScript and production build PASS); this is historical evidence for that exact SHA only.
> Path B remains assigned to programmer #2 under Issue #422 and the isolated folders in the fourth handoff; no Path B implementation is attributed to this commit. The 84 reference images were not reopened; the source comparison report remains the authoritative inventory.
> No Vercel build/deploy/preview, paid service, production database change, or migration execution was performed.
> Release remains NO-GO until the new exact-SHA checks, authenticated browser/tenant evidence, and financial ledger-source blockers are resolved.

---
# CURRENT EXECUTION CHECKPOINT — 2026-11-12 — CANONICAL MIGRATION SOURCE RECONCILED

> Repository: `Report-Engainall/Nasr1`; source of truth: `main`.
> Latest implementation commit with exact P1 pass: `7325ad53e39dbe9d8487db662101db07ad753e27` (the next commit updates this pointer and document only).
> Active Supabase project: `aghbari-commerce-nasr1` (`tfdwtuwkdddnzgyhcoyy`), PostgreSQL 17.11, ACTIVE_HEALTHY.
> Live ledger and `main` migration paths now match: 285 applied versions / 285 SQL files, 0 missing version IDs. 89 restored original archive blobs are byte-identical by Git SHA; three previously mis-timestamped Onyx import file paths have been corrected with SQL bytes unchanged. No SQL migration was re-applied and no production DDL or data was changed.
> P1 Actions #43137529581 on exact implementation SHA `7325ad53...`: SUCCESS — Vitest 67/67 files and 515/515 tests; executive-liquidity migration contract 6/6; import history pagination 7/7; strict TypeScript PASS; production build PASS.
> P2 Actions #43137529638 on the same SHA: was IN_PROGRESS at checkpoint. Authenticated E2E gate passed setup only; public UI smoke had not completed and tenant/order persistence run was skipped at the last check. Await actual P2 job conclusions before claiming browser acceptance.
> Import history pagination is in `src/lib/api.ts` + `src/components/UnifiedImportEngine.tsx` with helper/tests in `src/lib/import-job-pagination.ts`; commit `22a6816f8497b7621450f819b78721c821a6949b`.
> Worker #2: Issue #422 remains the coordination owner for reference-model observability / prompt persistence / AI governance / developer-tools Path B only. Category tree and Onyx entry points already on `main`; no duplicate rebuild.
> No Vercel usage. No reference image was reopened. No production migration execution.
> This is a source + P1 code verification checkpoint, not final GO. Remaining proof: finish P2 public browser smoke and tenant/order persistence, then validate actual operational data paths with non-empty controlled business data.

---

# CURRENT EXECUTION CHECKPOINT — 2026-11-12 — REFERENCE MODEL IMPLEMENTATION FOLLOW-UP

> Repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
> Current application-code SHA under exact-head verification: `02733c0f6f7ee45ef225cd61213bfe0eab564efd`.
> P1 GitHub Actions #43135765810 on that exact SHA: FAILURE due one missing finance-migration contract file in `src/test/executive-liquidity-command-center-migration.test.ts`; 66/67 test files passed; P1 strict TypeScript PASS; production build PASS.
> P2 GitHub Actions #43135765863 on that exact SHA: read-only public Storefront Playwright smoke PASS; Authenticated E2E infrastructure gate PASS (setup only); legacy customer-order/tenant-isolation job SKIPPED; new isolated local Supabase/PostgreSQL 17 acceptance job #130911451248 IN_PROGRESS after local services started. Do not treat the run as complete.
> Reference-model changes on main: Onyx snapshot/reconciliation entry points unified in Data Center; device-session revocation ambiguity now clears stale session rows and in-flight paging; notification action has a native accessible name; admin route test fixtures reflect lazy workspace and session revision; bulk product image uploader uses a synchronous ref lock with a double-click regression test.
> Vercel automatic Git deployments disabled via `vercel.json` at commit `a1c5b4bc72880e813aaacd7df28c74f8d3967e18`. No Vercel deployment or credit use, no live Supabase schema/data changes, no production action in this continuation.
> Finance blocker: current main lacks `20261106233100_executive_liquidity_command_center.sql`, `20261106310000_supplier_invoice_due_date_cashflow_outflows.sql`, `20261106320000_finance_cash_opening_and_bank_reconciliation.sql`, and `20261107000100_executive_liquidity_customer_aging_decision_snapshots.sql`. PR #411 is closed and `merged=false`; do not restore its SQL without validating all prerequisite tables, RLS, RPCs, ledger sources and idempotency against current main. The app must continue to show UNAVAILABLE rather than inferred cash, supplier due dates or balances.
> Archive conflict: earlier text in this state file says the Library contains `/Nasr1-Reference-Model-2026-11-12/all.rar`, but current Files listing/search cannot resolve the folder and found no matching archive in 228 listed items. Treat retrieval as UNVERIFIED/BLOCKED until the exact Library object is accessible. Reported archive SHA-256 remains `76636460bd369a14ab821c3aa5f676b67b02fe29d0780c61e088d5f3ef8d464a`; do not re-audit the 84 screenshots.
> Coordination: Path A implementation/checkpoint is in `docs/reference-model-reconciliation/04-REFERENCE-MODEL-IMPLEMENTATION-AND-HANDOFF_2026-11-12.md`. Path B remains restricted to the isolated AI governance/observability scope recorded there; no new Path B commit was found on this HEAD. No direct Chrome-session operation is claimed.
> Release remains NO-GO. The exact-SHA evidence and blockers are recorded in the fourth handoff and the existing acceptance matrix. The historical checkpoints below are retained without rewriting their old SHAs or results.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-12 — MAIN CODE + LIVE SUPABASE RECONCILIATION

> Repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
> Main code-verification SHA: `89bd6d5285db7c20f9e43a835d7f3d4abd865f97`; all later commits in this checkpoint sequence update documentation only.
> Exact code-verification SHA: `89bd6d5285db7c20f9e43a835d7f3d4abd865f97`.
> P1 GitHub Actions run [#43122676877](https://github.com/Report-Engainall/Nasr1/actions/runs/43122676877): SUCCESS on that exact code SHA — 27/27 test files, 169/169 tests, P1 strict TypeScript PASS, production bundle build PASS. Documentation-only follow-up commits after this tested code SHA do not change the tested application source.
> PostgreSQL 17 acceptance:
> - Onyx source-kind/idempotency acceptance [#43118122150](https://github.com/Report-Engainall/Nasr1/actions/runs/43118122150): SUCCESS.
> - Import-quality whitespace/date acceptance [#43121339520](https://github.com/Report-Engainall/Nasr1/actions/runs/43121339520): SUCCESS.
> - Inventory shipment/replenishment reconciliation acceptance [#43121422281](https://github.com/Report-Engainall/Nasr1/actions/runs/43121422281): SUCCESS.
> The three schema/RPC/ACL safety migrations were applied to the connected Supabase project and recorded as `20261111230620`, `20261111233753`, and `20261111233835`. This is a live schema/RPC change, not a business-data import.
> Live database evidence after the migrations: 1 organization, 2 profiles, 0 customers, 0 products, 0 inventory balances, 0 inventory movements, 0 sales orders, 0 import jobs, and 26 audit rows. No demo rows or test transactions were inserted. RPC execution is denied to `anon` and allowed to `authenticated` for the guarded Onyx apply, DQS, and inventory-intelligence functions; role and tenant validation remain inside the functions.
> Application work now represented on main: Onyx source-kind-bound apply and bounded preview; Arabic help search; 27-column Onyx export alignment; file-kind detection before staging; whitespace-only date rejection in the client and server DQS; shipment-time sales movement reconciliation and PO UOM withholding; staff manual-order dialog using the existing server-priced, credit-guarded, audited, idempotent RPC. Manual-order acceptance is UI-tested with mocked RPC and the live RPC contract was inspected; populated-data transaction acceptance remains pending because no approved customers/products currently exist.
> PR #416 (Onyx/help) and PR #417 (manual order) are CLOSED without merging; their selected changes are on main. Their branch refs were not deleted. PR #412 remains OPEN and blocked by its P2 finance/purchase-order print selector failure. PR #413 remains DRAFT and stale. The newer `feat/admin-order-entry-main-sync-2026-11-12` branch is behind main and carries an older manual-order dialog (fractional quantities and a 200-item limit); it was not merged because main now enforces the database contract (integer quantities, maximum 100 lines). The `fix/import-kind-idempotency-20261110` ref is 7 commits ahead/256 behind by history, but its customer-import migration blob is identical on main and its `ensureCustomerImportProfile`/customer mapping behavior is present in newer main code; it was not merged or deleted.
> Supabase advisor findings still require governance work: 56 RLS-enabled/no-policy INFO notices, 7 anon SECURITY DEFINER warnings (including intended public storefront RPCs plus `get_product_unit_conversions` for review), 299 authenticated SECURITY DEFINER notices, one leaked-password protection WARN, and performance findings (361 unindexed foreign keys, 43 RLS initplan WARN, 27 multiple permissive policy WARN, 3 duplicate indexes, 90 unused indexes, 1 missing primary key). Health advisor returned no lints. These are not certified as resolved by the three migrations.
> Release remains NO-GO: no populated commercial dataset, browser/tenant acceptance with real customer/product rows, target-version Onyx Pro round-trip, P2 PR #412 correction, PR #413 reconciliation, and security/performance advisor remediation have not all been completed. No application deployment, Vercel operation, auth project-setting change, or external live integration was performed. The previous historical checkpoint sections below are retained as history and are superseded by this top section.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-12 — PERFORMANCE CONTINUATION (WORKSPACE PROJECTIONS IMPLEMENTED; EXACT-SHA VERIFICATION PENDING)

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Current code-bearing SHA on main: `4336007ac619b7a67a65cbf96f954f430718bfab`. The latest source implementation is not yet verified by an exact-SHA Actions run.
> Source blobs: `src/lib/api.ts` `326372d8ebc1397454bc357a1735ef685b1bc283`; `src/components/AghbariApp.tsx` `e9b0a890ef0598a3486ed45b6392c8e331b7a50b`; `src/components/AdminPages.tsx` `abee3000429bc9815b0a826fe3c9e3c2786cab21`; customer directory/test `f62e3f784e02bdd97c8e6fbf1a61b8fb308e9e3e` / `835a4d712b556a55bd85cfc69e1e10c8663dc55c`; product selector/test `b07c2599b257d089925298dccbbf466d785f1670` / `ad4f104b9a94acc1cbd8602aa1c2045c67933409`; inventory valuation/test `ac5ecc1a18e83e486ad24c963ea9dc3395844140` / `950e8a2c4ae8ce00ca6f31289fe9f64cab12c58c`; uploader/test `1a4c0e0c71ecde3067eecbc48aee95d9851dfc5d` / `c874b93814f08b42f6a7df651cf73ec0bb7e85d0`; low-stock helper/test `57e3d2a4c436400863560837c38ef741164d6dff` / `cf3db0f436694783680a19916a891ac0649bf9e6`; workflow `b1a76f6d9315d2b7474d8ce5ea773523a99cad16`.
> Latest previously tested code remains `9193f88b04b0681c539db735d649e4103949277b`; do not transfer its PASS to the new dashboard code.

## Latest continuation summary — 2026-11-12

- Product administration now loads 40 products per page with server-side search and page-specific media/category/warehouse projections. The original full catalog reader is retained and is only requested when the bulk image-matching tool is expanded.
- Orders list is paged (40 + look-ahead); order detail uses a selected-order lookup and only its customer identity. Full `fetchOrders()` remains intact for unrelated workflows.
- Pricing customer/product selectors now use narrow, searchable, bounded identity projections; an existing product-scoped pricing rule is preserved by a targeted lookup.
- Business analytics receives only the four order fields used by its existing deterministic model. Inventory valuation retains the old base-price × selected-warehouse-available-quantity formula and returns unavailable on incomplete evidence.
- Regression cases authored: 24 across customer search (5), product search (5), inventory valuation (6), uploader lazy loading (3), and low-stock ranking (5). They are included in GitHub Actions path filters but have not been executed at this SHA.
- Critical limitation: the staff products/orders RPCs are existing `SETOF` functions; outer PostgREST projections and ranges reduce response size but do not prove database-side pagination/materialization reduction. True SQL keyset pagination/aggregates need new migrations and RLS parity evidence. No migration or production DB mutation was made.
- Empty current DB remains: no warehouse/product/inventory/order/AI-alert rows. No populated-data browser timings or valid P75/P95 measurement yet.
- Exact-SHA CI, strict TypeScript, build, and browser timings remain NOT VERIFIED for `4336007`; do not inherit the older `9193f88` PASS.

## Implemented without deleting existing work

- `src/lib/api.ts` and `src/components/AghbariApp.tsx`: the Dashboard no longer loads the complete product catalogue just to show four low-stock items. It derives a validated deterministic top-four shortlist from the existing selected-warehouse balance rows, then uses the pre-existing authenticated staff product RPC for at most four minimal product projections.
- Dashboard order RPC response requests only `status,total_amount`; all order rows, existing staff/tenant authorization, count and `summarizeDashboardOrders` amount/status semantics remain.
- Dashboard AI alert reader now filters unresolved alerts server-side, selects only `id,title,body,severity`, and returns at most four. The general `fetchAiAlerts()` API remains unchanged for the full AI workspace.
- Added `src/lib/dashboard-low-stock.ts` and five focused regression cases in `src/lib/dashboard-low-stock.test.ts`; negative available stock is prioritized and rendered critical.
- Explicitly included the helper and its test in `.github/workflows/p1-admin-context-verification.yml` push paths so test-only changes trigger CI.
- No catalogue function, existing alert API, screen, route, prior lazy-loading, pricing, inventory, financial or authentication implementation was removed. No database write/DDL/migration/index/ACL/RLS modification was made.

## Canonical active database — read-only observation

- Project ref: `tfdwtuwkdddnzgyhcoyy`; organizations=1; profiles=2; active profiles with organization=2.
- warehouses=0, products=0, inventory_balances=0, orders=0, ai_alerts=0. No demo records were seeded.
- Read-only EXPLAIN ANALYZE returned zero rows because the relevant tables currently have no warehouse/inventory/order rows. Inventory query execution was 2.069 ms and order query 0.772 ms under this empty data state; these times are not representative populated-tenant performance measurements and must not be used as browser or production latency claims.
- No index is justified from an empty inventory/orders/alerts dataset. No active warehouse exists in the current canonical project, so the dashboard correctly withholds low-stock status instead of displaying a false zero.

## Verification boundary and resume

- Source implementation: YES on `49903a4`.
- Five low-stock tests authored; they were NOT RUN in this session.
- Exact-SHA GitHub Actions Vitest/typecheck/build evidence: NOT VERIFIED. The connected status surface exposed only a Vercel build-rate-limit failure; the available workflow-run wrapper filters PR-triggered runs and did not expose push-run evidence. No Vercel build/deployment was run.
- Browser P50/P75/P95 and populated-data waterfall: NOT MEASURED.
- Performance detail and read-only plan evidence: [`docs/performance/RESPONSE_TIME_OPTIMIZATION_CHECKPOINT_2026-11-12.md`](../performance/RESPONSE_TIME_OPTIMIZATION_CHECKPOINT_2026-11-12.md).
- Next: retrieve/run GitHub Actions against exact source SHA `49903a4`; then benchmark a non-production tenant with populated warehouse/catalogue/alerts. Only after measured query plans and authorization parity should server aggregates or indexes be added. Keep live DB unchanged.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-12 — PUBLIC PHONE-FIRST SELF-SERVICE CUSTOMER REGISTRATION / DATABASE ACCEPTANCE / EXACT-SHA P1 PASS

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Exact latest tested code SHA: `9193f88b04b0681c539db735d649e4103949277b`. Subsequent main commits after this tested SHA are documentation/performance checkpoints; registration/Auth/route/migration blobs were re-fetched on current main and remain unchanged.
> P1 workflow [43109175708](https://github.com/Report-Engainall/Nasr1/actions/runs/43109175708): **SUCCESS** on exact tested SHA `9193f88b04b0681c539db735d649e4103949277b` (16/16 Vitest files, 111/111 tests, strict TypeScript, Client+SSR+Nitro build). Earlier exact-SHA runs [43108982824](https://github.com/Report-Engainall/Nasr1/actions/runs/43108982824), [43108078884](https://github.com/Report-Engainall/Nasr1/actions/runs/43108078884) and [43106904241](https://github.com/Report-Engainall/Nasr1/actions/runs/43106904241) also succeeded.
> CI configuration-only follow-up commit: `e3fdb6ad0827a738891440a6f9de8e5142f8be15` (removes docs-only paths from the P1 test trigger; docs edits no longer rebuild the application).

## Owner requirement

- Public self-service signup for any ordinary customer. Phone is the first/default registration identifier; email remains an optional alternative.
- No invitation or administrator-created account is required for an ordinary new customer.
- The new user supplies full name, phone, password and optionally a business/shop name. Yemeni phone forms normalize to E.164 `+967...`.
- Phone signup sends SMS OTP; successful OTP verification establishes the Auth session. The user is then taken to `/profile`, where the existing customer account page displays the pending approval state.
- The public signup path never accepts a client-supplied role, tenant, customer tier, approval status, credit limit or balance. New accounts receive only the existing server-assigned `customer` role and a pending retail customer record. Staff roles are not self-assignable.
- Email signup remains available through the explicit email switch. Email confirmation/login and password recovery are preserved.

## Implemented on main

- `src/components/Login.tsx`: registering now opens in phone mode; email is an explicit alternative. Added optional business/shop name, retained full name/password validation, OTP verification and resend. The introductory copy explains phone verification and management approval.
- `src/lib/auth-phone.ts`: phone signup sends `phone`, password, `full_name` and `business_name` metadata with SMS channel; existing Yemeni/E.164 normalization, phone/password sign-in, verify and resend paths remain.
- `src/lib/auth.tsx`: after `ensure_profile`, verified customer-only sessions call the new idempotent `ensure_my_customer_account()` RPC. It checks the current Auth session again after provisioning. Staff identities are excluded.
- `src/routes/register.tsx`: successful phone verification takes the user to `/profile`, where the existing customer editor displays the server-owned pending-approval state.
- Legacy, unused React Router registration implementation was not made the active route; the TanStack `/register` route remains the actual route entry point.
- Regression coverage: `src/lib/auth-phone.test.ts`, `src/components/Login.phone-signup.test.tsx`, and `src/test/public-self-service-customer-registration-migration.test.ts`. The latter protects migration security, verification gates, role boundaries, idempotency, audit creation and approval-before-order behavior.

## Supabase database work — applied to the canonical ACTIVE project

- Project: `aghbari-commerce-nasr1`; ref `tfdwtuwkdddnzgyhcoyy`; status observed `ACTIVE_HEALTHY`.
- Never use retired project `mrcyqezbhpncuvaehwgf` (`aghbari-commerce`, INACTIVE).
- Applied migration version `20261111213752`, name `public_self_service_customer_registration`. Canonical source file is `supabase/migrations/20261111213752_public_self_service_customer_registration.sql`.
- Applied migration version `20261111214542`, name `pending_customer_order_creation_gate`. Canonical source file is `supabase/migrations/20261111214542_pending_customer_order_creation_gate.sql`.
- The source filenames were aligned to the actual live Supabase migration-ledger versions. Do not re-apply these migrations.
- `public.ensure_my_customer_account()` runs as SECURITY DEFINER with empty search_path, requires `auth.uid()`, checks the active tenant/profile and server-assigned customer role, rejects staff roles, requires confirmed phone or confirmed email before inserting a new customer row, preserves an existing direct customer or active company membership, serializes per-profile provisioning and writes `customer.self_service_registered` to `audit_logs`.
- It creates a `CUST-XXXXXXXX` customer with `tier='retail'`, `status='pending'`, `credit_limit=0`, `current_balance=0`. Contact identity comes from Auth-confirmed phone/email and the profile's full name; optional business name is display metadata only, never authorization.
- ACL verification: `anon_execute=false`; `authenticated_execute=true`. Both new functions have SECURITY DEFINER and empty search_path.
- `public.current_customer_can('orders.create')` now returns false unless the resolved customer row is `status='approved'`. The check runs before direct-owner or company-buyer capability allowances. Existing catalog/read and other membership-role capabilities remain unchanged.
- Verified live function definition after both migrations: order-creation gate exists, requires approved status, precedes owner bypass, and preserves existing customer-company membership capability logic.
- No Auth user was fabricated, no customer was seeded, and no test OTP or customer credential was created.

## Exact-SHA verification

- Latest GitHub Actions run [43109175708](https://github.com/Report-Engainall/Nasr1/actions/runs/43109175708): **SUCCESS** on exact tested SHA `9193f88b04b0681c539db735d649e4103949277b`. This descendant includes admin lazy-loading/performance work and the final `useFetch` test-environment correction; registration/Auth/route/migration blobs were re-fetched on current main and remain unchanged.
- Vitest on run `43109175708`: **16/16 files and 111/111 tests PASS**. Includes phone/Auth, Login UI, registration/approval migration and scoped-read-cache regression cases.
- P1 strict TypeScript: **PASS** (`bunx tsc --noEmit -p tsconfig.p1-typecheck.json`) on `9193f88`.
- Production application build: **PASS** for client, SSR and Nitro outputs (`bun run build`) on `9193f88`.
- Live Supabase migration ledger contains both applied versions above.
- Auth function ACL and fixed search_path were checked after applying the migrations.
- Security advisor reports the existing project-wide warning that SECURITY DEFINER functions callable by authenticated may need intentionality review; the two new function ACLs were individually verified to deny anon and allow authenticated. A separate existing warning reports Supabase leaked-password protection disabled; this was not changed in this delivery.

## Acceptance boundary — keep truthful

- CODE-IMPLEMENTED: YES.
- DATABASE-MIGRATIONS-APPLIED: YES — both canonical project migrations verified in the live ledger.
- DATABASE-FUNCTION-ACL / TENANT / ROLE / APPROVAL-GATE SOURCE CHECK: YES.
- EXACT-SHA VITEST / STRICT TYPECHECK / CLIENT+SSR+NITRO BUILD: PASS.
- AUTH PHONE PROVIDER: **NOT ENABLED YET**. The prior live Auth log recorded `phone_provider_disabled` (HTTP 422) for `POST /token`.
- SMS PROVIDER / CREDENTIALS: **NOT CONFIGURED**.
- REAL OTP DELIVERY TO A YEMENI HANDSET: **NOT TESTED / NOT PROVEN**.
- REAL PHONE SIGNUP → CUSTOMER ROW → PROFILE PENDING → ADMIN APPROVAL → ORDER PERMITTED: **NOT RUN**.
- AUTHENTICATED BROWSER / LIVE PRODUCTION SIGNUP ACCEPTANCE: **NOT RUN**.
- No Vercel deployment, preview, build, CLI, quota or hosting mutation was used. The code and migrations are in GitHub/Supabase, not proof that the currently published hosting URL has been redeployed with this source.

## SMS provider decision and next action

- Supabase's native phone provider choices include Vonage. Vonage's Yemen guidance supports alphanumeric sender IDs; numeric sender IDs are not supported unless using its two-way service, and P2P traffic is prohibited. This is a plausible native first candidate for one-way OTP, not proof of delivery. Reference: https://api.support.vonage.com/hc/en-us/articles/204017343-Yemen-SMS-Features-and-Restrictions
- Twilio's Yemen guidance says local/international long codes and short codes are not supported; dynamic alphanumeric sender IDs are only partially supported and may be rewritten by networks. Reference: https://www.twilio.com/en-us/guidelines/ye/sms
- Do not claim a provider works until one real OTP is delivered to a controlled Yemeni handset. Use the owner's Vonage account credentials in Supabase Dashboard only; never request secrets in chat or commit provider secrets.
- Owner must finish the secure Supabase Dashboard browser-profile sign-in, then configure Authentication → Sign In / Providers → Phone and the SMS provider credentials. After that, run the controlled real-handset journey: first-time signup, SMS OTP, resend/invalid OTP/rate-limit behavior, pending customer profile, proof order creation is denied while pending, management approval, order creation allowed after approval, and email fallback regression.
- Keep DLV-006 PARTIAL until the real SMS/browser acceptance evidence exists. No release-ready or production-accepted claim.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-11 — PUBLIC SELF-SERVICE SIGNUP / PASSWORD LOGIN

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Exact source SHA: `6b5c3577d0d49f6c69d9aa68046631153cac7a3a`.
> P1 workflow [43101086969](https://github.com/Report-Engainall/Nasr1/actions/runs/43101086969): **SUCCESS** on the exact source SHA.

## Clarified intended account model

- The owner confirmed that this is the public self-service registration path for any ordinary customer, not an account that must be created through an administrative invitation.
- The existing `public.ensure_profile(_full_name)` function is the automatic recognition/provisioning boundary after Supabase authentication succeeds. Read-only inspection of its live definition confirms that it derives the user from `auth.uid()`; for a new, unprovisioned account it creates a profile under the active organization and inserts the `customer` role. A matching pre-provisioned profile is linked by its verified email and retains its existing server-assigned roles.
- The login failure occurs before `ensure_profile` is reached: `signInWithPassword` is rejected by Supabase Auth before the app can hydrate the profile or resolve its customer role. Do not "fix" this by granting roles, changing the profile RPC, weakening RLS, or creating a default/admin account.

## Implemented source correction

- `src/lib/auth.tsx` detects the documented GoTrue anti-enumeration response for a repeated, already-confirmed email signup (no session and a present empty `user.identities` array). It identifies this as not-a-new-account.
- `src/components/Login.tsx` routes that response to login/recovery with neutral copy, instead of falsely saying a new account was created and an activation email was sent.
- Phone signup/login behavior is unchanged.
- This is a repeated-email guard. It is not, by itself, proof that a genuinely new email signup/password journey is fixed.
- The auth regression helper and UI source-contract coverage are in `src/lib/auth-phone.test.ts` and `src/components/Login.phone-signup.test.tsx`.

## Evidence and investigation

- Exact-SHA P1 CI run `43101086969`: **SUCCESS** on `6b5c3577d0d49f6c69d9aa68046631153cac7a3a`.
- Vitest: **14/14 files; 103/103 tests PASS**.
- P1 strict TypeScript: **PASS**.
- Production build: **PASS** for client, SSR and Nitro outputs.
- Earlier run `43098775687` failed because the new UI test imported `@testing-library/react` without declaring its peer dependency `@testing-library/dom`. The first retry exposed an overbroad assertion that incorrectly rejected the valid new-signup confirmation message anywhere in the component source. Both test-harness defects were corrected without adding a dependency; the final exact-SHA run above passed.
- Read-only Auth database aggregation for the last 30 days returned two non-anonymous Auth users; both were email-confirmed, had a nonempty password hash and a recorded sign-in. This demonstrates that password hashes exist, but cannot reveal or compare the original plaintext password.
- Recent aggregated Auth logs include `email_not_confirmed` and `invalid_credentials` password-grant responses. The log view does not safely correlate those rows to a particular account, so they are not proof that the same user made each attempt.
- No user email, plaintext password, password hash, or identity identifier was read into this report. No Auth setting, user row, password, email template, migration, RLS policy, production deployment or live integration was changed.

## Acceptance boundary / remaining action

- CODE-IMPLEMENTED: YES.
- EXACT-SHA VITEST / TYPECHECK / BUILD: PASS on `6b5c3577d0d49f6c69d9aa68046631153cac7a3a`.
- AUTO-PROFILE / CUSTOMER ROLE CONTRACT: VERIFIED BY READ-ONLY FUNCTION DEFINITION; not a password-login test.
- FRESH SELF-SERVICE SIGNUP → EMAIL CONFIRMATION → LOGIN WITH THE SAME PASSWORD: **NOT PROVEN IN A CONTROLLED NON-PRODUCTION AUTH ENVIRONMENT**.
- HOSTED / BROWSER / PRODUCTION AUTH ACCEPTANCE: NOT RUN.
- Keep DLV-006 PARTIAL. Do not claim that the original fresh-account password symptom is fully resolved yet.

## Next action

Run a controlled non-production journey with a never-before-used email: signup with a known test password, confirm the email through the actual delivered link, then call the public login flow using that exact password. Record only the Auth outcome/status and exact code SHA; do not persist or print the password. Separately retest a repeated confirmed email to verify the anti-enumeration guard. If a genuinely new account still returns `invalid_credentials`, inspect the actual signup/confirmation HTTP path and active project/redirect/template configuration before changing password or profile logic.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-11 — EMAIL SIGNUP DUPLICATE-RESPONSE GUARD

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Exact source code SHA: `5f08f42b4a537a014b877688428c87ddd711f0ba`.
> P1 workflow: [GitHub Actions run 43098775687](https://github.com/Report-Engainall/Nasr1/actions/runs/43098775687) — **QUEUED / NOT TESTED** at checkpoint time.

## Implemented on main

- `src/lib/auth.tsx` now recognizes the Supabase GoTrue anti-enumeration response for email signup only: no session plus a present, empty `user.identities` array.
- The response is not treated as a newly created account and does not produce the false “account created / check your email” confirmation state.
- `src/components/Login.tsx` returns the customer to the login mode, retains the email, clears the attempted password from UI state, and gives neutral guidance to log in or use the existing password-recovery flow. Copy does not reveal whether the email is registered.
- Phone signup and phone/password login code paths are unchanged.
- Added response-classification regression cases in `src/lib/auth-phone.test.ts` and a Login UI integration case in `src/components/Login.phone-signup.test.tsx`.
- The Login UI integration test uses the file-scoped `jsdom` Vitest environment; the repository's regular Vitest default is Node, so the test exercises a real DOM instead of failing on an absent document.
- No Auth provider settings, database objects, user records, passwords, email templates, mail delivery, production deployments or external services were changed.

## Root cause addressed

When email confirmation is enabled, Supabase may intentionally return an obfuscated user for a repeated signup of an already-confirmed email. The response can have an empty identities array and no session; no new account is created and the password submitted in that repeat signup is not applied. Treating every no-session response as a pending new signup falsely tells the user to activate an email. The UI now distinguishes this documented response without exposing account existence.

## Exact-SHA verification

- Source code commit: `5f08f42b4a537a014b877688428c87ddd711f0ba`.
- P1 workflow run `43098775687`: **QUEUED / NOT TESTED** when recorded. Do not claim Vitest, strict TypeScript or build PASS until the run is terminal SUCCESS on the exact SHA.
- Hosted Auth/email delivery, real customer login, password-reset completion, Auth identity rows and production behavior: **NOT PROVEN**.
- DLV-006 remains PARTIAL. This narrow UI/auth-response correction does not close registration, role/tenant, invitation, session, or hosted acceptance.

## Next action

Read the exact-SHA workflow result. On failure, fix the failing assertion/type/build issue and rerun against the resulting SHA. Once CI succeeds, validate first-time email signup and repeated-confirmed-email handling in a non-production Auth environment with controlled test accounts; keep hosted/production acceptance explicitly separate.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-11 — PHONE-ONLY BUSINESS SIGNUP + LOGIN / EXACT-MAIN P1 CI PASS

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Exact code SHA: `4a159a00fc3215f5fd9e3d1db291cfafb10727b0`.
> Verification: [GitHub Actions run 43059169148](https://github.com/Report-Engainall/Nasr1/actions/runs/43059169148) — **SUCCESS** on that exact SHA.

## Implemented on main

- Preserved the existing customer registration screen and the previously merged phone-signup work (`536aaf3d4aa4447bf41f71399c7e1f523b835a7f`, `a338ef81dea2e177f58f24a3d361517a85bf94f4)); no duplicate page or account system was introduced.
- Extracted the phone normalizer and Auth operations into `src/lib/auth-phone.ts`, then routed the existing Auth context through those shared functions.
- Phone registration accepts local Yemeni mobile numbers, leading-zero local form, `+967`, `00967`, and valid E.164 formats. Invalid mixed text or misplaced-plus inputs are rejected before calling Auth.
- Registration calls Supabase Auth `signUp({ phone, password, options: { data: { full_name }, channel: "sms" } })`; the flow never requires or fabricates an email address.
- When phone confirmation is enabled, the existing registration UI asks for the SMS OTP, verifies it with `verifyOtp(type: "sms")`, and exposes resend through `resend(type: "sms")`. Auth errors remain non-success states.
- Existing phone/password login now calls `signInWithPassword({ phone, password })` through the same normalizer. Email signup, email login and email password recovery paths remain intact.
- Phone-only Auth profile hydration retains the existing `ensure_profile` flow and maps a missing email to an empty display value; no placeholder email is created.
- Added `src/lib/auth-phone.test.ts` and `src/components/Login.phone-signup.test.tsx`, and added the Auth source/tests to the P1 strict TypeScript scope and workflow path filter. The previous P1 workflow omitted the Auth/Login source paths, so earlier CI runs were not counted as phone-feature proof.

## Exact-SHA verification

- GitHub Actions run [43059169148](https://github.com/Report-Engainall/Nasr1/actions/runs/43059169148): **SUCCESS** on exact code SHA `4a159a00fc3215f5fd9e3d1db291cfafb10727b0`.
- Vitest: **14/14 files; 98/98 tests PASS** (21 phone/Auth contract cases plus 3 Login integration/source cases).
- P1 strict TypeScript: **PASS** via `bunx tsc --noEmit -p tsconfig.p1-typecheck.json`.
- Production application build: **PASS** via `bun run build` (client, SSR and Nitro output).
- The test suite proves client request shaping, normalization, invalid input rejection, SMS verify/resend calls, phone/password login field selection, registration UI choice, and email regression. It does not send a real SMS or create a real Auth account.

## Acceptance boundary — do not overstate

- CODE-IMPLEMENTED: YES.
- INTEGRATED: YES — existing `Login` and `AuthProvider` use the shared phone Auth contract.
- TEST-PROVEN: YES — exact-SHA GitHub Actions run above.
- DATA-PROVEN / AUTH-PROVIDER-PROVEN: NO — no connected non-production Auth account was created or queried in this delivery.
- BROWSER-PROVEN: NO — no authenticated browser session or real handset was available.
- PRODUCTION-PROVEN: NO — no production Auth setting, SMS provider, DB row, migration, role, grant or RLS policy was changed.
- Actual OTP delivery requires Phone Auth and an authorized SMS provider configured in the Supabase project. Keep the feature's provider-disabled and delivery-error states explicit until the owner authorizes/configures that service.
- Keep DLV-006 open until a non-production phone signup/login journey proves SMS delivery, OTP expiry/invalid code/resend behavior, phone-only profile creation with customer role, session hydration, duplicate-number handling and the unchanged email path.

## Next execution

Continue the overall P1 body-completion cursor after recording the remaining dependency for live SMS/Auth acceptance. Do not treat source CI as proof of provider configuration, real SMS delivery, database profile creation, browser behavior or production readiness.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-11 — SUPPLIER INVOICE SERVICE ERROR UX / EXACT-MAIN BUILD VERIFIED

> Repository: `Report-Engainall/Nasr1`; branch: `main`.
> Exact code + CI commit: `88ca08534386d2abf768487eb506cf5d147fe54d`.
> Verification: [GitHub Actions run 43040367097](https://github.com/Report-Engainall/Nasr1/actions/runs/43040367097) — SUCCESS on exact SHA `88ca08534386d2abf768487eb506cf5d147fe54d`.

## Implemented on main

- Removed the stale development-platform setup instruction from the supplier invoice workspace missing-RPC error. The user-facing state now accurately says the supplier invoice service is unavailable in the connected database, confirms that no substitute data was displayed, and directs the user to the system administrator.
- Extracted `supplierInvoiceUnavailableMessage` into `src/lib/supplier-invoice-messages.ts` so service errors can be tested without loading the finance workspace.
- Added `src/lib/supplier-invoice-messages.test.ts` covering PostgREST missing-function, PostgreSQL missing-function, generic Error, and unknown error shapes. The fixed unavailable-service copy is asserted not to mention Bolt or Vercel.
- Added the helper and regression test to `tsconfig.p1-typecheck.json` and the P1 GitHub Actions path filter.
- Extended `.github/workflows/p1-admin-context-verification.yml` with a production bundle step: `bun run build`. This verifies the client, SSR and Nitro outputs from GitHub Actions, without using a hosting deployment.

## Exact verification

- Workflow run `43040367097`: SUCCESS on exact commit `88ca08534386d2abf768487eb506cf5d147fe54d`.
- Vitest: 10/10 files and 68/68 tests PASS.
- P1 strict TypeScript: PASS.
- Production build: client PASS, SSR PASS, Nitro PASS.
- Main code changes in this unit: `6197e3fb1f99efb8170feef341a5118ee4a11d3b`, `671f81aeac7cb3d0f1bb73b0655690bd037b525d`, `08fb53c04c1d7923cdaeac752551232aefb99740`, `6fa20facf9d97f321f7feff297dcda69405817d4`, `a7ca0162735895d0d862cc7c18d56931e6737ec1`, `c68a875e99e90a1d2b58cdef5e17cbe368108897`, and `88ca08534386d2abf768487eb506cf5d147fe54d`.

## Acceptance boundary — do not overstate

- CODE-IMPLEMENTED: YES.
- EXACT-MAIN-VITEST: YES.
- P1-TYPECHECK: YES.
- PRODUCTION-BUNDLE: YES.
- AUTHENTICATED-BROWSER: NOT RUN.
- LIVE-DATABASE / RPC / RLS: NOT RUN.
- HOSTED-PRODUCTION DEPLOYMENT: NOT RUN.
- This checkpoint proves only the supplier-invoice unavailable-service UX and the GitHub CI/build path. It does not mean the complete commerce product is production-accepted.
- Keep first-owner bootstrap, initial admin sign-in, non-empty product/category data, outstanding database migrations, authenticated customer/admin browser acceptance, DLV-001 and DLV-002 open until their own evidence exists. Do not provision an administrator, fabricate product data, apply finance migrations, or claim live readiness without the required authorization and environment evidence.

## Next execution point

Continue from the current `main` head. Prioritize independent P1 product-body gaps that can be implemented and verified from repository source. For runtime/database leaves, preserve the existing strict RPC/RLS contracts; do not substitute a UI-only claim for unavailable tenant/browser/database evidence. Avoid rebuilding completed surfaces and do not invoke hosting deployments for source validation.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-10 — P1 UNIFIED OPERATIONS EXCEPTION LATEST-STATE PROJECTION

> Tested code SHA: `85389cb413d2d7ff391f129bcc1e63d29601aaf1`; repository: `Report-Engainall/Nasr1`; branch: `main`.
> Source logic: `1777733df89df9c576052e76eb1377a628ca9034`; parser correction: `00ce3feb5ee48cf8230b34bfc456c5ecad66bf45`; regression-fixture correction and exact tested SHA: `85389cb413d2d7ff391f129bcc1e63d29601aaf1`.
> Exact verification: [GitHub Actions run 42899211338](https://github.com/Report-Engainall/Nasr1/actions/runs/42899211338) — SUCCESS on exact SHA `85389cb413d2d7ff391f129bcc1e63d29601aaf1`.

## Implemented on main

- Preserved the existing `OperationsCenter` and `OperationsExceptionCenter` already mounted at `/admin/operations`; no parallel page, task table, event engine or migration was created.
- Corrected exception projection ordering in `src/lib/operations-exceptions.ts`: resolve the newest record per logical task event, import source/file-hash/period signature, and reconciliation snapshot **before** filtering open/failing states. A newer completed/cancelled task, clean import attempt, or zero-difference reconciliation now supersedes its earlier exception.
- Missing data remains explicit: missing import failed/rejected counters and missing reconciliation counters create an incomplete-evidence exception; they are not interpreted as zero. A clean reconciliation clears a prior variance only when all three counters are explicitly present and zero.
- Existing source navigation remains attached to the original task, import job or reconciliation run. Projection is read-only; no operational, inventory, financial or source record is changed.
- Added five regression cases for task closure, import recovery, reconciliation recovery, missing reconciliation counters and missing import counters.

## Exact verification

- GitHub Actions run 42899211338: SUCCESS on exact code SHA `85389cb413d2d7ff391f129bcc1e63d29601aaf1`.
- Vitest regression suite: 9/9 files and 64/64 tests PASS.
- `bunx tsc --noEmit -p tsconfig.p1-typecheck.json`: PASS.
- Earlier failed runs were traced and corrected: the first exposed a duplicate local declaration; the next exposed contradictory task/reconciliation fixtures. The final run above is the authoritative exact-SHA result.

## Acceptance boundary — do not overstate

- `CODE-IMPLEMENTED`: YES.
- `INTEGRATED`: YES — existing `/admin/operations` tab and existing source callbacks are reused.
- `TEST-PROVEN`: YES — exact-SHA workflow above.
- `DATA-PROVEN`: NO — no live tenant/business data was queried in this delivery.
- `BROWSER-PROVEN`: NO — no authenticated browser session/device was available.
- `PRODUCTION-PROVEN`: NO — no production or database operation was performed.
- The current P1 center consumes operational tasks, import jobs and inventory reconciliation runs. Unmatched invoices/payments, supplier due-date exceptions and backup/coverage health are **not claimed as implemented**: add them only through approved tenant-scoped, role-authorized source DTOs; do not introduce direct financial table reads or infer delivery dates from timestamps without a source due-date contract.
- No SQL migration, RPC, RLS, role grant, paid AI provider, Vercel CLI, manual deployment or Bolt operation was used.

## Next execution point

Continue with an independent P1 gap. For any finance, supplier-obligation or backup exception, first reuse an existing server-authorized read contract if it returns a complete source identity, status, as-of time and evidence; otherwise record the specific P2 contract dependency and continue elsewhere. Keep DLV-001/DLV-002 and hosted/production acceptance open.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-10 — P1 EVIDENCE SOURCE COMPARISON WORKSPACE MOUNT

> Code implementation commit: `bde7aea453cd35b99d8b66ed5b3d407d1c640db5`; test corrections: `e86401d8730abc72d565d31e0d03ab4e7a7e1f45` and `73ce5049db94c60484c009588f0defe982925a8f`; current code SHA at checkpoint: `73ce5049db94c60484c009588f0defe982925a8f`.
> Exact verification: [GitHub Actions run 42885587057](https://github.com/Report-Engainall/Nasr1/actions/runs/42885587057) — SUCCESS on exact SHA `73ce5049db94c60484c009588f0defe982925a8f`.

## Implemented on main

- Reused the existing `EvidenceSourceComparisonPanel` and existing P3 comparison engine; no parallel panel or comparison engine was created.
- Mounted the panel exactly once beside the existing `EvidencePassport` in `src/components/intelligence/IntelligenceWorkspace.tsx`.
- Kept the view fail-closed: the caller passes `comparison={null}`; the panel shows loading while the existing cashflow reader loads, an error and retry control when that read fails, and unavailable after a successful read because a second independently authorized same-tenant snapshot and server/source-resolved stable join key are not currently available.
- Added explicit Arabic explanatory copy. No synthetic source pair, client-side join key, substitute value, calculated difference, percentage or owner-disposition write is produced.
- Added three focused regression cases in `src/components/intelligence/EvidenceSourceComparisonPanel.test.tsx`; added this test to the existing P1 Actions path filter and strict TypeScript include list.

## Exact verification

- GitHub Actions run 42885587057: SUCCESS on exact SHA `73ce5049db94c60484c009588f0defe982925a8f`.
- Vitest: 8/8 files and 55/55 tests PASS.
- `bunx tsc --noEmit -p tsconfig.p1-typecheck.json`: PASS.
- The focused regression proves: unavailable comparison does not render a difference/percentage; error state presents a retry control; the existing workspace mounts the panel exactly once and passes null comparison until the required source pair exists.
- An earlier attempt exposed an undeclared `@testing-library/dom` peer dependency; it was removed rather than adding a new dependency. The initial static mount assertion was also corrected to count the exact JSX marker directly. The passing run above is the current authoritative evidence.

## Acceptance boundary — do not overstate

- `CODE_IMPLEMENTED`: YES.
- `INTEGRATED`: YES — mounted in the existing intelligence workspace.
- `TEST_PROVEN`: YES — exact-SHA CI above.
- `DATA_PROVEN`: NO — no authorized second snapshot or stable server/source-resolved comparison key is currently available.
- `BROWSER_PROVEN`: NO — no authenticated browser session was run.
- `PRODUCTION_PROVEN`: NO — no production or database operation was performed.
- P3 comparison engine remains unchanged. No migration was added or applied. This P1 delivery does not complete the full evidence-comparison feature.

## Next execution point

P2 must provide the approved tenant-scoped retrieval contract for two independently authorized same-tenant snapshots and the server/source-resolved stable join key. Once it exists, P1 can connect those DTOs to the existing component and prove MATCHED, VARIANCE, NOT_COMPARABLE and WITHHELD alongside all required states and mismatch cases. Keep persisted owner disposition separate as an audited P2 workflow. Until this dependency arrives, preserve the unavailable state and continue with another independent P1 body gap; do not invent profitability values or claim the economic profitability engine exists.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-10 — P1 BULK PRODUCT IMAGE MATCHING / ONYX HEADER NORMALIZATION

> Implementation SHA: `eda73dd550588f5c3aa8809ce8c8657d1dbdf03a`; repository: `Report-Engainall/Nasr1`; branch: `main`. Exact test workflow: [42870003382](https://github.com/Report-Engainall/Nasr1/actions/runs/42870003382).

## Implemented on main

- Added `BulkProductImageUploader` to the existing `Products` admin screen in `AghbariApp.tsx`; no duplicate product screen or upload service was created.
- Batch selection supports up to 200 JPG/PNG/WebP files. Exact filename stem is matched to the product `item_code` (including leading zeroes); gallery suffix forms `__2` and `(3)` are used only when no exact product code exists.
- Duplicate product codes, unmatched files, invalid images and gallery overflow are rejected before upload. Existing primary images are preserved; extra images use the existing gallery Edge path. The established WebP conversion/size limits and server-side staff/tenant checks remain authoritative.
- Extended `DEFAULT_SYNONYMS` to recognize all 27 labels from `ONYX_ORDER_COLUMNS` plus common product, warehouse, quantity and customer master-data headers. Customer tier labels normalize to `source_customer_tier`, never the approved Nasr1 tier field.

## Exact verification on implementation SHA

- GitHub Actions run 42870003382: SUCCESS on exact SHA `eda73dd550588f5c3aa8809ce8c8657d1dbdf03a`.
- Vitest: 7/7 files and 50/50 tests PASS, including 7 image matching cases and 4 Onyx/customer header mapping cases.
- `bunx tsc --noEmit -p tsconfig.p1-typecheck.json`: PASS.
- Vercel commit status for this SHA: SUCCESS (automatic Git integration status; no manual deployment or promotion was requested).

## Acceptance boundary — do not overstate

- The image matching/preview rules and code paths are tested, but authenticated browser UAT and real production Storage upload receipts have NOT been run in this session.
- Header normalization is implemented and tested. The unified importer still creates import snapshots; it does NOT by itself create product/customer records or post opening stock.
- Real bulk application of product/customer master data and opening balances requires a tenant-scoped, idempotent server-side batch command and its P2 transaction/RLS acceptance. Do not substitute direct table writes or repeat single-row inserts with ambiguous retry outcomes.
- Onyx Pro target-version round-trip remains unverified until the owner's actual Onyx version/profile accepts the workbook. No live Onyx sync was performed.

## Next action

Continue P1 work only on missing product/admin UI integration. Keep server-side batch mutation, stock posting, tenant authorization and database migrations with the P2 owner. Preserve this cursor and the single acceptance matrix; DLV-001, DLV-002, DLV-003 and DLV-009 remain open/partial as applicable.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-10 — ADMIN RECORD CONTEXT SESSION-REVISION ISOLATION / EXACT-SHA PASS

> Exact tested code SHA: `e20b684b6f9b48e93228d3ce16cb2cc217e1d28e`. Repository: `Report-Engainall/Nasr1`; branch: `main`.

## Root cause and correction

- `AuthProvider` increments `sessionRevision` not only for sign-in/sign-out, but also for `TOKEN_REFRESHED`, `USER_UPDATED`, password recovery and MFA verification because tenant/company/warehouse scope may change while Auth user/profile IDs remain the same.
- The previous admin record-context key was scoped to Auth user ID + profile ID only. It therefore remained readable after a session-scope boundary.
- Storage now uses v3 key: Auth user ID + profile ID + `sessionRevision`. Same-user admin route changes in the same revision preserve context; a session boundary selects a fresh empty context.
- First mount discards the old tab-global v1 key and previous user/profile-only v2 key. Expiry (four hours), malformed JSON, future timestamps and invalid return destinations remain fail-closed.
- Added a regression assertion proving the same user/profile under a different `sessionRevision` cannot restore the prior record ID/context. No database, role grants, RPC, RLS, migration, finance, inventory or P3 engine changed.

## Exact-SHA verification

- GitHub Actions run [42705898166](https://github.com/Report-Engainall/Nasr1/actions/runs/42705898166) — **SUCCESS** on exact code SHA `e20b684b6f9b48e93228d3ce16cb2cc217e1d28e`.
- Bun 1.3.14 frozen install: **PASS**.
- Vitest: **5/5 files; 39/39 tests PASS**.
- Targeted P1 strict TypeScript: `bunx tsc --noEmit -p tsconfig.p1-typecheck.json` — **PASS**.
- Vercel exact-SHA deployment: [READY](https://vercel.com/injaz2/aghbari-commerce/Bmmkk3HWZJ5Xn75c6Vjr3zqDN1WM).
- The P1 typecheck is intentionally scoped; it does not claim the full legacy repository-wide `bun run typecheck` passes. The profile route component is bundled by Vercel but is not part of the narrow P1 TypeScript project because generated TanStack route augmentation is not imported by that isolated config.

## Remaining acceptance

- Authenticated browser validation for same-session navigation, TOKEN_REFRESHED/sessionRevision, A→sign-out→B, profile change, expiry, 360px/1280px and RTL/keyboard: **NOT_RUN**.
- Customer-profile RPC migration/grants, tenant owner checks and denied-no-side-effect verification remain **P2_PENDING**.
- DLV-001 and DLV-002 remain **OPEN**. This is source + targeted CI + build evidence, not route-wide/browser/backend acceptance.
- No Auth user, customer fixture, database migration, RPC/RLS probe, Bolt operation, manual deploy or paid AI request was performed.

## Next

1. Run approved non-production browser sequence: same user across routes; sessionRevision change; A → sign-out → B; customer ↔ staff ↔ restricted profile; verify previous record context and customer shortcuts do not cross identity/session boundaries.
2. Continue P1 route/action crosswalk and P2 customer profile RPC owner-scope acceptance.
3. Keep DLV-002 open until exact-SHA authenticated browser evidence is attached.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-10 — PROFILE ROLE GATING / EXACT-SHA P1 ACCEPTANCE

> Repository: `Report-Engainall/Nasr1`; branch: `main`; exact tested SHA: `566ed628148aafabefefc74b9e5474fef9fbdff5`.

## Implemented

- Added the pure `resolveProfileAccessMode()` contract: staff precedence; explicit `customer` role; otherwise restricted.
- `/profile` now exposes customer shortcuts and `CustomerAccountProfileEditor` only to an authenticated customer role. Staff retain existing admin links. Other non-staff/non-customer roles receive password-only navigation and an explanatory restricted-access message.
- Preserved the existing customer editor server-command calls and session-keyed profile subtree. No role assignment, RPC, RLS, migration, database, pricing or finance behavior changed.
- Added `src/lib/profile-access.test.ts` (3 cases) and included the helper/test in the P1 strict-TypeScript scope and push workflow.
- The route component is bundled through the configured Vercel build. It is intentionally not added to the narrow P1 TypeScript project because that isolated config omits the generated TanStack route augmentation; adding it produced TS2345 for `createFileRoute("/profile")`. The helper and tests remain in the strict target; do not claim that this narrow TypeScript run directly checked the route component.

## Exact-SHA evidence

- Source commit: `aea6e6c8246cb6977674db5e6ee664764c6cbc00`.
- Narrow TypeScript scope correction: `566ed628148aafabefefc74b9e5474fef9fbdff5`.
- GitHub Actions run [42704786942](https://github.com/Report-Engainall/Nasr1/actions/runs/42704786942): **SUCCESS** on exact SHA `566ed628148aafabefefc74b9e5474fef9fbdff5`.
- Bun frozen install: PASS.
- Vitest: **5/5 files, 39/39 tests PASS**, including `profile-access.test.ts` 3/3.
- Scoped P1 strict TypeScript: PASS.
- Vercel commit status: **SUCCESS** on the same SHA. This was the repository's automatic Git integration; no manual deploy or promotion was issued.
- Initial run [42704386643](https://github.com/Report-Engainall/Nasr1/actions/runs/42704386643) is preserved as a superseded failure caused by the route file being added to the isolated TypeScript project without generated route augmentation. The follow-up narrowed the typecheck scope and the final exact-SHA run passed.

## Verification limits

- Authenticated /profile browser cases for customer, staff, buyer, finance, viewer and unknown roles: **NOT_RUN**.
- Account A→sign-out→B, customer↔staff transitions, 360px/1280px, keyboard/RTL and screen-reader acceptance: **NOT_RUN**.
- Customer profile RPC source migration/grants, owner isolation and stale-`updated_at` server acceptance: **P2_PENDING**.
- No database migration, customer fixture, Auth mutation, RPC/RLS probe, Bolt operation, manual Vercel deployment or paid provider call was performed.
- DLV-001 and DLV-002 remain **OPEN**; this is a source + targeted CI result, not end-to-end acceptance.

## Next actions

1. Continue the P1 route/action audit and run authenticated direct-route role transitions in the approved non-production browser after owner sync.
2. P2 independently verifies the customer-profile RPC migrations/grants, owner scope, stale version rejection and denied-no-side-effect behavior.
3. Continue the complete DLV-001 requirement → screen → service/RPC/Edge → authorization → named-test crosswalk; do not publish a completion percentage until its full denominator is reconciled.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-10 — ADMIN CONTEXT IDENTITY ISOLATION / TARGETED ACCEPTANCE PASS

> Exact tested code SHA: `759dc605000f7ee6cc33250ba08a436f410e7c0c`. Repository: `Report-Engainall/Nasr1`; branch: `main`.

## Implemented

- The admin record context is now stored under a namespace derived from authenticated Auth user ID + profile ID; same-account navigation retains context, while a different account/profile reads a different entry.
- The legacy unscoped sessionStorage key is removed. Context validation rejects malformed data, future timestamps, entries older than four hours and retired return destinations.
- Added five regression cases in `src/lib/admin-record-context.test.ts`.
- Corrected related P1 source defects found during strict checking:
  - `CustomerCompanyContactsPage` now reads `sessionRevision` from AuthContext before using it in its identity-bound remount key.
  - `CustomerAccountPasswordPage` renders the verified `activeUser.email` passed into the workspace, not an out-of-scope `user`.
  - Public category RPC reads now use an async Promise wrapper accepted by the read-only retry contract.
  - Record-context validation uses explicit type guards before returning typed values.
- Added a narrow GitHub Actions workflow using Bun 1.3.14, matching the project's Vercel install tool. The targeted strict-TypeScript config includes all directly changed P1 files.

## Exact-SHA evidence

- GitHub Actions run: [42703296645](https://github.com/Report-Engainall/Nasr1/actions/runs/42703296645) — **SUCCESS** on exact code SHA `759dc605000f7ee6cc33250ba08a436f410e7c0c`.
- Locked Bun install: **PASS**.
- Vitest: **4/4 test files, 36/36 tests PASS**.
- Targeted strict TypeScript: `bunx tsc --noEmit -p tsconfig.p1-typecheck.json` — **PASS**.
- Vercel exact-SHA deployment: [READY](https://vercel.com/injaz2/aghbari-commerce/BN8pX4EoRRy3JE1XHgMkdsZ6Fsfb).
- Vitest emitted a non-fatal process-exit warning after all tests passed; the workflow still completed successfully.

## Verification limits

- This is a targeted P1 strict-TypeScript check, not proof that the entire legacy repository passes `bun run typecheck`.
- Authenticated browser A→sign-out→B, profile-switch, stale-context UI checks, 360px/1280px interaction and hosted customer/RLS acceptance remain **NOT_RUN**.
- DLV-001 and DLV-002 remain **OPEN**. The new leaf is code-and-targeted-CI accepted, not browser accepted.
- No database migration, RPC, RLS, Auth user, customer fixture, finance/stock mutation, provider request or paid AI usage was performed.

## Next

1. Run the authenticated browser sequence against the exact deployed candidate: same user across admin routes; user A sign-out then user B; profile switch; expired context; ensure no previous record ID/title/query/order detail is shown to the new identity.
2. Continue the remaining P1 route/action crosswalk and DLV-001 requirement-to-screen/service/RPC/authorization/test map.
3. Leave DLV-002 OPEN until exact-SHA browser evidence is attached.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-10 — ADMIN RECORD CONTEXT IDENTITY ISOLATION

> Base SHA: `79f11cf44c930a10afeca0147d8f4c9668dc922a`. Repository: `Report-Engainall/Nasr1`; branch: `main`.

## Root cause

- `src/components/AghbariApp.tsx` stored the active admin record context under one tab-global sessionStorage key.
- The AdminApp workspace remounts across authentication/session revisions, but the record context could be restored from the previous identity because its storage key was not bound to Auth user ID and profile ID.
- Other admin workspace state was already keyed to the authenticated identity; the record context was an unscoped exception.

## Implemented on main

- Extracted bounded record-context persistence into `src/lib/admin-record-context.ts`.
- Storage keys are now namespaced by the authenticated Auth user ID and profile ID. The namespace intentionally remains stable across token/session revisions so the same user retains context while navigating admin routes.
- The unscoped legacy key is discarded; account/profile changes read only their own namespaced entry.
- Invalid JSON, malformed fields, future timestamps and contexts older than four hours are discarded. A return destination not in the registered admin view set is nulled.
- Added `src/lib/admin-record-context.test.ts` with five regression cases covering identity namespace, cross-account isolation, malformed/expired/future context cleanup, retired destinations, and per-identity clearing.
- Added matrix leaf `DLV-002-ADMIN-RECORD-CONTEXT-IDENTITY-SCOPE-001`. Strict CSV readback now confirms 254 data rows, 254 unique task IDs, exactly eight columns per row, and zero malformed or duplicate records. DLV-001 and DLV-002 remain OPEN.
- No database, migration, RPC, RLS, role, finance, order, inventory or P3 engine behavior changed.

## Verification boundary

- Exact code SHA: `79f11cf44c930a10afeca0147d8f4c9668dc922a`.
- Vercel combined status: SUCCESS for this exact SHA (configured deployment/build only).
- Five Vitest cases are authored but NOT_RUN in this session. Standalone typecheck, lint, full Vitest, authenticated browser A→sign-out→B and profile-switch acceptance remain OPEN.
- No hosted database mutation or test customer data was created.

## Next

1. Run `npm test`, `npm run typecheck` and `npm run lint` on the exact code SHA; do not transfer results across later code commits.
2. In browser, verify same-user record context survives admin route changes while a different Auth user/profile cannot see the previous title, record ID, query or order detail.
3. Continue P1 route/action audit and DLV-001 crosswalk; keep DLV-002 OPEN until exact-SHA browser acceptance.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — PROMPT GOVERNANCE VALIDATION HARDENING

> Base SHA: `2a847882462735a5aea01904414ecc1302c34e6f`.

## Source correction

- Corrected the prompt-content secret detector's regex escaping so word boundaries, whitespace and token prefixes are parsed as regular expressions rather than literal backslash sequences.
- Added a negative test proving an administrator from another organization cannot approve a prompt version outside their tenant.
- No database, RPC, RLS, prompt activation, Edge deployment or provider configuration changed.

## Verification boundary

- Vercel automatic deployment on base SHA `2a847882...` returned READY.
- The regex and cross-tenant test changes below this checkpoint are source changes and have not yet received their own build/test result.
- Vitest and database persistence acceptance remain pending.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — VERSIONED AI PROMPT GOVERNANCE CORE

> Base SHA: `c2d351f02a9ba3920ef6076d464b37e168748591`. This batch adds a pure, testable prompt lifecycle contract only; no live prompt or provider is activated.

## Implemented

- Added `src/lib/intelligence/ai-prompt-governance.ts` with DRAFT → PENDING_APPROVAL → APPROVED/REJECTED → ACTIVE and RETIRED transitions.
- Prompt versions include organization scope, prompt key, sequential version, immutable content value, SHA-256 fingerprint, creator, approval/rejection actor/timestamp, decision reason and lifecycle timestamps.
- Admin-only active-actor checks are enforced by the pure service boundary; approval/rejection requires a different profile from the author; activation requires an operator distinct from both author and approver.
- Activation returns a version transition that deactivates the prior active version in the same logical operation and emits audit events for both changes. Existing histories with multiple active versions fail closed.
- Prompt key/content bounds and common embedded-secret patterns are validated before a draft is created.
- Added `src/lib/intelligence/ai-prompt-governance.test.ts` for the lifecycle, four-eyes, activation separation, single-active, hash, validation and retirement cases.
- Updated only the existing `REF-AI-OPS-001` row in the canonical acceptance matrix.

## Deliberate boundary

This is a pure TypeScript governance state machine, not persistence or runtime authorization. A reviewed P2 DB/RPC layer is still required to enforce unique organization+prompt_key+version, append-only audit, atomic active-version replacement, tenant scope and server grants. No UI, schema, migration, RPC, RLS or Edge config was added. The static Edge SYSTEM prompt remains unchanged and is not connected to this draft lifecycle.

## Verification

- The source and test files are authored and attached to the exact SHA after commit.
- Vitest, typecheck, lint, build and DB tests are NOT_RUN in this authoring batch.
- No prompt content was submitted to an external model, no provider called, and no paid spend occurred.

## Next

1. Run the exact-SHA Vitest/typecheck/lint/build checks.
2. Design a P2 tenant-scoped persistence contract with DB uniqueness, immutable version/audit triggers, atomic promotion, admin authorization and negative cross-tenant tests.
3. Implement admin UI and safe reader DTO only after the DB contract is accepted.
4. Keep provider egress blocked until the free-tier/zero-rate/privacy registry and deployed Edge function are independently accepted.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — CUSTOMER ASSET HISTORY PRIVACY PROJECTION

> Base SHA: `ca8ca256e0e6f1024294795a5dc95eeff1166b26`.

## Implemented

- Customer device history no longer selects event `summary`, `reason`, `details` or `reference` from `customer_asset_events`.
- The customer page displays only localized event type, timestamp and old/new status; unknown event types use a neutral label.
- Historical ownership events use a neutral message and never render free-text reason or reference fields. This avoids leaking previous/new owner identities or internal staff notes embedded in free text.
- Existing staff-side `CustomerAssetsPanel` and full admin event history are unchanged. No table, RLS, RPC or role policy changed.
- Updated only `REF-CUSTOMER-ASSET-001` in the canonical acceptance matrix with this privacy projection and a negative UI acceptance case.

## Verification boundary

- Source readback confirms customer event data and rendering no longer use free-text event fields.
- Vercel was READY on base SHA `3e1d6bd3...`; this privacy change has not yet received an exact-SHA build result.
- Customer Auth/RLS/browser acceptance remains pending. No test customer data was inserted.

## Next

1. Verify automatic build on this exact privacy commit.
2. Run authenticated browser checks and P2 negative RLS tests.
3. Preserve full staff-side event detail and append-only history.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — EXACT-SHA BUILD VERIFIED / DLV-001 COUNT RECONCILED

> **Precedence:** This checkpoint supersedes the pending-build note below. It records the verified Vercel Git build for the repair SHA and the corrected canonical task denominator. It is not browser, Auth-provider or P2 authorization acceptance.

## Exact current-main baseline

- Repository: `Report-Engainall/Nasr1`; branch: `main`.
- Main SHA before this checkpoint: `9cc8299d66cf52c21682073260a0758f0448cce3`.
- JSX repair and Edge type-isolation source commit: `3e1d6bd3b76ac65c5f7954a86f6ca97f515cd2ca`.
- DLV-001 denominator correction commit: `9cc8299d66cf52c21682073260a0758f0448cce3`.

## Source build correction and proof

- Vercel's prior automatic production build for SHA `654c509765bcbf681d5feac85de0255927f4e0f2` failed during Vite transform with four exact JSX closing-tag errors: the Invoices, Statement, CustomerPayments and Quotes wrappers opened `CustomerAccountGate` but closed `Gate`.
- Commit `3e1d6bd3b76ac65c5f7954a86f6ca97f515cd2ca` corrected the four matching closing tags. Current source readback confirms all four wrappers now open and close `CustomerAccountGate`; generic `Gate` wrappers remain unchanged.
- The same commit decoupled `FreeAiProvider` typing into `src/lib/intelligence/free-ai-policy.ts` and retained the Edge gateway's fail-closed `chooseFreeAiRoute` boundary. The server-owned verified provider/evidence registry remains absent/empty; no provider egress is enabled by this source correction.
- Automatic Vercel Git deployment for exact repair SHA:
  - Deployment: `dpl_FKFBSKRYCrAN7GyDSHWt112Wy88Y`
  - URL: `https://aghbari-commerce-q6pah75u6-injaz2.vercel.app`
  - Target: `production`; status: **READY**
  - Build log: client build transformed 2,419 modules and completed; SSR build transformed 251 modules; deployment metadata reports `readyState=READY`.
  - Vercel emitted a non-fatal chunk-size warning (notably the AghbariApp bundle exceeds 500 kB). This is a performance follow-up, not a failed build.
- The later documentation-only DLV-001 correction SHA `9cc8299d66cf52c21682073260a0758f0448cce3` also received an automatic Git deployment with status **READY** (deployment `dpl_3NDDafR7ykzNyCrZ7C4RQkvj1vqC`). These deployments were created by the repository's existing Git integration; no manual deploy, retry, promotion or rollback was issued in this session.

## Canonical acceptance matrix correction

- Corrected the stale DLV-001 status text from `251` to `253` unique task IDs.
- Current matrix blob: `e1982a7e084c4993548a5cc88e28e767e879d0d7`.
- Strict parser readback: 253 data rows; exactly 8 columns per row; 253 unique task IDs; zero malformed rows. Five latest AI/RBAC governance rows and historical evidence remain preserved.
- DLV-001 and DLV-002 remain **OPEN**. Their functional requirement coverage and browser/server acceptance are not closed by structural CSV repair or a production build.

## Verification boundary

- Source readback proves the four JSX tags are paired, customer-role gates remain present and the Edge policy helper/type boundary is source-integrated.
- Exact-SHA Vercel production build is **READY** for repair SHA `3e1d6bd3b76ac65c5f7954a86f6ca97f515cd2ca`; this proves the configured client/SSR build only.
- TypeScript standalone check, ESLint, Vitest (including `free-ai-policy.test.ts`), Deno tests, TanStack route-generator parity, browser E2E, Auth A→B transitions, P2 RPC/RLS negative tests and live Supabase Edge deployment/acceptance: **NOT_RUN**.
- No migration, Supabase write, provider request, secret change, paid AI usage, manual Vercel deploy, promotion or rollback was performed.

## NEXT ACTION

1. Continue P1 current-main route/action audit for unmatched destinations, incomplete loading/error/empty states and customer/admin screen admission. Preserve existing completed pages and business flows.
2. Add missing DLV-001 requirement-to-screen/service/RPC/Edge/owner/acceptance mappings in the same matrix; validate the canonical requirement denominator rather than claiming full coverage from route presence.
3. Keep DLV-001 and DLV-002 OPEN until exact-SHA browser acceptance. P2 must separately prove server role/tenant/RLS behavior; P3 retains AI routing and intelligent-engine acceptance.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — VERCEL JSX BUILD REPAIR / EDGE TYPE ISOLATION

> Base SHA: `654c509765bcbf681d5feac85de0255927f4e0f2`.

## Build failure diagnosis and repair

- Inspected actual Vercel build events for deployment `dpl_CKgcBvj8ZfkPPJTEHboM5E2duBeA`, built from commit `e78cf2d`.
- Vite reported four JSX parse errors in `src/components/CustomerWorkflows.tsx`: `CustomerAccountGate` opened but closed as `Gate` in the Invoices, Statement, CustomerPayments and Quotes wrappers (former lines 490, 1010, 1358 and 1547).
- Corrected those four exact closing tags only; other `Gate` wrappers remain unchanged.
- The logged failure occurred during Vite transform before deployment runtime and was not caused by the AI gateway source.

## Edge module isolation

- `src/lib/intelligence/free-ai-policy.ts` now owns `FreeAiProvider` and no longer imports the Edge `logic.ts` type through an extensionless cross-layer path.
- The Edge gateway remains fail-closed: provider/evidence collections stay empty until a reviewed tenant-derived verification registry and read RPC exist. Ask returns RULE_BASED; test_connection reports no verified free provider, before quota reservation/provider execution.

## Verification boundary

- CustomerAccountGate opening/closing counts and the four exact wrapper substitutions were checked before writing.
- Vercel logs are exact evidence for the previous SHA. The repair commit has not yet received a new build result.
- TypeScript, lint, Vitest, Deno, authenticated browser and hosted Supabase Edge acceptance remain pending.
- No manual deployment, Supabase migration, provider request, secret change or paid usage was performed.

## Next

1. Read automatic Vercel status/logs for the exact repair SHA.
2. Run typecheck, lint, build and `npx vitest run src/lib/intelligence/free-ai-policy.test.ts` on the exact tested SHA.
3. Add the provider verification registry and prompt approval audit only with reviewed P2/P3 contracts; keep provider egress disabled meanwhile.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — CUSTOMER ROLE GATES / ACCEPTANCE MATRIX REPAIR

> **Precedence:** P1 customer/admin product UI audit. Existing server roles, RPC/RLS contracts and P3 AI work are preserved. This checkpoint records source-level role admission and restores the sole acceptance CSV's strict structure; it does not claim browser or backend authorization acceptance.

## Exact current-main baseline

- Repository: `Report-Engainall/Nasr1`; branch: `main`.
- Main SHA immediately before this checkpoint: `1d6a1930b0ea9e384be34eb434b025fa22cfe7a3`.
- P1 source commits:
  - `b9b6fbe1301df97e5c88535e4c6f27535bcdb0e1` — dedicated customer-role gate for invoices, statement, payments and customer quotes; customer role checks for addresses and company contacts.
  - `a39f743b8cb1dd6933ed0c24aed75a94a2a71048` — customer-role gate for order history and order detail.
  - `d56c7198a45cd2a2de66a922b929c7412245e83e` — customer-role gate for customer returns.
  - `7a21b59046d4a6aa8916c5fc29f84c741f2062eb` — customer-role gate for company membership.
- Source blobs on current main:
  - `src/components/CustomerWorkflows.tsx`: `122463939fe87b16890658572834a8301ff8a44f`.
  - `src/components/CustomerOrders.tsx`: `a0b1363eb742adddbd8c2acbb4062f36b630ab2b`.
  - `src/components/CustomerReturnsPage.tsx`: `beff833fb600e42e299f28d3a04bbd5d91dcd554`.
  - `src/components/CustomerCompanyMembers.tsx`: `cbfdeebed4c04d8ac41d8a0458edf7308adc9944`.

## P1 changes implemented

- Added `CustomerAccountGate` only to the customer invoice, account statement, payment history and customer quote workspaces. The shared generic authenticated `Gate` remains unchanged for reorder, barcode, assistant and offline workspaces.
- Customer order list/detail, returns and company membership now require the explicit `customer` role and reject staff or any authenticated profile without that role before mounting customer workspace state.
- The addresses and company contacts screens retain the prior identity/session keys (`user.id + profileId + sessionRevision`) and now also require the explicit customer role. Session-local drafts, records and feedback remain bounded by the identity key.
- The invitation acceptance route was intentionally not changed: a legitimate invited identity may need to accept before the customer role is present.
- No route, RPC, migration, table, database grant, RLS policy, tenant resolver or server role ID was changed. These are UI admission guards only and do not replace P2 authorization.

## Acceptance matrix integrity recovery

- The current CSV had accumulated narrative/evidence text as raw unquoted physical lines, causing malformed rows, duplicate pseudo-task IDs and inconsistent column counts.
- Recovered the last strictly validated 253-task matrix, applied the five latest row revisions from the role/AI governance change (`REF-FREE-AI-ROUTER-001`, `REF-AI-PRIVACY-001`, `REF-AI-FALLBACK-001`, `REF-AI-OPS-001`, `REF-RBAC-SPEC-ALIGNMENT-001)), and kept historical notes verbatim inside the existing `GATE-001` evidence field.
- Updated only the existing `DLV-001`, `DLV-002` and `GATE-001` roll-up/evidence cells for this repair. No task ID was added, deleted or duplicated.
- Matrix blob: `7ad7215f184958b01a0622944315bba59138f7a9`.
- Strict parser verification: 253 data records; exactly 8 columns on every record; 253 unique task IDs; zero malformed records. `DLV-001` and `DLV-002` remain OPEN.

## Verification boundary

- GitHub current-main readback confirms all four source files and every role/session guard noted above.
- GitHub current-main readback and strict CSV parsing confirm the matrix structure and preserved governance leaves.
- TypeScript, ESLint, Vitest, TanStack route generation, production build, authenticated browser flows, Auth transitions, P2 RPC/RLS negative tests and hosted acceptance: **NOT_RUN** on this SHA.
- No database operation, migration, Edge deployment, provider request, secret change, Bolt action, Vercel deployment or business-data mutation was performed in this P1 batch.
- Existing P3 free-AI gateway checkpoint and source changes were preserved unchanged; no P3 engine was modified here.

## NEXT ACTION

1. Continue the P1 route audit from current `main`: inspect the remaining customer-facing route entrypoints and admin navigation/actions for mismatched destinations, missing role-aware empty/error states and unkeyed identity-local state. Reuse existing pages and service contracts.
2. Continue the DLV-001 crosswalk from existing registry/matrix rows; map each mandatory requirement to its actual screen, service/RPC/Edge contract, owner and named exact-SHA acceptance. Do not infer completion from a route or component.
3. Keep DLV-001 and DLV-002 OPEN until complete mandatory coverage and exact-SHA browser acceptance are evidenced. P2 remains responsible for server role/tenant/RLS proof; P3 remains responsible for intelligent engine proof.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — FREE-AI EDGE GATE / POLICY REGRESSION TESTS

> Base commit: `7a21b59046d4a6aa8916c5fc29f84c741f2062eb`. This source batch adds a fail-closed runtime boundary and policy regression tests; it does not constitute provider deployment or hosted acceptance.

## Implemented in this source batch

- Added `src/lib/intelligence/free-ai-policy.test.ts` for eligible model selection, exact-zero rates, free-tier confirmation, explicit question-only privacy approval, quota state/remainder, verification freshness, evidence completeness/ambiguity, cooldown, sanitizer errors/malformed output, deterministic fallback and bounded telemetry.
- Wired `chooseFreeAiRoute` into `supabase/functions/ai-gateway/index.ts` before quota reservation or provider execution.
- No persisted tenant-derived provider quota/verification registry or read RPC exists yet. Therefore the Edge runtime's server-owned provider and evidence collections are deliberately empty. Missing proof is fail-closed: an ask returns `RULE_BASED` with the existing safe response; test_connection returns `no_verified_free_provider`; both record the existing no-provider outcome and return before `reserve_ai_gateway_usage`, `runProviderCandidates` or provider fetch.
- Provider settings, secret presence and estimated cost rates do not count as free-tier evidence.
- Updated only the existing canonical acceptance rows `REF-FREE-AI-ROUTER-001` and `REF-AI-FALLBACK-001`.

## Verification boundary

- GitHub source readback is available; the new Vitest file is authored but **NOT_RUN**.
- No local Node/Deno runtime, typecheck, lint, build, Edge test or no-network runtime assertion was executed here.
- No Edge Function is deployed to the active Supabase project; source changes are not a deployment.
- No database migration/RPC/RLS/grant, provider request, secret setting, quota reservation, paid usage or deployment was performed.
- The source gateway is now fail-closed, but exact runtime proof remains pending after server registry integration and non-production deployment.

## Next

1. Add a tenant-derived, admin/manager-authorized provider/model verification registry and a safe read RPC in a separately reviewed P2/P3 database change.
2. Wire the read RPC into the Edge gateway; missing, stale, incomplete or ambiguous evidence must remain denied.
3. Run the new Vitest suite, exact-SHA typecheck/lint/build, Edge tests and a non-production no-network assertion before any deployment.
4. Add the versioned prompt library and approval audit; do not make the system prompt dynamically editable until that approval contract exists.

---

# ACTIVE EXECUTION CHECKPOINT — 2026-11-09 — RBAC SPEC ALIGNMENT / AI GOVERNANCE

> Audit baseline: `Report-Engainall/Nasr1` branch `main`, SHA `4d5d3a1dc1c30942ec7fade61c1e0bcd2cca07c6`. This checkpoint records verified source/database facts and remaining implementation boundaries; it does not claim application acceptance.

## Verified current state

- GitHub main head at audit start: `4d5d3a1dc1c30942ec7fade61c1e0bcd2cca07c6`; it advanced three commits beyond `835f29a7d3cc0da3f697f4da14127a702a8a37dd` while this work was being prepared. The intervening changes updated customer address/contact session identity boundaries and the resume checkpoint; these were preserved.
- Latest customer equipment route `/my-devices` is read-only, is linked from `/profile`, and relies on the existing RLS contract. No duplicate asset table, route family or login-session DeviceManagement was introduced.
- Active Supabase project: `aghbari-commerce-nasr1` / `tfdwtuwkdddnzgyhcoyy`, status `ACTIVE_HEALTHY`, PostgreSQL 17.11.
- Asset migrations `20261109031735` and `20261109031915` are present in active project migration history. `customer_assets` and `customer_asset_events` exist with RLS enabled. Current asset read policy requires the active organization and current owner or asset manager; event read additionally allows previous/new owner. Authenticated table grants observed are SELECT only. Event append-only trigger is defined in migration source; runtime trigger behavior remains part of P2 acceptance.
- Live asset tables returned zero rows in the inspection. No test customer/device data was inserted. Existence and metadata are not populated-flow acceptance.

## P1/P2 — nine-role specification alignment

Canonical source `docs/canonical/AGHBARI-MASTER-PROJECT-SPECIFICATION.md` §13.3 defines exactly nine roles: `system_admin` (مالك النظام), `admin` (مدير النظام), `manager` (مدير المبيعات), `sales` (موظف المبيعات), `warehouse` (أمين المخزن), `accountant`, `customer_manager`, `developer`, `customer`.

The existing server `AdminRoleId` has six IDs: `admin`, `manager`, `staff`, `accountant`, `customer_manager`, `customer`. They do not produce a clean one-to-one nine-role mapping:
- `admin`, `accountant`, `customer_manager` and `customer` are represented.
- `manager` exists, but current access spans organization-wide financial, operational and administrative surfaces; that is broader than the sales-manager scope in the specification and must be narrowed/reviewed under P2.
- `system_admin`, `sales`, `warehouse` and `developer` are not separate server role IDs.
- `staff` remains a general operational role; it is not a substitute for `sales` or `warehouse`.
- The nine-role UI is explanatory only. No role ID, role-assignment RPC, grant, RLS policy or server enforcement was changed.

P2 next action: define `view/create/edit/approve/reject/export/delete/manage` separately by resource, tenant, sensitivity and workflow; review RPC/RLS and separation of duties; prove deny paths before enabling new role IDs. Do not broaden `staff`.

## P3 — AI governance verified boundary

- Existing source has question sanitization and provider-host restrictions in `supabase/functions/ai-gateway/logic.ts`; a pure policy helper in `src/lib/intelligence/free-ai-policy.ts` implements zero-paid-limit eligibility and deterministic decision outputs.
- Critical integration gap: `supabase/functions/ai-gateway/index.ts` does **not** call `chooseFreeAiRoute`. Therefore the policy helper is not evidence of runtime free-only enforcement.
- The active Supabase project returned an empty Edge Function list. The repository's AI gateway source is not deployed to this active project. No provider request, secret configuration, paid usage, deployment or database write was performed.
- Existing `ai_usage_ledger`, `ai_usage_budgets` and `ai_usage_reservations` exist. Gateway source passes bounded `provider_attempts` telemetry to `complete_ai_gateway_usage_v2`; it is inaccurate to say attempt telemetry is wholly absent. However, the current operations panel/aggregate RPC does not expose verified free-tier/zero-rate proof, remaining quota/reset, cooldown, privacy class, last response or per-attempt detail.
- No dedicated versioned prompt/approval library or provider/model verification registry was found in the current source tree/public schema. The gateway system prompt is static in `index.ts`.
- No provider may be activated until official free-tier status, exact zero rates, quota/reset and privacy/retention evidence are recorded and current. Unknown, stale or ambiguous evidence must produce deterministic fallback or explicit unavailability. No paid provider/model, Auto-Recharge or spending is permitted.

## Immediate next execution

1. Keep the existing customer asset lifecycle and the new read-only customer device route; complete exact-SHA build and authenticated browser/P2 RLS acceptance later in the approved runtime.
2. Keep the canonical acceptance matrix as the sole task register; RBAC and AI rows now reflect the observed source/runtime boundaries.
3. For P3, implement prompt/version/approval and provider-verification records only after defining tenant/security boundaries; wire free-only eligibility into the actual gateway before any deployment.
4. Keep `DLV-001`, `DLV-002`, RBAC runtime acceptance, AI runtime acceptance and hosted customer acceptance OPEN until evidence is recorded on the exact tested SHA.

---

# ACTIVE SESSION RESUME — 2026-11-09 — CUSTOMER ACCOUNT WORKSPACE IDENTITY RESET

> **Precedence:** P1 source-level customer workspace lifecycle repair. Existing customer services, RPC contracts and server authorization remain authoritative; this checkpoint records only the UI session boundary correction.

## Exact parent and source baseline

- Repository: `Report-Engainall/Nasr1`; branch: `main`.
- Parent `main` SHA before this checkpoint: `1ce32239ccd4360ce46c04fabf9c7fc30b89a27d`.
- P1 source commit: `e3577d2ff4fac22221f108237dae9df27d4fe79b`.
- Changed source: `src/components/CustomerWorkflows.tsx`; resulting blob: `2024e5ff3ab7c53a2f6c3eed0c49eb577d2a7d93`.

## Implemented on main

- `CustomerAddressesPage` now reads `sessionRevision` from AuthContext and keys `CustomerAddresses` by verified `user.id + user.profileId + sessionRevision`.
- `CustomerCompanyContactsPage` applies the same verified identity key to `CustomerCompanyContacts`.
- Address/contact drafts, list state, loading/saving state, errors and notices therefore belong to one authenticated workspace instance and are discarded when the identity/profile/session revision changes.
- Existing authentication readiness and staff guards remain in place.
- Existing address/contact fetch and mutation service calls are unchanged. No RPC, RLS, role, table, migration, route or database contract was changed.

## Canonical acceptance matrix

- Updated only the existing `DLV-002` row in `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`.
- Matrix integrity after update: 253 task records; 8 columns per row; 253 unique task IDs.
- The acceptance row explicitly keeps browser/Auth and server-authorization validation OPEN and records the exact source commit/blob.

## Verification boundary

- GitHub main commit history confirms the source and matrix commits.
- Source readback confirms both gates consume `sessionRevision` and both child workspaces use the full identity key.
- CSV parser check: 253 data rows, eight fields per row, 253 unique IDs.
- TypeScript, ESLint, unit tests, Vite/TanStack generation, production build, browser/Auth transitions, P2 RLS/tenant-negative tests and hosted acceptance: **NOT_RUN** on this source SHA.
- No Bolt, Supabase, Vercel, migration, deployment or business-data operation was performed.

## NEXT ACTION

1. Continue the P1 current-main audit of customer/admin route mounts for missing Auth readiness, unkeyed identity-local state, and links/actions that point to absent or mismatched routes. Inspect each caller and shared boundary before changing it; do not rebuild registered pages.
2. Continue DLV-001 requirement-to-screen/component/service/RPC traceability in the existing matrix, recording genuine unresolved leaves rather than treating route presence as functional completion.
3. Keep DLV-002 OPEN until the synced current-main candidate passes direct-route/navigation, identity-transition, responsive, RTL, keyboard and action-destination browser acceptance. P2 retains all RPC/RLS/tenant authorization acceptance; P3 retains intelligent engines.

---

# ACTIVE SESSION RESUME — 2026-11-09 — CUSTOMER MY DEVICES / ASSET SELF-SERVICE

> **Precedence:** P1 customer product UI continuation. Existing customer-asset database objects and the administrative asset lifecycle remain the source of truth; this checkpoint adds only the missing customer-facing read path.

## Exact baseline

- Repository: `Report-Engainall/Nasr1`, branch `main`.
- Parent `main` SHA: `e08f1d34a09ac21ab7d1b9a8a733c86bf564a91c`.
- Existing asset UI: `src/components/CustomerAssetsPanel.tsx`.
- Existing migrations: `20261109031735_customer_asset_registry_and_lifecycle.sql` and `20261109031915_customer_asset_history_tenant_visibility_and_status_guard.sql`.
- No additional database migration, RPC, table, policy, or project was created.

## Implemented in this source batch

- Added `src/components/CustomerMyDevicesPage.tsx` as a customer-only, read-only page with Auth readiness, Login fallback and workspace key `user.id + profileId + sessionRevision`.
- Added `src/routes/my-devices.tsx` for `/my-devices` and a customer service link labelled **أجهزتي وأصولي** from `/profile`.
- Reads the RLS-filtered `customer_assets` list without sending `customer_id` or `organization_id`; related product/order/invoice lookups use only source IDs already returned by the RLS-filtered asset list.
- Reads `customer_asset_events` without client tenant/customer filters and relies on the existing event RLS policy, including historical-owner visibility. The UI never renders the other owner's identity.
- Displays equipment name/manufacturer/model/serial, linked product/order/invoice references when readable, purchase/warranty/coverage dates, status, lifecycle and maintenance events, search, status filtering, loading/empty/error/warning states and refresh.
- No create/edit/delete, maintenance mutation or ownership-transfer action is available to the customer. Internal asset notes, prices, costs and margins are not selected.
- Updated the existing `REF-CUSTOMER-ASSET-001` row in the canonical acceptance matrix; no parallel task register was created.

## Route generation boundary

TanStack Start's existing Vite file-based router remains authoritative. The route file follows the existing conventions and the tracked `routeTree.gen.ts` was synchronized to the generator's current route/type shape so `/my-devices` is registered and type-addressable. The actual TanStack generator was **NOT_RUN** in this tool-only session (no online local execution device or repository shell was available); the first local Vite build must confirm the generator reproduces the same output.

## Verification boundary

- Source-anchor checks, route registration checks, forbidden-field/mutation checks and canonical CSV integrity passed during preparation.
- TypeScript, lint, production build, unit tests, Playwright/browser, real customer Auth, database/RLS negative tests and hosted acceptance: **NOT_RUN** on this SHA.
- No database operation or external deployment was performed.
- Acceptance matrix: `253` data rows; `253` unique task IDs; `0` malformed rows.

## NEXT ACTION

1. On the approved local source environment, run `npm run typecheck`, `npm run lint` and `npm run build`; confirm the TanStack generator preserves the new route tree.
2. Exercise `/my-devices` using an approved non-production customer identity: empty list, populated asset with/without source references, status/search/filter/refresh, event history, historical ownership events, and account A → sign-out → B reset.
3. P2 must independently accept current/historical owner visibility, cross-customer/cross-tenant denial, immutable event writes and grants on the approved Supabase project. DLV-001 and DLV-002 remain OPEN; no browser or server authorization PASS is claimed here.

---

# ACTIVE SESSION RESUME — 2026-11-09 — CUSTOMER / ADMIN ROUTE SCOPE CROSSWALK

> Precedence: Documentation-only consolidation of the current-main source audit. No application code is changed in this commit.

## Exact baseline

- Parent main SHA: 1a6130c37732446e5e9d9777a493f3f5b8dccada; parent tree: 9e1afe57f581883563b8bc55d9f9624563ddff1a.
- Core current-main source blobs:
  - AghbariApp.tsx: 6d1a21a189e9b5f5abc6397e9e7ab20a34034aab.
  - CustomerWorkflows.tsx: 699d255a99699c522e625bf8a97eabc395fb15e1.
  - CustomerOrders.tsx: 957b7a29b4d9282206cf341ad2218b873684eddc.
  - CustomerReturnsPage.tsx: c433b1e41362c4ae0a600ab2abb168fa5a9b3962.
  - CustomerNotificationCenter.tsx: ff558b89d684305de925dcef96dfd16dd42836c7.
  - CustomerServicePortal.tsx: d5c82b7fd57ed148a579ea5655828e134b07b45d.
  - CustomerCompanyMembers.tsx: 38a4bd7970e78a8d40c8ea7b45887c060d298778.
  - CustomerActivationInvitationPage.tsx: 917531504a04231f575f373967d31f3772f37749.
  - CustomerAccountPasswordPage.tsx: f45472a1febaa787cf2c47cc72a2de68ab912509.
  - profile.tsx: 287ebf367ac95ab6e985c28607aeb0c437991d48.
  - Storefront.tsx: f6cd1a174578ff760129493111a35070d2d35441.
  - AsyncExportCenter.tsx: 66dd370a03b363f6c2e4d4ee9f2be1759e8d3d18.

## Crosswalk consolidated into the sole acceptance matrix

- DLV-001 now records customer/storefront, account, order, return, notifications, customer service, company membership/invitations, activation, admin and export route/component/auth-scope relationships.
- DLV-002 now records which route families have source-level scope reset boundaries and defines remaining exact-SHA browser, page action, responsive, accessibility and server authorization acceptance.
- The source-level identity key is user.id + profileId + sessionRevision; AuthContext sets ready false during session refresh before it completes the new profile read. Existing server RPC/Edge/RLS contracts were not changed.

## Verification boundary

- Matrix integrity after update: 251 task records, 8 columns per record, 251 unique IDs.
- Route/component source mapping and source blob SHAs were directly fetched from current main.
- TypeScript/build/lint/unit/Playwright/browser/Auth-provider/database/SMTP/PWA-cache acceptance NOT_RUN on this SHA.
- DLV-001 and DLV-002 remain OPEN. This source crosswalk is not proof of screen runtime or server tenant security.

## NEXT ACTION

1. In the existing Bolt workspace, sync only after owner approval to current main; do not import or recreate a project.
2. On approved non-production identities, perform the matrix browser acceptance for the customer/admin route families and identity transitions.
3. P2 must reconcile callable RPC/Edge signatures, grants, migrations and negative tenant tests; P3 owns intelligent engine acceptance. Do not change those boundaries from P1.

---
# ACTIVE SESSION RESUME — 2026-11-09 — ADMIN APP SESSION-SCOPE RESET

> **Precedence:** Focused P1 admin workspace identity-scope repair. Existing routes, roles, screen components and service contracts are preserved.

## Exact source baseline

- Parent `main` SHA: `d29a08e503b472a14cd5afe844a611a2f265ea39`; parent tree: `d03e99646051605e7f1b00a6f917b00d4ab77116`.
- Changed file: `src/components/AghbariApp.tsx`; previous blob `890804a6bc1b56ab78b9576feb3c9e1365ebf32a`.
- `AdminApp` is now the Auth readiness boundary; it shows loading while AuthContext resolves, shows Login when signed out and mounts `AppContent` only for a verified user.
- Existing `AppContent` subtree is keyed by Auth user ID, profile ID and sessionRevision. This resets admin search results, record context, open order details, pending navigation state, notices, dialogs, drawers and page-local drafts when account/role/tenant scope changes.
- Existing `rolesCanAccessView`, `AdminWorkspaceAccess`, server RPC and database permission rules are unchanged.

## Acceptance matrix

- Updated DLV-002 next action/evidence with the admin account A → sign-out → B and role transition acceptance.
- Matrix integrity: 251 task records, eight fields per row, 251 unique task IDs.
- This is frontend lifecycle isolation, not a server authorization PASS.

## Verification boundary

- Source transformation checks and matrix parsing passed before write; exact source readback will be performed.
- TypeScript/build/lint/unit/Playwright/browser/Auth/DB tests NOT_RUN.
- No migration, RPC, RLS, grant, role, Auth identity, profile, or business data changed.

---

# ACTIVE SESSION RESUME — 2026-11-09 — CUSTOMER ACTIVATION RESULT SESSION ISOLATION

> **Precedence:** Focused P1 invitation result-state repair. Keeps the activation bearer token and existing server activation operation unchanged.

## Exact source baseline and repair

- Parent `main` SHA: `e15136778f214c2f854ebce2cb0a5b4f54651b56`; parent tree: `2afbdd6dd820a0ed18df52a8f1bc795ab8d59649`.
- Changed file: `src/components/CustomerActivationInvitationPage.tsx`; previous blob `944c349814d97e397ce190bd749fbf5353d5ccbb`.
- The page validates token format and waits for AuthContext readiness, signed-in user and customer role before mounting `CustomerActivationInvitationSession`.
- Activation result, busy and error state now belongs to a subtree keyed by user ID/profile ID/sessionRevision. It cannot persist across account or session transitions.
- The bearer token remains only as the route prop outside that subtree so the sign-in/registration return and same-session retry still work; the visible URL is scrubbed before the network request as before.
- Existing `acceptCustomerActivationInvitation(token)` client call and server verification are unchanged.

## Matrix and verification

- Updated only `P1-CUSTOMER-MANAGER-INVITATION-001` in the canonical CSV.
- Matrix remains 251 task records, eight fields each, 251 unique task IDs.
- Source readback will verify the identity key and retained activation RPC invocation.
- TypeScript/build/lint/browser/Auth-provider/database/SMTP acceptance NOT_RUN; hosted email delivery remains BLOCKED_EXTERNAL.
- No secret/token was generated, stored, changed or transmitted during this source edit; no identity or database operation occurred.

---

# ACTIVE SESSION RESUME — 2026-11-09 — CUSTOMER SERVICE AND COMPANY INVITATION SESSION ISOLATION

> **Precedence:** Focused P1 identity-state cleanup. Existing case/invitation service contracts and token handling preserved.

## Exact baseline and repairs

- Parent `main` SHA: `f4bdc7caccbb019c5eb95036416f1c1b96c69a12`; parent tree: `334054a1270ec23499e90758e50ccb01d38934ea`.
- `src/components/CustomerServicePortal.tsx` prior blob: `f76073e90cfdbe2a5a0087a8d678eb3fd0a82805`.
  - The authenticated customer `Workspace` is now keyed by verified user ID/profile ID/sessionRevision; its case list, selected case, messages, paging and drafts cannot persist into another user scope.
- `src/components/CustomerCompanyMembers.tsx` prior blob: `70903008b7d7e3bbf078c1e7fe5a14dc4a5f70d3`.
  - `CompanyInvitationAcceptancePage` keeps only the invitation token outside account-scoped state so the sign-in redirect can continue the same invitation.
  - `CompanyInvitationAcceptanceSession` is keyed by verified user ID/profile ID/sessionRevision; accepted company/role, loading and error state reset when identity changes.
- Existing `acceptCompanyInvitation` client call, service case/message RPCs, server roles, tenant policies, token hash and expiry remain unchanged.

## Acceptance matrix

- Updated existing COMPANY-001 and customer-service child leaf (where defined); did not create new task IDs.
- Matrix remains 251 records, eight fields per record, 251 unique task IDs.
- Invite acceptance, case/message tenant isolation, cross-company denial and replay remain runtime/server acceptance-pending.

## Verification boundary

- Source structure and matrix preconditions passed before write; exact blob and CSV readback will be checked after commit.
- TypeScript/build/lint/unit/Playwright/browser/Auth and database NOT_RUN.
- No migration, RPC, RLS, grant, Edge Function, Auth identity, profile, role or business data changed.

---

# ACTIVE SESSION RESUME — 2026-11-09 — ADMIN ROUTE-TO-VIEW TRACEABILITY

> **Precedence:** Documentation-only source crosswalk. No application or permission policy changes.

## Exact main and source references

- Parent `main` SHA: `4f8c438724784edad41a2b02a077fa04d12edb39`; parent tree: `ef7559a507bf0aa67869215db997fcf1f73a713d`.
- `AghbariApp.tsx`: blob `890804a6bc1b56ab78b9576feb3c9e1365ebf32a`.
- `routeTree.gen.ts`: blob `ccb664f8d5af9a38e1c1c51c89a03b82e42c5dce`.
- `admin-access-matrix.ts`: blob `9ccea0f9f5d03d78bb1b70b714aaa32c00c750f5`.

## Admin source crosswalk result

- 23 `adminPaths` view IDs map to 23 generated AdminApp route registrations with matching path and `initialView` semantics.
- The generated tree contains 24 admin route imports because `/admin/exports` is a distinct standalone export center, not an AdminApp view. It now links from Data Center and uses the shared `data` page-access policy for UI admission.
- AdminApp reuses `rolesCanAccessView` for command and direct-route guards; existing shared `ADMIN_NAV_GROUPS` remains the source for menu grouping.
- Canonical matrix DLV-001 now records this crosswalk and preserves the separate checkout client route→RPC→order-detail chain.

## Verification boundary

- The 23 view/path pairs and 24 generated admin imports are source-level registration evidence only.
- No route-wide browser, responsive RTL/keyboard, page-action, Auth-role fixture, RPC/Edge grant, tenant-isolation or production acceptance was run.
- DLV-001 and DLV-002 remain OPEN; structural route presence does not close either gate.

---

# ACTIVE SESSION RESUME — 2026-11-09 — PASSWORD FORM SECRET-STATE ISOLATION

> **Precedence:** Focused P1 authentication UI repair. Preserves the existing Supabase Auth password mutation boundary.

## Exact source baseline and repair

- Parent `main` SHA: `e189785d007154d0b73888cab49941238972daf7`; parent tree: `badd016588e22b91e3ca369c56a07e3e0886699f`.
- Changed file: `src/components/CustomerAccountPasswordPage.tsx`; previous blob `5a8203c67266189fc999019e7257d1f03e154a93`.
- Defect: password/confirmation values, visibility toggle, busy/in-flight guard and feedback lived in the outer page component before AuthContext readiness was checked.
- Repair: the outer page now verifies readiness/login first; all secret input and action state lives inside `CustomerAccountPasswordWorkspace`, keyed by verified Auth user ID, server profile ID and sessionRevision. An Auth boundary or account transition unmounts and clears the old password form.
- Existing `supabase.auth.updateUser({ password })`, 8-character/no-whitespace validation, request single-flight guard and returned-user-ID acknowledgement are unchanged. No app database writes or password fields are introduced.

## Acceptance matrix

- Updated only `DLV-006-ACCOUNT-PASSWORD-CHANGE-001` in the canonical CSV.
- Added exact requirement to clear both secret fields and feedback on SIGNED_IN/USER_UPDATED/TOKEN_REFRESHED and account A → sign-out → B transitions.
- Matrix integrity: 251 task records, eight columns per record, 251 unique IDs.
- Supabase Auth provider and browser acceptance remain pending.

## Verification boundary

- Source-anchor and structural CSV checks passed before write; exact source readback will be performed after commit.
- TypeScript/build/lint/unit/browser/Auth provider/database NOT_RUN.
- No Auth identities, passwords, profile records, migrations or database grants were changed.

---

# ACTIVE SESSION RESUME — 2026-11-09 — NOTIFICATION AUTH-READY MOUNT GUARD

> **Precedence:** Follow-up to the customer workspace session-scope repair. Prevents the notification inbox from mounting or issuing a read with the previous user while AuthContext is between identities.

## Exact source repair

- Parent `main` SHA: `4f459f678c958cc48ec231bcb1157b92c89fd829`; parent tree: `6339be2d249c6b4e1fb8abf58a3727ae1e78842c`.
- Changed file: `src/components/CustomerNotificationCenter.tsx`, previous blob `fcc39e2f4ded87d712abee1ab479d6f51140b811`.
- The outer page now waits for `AuthContext.ready`, shows the existing Login component for signed-out users, and mounts the keyed notification workspace only after a verified user is available.
- Workspace key: current user ID + profile ID + sessionRevision. This clears older notification pages, filters, search, read/action state and errors on account transitions.
- No fetch/mark-read RPC, server permission or tenant policy was changed.

## Acceptance and verification boundary

- Updated only `DLV-015-NOTIFICATION-PROFILE-SCOPE-001` in the canonical matrix.
- Matrix remains 251 task rows, eight columns each, 251 unique task IDs.
- Exact source readback will verify the new gate and blob. TypeScript/build/lint/browser/Auth/database tests remain NOT_RUN.
- Server list/mark-read tenant authorization remains P2 acceptance-pending.

---

# ACTIVE SESSION RESUME — 2026-11-09 — CUSTOMER WORKSPACE SESSION-SCOPE ISOLATION

> **Precedence:** Focused P1 identity-state isolation across existing customer workspaces. Existing routes, service RPCs, pagination, idempotency and authorization contracts are preserved.

## Exact source baseline

- Repository: `Report-Engainall/Nasr1`, branch `main`.
- Parent SHA: `622bec7eab7d2d3210141538ac19059992b3d60d`; parent tree: `d9b395440373faf5c6ec903c4533e648a3625215`.
- Changed source:
  - `src/components/CustomerWorkflows.tsx` — shared invoice/statement/payment/quote/reorder/barcode Gate keys child state by Auth user ID/profile ID/sessionRevision.
  - `src/components/CustomerOrders.tsx` — shared order list/detail Gate uses the same identity key.
  - `src/components/CustomerReturnsPage.tsx` — readiness/login/staff gates run before an identity-keyed return workspace; record/filter/cursor/print state is local to that scope.
  - `src/components/CustomerNotificationCenter.tsx` — list/older-page/filter/read/action state is in a keyed workspace.
  - `src/components/CustomerCompanyMembers.tsx` — member/invitation workspace is keyed by user/profile/session revision.
- Service/RPC names, payloads, tenant scope logic, mutation and idempotency contracts are unchanged.

## Acceptance matrix

- Updated existing leaves for order history, customer return history, notification inbox and company workspace where present.
- Matrix remains 251 records, eight fields each, 251 unique task IDs.
- Runtime/browser/server-authorization checks remain pending; source isolation is not a tenant-security PASS.

## Verification boundary

- Exact source transformation anchors and matrix structural checks passed before write; fetch-back will validate all changed blobs.
- TypeScript/build/lint/unit/Playwright/browser/Auth provider/DB tests NOT_RUN.
- No migration, RPC, RLS, grant, Edge Function, Auth identity, profile, role or business data changed.

## NEXT ACTION

1. Test customer A → sign-out → customer B on /orders, /returns, /notifications, /quotes, /invoices, /statement, /payments and /company/members using approved non-production accounts; confirm no old rows, print content, filters, invite URL, busy state or idempotency data survives.
2. Verify customer/staff transitions and exact server RPC foreign-profile denial. Keep server acceptance separate from frontend identity-keying.
3. Continue remaining route/feature crosswalk without rebuilding customer workflows.

---

# ACTIVE SESSION RESUME — 2026-11-09 — ASYNC EXPORT ROUTE ACCESS AND SESSION ISOLATION

> **Precedence:** Focused P1 UI/navigation repair. Reuses the existing export route, service client and shared page-access policy; no database or worker contract changes.

## Exact source baseline

- Repository: `Report-Engainall/Nasr1`, branch `main`.
- Parent SHA: `dbf3827dcfc2acfb314913dfcd7a310e036e757f`; parent tree: `47162ba56642e5be4bf42d8e4829d03a724165c2`.
- Changed application files: `src/components/AsyncExportCenter.tsx`, `src/components/AghbariApp.tsx`.
- Previous blobs: AsyncExportCenter `261ebec7820c3c54ed11e0115ec4ce87590ad928`; AghbariApp `05d315059a7d5cbdf9f17be28639de2bfc91dd47`.

## Confirmed gap and P1 repair

- `/admin/exports` existed as a registered file route mounting `AsyncExportCenter`, but was absent from Data Center UI and did not use the shared admin page-access guard.
- Data Center now exposes a link to the existing export route only when `rolesCanAccessView(user.roles, "data")` allows the current role.
- Direct route entry now waits for AuthContext readiness, sends signed-out users to Login and denies roles not allowed for the existing `data` view. This is UI gating only; server RPC/Edge authorization remains authoritative.
- Export page state (job list, date filters, idempotency key, busy action and notices) now lives in a subtree keyed by Auth user ID, server profile ID and sessionRevision. Account/session changes unmount old export state before rendering the next identity.
- Existing request/list/cancel RPC and worker/download Edge calls are unchanged. No new export engine or role definition was added.

## Matrix and verification

- Updated only DLV-001 and DLV-002 in the canonical acceptance matrix; 251 records, eight fields, 251 unique IDs.
- TypeScript/build/lint/tests/browser and live RPC/Edge/tenant authorization were NOT_RUN.
- No SQL migration, RPC, grant, RLS, Edge Function, Auth identity or business data changed.

## NEXT ACTION

1. Verify Data Center link and direct `/admin/exports` route at mobile/desktop widths with approved non-production roles.
2. Switch account A → sign out → account B while an export job is visible; verify no prior job, date filter or retry key remains.
3. P2 proves server ownership, tenant, role, idempotency, worker lease/retry and signed-download boundaries; do not infer these from the UI gate.

---

# ACTIVE SESSION RESUME — 2026-11-09 — PROFILE SESSION-SCOPE ISOLATION

> **Precedence:** Focused P1 account-state isolation repair. Preserve profile editing through existing narrow RPCs, session revocation and personalization. No database contract change.

## Exact source baseline and repair

- Repository: `Report-Engainall/Nasr1`, branch `main`.
- Parent SHA: `d6904f37c3dd91e6f2a1475591ad1e45bf1ca2e9`; parent tree: `bebfd64dd513a8172466ef491294b1e01095dec5`.
- Changed application file: `src/routes/profile.tsx`.
- Previous source blob: `9fbb5d855c984e5e998659560827a406ffcbdbe4`.
- Defect: the profile editor/draft and session-action messages were held in the same mounted component across in-place Auth session changes.
- Repair: after AuthContext becomes ready, render `CustomerAccountProfileContent` beneath a key composed of verified Auth user ID, server profile ID and `sessionRevision`. A session transition returns the route to its readiness state and unmounts the old scope; the next verified user receives a new state subtree.
- Existing `get_my_customer_account_profile` / `update_my_customer_account_profile` RPC calls and optimistic `updated_at` guard remain unchanged. No direct table writes or role/policy changes were added.

## Acceptance matrix

- Updated only `DLV-006-CUSTOMER-PROFILE-OVERVIEW-001` in the single canonical CSV.
- Added customer A → sign out → customer B and customer/staff transition acceptance, including no prior draft or feedback leakage.
- Matrix integrity: 251 task records, 8 fields per record, 251 unique IDs.
- Profile RPC migration/signature/grant proof remains P2-pending; no server authorization PASS is claimed.

## Verification boundary

- Source transformation anchors and matrix structural checks passed before write; exact blob and matrix read-back will be checked after commit.
- TypeScript, Vite build, lint, tests, Playwright, browser, Auth provider and database were NOT_RUN.
- No schema, migration, RPC, RLS, grant, Edge Function, Auth identity, profile, role or business data changed.

## NEXT ACTION

1. On an approved non-production browser, test customer A → sign out → customer B and customer/staff transitions; confirm no state from the prior identity is rendered.
2. P2 must map and verify the exact source migrations/signatures/grants for the two customer-account-profile RPCs.
3. Continue DLV-001 functional mapping and DLV-002 route acceptance without rebuilding existing screens.

---

# ACTIVE SESSION RESUME — 2026-11-09 — DLV-001 CHECKOUT TRACE AND P2 MIGRATION GAP

> **Precedence:** Adds one source-verified checkout trace to the single acceptance matrix. It does not close DLV-001 or DLV-004 and does not change the application source.

## Exact baseline

- Repository: `Report-Engainall/Nasr1`, branch `main`.
- Parent `main` SHA: `be325f319a3aad1b165fca4f47c021b3e5a08632`.
- Source checkout implementation SHA: `be325f319a3aad1b165fca4f47c021b3e5a08632`.
- Checkout route blob: `298ca2fdefa9a4e8394ae3f3d2fe51203843542f`; order detail route blob: `1188dac61e0caa07a4762287c342c687e2e6878a`.
- `Storefront.tsx` blob: `f6cd1a174578ff760129493111a35070d2d35441`.

## Functional trace recorded

- `/checkout` → `src/routes/checkout.tsx` → `Storefront(initialView="checkout")` → `Checkout.submit`.
- Customer cart is saved/read back through `saveCustomerCart` before submission.
- Mutation client invokes `submit_customer_order` with canonical line payload, customer/contact/payment fields, optional delivery-address ID and a profile-scoped idempotency key.
- Client accepts only `id` and `order_number`; responses containing `total_amount`, `unit_price` or `line_total` are rejected.
- Confirmed result navigates to the existing `/orders/$id` route, which renders `OrderInvoice`. No second order mutation is introduced.
- This proves the current client route/service chain only. It does **not** prove the RPC's server grants, SECURITY DEFINER/search_path, tenant derivation or database behavior.

## Unresolved P2 source-mapping gap

- The current repository tree contains only two SQL migration files; neither defines `submit_customer_order`.
- The API/RPC contract register does not give this RPC an exact callable signature/grant/migration/test entry.
- Prior cursor's larger live migration ledger is not a checked-in source migration and cannot replace source provenance.
- No migration, grant, RLS, RPC or database state was changed. Keep this mapping/authorization/test gap OPEN for P2 reconciliation.

## Acceptance / verification

- Only the existing canonical acceptance matrix was edited; DLV-001 and DLV-004 remain OPEN / ACCEPTANCE_PENDING.
- Matrix integrity after edit: 251 records, 8 fields each, 251 unique task IDs.
- Current checkout route/build/runtime tests NOT_RUN; no package `test` script or current checkout component test is present.
- Do not treat a client RPC invocation as proof of server authorization or database acceptance.

---

# ACTIVE SESSION RESUME — 2026-11-09 — CUSTOMER CHECKOUT SUCCESS ROUTE RECOVERY

> **Precedence:** This checkpoint records a focused P1 source repair plus the corresponding row in the single canonical acceptance matrix. No database or P3 engine changes were made.

## Source baseline and exact implementation

- Repository / branch: `Report-Engainall/Nasr1` / `main`.
- Parent `main` SHA: `5ce98b7c2c1fdb77d92d3c2bf9305ab0b3a80f11`; parent tree: `8df058e49c67656b1c776313284408a1c3df143a`.
- Changed application file: `src/components/Storefront.tsx`.
- Previous blob: `15d37d6533c86625f700119b361cdfb3a4e63773`; new blob: `f6cd1a174578ff760129493111a35070d2d35441`.
- Confirmed defect: successful checkout changed to `view='confirm'` in React-local state, leaving URL `/checkout`; order ID/number lived only in component state, so reload/direct URL could not recover the confirmation state and browser Back could reopen the checkout route.
- Repair: after the existing server create operation returns the order ID, clear the cart and navigate with `replace: true` to the existing `/orders/$id` route. The existing route loads `OrderInvoice` from the order ID. Removed only the transient confirmation state, its two local state variables and the now-unreachable local-only confirmation component.
- The create-order API, idempotency key, server-side validation, RPC, migrations, price handling and tenant authorization are unchanged. No second order submission is triggered by this navigation.

## Acceptance matrix

- Updated only the existing `DLV-004` row in `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`.
- Recorded the exact source change and the specific required browser acceptance: successful order ID route, reload/direct URL recovery, Back behavior and no duplicate create request.
- Matrix integrity after edit: 251 task records, eight columns per record, 251 unique IDs.
- `DLV-004` remains `ACCEPTANCE_PENDING` pending runtime proof; no claim of database or browser acceptance.

## Verification boundary

- Confirmed by source transformation checks: all local-only confirmation state references removed; navigation now targets the existing `/orders/$id` route with `replace: true`.
- Package script check: `package.json` has no `test` script. The current tree contains no checkout component test; no new un-runnable test harness was added.
- TypeScript, Vite build, lint, Vitest, Playwright, browser, Auth, database and Bolt preview are NOT_RUN on this SHA.
- No migration/RLS/RPC/policy/Edge/Auth/business data changes. No Bolt, Vercel or Lovable usage.

## NEXT ACTION

1. Run TypeScript/build and a focused checkout → order-detail direct URL/reload/back test on the current SHA in the existing controlled non-production preview.
2. Keep DLV-004 open until same-order/same-key recovery and no-duplicate-submit behavior are verified at runtime.
3. Continue DLV-001 functional crosswalk in the existing matrix and DLV-002 route acceptance. Do not rebuild completed return/order/customer/intelligence screens.

---

# ACTIVE SESSION RESUME — 2026-11-09 — P1 SOURCE-EVIDENCE CORRECTION AND DLV-001 TRACEABILITY

> **Precedence:** This checkpoint records a read-only source audit and documentation corrections. The application source tree was not changed. Continue from the actual live `main` head after this documentation commit; preserve existing screens, P2 contracts and P3 engines.

## Exact source baseline and findings

- Repository / branch: `Report-Engainall/Nasr1` / `main`.
- Verified parent `main` SHA: `88caeb15ba5da7ee8a3a05a17c8239ff567e68d6`; tree SHA before this documentation update: `b29ab8650fd40a8e9db43cbe0edab127bf4ff0d2`.
- Current P1 route synchronization/access guard remains in `src/components/AghbariApp.tsx`, blob `05d315059a7d5cbdf9f17be28639de2bfc91dd47`; no duplicate implementation was introduced.
- Mobile drawer focus repair is already present in that same current source file. Its history includes commit `05148d4683878e4b9c9b178a9261c21d88135433`, which avoids waiting on descendant hover animations and adds a focused regression. The matrix's earlier focus-blocked labels were stale as to source implementation; current-head browser reacceptance is still NOT_RUN.
- `REF-NL-ADMIN-ASSISTANT-057` was stale: the existing `IntelligenceWorkspace.tsx` imports and renders `NaturalLanguageAssistant` with invoice and purchase-order callbacks. The panel has Arabic input and response/error/clarification UI. This confirms P1 mounting only; P3 resolver behavior, RPC authorization/data, database and runtime remain acceptance-pending. No assistant or engine was rebuilt.
- Route inventory remains structural evidence only. No inference that 70 registered imports equal 70 accepted screens is made.

## Canonical matrix corrections

- Only `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv` is used.
- Corrected the next action of `DLV-001` so it directs functional requirement-to-screen/component/service/RPC/authorization/migration/test/evidence tracing, not DLV-002 route acceptance.
- Corrected nine stale `P1_MOBILE_FOCUS_BLOCKED` records to reflect the merged source fix while explicitly leaving current browser reacceptance pending.
- Corrected `REF-NL-ADMIN-ASSISTANT-057` from “panel not mounted” to “P1 panel mounted; runtime/database acceptance pending.”
- Matrix was strictly re-parsed after edits: 251 task records, eight fields per record, 251 unique task IDs. DLV-001 and DLV-002 remain OPEN.

## Verification boundary

- Confirmed by GitHub source read-back: current route guard/source fix, drawer focus implementation, assistant export/import/render and component UI source.
- NOT RUN on the current application SHA: TypeScript, Vite build, lint, unit tests, Playwright, route-wide browser, authenticated tenant browser, Bolt preview or production acceptance.
- No app code, migration, RLS, RPC, policy, Edge Function, secret, Auth identity, business data or deployment changed. No Bolt, Vercel or Lovable session was used.
- This checkpoint and its matrix changes are documentation-only. The resulting documentation commit SHA is the handoff evidence; fetch `main` again before any subsequent write.

## NEXT ACTION

1. Continue DLV-001 functional edge mapping in the existing matrix, not identifier counting. Keep every unproven edge OPEN.
2. Continue DLV-002 source inspection route-by-route, then reserve browser/device acceptance for the existing Bolt preview after sync and approved non-production identity are available.
3. Continue P1 implementation only when a concrete remaining UI defect is shown by source. Do not modify P2 database/authorization or P3 engine logic, and do not rebuild existing workflows.

---

# ACTIVE SESSION RESUME — 2026-11-09 — P1 ADMIN ROUTE SYNCHRONIZATION + DIRECT-ROUTE ACCESS GUARD

> **Precedence:** This checkpoint records only the verified P1 source repair below. It does not close DLV-002, DLV-001, or the application release gate. Continue from live `main`; preserve all existing screens and service contracts.

## Canonical source and exact changes

- Repository / branch: `Report-Engainall/Nasr1` / `main`.
- Application source commit: `f1211eb1dd3589d327ad5cd7ec609c324161eb2b`.
- Preceding focused route-sync commit: `ffe567ef6eefa84ef44c1c7933c8228e77ea36e7`.
- Changed application file: `src/components/AghbariApp.tsx` only.
- The existing `AdminWorkspaceAccess` now receives `runAdminCommand` instead of local `setView`. Internal workspace actions therefore go through the existing TanStack route transition, keeping URL and visible screen aligned and retaining the current pending-order navigation guard.
- `runAdminCommand` now checks the shared `rolesCanAccessView` policy before navigating. `AdminWorkspaceAccess` applies the same policy when an admin route is opened directly, and presents an accessible denial message with an allowed fallback destination. The source policy in `src/lib/admin-access-matrix.ts` was reused unchanged; no role definition, RPC, RLS or database authorization was modified.
- The updated application file was fetched back from GitHub. Verified source blob: `05d315059a7d5cbdf9f17be28639de2bfc91dd47`. Read-back checks confirmed the policy import, direct-route guard, command guard, fallback action and route-synchronized navigation callback.

## Single acceptance matrix updated

- Updated only the existing `DLV-002` row in `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`; no parallel checklist was created.
- Matrix documentation commit: `65a90f8e0ae4d1a2040837289f640a3aa130eaed`.
- Re-read and parsed the saved matrix after the update: 251 task rows, exactly 8 fields per row, 251 unique task IDs.
- `DLV-002` deliberately remains `OPEN`. The 70 generated route imports are a structural route inventory only, not evidence that all screens render, connect, authorize or pass browser acceptance.

## Verification boundary

- Confirmed: the two source commits exist on `main`; changed source was fetched back; the target code constructs passed the explicit source read-back checks; the acceptance matrix passed structural parsing after its update.
- NOT RUN on the current application SHA: TypeScript, Vite build, lint, Vitest, Playwright, route-wide browser, authenticated browser, Bolt preview and production acceptance.
- An attempt to clone the repository for local checks was blocked because this execution environment could not resolve `github.com`. This is a tooling/network blocker, not a test failure and not a PASS.
- No migration was applied or replayed; no database, Auth user, profile, role, warehouse, category, product or other business data was changed; no RLS/grant/policy changed; no Edge Function was deployed; no secret or credential was generated or committed; no Bolt/Vercel deployment or paid resource was intentionally used.
- Preserve the live state described in the prior checkpoint: canonical Supabase project `aghbari-commerce-nasr1`; catalog publication remains disabled until real approved categories/products and a valid active warehouse exist; first-admin provisioning remains owner-controlled and blocked on approved email/name, Edge secret and verified invitation delivery.

## NEXT ACTION — continue P1 body without rebuilding

1. Sync the existing Bolt workspace from current `main`; do not import a new project or recreate it. Do not change synchronization direction or overwrite newer GitHub work.
2. On a controlled non-production fixture, verify internal links change the browser URL, back/refresh restore the intended screen, and direct links to admin-only routes are denied for staff roles that lack those capabilities. Verify finance-only and customer-manager-only access boundaries.
3. Continue DLV-002 route acceptance at 360px and 1280px: direct URL + navigation for each registered customer/admin route, RTL, keyboard/focus, loading/error/empty/unauthorized/retry states, and actual destination/action behavior. Obtain an owner-approved non-production Auth identity before authenticated tenant tests.
4. Continue only with concrete P1 screen gaps that source inspection confirms. Reuse existing CustomerReturnsPage, order amendment/history workflow, AccountPersonalizationSettings, TaskCenter/TaskQualityReviewCenter, GeneralLedgerWorkspace, ExecutiveLiquidityCommandCenter, replenishment and existing intelligence panels; do not rebuild any of them. P2 database/RPC/migration gates and P3 intelligent engines remain in their assigned ownership.
5. Keep `DLV-001` and `DLV-002` open until exact-SHA mapping and browser/runtime evidence are actually recorded. Do not declare the application complete based on route count or source presence.

---

# ACTIVE SESSION RESUME — 2026-11-08 — LIVE SUPABASE / AUTH / DLV-002 EVIDENCE CORRECTION

> **Precedence:** This checkpoint supersedes all earlier NEXT_ACTION text below. The previous implementation remains intact. Continue from the actual current `main` head; do not replay completed source work or migrations.

## Canonical repository and checkpoint SHAs

- Repository / branch: `Report-Engainall/Nasr1` / `main`; the archive branch remains read-only.
- Actual `main` SHA at this session's start: `419eec305fc57a355230c7cecfda6402d1b63ebd`.
- Documentation-only commit after start: `bf60ab21faeb890c48b3ab361f41413ab27ac86b` — documented server-only `SUPABASE_SERVICE_ROLE_KEY` and Edge-only `NASR1_BOOTSTRAP_SECRET` as blank placeholders in `.env.example`; no real credentials were added.
- Documentation-only commit after that: `5d6cb50157b4b6a5e8ce1b09ce0a199a40db7c24` — corrected the stale DLV-002 Playwright status in the single canonical acceptance matrix.
- `main` SHA immediately before this cursor update: `5d6cb50157b4b6a5e8ce1b09ce0a199a40db7c24`. This cursor update itself creates the next documentation-only commit; fetch `main` once at the beginning of the next session.
- Application source baseline remains `76062430159d619851c46a246ce54fefd87d1986`; no application source code was modified in this continuation.
- No change was made to `Nasr1-Backup` or the archive branch.

## Live Supabase state rechecked in this session

Canonical project: `aghbari-commerce-nasr1`, ref `tfdwtuwkdddnzgyhcoyy`, URL `https://tfdwtuwkdddnzgyhcoyy.supabase.co`.

- Project status: `ACTIVE_HEALTHY`; PostgreSQL `17.11`.
- Migration ledger: exactly **273** records; latest version `20261108194404`, name `20261108194230_first_admin_bootstrap_rpc`. Do not replay any of them.
- Current operational counts from a live read-only query: one active organization; Auth users 0; profiles 0; roles 0; active warehouses 0; categories 0; products 0.
- `storefront_publication_config` is still disabled (`is_enabled=false`, `warehouse_id=NULL`). This is intentional while the real warehouse/catalog is empty. Do not enable it, seed demo rows, or choose an arbitrary warehouse.
- Live function inventory confirms:
  - `public.get_current_tenant_context()`: exact zero-argument signature, returns JSONB, SECURITY DEFINER with empty search_path; execute permitted to `authenticated` and `service_role`, denied to `anon`.
  - `public.get_public_storefront_categories()`: the narrow six-column public category contract; `anon` execute permitted, authenticated direct execute denied by the intended policy.
  - `public.bootstrap_first_admin_profile(uuid,text,text)`: service-role-only, checks a matching invited/verified Auth identity, exactly one active organization and absence of an existing admin/profile before creating the profile and admin role.
- PostgREST schema cache reload was confirmed at `2026-11-08T20:31:09.199522Z`: 145 relations, 144 relationships and 349 RPCs. A subsequent recent-log query returned no matching `PGRST202` / `get_current_tenant_context` error entries. This supports the cache-refresh correction but does **not** prove a successful Bolt browser request; no Bolt preview request was captured.
- Edge Functions deployed in the canonical project: **0**. The source `supabase/functions/bootstrap-first-admin/index.ts` exists and was inspected; it has one-time secret authentication, a 4096-byte bounded body, canonical URL pinning, invitation + guarded RPC provisioning, and compensating cleanup. It is not deployed and cannot run yet.
- The first admin has **not** been created. Required owner-controlled prerequisites remain: approved owner email and full name; a generated high-entropy `NASR1_BOOTSTRAP_SECRET` (source requires at least 32 characters) stored only in Supabase Edge Function secrets; and configured/verified Auth invitation email delivery. Do not generate a persistent secret in chat, create an Auth identity, or grant roles through SQL.
- `.env.example` now documents empty placeholders for `SUPABASE_SERVICE_ROLE_KEY` (trusted server only) and `NASR1_BOOTSTRAP_SECRET` (bootstrap Edge Function only). The public `VITE_SUPABASE_URL` remains pinned to the canonical URL. Values are blank by design; the publishable key must be copied from the canonical project's enabled key in the host's environment, never into this file or GitHub. Never prefix the service-role key or bootstrap secret with `VITE_`.

## Auth / storefront diagnosis and current evidence

- The application invokes `supabase.rpc('get_current_tenant_context')` without arguments in `src/lib/supabase.ts`; the database function signature matches exactly. Do not add overloads, dummy arguments, tenant fallbacks, or broader grants.
- The app code has canonical URL guards in browser/server clients; the browser client rejects an `sb_secret_` key. The client validates the URL but cannot prove that a configured publishable key is paired with that URL until the real Bolt runtime request is inspected.
- Session loading verifies the stored token with Auth `getUser()` before `ensure_profile`, rechecks the user identity around the profile RPC and invalidates auth-scoped state at session boundaries. Do not weaken this flow to suppress the old identity mismatch message.
- Guest category reads use the allowlisted public category RPC; guest product pages use the existing paginated catalog RPC. The store remains intentionally unpublished. An empty public category result is expected with zero real categories.
- No authenticated runtime session exists in the database, so no real authenticated tenant-context or first-admin login test was possible.

## DLV-001 / DLV-002 acceptance record

- The sole canonical matrix remains `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`; no parallel scorecard was created.
- After the DLV-002 status correction, the matrix was reparsed: **251** task rows; exactly **8** fields per record; **251** unique task IDs. DLV-002 remains `OPEN`.
- DLV-002 now explicitly records that P2 Playwright run `42183688281` completed **FAILURE** on old SHA `17e49830373aec2b9b8a7c8eb882cd530c00778a` (public browser assertions failed, including price-fixture mount and decision-board checks; authenticated E2E skipped). Run `42185902622` also completed **FAILURE** on `bbcd6d7647abd84a183bb8ebc779ecef88830c94`. Commerce run `42186211708` completed **FAILURE** during unit tests on `9591f074d6266a3f2fca626d419bcf99ca9346b5`, before later build/lint/database/browser steps. P1 typecheck run `42183802484` succeeded only on older SHA `6e9f2aa65455228c8ad3508d8d360d4fbc159d71`.
- Those historical E2E/workflow files were removed from the current application source tree in later commits. Do not restore the old test harness/workflows wholesale, and do not claim those historical checks passed on current `main`.
- Static route inventory check: `src/routeTree.gen.ts` contains 70 unique route imports. The current `/help` route is present in the generated route tree, global navigation and storefront footer. These are source-level facts only; no route-wide browser acceptance was run.
- DLV-001 remains `OPEN` for functional requirement-to-screen/service/RPC/test evidence. Structural matrix integrity and identifier crosswalk do not mean functional acceptance is complete.

## Verification boundaries — do not overclaim

- Confirmed this session: actual `main` head; canonical project identity/status; 273 migration count/latest version; operational record counts; publication-disabled state; exact RPC signatures/grants; zero deployed Edge Functions; latest schema-cache load; no matching recent PGRST202 entries in the queried log window; matrix structural integrity; 70 unique route imports; the actual terminal statuses of the historical CI jobs listed above.
- NOT RUN on current `main`: TypeScript, Vite build, lint, Vitest, Playwright, authenticated browser, Bolt preview, invite/SMTP flow, Edge deployment, production release tests.
- No production data, Auth users, profiles, roles, warehouses, categories or products were created or modified. No migration was applied/replayed. No grants/RLS/policies changed. No Edge Function deployed. No publishable/service-role/bootstrap secret values were committed. No Bolt/Vercel paid usage was intentionally triggered.
- The GitHub commits in this continuation change only `.env.example`, the canonical acceptance CSV, and this execution pointer; no product screen or P3 engine was rebuilt.

## NEXT_ACTION — exact continuation

1. Refresh the existing Bolt workspace connected to `Report-Engainall/Nasr1` from the latest `main`; do not import a new project or rebuild from scratch. Hard-refresh the preview.
2. In Bolt's environment settings, set `VITE_SUPABASE_URL=https://tfdwtuwkdddnzgyhcoyy.supabase.co` and the enabled publishable key obtained from this same Supabase project. If server-side routes need Supabase, set `SUPABASE_URL` and the public key server-side; set `SUPABASE_SERVICE_ROLE_KEY` only for explicitly trusted server operations. Never put either privileged value in a `VITE_*` variable or GitHub.
3. Capture one actual Bolt preview request for the tenant-context RPC and inspect request host/project ref, RPC path, `apikey` project pairing, and authenticated token identity. Do not share the key or token. If `PGRST202` recurs, compare that captured request with the live no-argument function and cache state before making any database change.
4. First-admin provisioning is blocked until the owner supplies the approved email and full name, stores a generated 32+ character bootstrap secret in Supabase Edge Function secrets, and confirms Auth invitation email delivery. Then deploy the existing `bootstrap-first-admin` function through the authorized Supabase environment, invoke once, accept the email invitation, and verify the resulting tenant context. Do not fabricate credentials or create admin records manually.
5. Keep public storefront publication disabled until real categories/products and an approved active warehouse exist. Only then use the authorized publication workflow and test anonymous catalog fields, pagination and hidden-price behavior.
6. Continue DLV-002 browser acceptance on the current candidate: direct and navigated route access, loading/error/empty/unauthorized/retry states, Arabic RTL, keyboard focus, mobile 360px and desktop 1280px. Keep DLV-001 OPEN until every required mapping has named exact-SHA evidence.
7. Do not replay the 273 migrations or restore old test harnesses wholesale. Add or run only a narrow, current-source, non-production test when its fixtures and runner can be executed without connecting to live customer data.

---

# ACTIVE SESSION RESUME — 2026-11-08 — AUTH / STOREFRONT RECOVERY + DLV-001 MATRIX REPAIR

> **Precedence:** This is the newest execution checkpoint. It supersedes earlier NEXT_ACTION lists below. Continue from this exact main SHA and do not replay completed work, old migrations, or prior investigations.

## Canonical state

- Repository / branch: `Report-Engainall/Nasr1` / `main`.
- Main application SHA before this checkpoint: `76062430159d619851c46a246ce54fefd87d1986`.
- Canonical Supabase project: `aghbari-commerce-nasr1`, ref `tfdwtuwkdddnzgyhcoyy`, URL `https://tfdwtuwkdddnzgyhcoyy.supabase.co`.
- Current live project observed ACTIVE_HEALTHY on PostgreSQL 17.11; migration ledger 273; latest `20261108194404`; public catalog currently contains 0 categories, 0 products and 0 active warehouses; Auth users/profiles/roles remain 0.
- Keep `main` as the only application and synchronization branch. Keep the archive branch read-only. Do not use the retired Supabase project or create/reset/reseed any database.

## Work completed in this continuation

### Auth/session and tenant scope

- `3a84752aa4718b2dcf9a3b79ada48331731f60d9` — `src/lib/auth.tsx`: session-boundary auth events now set readiness false before profile re-resolution; SIGNED_OUT clears user identity synchronously. This prevents the storefront from reading during the interval between an auth event and refreshed profile context.
- `5aca66607812361243b09c939e3772e8cde93c25` — `src/lib/auth.tsx`: `loadProfile()` verifies the stored session with Supabase Auth `getUser()` before `ensure_profile`, rechecks identity before/after the RPC, retries a bounded identity switch, and clears only an invalid local session. Network errors do not automatically sign the user out.
- `603c1298ab4e798cc2bdc58e924899202b840bb1` — `src/lib/supabase.ts`: retry the tenant-context read once after 300 ms only for PostgREST `PGRST202`; no client-supplied tenant fallback is introduced.
- Live database inspection confirms `public.get_current_tenant_context()` exists with the exact no-argument signature and JSONB return; it is SECURITY DEFINER with empty search_path; EXECUTE is true for authenticated and false for anon. Do not create an overload or replacement and do not broaden grants.
- Explicitly reloaded the canonical PostgREST schema cache with `NOTIFY pgrst, 'reload schema'`. The live PostgREST log confirms 145 relations, 144 relationships and 349 RPCs loaded at `2026-11-08T20:31:09.199522Z`. This is evidence of a live cache reload, not proof that a Bolt browser request succeeded.

### Public storefront publication state

- `8dcc0065d9b0538031d6d07127ecb348976bc8c9` — `src/lib/storefront-catalog.ts`: the expected `P0002 Public storefront tenant is not configured` response is now presented as an intentional unpublished-store state, not a generic server failure.
- The live `storefront_publication_config` singleton is disabled (`is_enabled=false`, `warehouse_id=NULL`). Migration `20261108000100_remove_initial_demo_seed` explicitly disabled public publication and says not to publish before real data. There are zero active warehouses, categories and products. This state must not be bypassed: do not enable public publication, manufacture sample records, or select an arbitrary warehouse. Re-enable only after real store data and a valid warehouse are approved and present.
- A rollback-only live probe as anon confirmed `get_public_storefront_categories()` is callable and safely returns zero rows. The paged public catalog correctly refuses while the publication singleton is disabled. This is expected under the current empty-store state.

### DLV-001 acceptance matrix integrity

- `76062430159d619851c46a246ce54fefd87d1986` — repaired the sole canonical file `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv` in place. No parallel matrix was created.
- The exact saved file was fetched again and strictly parsed: 251 unique task IDs, every row exactly eight columns, zero parser/quote errors, zero duplicate IDs, zero missing owner/status cells.
- Crosswalk: all 62 stable registry identifiers resolve — 18 DLV roll-ups, 23 REF requirements and 21 AGH umbrella mappings. DLV-010 duplicate roll-ups were consolidated with the earlier snapshot preserved as evidence. Historical continuation notes were retained in the owning task evidence fields. DLV-004, DLV-014, REF-AI-OPS-001 and the identified 7/9/10-column rows were normalized without marking runtime acceptance PASS.
- DLV-001 remains OPEN for functional traceability/acceptance. The roll-up remains NO-GO. Structural CSV integrity is not application completion.

## Verification boundaries — do not overclaim

- Confirmed: exact live RPC signature and grants; canonical PostgREST schema reload and 349-RPC cache log; public category RPC returns an empty result for anon without exposing internal tenant resolvers; publication-disabled condition is intentional; matrix strict parse and 62/62 registry crosswalk; each source commit and final main SHA.
- NOT RUN: TypeScript, Vite build, ESLint, Vitest, Playwright, authenticated browser, Bolt preview, SMTP/invite, Edge deployment, production release tests. No Auth users exist for a real authenticated session test.
- No business data, auth identities, profiles or roles were inserted or changed. No migration was applied/replayed. No RLS/grants were modified. No Edge function deployed. No keys/secrets added to GitHub. No Bolt/Vercel credits intentionally consumed.
- A previous Vercel status context is not evidence of a Nasr1 build/test pass.

## NEXT_ACTION — exact continuation

1. Sync/reload Bolt's existing `Report-Engainall/Nasr1` workspace from `main` at `76062430159d619851c46a246ce54fefd87d1986`; do not import/rebuild from scratch. Hard-refresh the preview after the source update.
2. Reproduce the authenticated storefront read once an owner-authorized Auth user exists. Verify the preview URL targets the canonical Supabase ref and its publishable key belongs to the same project; never request or transmit the key itself. Inspect actual request host, RPC path, Authorization token identity and `PGRST202` response if it persists. The source currently calls `get_current_tenant_context()` with no arguments, matching the live database function.
3. Verify session-switch sequence: old profile becomes unready, `getUser()` validates the token against the canonical Auth project, `ensure_profile` is bound to that user, and tenant-scope cache is invalidated. Do not invent Auth users or credentials for production.
4. Keep the public catalog unpublished until approved real categories/products and an active warehouse exist. Then enable the existing publication singleton through the authorized admin workflow and verify guest categories/catalog, price hiding, pagination and no tenant/warehouse identifiers in the payload.
5. Continue the next genuine DLV-002 leaf and DLV-001 functional crosswalk evidence in the existing matrix. Retain already-completed source work; do not rebuild product screens or P3 intelligence engines.
6. Only execute new migrations after comparing the live ledger and exact migration source, and only when a real remaining schema gap is demonstrated. Never replay the 273 existing migrations.

---

# ACTIVE SESSION RESUME — 2026-11-08 — DLV-001 SOURCE RECONCILIATION

> This checkpoint supersedes older NEXT_ACTION text below. Runtime work and live migrations recorded in the preceding active checkpoint are preserved unchanged.

## Canonical SHA and current documents

- Main SHA at the start of this documentation alignment: `6d1c7f4e210dd30a99adb41dc82f647eb498630b`.
- Previous runtime implementation SHA remains `1bc41a27ee63d94e762c293600d89bae636a9c96`; this alignment changes documentation and matrix only, not application code or database schema.
- Refreshed in place: `AGENTS.md`, `PROJECT_MEMORY.md`.
- Added to main: `docs/canonical/AGHBARI-REQUIREMENT-REGISTRY.md`, `docs/bolt-source-reconciliation/API_OPS_CONTRACT_REGISTER_2026-10-24.md`.
- Updated: this execution pointer and the one official acceptance matrix.

## DLV-001 reconciliation

- Stable requirement identifiers and primary matrix crosswalks have been recovered selectively from the read-only archive. The registry covers DLV-001 through DLV-018, umbrella AGH identifiers, procurement/settlement requirements and REF intelligence requirements. It contains definitions/crosswalks only; current statuses remain exclusively in the matrix.
- API-OPS register is restored at its canonical path as a refreshed current contract baseline. It records 349 observed PostgREST RPCs, 437 public-schema PostgreSQL routines (different catalogs), 273 live migrations, six Edge Function source entrypoints and zero deployed Edge Functions. Historic inventory numbers from October are not reused.
- DLV-010 had no aggregate row although DLV-010 child leaves existed; an aggregate roll-up has been appended to the existing matrix.
- DLV-001 remains OPEN. A bounded CSV inspection found 25 older rows that do not reliably parse as exactly eight columns, plus unquoted/malformed records. Consequently duplicate-ID cardinality, leaf denominator and numeric coverage percentage are not certified. No 100%/zero-unmapped/overall completion claim is made.
- The next DLV-001 task is a lossless repair and strict validation of the existing CSV, then explicit crosswalk reconciliation of all stable registry IDs to matrix leaves/roll-ups. Do not create a parallel matrix or scorecard.

## Live Supabase state (read-only recheck)

- Approved project `tfdwtuwkdddnzgyhcoyy`: 145 public relations (all RLS enabled), 273 migration records, latest `20261108194404`, four buckets.
- PostgreSQL catalog: 437 public-schema routines. PostgREST schema-cache log at `2026-11-08T19:44:05.657869Z` reported 349 RPCs.
- Operational state remains empty: Auth users 0, profiles 0, roles/admins 0; one active organization; branches 0, warehouses 0, categories 0, products 0.
- Six Edge Function sources on main; zero deployed Edge Functions.
- No database write/migration was made during this DLV-001 documentation alignment.

## Verification and limits

- Documentation references and current contract baseline are restored on main; no runtime files or database routines changed.
- No TypeScript build, lint, Vitest, Playwright, Bolt runtime, SMTP/invite, Edge deployment or production release test was run.
- Previously applied public categories and first-admin migrations remain applied; do not replay.
- No Auth users/business records were created. No keys/secrets were added to GitHub. No paid AI, Bolt or Vercel work was intentionally initiated.

## NEXT_ACTION — exact continuation order

1. Repair the 25 identified CSV integrity defects in the existing matrix without changing requirement meaning. Strict-parse every record into exactly eight columns; validate unique task IDs, explicit status values and no contradictory duplicates.
2. Crosswalk every stable registry ID to at least one canonical matrix task/leaf. Add a new leaf only where the master specification/approved addendum has no existing equivalent.
3. Only after the CSV is structurally valid, compute mapped/total denominator, unmapped count, duplicate count and contradiction count. Keep evidence in DLV-001 row/state; no new coverage file.
4. Run exact-SHA parser tests, TypeScript and build when a free runner is available. Do not use a Vercel deployment as a build substitute or consume Bolt credits.
5. Continue DLV-002 nonempty-fixture and responsive/browser acceptance after public categories contract is proven. Verify authenticated same-tenant behavior is unchanged.
6. Finish first-admin readiness only after owner approval of exact email/name and Auth invitation/SMTP verification. Configure bootstrap secret directly in Supabase Function secrets; deploy/call the one-time Edge endpoint only then.
7. Continue DLV-015 current-main callable RPC/Edge inventory and semantic authorization mapping. Source inventory counts are not semantic PASS.
8. Revalidate DLV-003–DLV-018 in the single official matrix and continue from the next true open leaf, preserving completed modules and P3 engines.

---

# ACTIVE SESSION RESUME — 2026-11-08 — PUBLIC STOREFRONT RPC + FIRST ADMIN BOOTSTRAP

> **Precedence:** This is the newest verified execution checkpoint. It supersedes the stale NEXT_ACTION entries in the earlier checkpoint below. Preserve all historical entries; do not replay their old migrations or repeat already completed code.

## Canonical repository and SHA chain

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Session starting SHA: `c1a4e97d9ab9856253564a75daa36a83ef053a63`.
- Latest implementation SHA before this documentation-only checkpoint: `1bc41a27ee63d94e762c293600d89bae636a9c96`.
- This session is exactly four commits ahead of the starting SHA and zero commits behind. No pre-existing route, component, product feature or test was deleted.
- Commits in order:
  1. `72ca1978d7d6de1e8e2da002ec9031f5e62062b4` — initial source of the public categories migration (subsequently renamed in the final tree to its applied version).
  2. `26cd44cbf2419d47bb6892823fd50071d968a0c2` — route anonymous product/category reads through public-safe RPCs; add strict parser and tests; update generated RPC type and guard.
  3. `3964fad06f977aa70f38135929505a06355c4c2b` — initial source of the first-admin bootstrap RPC migration (subsequently renamed to its applied version).
  4. `1bc41a27ee63d94e762c293600d89bae636a9c96` — add the trusted first-admin Edge Function source and configuration; align migration filenames to the applied live migration versions.
- Final changed paths from the exact compare:
  - Modified `src/lib/api.ts`.
  - Modified `src/lib/supabase.ts`.
  - Modified `src/integrations/supabase/types.ts`.
  - Added `src/lib/storefront-categories.ts`.
  - Added `src/lib/storefront-categories.test.ts`.
  - Modified `supabase/config.toml`.
  - Added `supabase/functions/bootstrap-first-admin/index.ts`.
  - Added `supabase/migrations/20261108193554_public_storefront_categories_rpc.sql`.
  - Added `supabase/migrations/20261108194404_first_admin_bootstrap_rpc.sql`.
- Two initially created migration source filenames were renamed in the final tree to match the exact applied version IDs; these were the two new files from this session, not existing historical migrations.
- The previous checkpoint's canonical URL guard, browser/client/server pinning, secret-key rejection and AuthProvider configuration-message corrections remain intact.

## Live Supabase facts after this session

- Only approved project: `aghbari-commerce-nasr1`, ref `tfdwtuwkdddnzgyhcoyy`, URL `https://tfdwtuwkdddnzgyhcoyy.supabase.co`, status previously verified ACTIVE_HEALTHY, PostgreSQL 17.11.
- Live public schema still has 145 relations with RLS enabled; four storage buckets remain unchanged.
- Live migration ledger is now **273**. Newly applied records:
  - Version `20261108193554`, ledger name `20261108000300_public_storefront_categories_rpc`.
  - Version `20261108194404`, ledger name `20261108194230_first_admin_bootstrap_rpc`.
- The prior live migrations are not replayed. No reset/drop/truncate, no new project/branch, and no bulk seed were used.

## DLV-002 — anonymous storefront compatibility

### P2 database delivery, applied live

- New `public.get_public_storefront_categories()` returns exactly six public fields: `id`, `name`, `code`, `parent_id`, `sort_order`, `is_active`.
- Function uses `STABLE SECURITY DEFINER SET search_path=''`; tenant resolution occurs inside the definer context using the existing internal helper. The organization and warehouse IDs are not returned.
- Execute permission is granted to `anon` only. It is revoked from PUBLIC, authenticated and service_role. The internal functions `public_storefront_organization_id()`, `public_storefront_warehouse_id()` and `get_public_storefront_context()` remain inaccessible to anon.
- A rollback-only SQL probe succeeded under `SET LOCAL ROLE anon`; it returned zero category rows because no real category data exists. The rollback prevented any change from the probe itself.
- The forward migration was then applied via the Supabase migration operation. Live verification confirms:
  - `anon` can execute `get_public_storefront_categories()`.
  - `authenticated` has no direct execute grant on that function.
  - `anon` cannot execute the organization resolver or internal storefront context functions.
  - PostgREST reloaded its schema cache and reported 348 RPCs (previously 347).

### P1 client integration, committed on main

- `src/lib/api.ts` now checks the current Auth session before the public product/category paths. Anonymous `fetchCategories()` calls only the new public-safe RPC and passes the response through the strict parser. Authenticated paths retain the existing tenant-scoped category table query.
- Anonymous `fetchProducts()` now uses the existing `fetchStorefrontCatalogPage()` and the existing `get_storefront_catalog_page` RPC for full catalog lookup. It loads bounded batches of 100-row pages (up to eight pages concurrently), rejects inconsistent page totals, duplicate IDs, incomplete page sets, and catalogs above the explicit 100,000-item cap. It never reads tenant product/category/media/inventory tables directly as anon.
- `src/lib/supabase.ts` now treats `getStorefrontDataScope()` as an authenticated-only convenience resolver and throws for guests. It no longer calls `get_public_storefront_context()` as anon or returns organization/warehouse IDs to a guest.
- Added `src/lib/storefront-categories.ts`: strict shape/UUID/active-state validation. Any unexpected field (including `organization_id` or `warehouse_id`) causes failure rather than being silently ignored.
- Added `src/lib/storefront-categories.test.ts` covering valid projection, empty categories, rejection of tenant/warehouse identifiers, invalid UUIDs and inactive categories.
- Generated Supabase function types now include the public category RPC return shape.
- The existing storefront screens and their routes were reused; no screen was rebuilt or deleted.

### Acceptance still pending

- Production category/product data is empty, so a nonempty live read was impossible without creating unapproved data. No fixtures were inserted.
- The new Vitest test file has been authored but NOT RUN. TypeScript, build, lint, browser, 360px/1280px responsive acceptance, authenticated same-tenant acceptance and public financial-payload inspection have NOT been run.
- Do not mark DLV-002 accepted until those exact-SHA tests and fixture-backed privacy/tenant tests pass.

## DLV-006 — first administrator bootstrap

### P2 database delivery, applied live

- Added `public.bootstrap_first_admin_profile(p_auth_user_id uuid,p_email text,p_full_name text)`.
- It is `SECURITY DEFINER` with empty search_path and rejects any call unless `auth.role()='service_role'`.
- It validates the exact Auth UUID and normalized email; the Auth row must have the matching email plus either `invited_at` or `email_confirmed_at`. It validates the name/email lengths and format.
- It takes an advisory transaction lock so concurrent first-admin attempts cannot create two first admins. It refuses if any admin role already exists, if the organization count is not exactly one active organization, or if an existing profile already matches the Auth UUID/email.
- It inserts the profile and explicit `admin` role atomically. It does not accept a role from the caller and does not let a user self-promote.
- Live audit confirms the function is SECURITY DEFINER with `search_path=''`; EXECUTE is true for service_role and false for anon/authenticated.
- A rollback-only SQL dry run set the service_role JWT claim and confirmed that a nonexistent Auth UUID is rejected with the exact invited-or-confirmed-email guard. It was rolled back; no Auth user/profile/role was created.

### P1 trusted invitation source, not deployed

- Added `supabase/functions/bootstrap-first-admin/index.ts` and a `[functions.bootstrap-first-admin]` config block with `verify_jwt=false`. JWT verification is intentionally performed by a high-entropy server-only `NASR1_BOOTSTRAP_SECRET` because there is no first Auth user yet; the endpoint checks this secret before any privileged operation.
- The endpoint pins its URL to the canonical project, reads `SUPABASE_SERVICE_ROLE_KEY` only from Edge Function secrets, accepts only a bounded POST body with `email` and `full_name`, invites through `auth.admin.inviteUserByEmail`, then calls the service-only RPC using the exact returned Auth user UUID.
- The endpoint does not accept a user UUID, organization ID, role, password or service key from the request. It uses generic error responses and a compensating delete only if profile provisioning failed and no admin profile was actually committed.
- **Source is on main but the Edge Function is NOT deployed.** Live `list_edge_functions` returned zero deployed functions. `NASR1_BOOTSTRAP_SECRET` is not configured, the Auth invite/SMTP delivery policy has not been verified, and the owner has not supplied the exact administrator email/display name.
- Live operational state remains `auth.users=0`, `profiles=0`, `user_roles=0`, admin role rows = 0, one active organization, no branches/warehouses/categories/products. No Auth user, profile, role or business data was created.

## Verification — accurate boundaries

- Proven live: both migrations applied; 273 migration records; grants and SECURITY DEFINER/search_path audited; anon category RPC callable without access to internal tenant resolvers; PostgREST schema reload; bootstrap RPC dry-run rejects nonexistent Auth user.
- Proven in GitHub: exact SHA chain and changed paths. No existing product route/module was deleted.
- NOT run: TypeScript typecheck, Vite build, ESLint, Vitest, Playwright/browser, Bolt runtime test, live Auth invite/acceptance or actual admin sign-in.
- No Edge function deployment, no email send, no Vercel production promotion, no Bolt credit, no paid AI provider call and no service secret written into GitHub.
- Existing Vercel Git integration may automatically build the main branch under its linked `aghbari-commerce` deployment context; this is not proof of Nasr1 acceptance and was not intentionally used as a test gate.

## NEXT_ACTION — exact resumption order

1. Run the exact-SHA checks for the new parser tests, TypeScript and build through an available free/non-deployment runner. Record any unavailable runner as NOT RUN; do not use Vercel as a substitute or burn Bolt credit.
2. Perform fixture-backed public catalog/privacy and authenticated same-tenant tests in an isolated PostgreSQL 17 environment. Do not insert demo data into the live store. Verify all anonymous secondary views, pagination consistency and strict public payload projections.
3. Verify current Supabase Auth invite/email confirmation and delivery configuration for this exact project. Obtain explicit owner approval of the exact first administrator email and display name. Configure a strong `NASR1_BOOTSTRAP_SECRET` directly in Supabase Function secrets; do not request or place it in GitHub/chat.
4. Only after steps 2–3, deploy the prepared `bootstrap-first-admin` Edge Function, invoke it once, accept the invite and verify the resulting Auth UUID/profile/admin role/tenant context. Then disable/remove the bootstrap function and secret.
5. At Bolt connection, inspect the real network request for the previous `PGRST202`: actual host/project ref, `apikey` project pairing, user Authorization token, RPC name and parameters. The new URL guard blocks stale project URLs but cannot attest which project issued Bolt's runtime key.
6. Continue DLV-001 requirement/screen/service/RPC/acceptance coverage and DLV-002 route/loading/error/empty-state acceptance in the single official matrix. Then resume the next genuine open DLV-003–DLV-017 body gap. Preserve all already-completed modules.

---

# ACTIVE SESSION RESUME — 2026-11-08 — NASR1 / SUPABASE CONNECTION + FIRST-ADMIN READINESS

> **Precedence:** This checkpoint supersedes every older `NEXT_ACTION` below when resuming. The historical checkpoints remain preserved for audit; do not execute their old actions without revalidating the live source and database.

## Canonical state and SHA chain

- Repository/branch: `Report-Engainall/Nasr1` / `main` only.
- Session start SHA: `5521914ccb91e45925f7ce8c15ee7b9d8faf5cc9` (the live `main` head exactly matched the user's supplied reference).
- Latest implementation + matrix SHA before this state-pointer write: `3fb70c4b9103162f2a1cf6a15cbf16317fe2009d`.
- Compare evidence: `5521914...` → `3fb70c4...` is exactly 6 commits ahead, 0 behind. The changed-path list contains 5 modified files and 1 new file; no existing source file, route, product module, or workflow was deleted.
- Commit sequence:
  1. `caf12e7184a03a51d4808a20263a5b69cfb58815` — add canonical Supabase URL guard.
  2. `596b39d66976a094a27ece65ebfb767635822a6f` — fail closed in browser client for any non-canonical Supabase URL; reject `sb_secret_` in browser.
  3. `5b5876bc7f6fdd4041b9098cc88aba0fa584793c` — pin privileged server client to the canonical project.
  4. `fb62bf8420e166e969ea50745fce3568dca9f1e4` — pin authenticated server middleware to the canonical project and remove inaccurate Bolt Database guidance.
  5. `6195bd5350bcb82684a0b0af5c3652ea69b19e0e` — correct AuthProvider connection guidance.
  6. `3fb70c4b9103162f2a1cf6a15cbf16317fe2009d` — record two confirmed blockers in the sole acceptance matrix.
- Changed paths:
  - Added `src/integrations/supabase/project-config.ts`.
  - Modified `src/integrations/supabase/client.ts`.
  - Modified `src/integrations/supabase/client.server.ts`.
  - Modified `src/integrations/supabase/auth-middleware.ts`.
  - Modified `src/lib/auth.tsx`.
  - Modified the existing canonical `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`.
- The new guard accepts only HTTPS origin `https://tfdwtuwkdddnzgyhcoyy.supabase.co` with no alternate path/port/query/fragment. Browser client rejects modern `sb_secret_` keys. Server-side service-role usage stays confined to the existing `.server.ts` module. The guard prevents accidental calls to the retired project; it does not prove that a runtime's publishable key belongs to the URL until a real authenticated HTTP request is observed.

## Live Supabase facts — revalidated against the only approved project

- Project: `aghbari-commerce-nasr1`; ref `tfdwtuwkdddnzgyhcoyy`; URL `https://tfdwtuwkdddnzgyhcoyy.supabase.co`; status `ACTIVE_HEALTHY`; PostgreSQL 17.11.
- `supabase/config.toml` and `.env.example` already point to the canonical project. No edit was needed there. The public key catalog includes an enabled publishable key for this project; no key was written into GitHub or printed into the repository.
- Live inventory: 145 public tables; all 145 have RLS enabled; 271 migration records; four existing storage buckets.
- Operational data remains intentionally empty: `auth.users=0`, `profiles=0`, `user_roles=0`, admin role rows = 0, active organizations = 1, branches = 0, warehouses = 0, categories = 0, products = 0. No auth.users trigger and no Edge Functions are deployed.
- No Supabase DDL/DML/migration was executed in this session. No record, organization, user, profile, role, branch, warehouse, category, product, or bucket was created/deleted/changed. No migration was replayed; the 271-row ledger is unchanged by this work.

## Authentication and RPC diagnosis

- `public.get_current_tenant_context()` exists with zero arguments and a `jsonb` return, is `STABLE SECURITY DEFINER` with an empty search path, and is executable by `authenticated` and `service_role` (not `anon`). This matches the browser call `supabase.rpc('get_current_tenant_context')`. The PostgREST log reported a loaded schema containing 145 relations and 347 RPCs. The available log window contained no matching `PGRST202` entry. Do **not** create a duplicate function, change its signature, grant it to `anon`, or weaken RLS/SECURITY DEFINER.
- The exact Bolt-side cause of the reported `PGRST202` is **not yet proven**: this session did not have the Bolt runtime network request, runtime project URL, Authorization header, or actual publishable key value. At the next Bolt connection, inspect the real request target/ref and key pairing before changing the database. The new URL guard now stops a stale project URL before a request is sent.
- `public.ensure_profile(_full_name text)` is an existing security-definer path. New self-service users receive the `customer` role; an existing profile with a matching email and null `auth_user_id` can be linked while retaining its pre-provisioned roles. There is no currently linked user. Its email-match behavior must not be used for a first admin until the project's email-confirmation/invitation settings and protection against unverified email claims are verified. Do not make an Auth user or privileged profile without an owner-approved email/name and a trusted operator path.
- First administrator remains blocked on: (1) owner's exact approved email and display name; (2) confirmed Auth email verification/invitation policy; (3) trusted Supabase Auth Admin / server-only provisioning of the profile and explicit admin role; (4) sign-in proving the correct identity, profile, role and tenant scope. No password/default credential may be invented. No service-role key may enter browser variables.
- Once an owner-approved administrator is authenticated, create the first branch/warehouse/categories only from actual owner-approved business values. Do not seed demo values.

## Confirmed public storefront authorization gap — NEW matrix leaves

- Applied live migration `20261108000200_rpc_surface_lockdown` deliberately revokes `anon` and `authenticated` execution on `get_public_storefront_context()`, `public_storefront_organization_id()`, and `public_storefront_warehouse_id()`. This is intentional: browser code must not obtain private tenant/warehouse identifiers.
- The same migration allowlists public-safe RPCs including `get_storefront_catalog_page`, `get_storefront_product_prices`, `get_storefront_announcements`, `get_public_storefront_settings`, and `get_storefront_promotions` for `anon` and `authenticated`.
- Main source still calls `getStorefrontDataScope()` from `src/lib/api.ts` for `fetchCategories()` and the full `fetchProducts()` path; the anonymous branch of that scope calls the now-revoked `get_public_storefront_context()`. In addition, direct anonymous category/product reads encounter a restrictive RLS policy that calls the revoked `public_storefront_organization_id()`; a live role-probe returned `permission denied for function public_storefront_organization_id`.
- The paged `fetchStorefrontCatalogPage()` path uses the allowed `get_storefront_catalog_page` RPC and is the intended public product page contract, but categories and anonymous full-catalog/secondary views are not yet reconciled to that allowlist.
- Do **not** fix this by re-granting the internal context helpers or by allowing anonymous tenant table reads. P2 must add/extend one minimal public-safe categories payload/RPC (only public category fields, no tenant/warehouse IDs), then P1 must adapt category, full-list and secondary storefront views to the approved RPC contract. Test with nonempty fixtures in an isolated PostgreSQL 17 environment before applying a new additive migration to the live project. No production change has been made.
- Two new leaves were added to the sole acceptance matrix: `DLV-002-PUBLIC-STOREFRONT-RPC-LOCKDOWN-COMPATIBILITY-001` and `DLV-006-FIRST-ADMIN-BOOTSTRAP-001`. Do not create a parallel matrix.

## Verification and non-claims

- GitHub compare verified the six commits and exact modified/added path list above; no source deletions.
- GitHub Actions query for exact SHA `3fb70c4b9103162f2a1cf6a15cbf16317fe2009d` returned 0 workflow runs. The combined status showed only a Vercel context in `pending`; a cancel request by the deployment identifier returned 404 `not_found`, so cancellation is not confirmed. Do not spend more Vercel usage on this branch until the user expressly schedules deployment testing.
- No TypeScript build, lint, Vitest, Playwright, browser acceptance, end-to-end test, Bolt runtime connection or live Auth sign-in was executed. Do not claim PASS. The new guard and text edits are source-delivered but await exact-SHA type/build tests.
- No paid AI call, new Supabase project, Supabase branch, Vercel deployment/release, or Bolt credit was intentionally initiated.

## NEXT_ACTION — exact resumption order

1. Run exact-SHA source type/build and scoped tests through a free GitHub Actions workflow (or a local non-deployment runner); do not treat the Vercel status as CI. If no free runner is available, record the test as not run.
2. Reconcile the anonymous storefront contract: design the smallest safe category RPC/payload in an isolated PostgreSQL 17 test first; adapt `getStorefrontDataScope`, `fetchCategories`, `fetchProducts`, and `StorefrontCollectionsPage` so anonymous requests use only allowlisted public RPCs, with no public access to tenant helper functions or direct tenant-table reads. Verify authenticated same-tenant behavior remains unchanged. Do not apply live DDL until isolation/security tests pass.
3. Verify Supabase Auth email confirmation, invitations and SMTP constraints for the active project. Obtain the owner's exact administrator email and display name before provisioning. Add a server-side check against claiming an unverified pre-provisioned profile if current Auth policy does not guarantee this. Then provision once through trusted Auth Admin/server operator, verify `ensure_profile`, role and tenant context, and remove/disable any one-time bootstrap capability.
4. At the next Bolt session inspect the actual Network request: hostname/project ref, `apikey` key origin, `Authorization: Bearer` user JWT, RPC name/payload and HTTP/PostgREST response. Confirm the project is `tfdwtuwkdddnzgyhcoyy` and key is paired with it before any DB change. The URL guard protects the hostname but cannot observe Bolt's runtime key.
5. Continue DLV-001 requirement-to-screen/service/RPC/acceptance mapping and DLV-002 route/loading/error/empty-state coverage in the existing acceptance matrix. Then revalidate DLV-003–DLV-017 and continue from the first still-open genuine leaf. Do not repeat the already implemented modules listed in the preservation gate below.

---

# CURRENT BOLT RESUME OVERRIDE — 2026-11-08

## NON-NEGOTIABLE PRESERVATION GATE — USER DIRECTIVE 2026-11-08

1. Preserve all genuine product work already present on canonical `main`. This is continuation/completion work, NOT a rebuild, rewrite, replacement, simplification, or second implementation.
2. Before editing any existing screen/module, inspect its current implementation and callers. Reuse and extend it. Do not delete, rename, replace, stub, bypass, or regress working screens, workflows, routes, components, services, permissions, data contracts, or business rules.
3. Do not replace the existing application entry point or router with a reduced/demo app. Do not remove a module merely because it is not currently linked from the visible navigation. First establish the canonical runtime path and reconnect existing modules safely, preserving the current behavior and architecture.
4. The historical archive is a read-only recovery source, not a source to merge wholesale and not evidence that code should be recreated. The comparison of original archive commit `b1c433dba9fa8edbb28639976aadc40106d7688b` against the optimized `main` showed **zero changed/deleted/added files under `src/`** in that comparison; the reductions were documentation, tests, scripts, CI, and other non-runtime/reference material. Do not misinterpret those non-source removals as deleted product screens.
5. No duplicate rebuild of work already implemented: first verify and preserve the existing customer order amendment/return/version history and cancellation flows, supplier invoice/due-date evidence, supplier finance and general ledger, liquidity command center, cash/bank reconciliation workspace, replenishment and purchase-order workflow, task center/quality review, import/Onyx, inventory, customer 360/service desk, analytics, printing/export, and role/access controls. Extend only confirmed gaps.
6. For each proposed change, identify the exact existing file/module and the uncovered behavior. Make the smallest additive change. Preserve backward compatibility and security boundaries. Do not claim a screen is complete merely because a file exists; do not claim it is missing merely because it is not in the current sidebar.
7. Before finalizing, compare the changed-file list against the parent SHA and explicitly verify that no existing product file, route, or behavior was removed. Any unintended deletion or regression must be corrected before delivery.
8. If an existing feature is incomplete, finish that feature in place. If a feature is absent, add it without replacing neighboring functionality. Preserve all user work and unsaved Bolt changes; never force-push, reset, clean, or overwrite them.

**Acceptance rule:** Bolt must continue from the currently synchronized `main` tree and deliver only additive completion of verified gaps. “Rebuild from scratch”, “replace with a minimal app”, mass deletion, and repeating already completed screens are rejected.

---

- Canonical repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
- Verified main source SHA at preparation: `1fe9b96f767746a757afeed085eed9b6cb399fb4`.
- Bolt reported `Synced to GitHub`. The user interface showed `main` with the `Active` marker; reconfirm the active branch in Bolt before editing.
- Existing Supabase project only: `aghbari-commerce-nasr1`, ref `tfdwtuwkdddnzgyhcoyy`, URL `https://tfdwtuwkdddnzgyhcoyy.supabase.co`, status `ACTIVE_HEALTHY` at verification.
- Live Supabase inspection returned 145 tables in `public`, all with RLS enabled, and 271 recorded database migrations. The live migration ledger is the source of truth; do not replay archive SQL files.
- The 271 migration source files, test suites, CI workflows, scripts, and historical artifacts remain preserved in branch `nasr1-reference-archive-2026-11-08`. Retrieve only the exact files needed; do not merge the archive wholesale.
- The three canonical documents are now intentionally present in `main`: this master specification, this execution-state pointer, and the single acceptance matrix.
- Historical checkpoint notes below were written against earlier SHAs and environments. Treat their status claims and NEXT_ACTION entries as historical until reconciled against current `main`, the live migration ledger, and fresh exact-SHA evidence.
- Do not start a rebuild, do not repeat a full repository audit, and do not consume credits on repeated discovery. Read the first 60 lines of this override and then the latest reconciled NEXT_ACTION.

---

# HISTORICAL EXECUTION CHECKPOINTS — PRESERVED BELOW
# ACTIVE SOURCE CHECKPOINT — 2026-11-06 — CASH OPENING BALANCES + BANK STATEMENT RECONCILIATION

- Repository/branch: `Report-Engainall/Nasr1` / `main`. Source-only starting SHA: `f5bbe29fc3d3e326aa587f9f3a88495be49d3e1f`. Product-code tip before this checkpoint update: `3c2b4a83c18312a60af0e5e0b73ab3d63b6fa093`.
- P1 delivery: `DLV-010-CASH-OPENING-BANK-RECONCILIATION-001` — `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Added `supabase/migrations/20261106320000_finance_cash_opening_and_bank_reconciliation.sql`: private same-tenant document evidence for cash/bank accounts; append-only opening-balance proposals and independent review; bank statement headers and immutable statement lines; exact one-to-one matches to posted same-account GL lines; append-only reconciliation runs with differences and unmatched counts; tenant-scoped RPCs and audit events.
- Opening balance approval is two-person and evidence-backed. The amount must equal the mapped account's posted GL debit-minus-credit balance through the evidence date, and a posted GL line must exist. A bank statement period can start only from the day after an approved opening balance or the day after the previous VERIFIED statement, with exact opening-balance continuity.
- Bank matching is exact-signed-amount, same currency/account/date period, posted journal only, and balanced journal only. Finalization compares statement closing minus opening to the statement movement total, and compares the full posted GL account movement to the statement movement. Every statement line and every posted account line must match for VERIFIED; otherwise the run is NEEDS_REVIEW. No automatic journal, adjustment, FX or fabricated balance is created.
- Added `src/lib/finance-cash-account-reconciliation.ts`, strict response parsing, private evidence upload/SHA-256, opening balance submission/review, statement/line creation, exact candidate matching and reconciliation calls. Added `src/components/intelligence/CashAccountReconciliationWorkspace.tsx` and mounted it in `src/components/GeneralLedgerWorkspace.tsx` so the flow is available inside the authenticated finance workspace independently of the executive intelligence snapshot.
- Regression source added: `src/lib/finance-cash-account-reconciliation.test.ts`. Tests are authored but NOT RUN. No TypeScript build, lint, CI, browser or database migration execution is claimed.
- SQL reconciliation formula correction: `62f4311b3b0001bd6c63f06df244343dbe072f81` changed the ledger sum to include all posted account lines while counting unmatched lines separately. The UI preserves the exact VERIFIED/NEEDS_REVIEW result.
- Source commits: migration `e7bdb8578559198e8f7991f7a0844d69bfc37929`; opening/statement-chain hardening `ad9c9a0a0a037fe30b7211a2c45e765b63cf7478`; client `becc7cba5d386285973c301ebb8690a2f5b3cd50`; workspace UI `03f5fe128df2420223ba25b0fd4697af672ceaa7`; parser/tests and corrections `509eca777e27108cc47261463c4261c0699cd866`, `62f4311b3b0001bd6c63f06df244343dbe072f81`, `5b3c04fcca50ed1bc6e0067be0fa1c7aa8898bd4`, `8d895dfa11bee9498133f40f534afe3e9f8e2660`, `51b30b09a881476a35ea8ae07cbb6e9d6777762c`, `5d853eec23621654e40ca48c921776ef249642de`, `5d8345ff0bc409ddc088e0ddb8f0344cf5d3a308`, `e2d14639bbbca85e11473133f8ab57d5ae042e17`, `d0e5414797010153f8176c7de8911a37470f3424`, `3c2b4a83c18312a60af0e5e0b73ab3d63b6fa093`.
- Required acceptance: apply supplier prerequisite migrations in sequence `20261105235000`, `20261105240000`, `20261105250000`, `20261106310000`, then `20261106320000` on an authorized non-production tenant. Verify private evidence upload and cross-tenant denial; evidence/account-kind boundaries; same-user review denial; exact GL/opening equality and mismatch denial; opening-chain and overlap guards; exact statement-line/GL matching; unmatched statement and ledger lines; statement/GL differences; VERIFIED lock; idempotent statement-line replay; currency isolation; and no journal side effects. Migration has NOT been applied to Bolt/Supabase. Cash/bank current and projected balances remain unavailable until live evidence and acceptance pass.
- NEXT_ACTION_ID: `DLV-010-CASH-OPENING-BANK-RECONCILIATION-001` — apply the ordered migrations in non-production and run the complete same-tenant / cross-tenant / statement-difference acceptance matrix; then populate balances only from accepted opening and verified statement chains.

---

# VERIFIED CHECKPOINT — 2026-11-06 — CUSTOMER AMENDMENT TEST CORRECTIONS
## P1 SOURCE DELIVERY — 2026-11-06 — SUPPLIER DUE DATE EVIDENCE + VERIFIED CASHFLOW OUTFLOWS

- Parent main SHA: `c27c80caf1f905d4bc346ff8997d27e0396782b0`; code SHA: `d6950064f8b799518858c885c15495dacd4187cf`.
- Added `20261106310000_supplier_invoice_due_date_cashflow_outflows.sql`: append-only same-tenant supplier due-date evidence tied to an attached invoice document, source reference/reason, audit event and exact-payload idempotency.
- Mounted invoice due-date capture on the existing supplier invoice view and added tenant/finance-scoped read/write methods.
- Supplier cashflow OUTFLOW is derived only from full receipt-line coverage, one matched zero-tax invoice, a saved attachment-backed due date, and receipt payable after posted credits/payments. Unposted payment allocations, rejected/variance invoices and incomplete due-date sources make coverage partial.
- Existing cashflow client joins OUTFLOW to customer receivables INFLOW only after validating as-of, period, currency and every evidence lineage. If the supplier source is unavailable, verified receivables INFLOW remains visible and the total schedule becomes PARTIAL/NEEDS_REVIEW; missing outflow is never zero.
- Acceptance leaf: `DLV-010-SUPPLIER-DUE-DATE-CASHFLOW-OUTFLOW-001` — `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Source and regression tests committed; tests NOT RUN. Migration remains unapplied in Bolt; no DB/browser/runtime PASS claimed.
- Opening cash/bank balance and bank statement reconciliation remain open. No projected cash balance is manufactured.

## P1 SOURCE DELIVERY — 2026-11-06 — FINANCE / SUPPLIER WORKSPACE REACHABILITY

- Parent main SHA: `32e0c31aaff5a51a122be31a18dfa8d51ec69822`; code SHA: `afc14bd83b7eaaa18e9736fd0dd18d9d911b6876`.
- The real `/admin/finance` route now mounts the existing finance-authorized General Ledger workspace for admin/manager/accountant after the customer receivables page.
- Supplier invoice capture is mounted beside invoice review; the same surface exposes supplier credit-note matching, supplier payment allocation/reconciliation, supplier account activity and the controlled accounting-draft workflow.
- Acceptance leaf: `DLV-008-SUPPLIER-FINANCE-WORKSPACE-MOUNT-001` — `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Supplier migrations, role-denial/browser journey, idempotency/reconciliation and source-linked journal acceptance remain pending exact-SHA Bolt/local acceptance. No runtime PASS is claimed.
- Do not rebuild already-present order return/amendment/cancellation, customer service portal, ATP/replenishment, task-quality review or customer account workflows.


## P3 CODE UPDATE — REPLENISHMENT EVIDENCE-LINEAGE COMPLETION — 2026-11-06

- Current P3 code SHA on `main`: `068eaa5455217e2659dd2072b28be76425eddea4`.
- The replenishment recommendation's `evidenceIds` now include incoming open-PO commitments, closing a missing traceability link.
- Formula identity is `inventory.replenishment-target@1.1.1`.
- Tests authored but NOT RUN. P2 source migration/database acceptance remains pending.

## P3 CODE UPDATE — REPLENISHMENT EXACT DECIMAL QUANTITY MATH — 2026-11-06

- Current P3 code SHA on `main`: `009fa7dd2cc92ad87891d2e5e14d1c263d8e7361`.
- Replenishment inputs now parse with exact BigInt micro-units; lead-time need is rounded upward to the supported precision, and minimum/order-multiple rounding is integer-based.
- Unsupported source precision/range is withheld as `NEEDS_REVIEW`; formula is `inventory.replenishment-target@1.1.0`.
- Tests authored but NOT RUN. The existing tenant/role source RPC, P1 card and explicit draft workflow remain unchanged; P2 migration application/runtime acceptance is still pending.

## P3 CODE UPDATE — DEAD-STOCK EXACT-CENT EXPOSURE — 2026-11-06

- Current P3 code SHA on `main`: `d8e78cb93dd137ab02405bc420ec1ce370e145ca`.
- Formula `dead-stock.exposure@1.1.0` multiplies source quantity and unit cost as exact decimals (up to six fractional places) and rounds half-up to currency cents using BigInt.
- Per-currency totals now sum exact cents. Withheld exposure retains a separately verified currency and is counted as withheld; the affected currency total is null rather than partial.
- Regression tests authored but NOT RUN. No build/CI/Bolt/database/production operation or runtime acceptance is claimed.
- No financial, inventory or ledger record is changed.

## P3 CODE UPDATE — TASK SCORECARD EXACT PERCENTAGE ROUNDING — 2026-11-06

- Current P3 code SHA on `main`: `f84222e46946d79f64a756036740980b93c6f618`.
- Task scorecard coverage and immutable reopen-rate percentages now use shared BigInt half-up decimal rounding, avoiding Number multiplication precision loss for large safe-integer counts.
- Added regression source for a boundary where Number arithmetic rounds 12.345% down to 12.34% instead of the exact 12.35%.
- Tests authored but NOT RUN; no build/CI/Bolt/database/production operation or runtime acceptance is claimed.

## P3 CODE UPDATE — EXACT-CENT EVIDENCE SOURCE COMPARISON — 2026-11-06

- Evidence source comparison commit: `00a688ee2b209c5f17cdb36fc6bdc060bcdaf54e`.
- Currency metrics returned as decimal text are compared in exact signed cents. Sub-cent precision and unsafe differences are withheld. Tests authored but NOT RUN.
- P1 comparison panel mounting and P2 authorized same-tenant snapshot/disposition dependencies remain open.

## P3 CODE UPDATE — CASHFLOW EXACT-CENT ARITHMETIC — 2026-11-06

- Cashflow formula `cashflow.scheduled-net@1.1.0` uses exact-cent sums and withholds sub-cent/overflow amounts. Tests authored but NOT RUN.
- P2 source dependencies for verified opening balances and complete supplier/expense outflows remain open; no unsupported net/projected liquidity is generated.

## P3 CODE UPDATE — EXACT-CENT EVIDENCE SOURCE COMPARISON — 2026-11-06

- Current P3 code SHA on `main`: `00a688ee2b209c5f17cdb36fc6bdc060bcdaf54e`.
- Evidence source comparison now parses currency metric values at exact two-decimal minor-unit scale and computes the monetary difference using signed integer cents.
- Decimal-text numeric values are supported; sub-cent/over-precision input and unsafe difference are withheld explicitly. Non-currency metric behavior and the complete context/lineage gates remain unchanged.
- Regression source is added but NOT RUN. No build/CI/Bolt/database/production operation or runtime acceptance is claimed.
- P1 mount and P2 authorized same-tenant snapshot/reconciliation persistence dependencies remain open.

## P3 CODE UPDATE — CASHFLOW EXACT-CENT ARITHMETIC — 2026-11-06

- Current P3 code SHA on `main`: `ea0545d6e4d9a6b75cb3e250190dc42ba818c989`.
- Formula `cashflow.scheduled-net` is now version `1.1.0`; amounts use exact integer cents, not floating-point accumulation.
- Sub-cent and over-precision financial values are withheld; overflow is `NEEDS_REVIEW`; offset-aware `asOf` uses its UTC calendar day; verified negative opening balances are retained.
- Regression source was added but NOT RUN. No build/CI/Bolt/database/production operation or runtime acceptance is claimed.
- P2 input dependency remains open: verified opening balances plus complete due-dated supplier/expense outflows. Do not label collections-only data as total cashflow or project net liquidity.

- Exact P1 code/test head on `main`: `4d9a30323332c1e02948ee71f9e7961bb57c1079`.
- `P1 Targeted TypeScript Assurance` SUCCESS on exact SHA `4d9a30323332c1e02948ee71f9e7961bb57c1079` (run `42176545834`); `One-main-branch cleanup` SUCCESS on the same SHA.
- Focused test evidence on previous exact SHA `e258a98d435fc393b33e0806d30ae9c97c11b337`: `customer-order-amendment-history-migration.test.ts` passed 8/8; `ReplenishmentCard.test.tsx` passed 1/1. The customer history React test exposed text-selector mistakes in the new test (not component rendering); all identified prefixed-text/actor selectors were corrected in commits `e6669022d615bfbf6de332c907575e7ad95b184f` and `4d9a30323332c1e02948ee71f9e7961bb57c1079`. Latest full commerce run on `4d9a30323332c1e02948ee71f9e7961bb57c1079` was IN_PROGRESS at checkpoint; do not claim the corrected React test or full suite passed until a completed run confirms it.
- `P2 Playwright Critical Paths` on exact SHA `4d9a30323332c1e02948ee71f9e7961bb57c1079`: public build FAILED at unrelated existing parser errors `SupplierQuoteWorkspace.tsx:380` and `TaskQualityReviewMetrics.tsx:95:115`. Authenticated E2E infrastructure passed, but the customer order/tenant-isolation and local-Supabase persistence jobs were skipped.
- `P1 Secret Scan` on `4d9a30323332c1e02948ee71f9e7961bb57c1079`: FAILED with 3 historical findings among 4,371 commits; the synthetic deleted-secret canary passed and the report/logs are redacted. Historical findings still require independent redacted triage.
- Latest return UI success message now trusts `customer_notified` from the RPC: it distinguishes an actual in-app notification from an order return where no active customer profile is linked.
- No Supabase/Bolt database has applied the three order-amendment migrations or the open-PO replenishment migration in this execution. No live order was mutated. Runtime acceptance, Playwright order acceptance and production deployment are not claimed.

## Next action
1. Continue the source-body gap for verified opening cash/bank balances and statement reconciliation: attach same-tenant statement evidence, record explicit opening balances with independent finance review, reconcile posted movements, and withhold any unsupported balance. Do not derive balances from period movements or combine currencies.
2. Apply supplier prerequisites in order (`20261105235000` supplier payment settlement, `20261105240000` supplier invoice matching, `20261105250000` invoice evidence attachments) followed by `20261106310000_supplier_invoice_due_date_cashflow_outflows.sql`; run exact-SHA tests for attachment binding, idempotency, receipt coverage, rejected/variance invoice exclusion, supplier credits/payments, overdue/missing dates, currency separation and merged OUTFLOW.
3. Preserve the open customer amendment sequence: apply `20261106270000`, `20261106280000`, `20261106290000` in order and accept return → edit → resubmit → reject → resubmit → approve against the deployed schema. Then apply/accept `20261105230000_intelligence_replenishment_open_purchase_orders.sql`.
4. Keep opening/projected cash unavailable until a verified opening source and reconciled same-currency schedule are proven. Keep currencies separate absent approved FX.

# P1 BODY EXECUTION — 2026-11-06 — CUSTOMER ORDER AMENDMENT VERSIONS / INTELLIGENCE UI RECONCILIATION

## BODY-071 — customer order return, resubmission and immutable version history

- Target repository/branch: `Report-Engainall/Nasr1` / `main` only.
- Starting main SHA for this execution: `57ec44c9481a84723dc640a0a5a6cffef95dce88`.
- Current main SHA when this checkpoint was written: `a5767ffe72a0b38e80f772b25d32bc725557de42`.
- Added `supabase/migrations/20261106270000_customer_order_amendment_version_snapshots.sql`: append-only amendment-line snapshots with the original order/item relationship, product name/code/UOM, previous quantity, proposed quantity and submission timestamp. Submission capture is transactional and fails closed unless the snapshot count matches the amendment line count. Existing pending submissions are backfilled only when their staged item set is still present. The history table is read-only for authenticated clients; writes are only by the security-definer submission trigger. UPDATE/DELETE are rejected.
- The amendment parent row is also protected: its submitted identity/content cannot be rewritten or deleted; only a one-time `pending_review -> approved/rejected` review decision with reviewer and timestamp is allowed.
- Added `list_customer_order_amendment_history(uuid)`, which checks the authenticated profile, active tenant, order ownership or staff role, and returns the order status, each version, before/after lines, submitter/reviewer display names, timestamps, notes and review decision.
- Added `CustomerOrderAmendmentHistory.tsx` and mounted it in the customer order-detail screen and staff order-review screen. Customer view now shows the administration's return reason and the exact product/quantity inputs. The latest version reports the resubmitted/awaiting-review state rather than relying only on the parent order state.
- Added `return_order_for_customer_amendment(uuid,text)` in `20261106280000_customer_order_return_command.sql`. It accepts only a pending, unconfirmed, unstaged order with no reservation/sale movement and no other pending amendment; requires a 3–1000 character reason; records audit and status history; and sends an in-tenant notification to the customer. The staff UI invokes this RPC and verifies the server response before reporting success.
- Existing `review_order_lines` closes the customer amendment as approved/rejected in the same transaction as the review action; the line snapshots are independent of staged item fields, so rejection/discard no longer destroys the previous submitted version. Resubmission generates a new amendment row/version linked to the same order.
- Existing finalized versions submitted before this migration whose staged proposal fields were already cleared cannot be reconstructed. Only currently pending rows are eligible for backfill; all submissions after applying the migration are captured.
- Added source-level migration/security and React UI tests: `src/test/customer-order-amendment-history-migration.test.ts` and `src/test/customer-order-amendment-history.test.tsx`.
- No database migration has been applied in Supabase/Bolt from this session; no live order data was mutated. Runtime acceptance is therefore pending.

## P1 intelligence UI status — liquidity and replenishment

- Liquidity UI was already mounted in `/admin/intelligence`: `EvidencePassport`, `LiquiditySummary` and `CashflowForecastCard` are present. Forecast horizons are 7/30/90 days and outputs stay separated by currency with evidence/source/as-of/period metadata.
- The current cashflow source is still only the scheduled collection/receivables DTO. `IntelligenceWorkspace` supplies `openingBalances: []` and constructs each liquidity position with `availableBalance: null` and `dueObligations: null`; the UI correctly withholds net liquidity and projected balance. It does not yet provide a reconciled cashbox/bank balance, payment-allocation-aware receivables/partial-payments, supplier obligations/outflows or trustworthy stagnant-stock acquisition cost and daily inventory snapshots. These remain P2 source/aggregate dependencies; no currency combination or FX assumption was introduced.
- Replenishment UI and manual draft flow were already mounted in `/admin/intelligence`. The recommendation card shows ATP, reorder point, confirmed incoming PO remainder, coverage after incoming, lead-time demand, target, recommended quantity and server UOM. It permits manager selection and explicit supplier/warehouse review before calling the existing idempotent purchase-draft RPC. No auto-submit, supplier notification, inventory movement or GL posting is performed.
- Updated `ReplenishmentCard.tsx` to resolve the current product name from the tenant product catalog and retain the SKU/productRef as a secondary reference; it falls back to productRef if the catalog read is unavailable. Added a focused product-name assertion to its component test.
- The open-PO aggregate source migration `20261105230000_intelligence_replenishment_open_purchase_orders.sql` is already on main. Its application and runtime validation remain pending; do not mark the aggregate runtime accepted merely because the SQL source and UI exist.

## Exact-head evidence and unresolved CI blockers

- GitHub Actions `P1 Targeted TypeScript Assurance` completed SUCCESS on exact main SHA `a5767ffe72a0b38e80f772b25d32bc725557de42` after the new replenishment product-label/test commits.
- The broader `Aghbari Commerce checks` run on its preceding exact SHA `7f90377c1d32080bb6aaeb3d46e1f5bc5e432ba5` failed in existing tests outside this feature: `personalization-governance.test.ts:386` expected `REQUESTER_NOT_AUTHORIZED` but received `SUBJECT_OWNERSHIP_NOT_VERIFIED`; `process-bottlenecks.ts:205,209` threw `ReferenceError: Cannot access 'withheld' before initialization`. The latest-head commerce run was still in progress when this checkpoint was prepared; no unit-test PASS is claimed.
- `P2 Playwright Critical Paths` on exact SHA `7f90377c1d32080bb6aaeb3d46e1f5bc5e432ba5` failed at its public UI build stage due TSX/parser errors in other existing files including `SupplierQuoteWorkspace.tsx:380` and `TaskQualityReviewMetrics.tsx:95`; authenticated infrastructure passed, but order/tenant browser scenarios were skipped. This is not runtime acceptance for the new order history.
- `P1 Secret Scan` on exact SHA `7f90377c1d32080bb6aaeb3d46e1f5bc5e432ba5` scanned 4,345 commits across 1 remote branch and 124 tags and reported 3 historical findings in the redacted artifact. The synthetic deleted-secret canary passed. Do not treat the history scan as clear; findings require separate redacted triage.
- Vercel commit status for `7f90377c1d32080bb6aaeb3d46e1f5bc5e432ba5` returned failure URL `https://vercel.com/injaz2?upgradeToPro=build-rate-limit`; it is a build-rate-limit response, not successful deployment evidence.
- No migration application, Bolt runtime, production runtime, full typecheck/build, or end-to-end customer-order acceptance was performed here. No PASS claim is made for those paths.

## NEXT_ACTION

1. Apply the three customer amendment migrations (20261106270000, 20261106280000 and 20261106290000) in the target Supabase/Bolt database, then run focused migration/UI tests and end-to-end return → customer edit → resubmit → reject → resubmit → approve acceptance against the deployed schema.
2. P2: deliver and wire the missing tenant-scoped cashbox/bank balance, paid/partial receivables, supplier obligations and actual/forecast outflow aggregates. Keep unavailable fields withheld; never derive cash from receivables or add different currencies.
3. Apply and accept the existing open-PO ATP migration; verify partial receipts, excluded statuses, UOM mismatch and draft-only purchase semantics.

# ACTIVE TWO-IMPLEMENTER EXECUTION OVERRIDE — 2026-11-06

## P1/P2 body update — server-filtered return history — 2026-11-06

- Extended `list_my_customer_return_history` with a validated optional status filter (`submitted`, `under_review`, `approved`, `rejected`, `received`, `closed`, `cancelled`). Search, status and exact total are computed on the same customer/tenant source population; the keyset cursor remains `created_at,id`.
- Added the status selector to `/returns`, combined with search and cursor page reset. The count now describes the complete filtered result, not just loaded rows.
- Main commits: SQL `1cd1b098f3ef3a73995b157156b85e6055bff6a2`; UI `ae3fd0143d5193baef5058cf6acbe5a3f0f93e33`.
- The existing leaf `DLV-008-CUSTOMER-RETURN-HISTORY-KEYSET-001` was updated in place, not duplicated. Status remains `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests, build, typecheck, lint, CI, browser, database migration apply, Bolt, Preview or production operation was run. No PASS/runtime claim is made.

## P1/P2 body update — customer-wide paged return history — 2026-11-06

- Added `supabase/migrations/20261106232000_customer_return_history_paged_reader.sql` with `list_my_customer_return_history`: server-derived active customer/org scope, direct customer-only row filtering, strict bounded 1–50 page size, paired `(created_at,id)` cursor, descending keyset page plus one, exact search-wide total, item snapshots and cancellation evidence. Server search covers order/request numbers, status/reason, customer/review/cancellation notes, product snapshots and item code; LIKE wildcards are stripped. Read-only, no business side effects.
- Added `readCustomerReturnHistoryPage` and related typed contracts to `src/lib/customer-returns.ts`. The parser rejects malformed totals, unsupported page sizes, duplicate IDs, invalid/future timestamps, non-descending rows, and any next cursor not equal to the oldest returned request.
- Replaced `src/components/CustomerReturnsPage.tsx` per-order (20 orders × multiple RPC calls) fan-out with a single server page read of 50 return requests. Search is server-side across the whole account history; cursor stack powers previous/next; refresh, original-order links, A4 print, strict cancellation readback and cancellation reason/time remain available.
- Main commits: RPC `022ba07872766be6cf1ff150be641df8cbc6dfba`; typed page parser `7e7e2555b2e4b0506fcdba170f978c42ea14b4d7`; snapshot/cursor hardening `33d8c664f65744e64e4d8dfeb2657a53ee33f758`; page UI `e2b810deb871117b27e0a20142cc58c06369520a`.
- Added acceptance leaf `DLV-008-CUSTOMER-RETURN-HISTORY-KEYSET-001`. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests, build, typecheck, lint, CI, browser, database migration application, Bolt, Preview or production operation was run. No PASS/runtime claim is made.

## P1/P2 body update — customer return self-cancellation before review — 2026-11-06

- Added `supabase/migrations/20261106230000_customer_return_request_customer_cancellation.sql`: authenticated approved customer can cancel only their own `submitted` return request. The function locks the request and linked review task; refuses if review has started; atomically marks the request cancelled, stores a 3–500 character reason and timestamp, cancels the pending review task, and records a tenant-scoped audit event. The read RPC returns cancellation evidence and the existing returnable-quantity calculation excludes cancelled requests. No inventory, invoice, credit memo, payment or refund effect.
- Added `supabase/migrations/20261106231000_customer_return_source_task_reopen_guard.sql`: source-cancelled marker is preserved on task upserts and even a manager cannot reopen the obsolete review task. A future return request receives a new task/source event.
- Added client parser fields/strict cancellation evidence validation and inline customer self-cancel controls; the button appears only for `submitted`. `under_review` explicitly reports that self-cancel is unavailable.
- Main commits: migration `32d7aa28bf8d5af127e815901fb94a0e9d7ffc19`; task source/reopen guard `aa4feb8a96f7565c29e00df142ad7b7e14150a27`; parser `e717d05d8837b6a567e83a6d7cffee20011acc9b`, parser validation `06500b6cbe31c1f16b0d8aaaeb77729b286aadd1`; UI `3c05ec3d11a5ecaaea45dae30b2d494b5de9155e`.
- Added acceptance leaf `DLV-008-CUSTOMER-RETURN-CANCEL-001`. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests, build, typecheck, lint, CI, browser, database migration application, Bolt, Preview or production operation was run. No PASS/runtime claim is made.

## P1 body update — customer return idempotent retry after reload — 2026-11-06

- Updated `src/components/CustomerReturnRequest.tsx` to derive a SHA-256 fingerprint from the order/reason/notes/line payload and persist only that fingerprint plus the existing random idempotency key in tab-scoped `sessionStorage`. Identical retries after a reload reuse the same key; changed payloads use a new key. The notes and line payload are not written to browser storage.
- Confirmed server result clears the matching saved key; explicit draft clear also removes only the matching attempt. Storage/WebCrypto unavailability leaves the in-memory key and server-side idempotency as fallback.
- Main commit: `d0ef51213acd382309860d1592ad5b95e700ecb4`.
- Added acceptance leaf `DLV-008-CUSTOMER-RETURN-RETRY-PERSISTENCE-001`. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests, build, typecheck, lint, CI, browser, database, Bolt, Preview or production operation was run. No PASS/runtime claim is made.

## P1 body update — customer order-history search — 2026-11-06

- Extended `src/components/CustomerOrders.tsx` with server-side partial order-number search, Arabic-Indic/Persian/ASCII digit normalization, and removal of wildcard metacharacters. Search is applied before range pagination, retains the status filter/exact count/deterministic date+ID ordering, and resets to page 1 on apply/clear.
- Main commit: `72e08d2f2dc7c219ed743d16301c7294e6d7c4cd`.
- Added acceptance leaf `DLV-008-CUSTOMER-ORDER-HISTORY-SEARCH-001`. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests, build, typecheck, lint, CI, browser, database, Bolt, Preview or production operation was run. No PASS/runtime claim is made.

## P1 body update — customer quote-history paging — 2026-11-06

- Extended the existing customer `/quotes` workflow in `src/components/CustomerWorkflows.tsx`: the saved quote list now has deterministic descending `created_at,id` ordering, a bounded 50-row cursor page reader, and a visible `تحميل العروض الأقدم` action. It validates the cursor and returned quote IDs/timestamps, obtains each page's quote-line details before merging, deduplicates IDs, and supports Arabic search across quote number, status, item snapshot/code and response/customer notes.
- Existing request/accept/reject RPC contracts remain unchanged. Acceptance is still explicit and does not create a sales order or change stock/finance.
- Main commit: `32a0bc088dd97913544fa5837f9e3549cde00c10`.
- Added acceptance leaf `DLV-008-CUSTOMER-QUOTE-HISTORY-PAGING-001`. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests, build, typecheck, lint, CI, browser, database, Bolt, Preview or production operation was run. No PASS/runtime claim is made.

## P1/P2 body update — profile-scoped notification inbox — 2026-11-06

- Implemented on main: `src/lib/api.ts` now resolves current tenant scope and filters notification reads and read-state changes by both `organization_id` and `profile_id`. Mark-one validates the notification UUID, changes only an unread row in the current profile, and verifies an already-read replay without treating it as a foreign row. Mark-all no longer updates all users in the organization.
- Expanded `src/components/CustomerNotificationCenter.tsx`: Arabic search, all/unread/read filters, and older-page loading. The service uses a stable `(created_at,id)` keyset cursor in bounded 30-row batches; new notifications cannot shift the next older page. Loaded pages are deduplicated and their read state stays synchronized after mark-one/mark-all.
- Main commits: `ff8130c4b33fc4a1289765bbdb910b3086382e8d` (profile scope), `2cd35136b47538e4a1e9530d02d3eaf96ebf2d38` (search/filter), `135967930c0a521545bf7fd5950f532ef2913410` (keyset reader), `2f57755cca4ba3244d1c2ae420a343638c02848b` (older-page UI).
- Added acceptance leaf `DLV-015-NOTIFICATION-PROFILE-SCOPE-001` to the sole acceptance matrix. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests, build, typecheck, lint, CI, browser, database, Bolt, Preview or production operation was run. No PASS/runtime claim is made.

## P1 body update — user-controlled PWA update lifecycle — 2026-11-06

- BODY-060 commits: service worker `a23066e40ac1abf899d9aac3a1f578927ef37e9b`; root update UI `d73e1d028699b41188f03970f261d245fe26c1f8`; cleanup `828065e3ca7450fc90cf5b2b4a282c3ff9bf6524`. Final blobs `public/sw.js=3af1b8508a1a1703ed51f1d314fdcaf31983bb1c`, `src/routes/__root.tsx=ce7ebd8a2abcc62d95a3d42e474039776f3c9a7d`.
- New workers wait for explicit user approval; root notice supports Update/Later and reloads only after controllerchange. Shell cache namespace advanced to v4; no authenticated/business payloads added to service-worker caching.
- Added acceptance leaf `DLV-014-PWA-UPDATE-PROMPT-001`. State: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/offline update/Bolt/database/Preview/production operation was run. No PASS claimed.


## P1 body update — customer order XLSX and return request A4 print — 2026-11-06

- Customer order XLSX: main commit `a8b093527c580ce2fde67248072f591b9b57729c`; builder blob `0e9784a8943ed0824378afa8a790dafbf9a94413`; UI blob `05c21aee4f76a2e7aff15eb8446fd8f190765576`. Four Arabic worksheets use the loaded customer order projection; excludes prices, costs, margins and identifiers. Added matrix leaf `DLV-011-CUSTOMER-ORDER-XLSX-001`.
- Customer return print: main commit `6ac5bd9bee33de74cee0bbe15358f0b80337f814`; `CustomerReturnsPage.tsx` blob `e4f3001096acd5ce4f3b529406bf2301c84a6cf2`. Per-request A4 print output excludes money/internal identifiers and explicitly disclaims physical receipt, final approval, credit memo and refund. Added matrix leaf `DLV-011-CUSTOMER-RETURN-REQUEST-PRINT-001`.
- Both outputs are `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; source only. No tests/build/typecheck/lint/CI/browser/Bolt/database/Preview/production operation was run. No PASS claimed.


## P1 body update — consolidated customer returns history — 2026-11-06

- BODY-057 commits: history component `b54906d6452fc9e59119ae63b29acb3787c3cb8e`; staff link fix `059e67277463f02d3c55b00fe011b1d75a14eb6d`; route `fa96fd9754589c395adf0e4315452c1ece56634f`; route tree `8373a07c9feff4204d9fefb1b3274d224b412f77`; navigation `c08f56f3b716f3eaa2dd4165a10ede6ffe63f7d7`; footer `6ae7a21b1d130ea77b7b1bcb02f7a9f6f3ebc7f6`; Help `b0736e47ceb9845c90e57b5fa9fba0b33deb0b36` (icon fix `b51acd3f8b4bb7e95679bf15aa1562ac0f2a4ceb)); profile `e849baa6f01c666d1706333d18201e8a45911ee3`; Arabic order status `4f6c9abc898ac84b6b0fb82f30e41224dfedd121`.
- Added read-only `/returns` using current customer's RLS-scoped order page and the existing per-order `list_my_customer_return_requests` RPC. 20 orders per page; all summaries validated before displaying; source order links and review history shown. No direct private return-table access or new writes.
- Added matrix leaf `DLV-006-CUSTOMER-RETURNS-HISTORY-001`. State: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/Bolt/database/Preview/production operation was run. No PASS claimed.


## P1 body update — account session revocation — 2026-11-06

- BODY-056 commits: AuthContext `d2aa6092d7cd09403a4057d567f5374a3ce7ea92`; /profile `931e65714388359ac5dc414ae1d4d2ada17c534a`; Help Center `c21e5c335a7d3221c9674450d2abbdc24349cb60`.
- Added separate session scopes: other devices `others` (current session remains), and all devices `global` (current session signs out). Existing ordinary logout stays local. Added confirmation, in-flight protection, failure display and accurate access-token expiry disclosure.
- Added acceptance leaf `DLV-006-ACCOUNT-SESSION-REVOCATION-001`; state `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/Auth/Bolt/database/Preview/production operation was run. No PASS claimed.


## P1 body update — phone/password sign-in — 2026-11-06

- BODY-055 commits: Auth base `9386f10d699ba3cde1e827e1e1c9d26f212a958e`; E.164 normalizer correction `750580d67a91acc006546eff643c6037f6ccbd50`; Login UI `4067958f8bf80f39220b5338173a4f59cc3a9406`; Help `8030278a8a6ffe040328fcab144722fdbfa5c218`; profile phone-only label `c551fb3bf31d599b7c5b257f551884109878c24a`; password screen phone-only label `de77468477d804aae910f43c4b09389947cce804`.
- Login supports email/password or phone/password; Yemen local, +967/00967 and general E.164 phone normalizing. Uses Supabase Auth phone credential path. Existing email login, email registration and email recovery remain unchanged.
- Phone Auth activation and confirmed phone identities are still external configuration prerequisites. New phone OTP sign-up is not implemented; no SMS provider or paid service was enabled.
- Acceptance leaf `DLV-006-PHONE-PASSWORD-SIGNIN-001` appended. State: `IMPLEMENTED_ON_MAIN / AUTH_PROVIDER_CONFIGURATION_AND_ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/Bolt/Auth provider/SMS/database/Preview/production operation was run. No PASS claimed.


## P1 body update — authenticated profile overview — 2026-11-06

- BODY-054 commits: profile route/page `6607901b4b65e9a2471f66ce03463d1cf6029c93`; route-tree `3bc60712c7549033c00b1453e7e4133a67934ea8`; account navigation `88b17e4de227f1ac36f9eb37765cffc3abcb7d88`; footer `48ed9df9ad1dc7f4b286082401d646617347eee0`; Help Center `9f24fd1ec8a649abba57834529b613e5e8ec7710`.
- Added `/profile` with authenticated user name/email/roles and role-appropriate links. Global «الحساب» now targets the profile overview instead of the login route.
- Read-only intentionally. The legacy broad `own_profile_update` RLS policy/table grant was identified; no profile/business mutation was enabled until a narrow field-allowlisted server contract and grant tightening exist.
- Acceptance leaf `DLV-006-CUSTOMER-PROFILE-OVERVIEW-001` added. State: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/Bolt/database/Preview/production operation was run. No PASS claimed.


## P1 body update — authenticated account password change — 2026-11-06

- BODY-053 commits: password UI `d3aa3a2bbdd2b103d19617b264005804cca43daa`; route `8ea2063bfa80abd8cd51afefc76b301d71d9c476`; route tree `c03e62be3d19bb00bde904b3d9f7b71e223f9483`; Help Center `bfb1b567df4e463f0319f7205401a277510a7524`.
- Added authenticated `/account/password`; new value and confirmation are validated in the UI then sent to Supabase Auth `updateUser` using the active session. Returned auth identity must match the current user before success. Password is not stored in app DB/local/session storage.
- Reauthentication failures are surfaced without success and direct the user to existing password recovery. No new password RPC/table/migration/provider.
- Added matrix leaf `DLV-006-ACCOUNT-PASSWORD-CHANGE-001`. State: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/Bolt/database/Preview/production operation was run. No PASS claimed.


## P1 body update — customer payment history route — 2026-11-06

- BODY-052 commits on `main`: CustomerPaymentsPage `a8f99af47f2f07f0ae2448595e60234116d1ac73`; route `0c8d1428c0b07e2fa00fdc3b23a1c127153a5844`; route-tree `2951fff959abe2f44d51c9b240f38ba83c465b25`; navigation `0df9b39d40adef06332397967b70f1a05c3875bf`; footer `3bbce03c22acadbc565aebfcad757551b6c41389`; help `c6bbf686e49a4e53365785cff591311428928af2`.
- Added customer `/payments` as a read-only projection of the existing `get_customer_account_statement` RPC. Shows date/invoice/amount/currency only where the associated invoice is in the loaded detail set; preserves the 200-invoice and 500-payment bounds and withholds unresolved money fields.
- No customer payment command, receipt, journal or balance mutation was created. Payment initiation remains contract-dependent on P2.
- Added acceptance leaf `DLV-008-CUSTOMER-PAYMENT-HISTORY-001` to the sole acceptance matrix. State: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/Bolt/database/Preview/production operation was run. No PASS claimed.


## P1 body update — searchable customer help center — 2026-11-06

- BODY-051 source commits on `main`: help page `68f736b0b3adb7b136873aaac27001b4ce2dc467`; route registration `3e9290f6b2918777c78aeca25fbb967ceab0c7c7`; global navigation `1232f996abf312851698162e887b3222edf474ca`; footer `d81267e9e12ac3da5fc14b890cc3b5a0ba68ebf9`.
- Added `/help` with normalized Arabic FAQ search, 10 source-grounded answers and working links to existing order, reorder, address, invoice, quote, company-member and service-case pages. Added access from the global navigation and storefront footer.
- Does not claim GPS shipment tracking, automatic WhatsApp sends or an unpublished policy. Customer case creation continues through the existing authorized `/service-cases` workflow.
- Acceptance row `DLV-002-HELP-CENTER-001` appended to the sole remaining-screen matrix. State: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/typecheck/lint/CI/browser/Bolt/database/Preview/production operation was run. No PASS claimed.


## P3 body update — supplier receipt tail and completion-evidence counters — 2026-11-06

- Parent `65312224cd73e4d7474acbba1b89b7c548876e1a`; code commit `511b7e3a3ffdfa81a703d92eeec3e05751b8c661`.
- Quote/performance comparison now surfaces source P90 actual lead time only when at least 10 completed samples exist; median retains 3 sample minimum and on-time rate retains 3 promised-delivery sample minimums.
- Exposes source counts for received-status purchase orders without proven completion and completed orders without an awarded delivery promise. These are distinct source conditions; no employee blame, inventory shortage or delay cause is inferred.
- Tests authored but NOT RUN. No build/typecheck/lint/CI/browser/Bolt/DB/Preview/Vercel/production operation. Existing supplier matrix row updated in place.


## P3 body update — customer quote lifecycle funnel — 2026-11-06

- Parent `f6643a67232e991c816a1e6cf26286053f8f5c2c`; commits `baee1a7f9417b4eb42d16c442b1e9424d4423e93`, `4755f7dd027c6c659830142594016e7341dc5ced`, `baa16ca9c4e5da78d88a8c2ca39f7be2e2c21d59`.
- Added aggregate-only authenticated staff reader for the customer quote created_at cohort, strict status-count parser, Arabic assistant intent, and aggregate summary panel. No customer/quote/line IDs, prices, amounts or notes are returned.
- The panel reports current status of the cohort as of server timestamp. Explicit acceptance rate uses accepted/(accepted+rejected) only when at least 3 decisions exist.
- Accepted quote does not imply order conversion; `sales_quotes` has no order reference and no immutable response timestamp. No conversion or response-time metric is claimed. Date expressions unsupported by the rolling UTC windows are rejected.
- Read-only: no quote response, pricing, order, inventory, invoice, payment, ledger or journal write. No P1 route/workspace changes.
- Tests authored, NOT RUN; migration not applied; no build/typecheck/lint/CI/browser/Bolt/DB/Preview/Vercel/production acceptance. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. Matrix leaf: `REF-NL-CUSTOMER-QUOTE-PIPELINE-001`.


## P3 body update — supplier quote and actual performance decision support — 2026-11-06

- P3 code parent `d05f343bfb40a6501d2048d53cb661787ba45c92`; performance-join commits: `e12e229662c7e1f2e734510be206581eeefeb870`, `9255504d928a94e02af4e3f772893c57d08dca1b`, `eb65659a797d72ae1d1b0cde3e5d1750866034d6`, `dcabfeafceaafb817afda64b309cd7f83aa5c805`, `f211ef873e083b0f9ff101321ffdd119371acfd7`, `8ac09e9081e1b76eafda5113ce898396ebbf7b49`.
- Reuses existing `fetch_supplier_performance_snapshot` with the existing quote source for a 90-day UTC period. Server resolves the organization and authorizes both reads. Join is on supplier ID within those server-scoped results; identifiers do not render.
- Promised quote delivery days remain separate from actual receipt median. Median and on-time rate require 3+ samples independently. Complete-period absence means no eligible PO for performance in that window; partial-page absence remains unknown.
- Denied/unavailable performance preserves the quote result as PARTIAL. No synthetic score, supplier ranking, award, PO, stock/payment/ledger write or new RPC/schema/provider.
- Tests authored, NOT RUN; no build/typecheck/lint/CI/browser/Bolt/database/Preview/Vercel/production acceptance. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; same supplier quote matrix leaf updated in place.


## P3 body update — supplier commercial terms and bounded quote-price history — 2026-11-06

- Source code parent `9a0ab3ec8546f298433c79c43a28663839455af1`; extension commits are listed in the canonical P3 checkpoint.
- Supplier comparisons now expose source delivery days, payment terms and validity separately; missing values remain NULL. A separate history calculation uses first/latest saved quote timestamps per supplier/product/quantity/UOM/currency.
- History requires distinct created_at times, valid line arithmetic and non-future source timestamps. Zero starting price withholds percentage. The 200-row source page remains bounded and PARTIAL at the limit; explicit date-window analysis is refused.
- No synthetic weighted score, supplier-quality rating, forecast, award, PO, stock, payment or ledger action. No new RPC/schema/migration/provider or P1 workspace change.
- Tests authored, NOT RUN; no build/typecheck/lint/CI/browser/Bolt/database/Preview/Vercel/production acceptance. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. Existing matrix row `REF-NL-SUPPLIER-QUOTE-COMPARISON-ASSISTANT-001` updated in place.


## P3 body update — Arabic supplier quote comparison assistant — 2026-11-06

- Code parent `555bfe59a09d447d016df9d22c089815118f8b5d`; code commit `baad6f9f14caf792e109c86c6e99abda01634f85`.
- Added `SUPPLIER_QUOTE_COMPARISON_OVERVIEW` using the existing manager/admin purchasing-authorized `fetchSupplierQuotes()` / `fetch_purchase_supplier_quotes` source, deterministic exact-basis engine, and a dedicated Arabic comparison panel.
- Current received offers only; compare exact product, quantity, UOM and currency; keep latest record per supplier; exclude awarded/expired; withhold incomparable or arithmetically inconsistent rows. No FX/UOM/quantity conversion and no supplier-quality or award claim.
- Source cap is 200 without total/cursor; a returned page of 200 is marked PARTIAL. UI group/offer limits report omitted counts.
- This addition is read-only: no quote award or purchase-order creation, no supplier contact, stock, payment or ledger side effect. No new RPC/SQL/migration/provider and no P1 procurement workspace changes.
- Focused tests authored but NOT run; no build/typecheck/lint/CI/browser/Bolt/database/Preview/Vercel/production acceptance. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Exact evidence and Bolt gates are in the P3 checkpoint and matrix leaf `REF-NL-SUPPLIER-QUOTE-COMPARISON-ASSISTANT-001`.


## P3 body update — Arabic shift readiness and closeout assistant — 2026-11-06

- Code parent: `b662ef538d87f1d705d4d4517994b3f78025d7f6`; code commits: `3afd39faebea4f4c898e84c77fe9b2e13fe52749`, `5f716ea481a0d07b7dbdf720faf7891331423ebe`, `d69c1ef4ed6ef433f16a78bea95f12d43f239870 and strict read-only guard c7a67c33c97996c0eebba5934a3afea1bcd7558d`.
- Added `SHIFT_OPERATIONS_OVERVIEW` Arabic assistant intent using the existing `fetch_operational_shift_workspace` reader, `buildShiftOperationsCenter` and `ShiftOperationsCenter` UI.
- A single explicit valid business date is required. Relative date, missing date, multiple dates or invalid calendar date returns CLARIFICATION before source access; no browser/UTC date is guessed. The organization time zone and source asOf are presented from server output.
- Existing DENIED / NOT_FOUND / UNAVAILABLE and malformed-source behavior are preserved. Summary includes opening readiness, operational closeout, financial closeout eligibility and evidence coverage. Non-applicable source checks do not inflate the incomplete-source count.
- This is read-only: no shift start, cash count, handover, financial close, inventory movement or journal posting. No new RPC, SQL, migration, permission path, route or P1 workspace modification.
- Source tests were authored, not run. No build/typecheck/lint/CI/browser/Bolt/database/Preview/Vercel/production operation was run. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Exact Bolt acceptance gates are documented in the P3 checkpoint and matrix leaf `REF-NL-SHIFT-OPERATIONS-ASSISTANT-001`.


## P3 body update — Arabic decision memory and evidence-backed learning — 2026-11-06

- Code commits `e654903224ca378dc7862cf5e195e9a8abc079d6` and `5f0d3b67fd94fceea766ccdad4db187b9e053c0f`; code-bearing parent was `541b3902fe08eb65c39781b04b315027710a2478`.
- Added allow-listed Arabic `DECISION_MEMORY_OVERVIEW` and connected the existing decision outcomes reader (first 100) to `buildDecisionMemoryBook`, the existing evidence-gated `buildDecisionPolicyReviewSuggestions`, and the existing `DecisionMemoryBook` component in the Arabic assistant.
- The loaded/total boundary stays visible and a paginated source remains PARTIAL. Review drafts require measured decisions, verified complete memory, reviewed lessons, comparable verified expected/actual metrics and matching source evidence. No causal attribution or automatic policy/price/credit/inventory change.
- Existing memory capture and lifecycle controls are separate explicit user actions through existing authenticated server RPCs; this addition adds no new write API, schema, migration, provider or permission path.
- Changed code paths: `natural-language-assistant.ts`, `natural-language-assistant-client.ts`, `NaturalLanguageAssistant.tsx`, `natural-language-assistant.test.ts`.
- Source tests were authored but NOT run. No build/typecheck/lint/CI/browser/Bolt/database/Preview/Vercel/production operation was run. Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Exact limitations and Bolt proof requirements are in `docs/execution/P3_CHECKPOINT.md`, `docs/bolt-source-reconciliation/PROGRAMMER_3_EXECUTION_CHECKPOINT.md` and matrix leaf `REF-NL-DECISION-MEMORY-ASSISTANT-001`.


## P3 body update — Arabic Business Health assistant — 2026-11-06

- P3 code commits: `3cde36503c7e7b8de406755de81c4cee25c7203d` and `a66abc8475f0b0faf722218a9128051081855210`; latest documentation checkpoint commit before this update: `e8b9241be11bf84f8d385ecda7c74fae5180bdcb`.
- Added Arabic `BUSINESS_HEALTH_OVERVIEW` intent and a read-only composite client reusing existing tenant-scoped inventory, cashflow and customer-retention readers plus the existing deterministic health engines.
- Requests share one client-captured asOf. No new RPC, SQL, migration, route, external AI call or business write was added.
- Missing bank opening balance and due obligations remain unavailable; net liquidity and projected bank balance are withheld. DSO/DPO/CCC and unsupported revenue concentration remain uncalculated; currencies are not combined.
- Changed paths are limited to `src/lib/intelligence/business-health-assistant-client.ts` (new), `natural-language-assistant.ts`, `natural-language-assistant-client.ts`, and `NaturalLanguageAssistant.tsx`. P1 workspace, app shell, commerce pages and routes were not changed.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/typecheck/lint/CI/browser/database/Bolt/Preview/Vercel/production acceptance was run; no PASS/runtime claim.
- Exact acceptance and limitations are recorded in `docs/execution/P3_CHECKPOINT.md`, `docs/bolt-source-reconciliation/PROGRAMMER_3_EXECUTION_CHECKPOINT.md` and matrix leaf `REF-NL-BUSINESS-HEALTH-ASSISTANT-001`.

## P3 body update — source-neutral assistant read failures — 2026-11-06

- Commit `95d8be1c29b96ddd65a6f67ab76dcf24bd38655a` removes the misleading generic denial message that referred to purchasing/finance roles for unrelated assistant queries.
- Generic missing/unavailable RPC responses now state that the approved source is unavailable and no fallback/local data was substituted. Source-specific typed denials remain preserved.
- Status: `IMPLEMENTED_ON_MAIN`; no test/build/CI/runtime claim.

## P3 body update — Arabic commerce policy catalog read — 2026-11-06

- Commit `c94d2360b8e5db31fee3efdd43d813b515edc642` adds Arabic read intents for policy lifecycle overview and changed source fingerprints using the existing `fetch_commerce_policy_catalog` RPC/client.
- Output is aggregate-only: scheduled/effective/expired/superseded counts, sourceChanged count, asOf and returned/total coverage. IDs, owners, rules, rationale and source payloads are not displayed; incomplete catalog pages remain PARTIAL.
- Existing policy RPC authorization is preserved; no registration, activation, simulation, rollback or business write is triggered.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/lint/typecheck/CI/browser/database/Bolt/Preview/Vercel/production acceptance was run.

## P3 body update — manager task action shortlist — 2026-11-06

- Code commit `e9aa25e237377e446fcf1a62bfd09f288e87ad69` enhances the existing Arabic manager-risk intent with “أهم خطوات الإدارة” and “أولويات الإدارة اليوم”. It uses the existing manager-only `fetch_task_intelligence_report(MANAGER)` RPC.
- The assistant displays up to five server-ranked high/critical open risks with deterministic why-now and next-step explanations derived from saved priority/status/due/age facts. It distinguishes complete vs bounded manager-risk coverage and no longer exposes assignee/source entity UUIDs.
- No assignment, completion, finance, inventory or other write action is triggered. The raw TaskCenter task-list API was deliberately not reused because its role filtering is client-side rather than an independent server-scoped assistant contract.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/lint/typecheck/CI/browser/database/Bolt/Preview/Vercel/production acceptance was run.

## P3 body update — Arabic role-scoped task performance read — 2026-11-06

- Code commit `0578c3bb84e05654412ceb03f98539e7e6e2aefa` adds the Arabic `TASK_PERFORMANCE_OVERVIEW` intent and reuses the existing `fetchTaskPerformanceScorecard()` client/RPC and `TaskPerformanceScorecard` UI.
- The output is aggregate-only by authenticated visible task roles and task type. Historical date windows and individual employee ranking queries remain unsupported. Incomplete audit and other unavailable metrics remain explicitly withheld.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/lint/typecheck/CI/browser/database/Bolt/Preview/Vercel/production acceptance was run in this source-only continuation.

## P3 body update — Arabic Growth Radar assistant read path — 2026-11-06

- Commit `33212afd4b332177a64f18f0cdd2e21ce6a677e7` adds the Arabic `GROWTH_RADAR_OVERVIEW` intent using the existing tenant-scoped customer-retention aggregate and deterministic GrowthOpportunityRadar result.
- Current source signals are repeat-purchase and customer-activity decline only; full-population completeness is carried to the UI, and partial population is labelled partial. Quote conversion, unavailable-product search demand and product performance are not inferred from absent data.
- Corrected the radar heading to “رادار فرص النمو الموثقة”; no profit prediction, automatic order or business write is claimed.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/lint/typecheck/CI/browser/database/Bolt/Preview/Vercel/production proof was run for this code batch.

## P3 body update — constrained decision measurement from cashflow source — 2026-11-06

- Commit `9a5e8c67f04adcfc488e91978983a3ac3014101e` connects the existing decision MEASURE command to a read-only, exact-period cashflow source request, but only for a saved verified `cashflow.expected_collections` baseline using `nasr1.receivables-outstanding@1` and the exact same currency/period.
- The UI requires complete/acceptable source and schedule quality, matching formula and period, a later measurement timestamp, unique evidence IDs contained in the returned evidence records; the server still recomputes the full same-tenant invoice/payment set and amount. Ambiguous retry retains the same event/idempotency IDs and proof payload.
- Semantics are explicitly bounded: the recorded amount is the outstanding customer-invoice balance due in the selected period at the measurement timestamp, not the sum of bank receipts or bank cash movements. No payment or ledger posting is created; user-entered amounts and other metric keys remain blocked.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/lint/typecheck/CI/browser/database/Bolt/Preview/Vercel/production acceptance was run in this body-only continuation.

## P3 product-body update — Arabic decision outcome assistant — 2026-11-06

- Code commit `a259462c29feb3b3407f3c159aa4ce3af3adabc4` adds three read-only Arabic decision intents on the existing `fetch_decision_outcomes` RPC: overview, pending review, and awaiting execution.
- Output is aggregate-only, permission-denial preserving, and explicitly `PARTIAL` when the first 100 rows do not cover the total. It does not interpret history from a current snapshot or expose owner/decision details.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/lint/typecheck/CI/browser/database/Bolt/Preview/Vercel/production proof was generated in this body-only batch.

## P3 product-body update — decision outcome lifecycle controls — 2026-11-06

- Code is committed on `main`: `ee5bba71952b899c6bb86bad9accec70b785ff9e` (parent `bb59a109e7bc46138e07149db9d27ac106327df1`). It adds state-specific decision lifecycle controls inside the existing Decision Memory Book, stable caller-supplied event/idempotency IDs for ambiguous retries, and the trusted owner profile ID in the memory DTO.
- The UI can submit for review, approve/reject with a reason, assign only to the trusted owner already returned by the server, start execution and record completion; it does not post financial or stock mutations.
- Measurement stays withheld until a verified, source-backed proof is available. The existing cashflow measurement contract is narrow and is not generalized by user-entered values.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/lint/typecheck/CI/browser/database/Bolt/Preview/Vercel/production verification was run in this body-only batch.
- Do not infer 95% closure from this commit: the weighted remaining P3 requirement denominator is not yet computed, and multiple source/Bolt-owned gaps remain open.

## P3 body update — 2026-11-06

- P3 latest code-bearing delivery is `eabde4b160cab74b1856ca80a178e88968fc5dc0`; the latest P3 checkpoint refresh immediately before this state refresh is commit `b6f4e7d6ec413b3e0a091b94d9d5e93c2d630fde`.
- Extended Section 61 quality review reads/UI and Section 57 Arabic assistant: independent direct quality RPC read, scorecard composition that survives an unavailable quality migration, reusable metrics panel, explicit true/false/pending alert counts, optional decision linking using only IDs returned by `fetch_decision_outcomes`, and allow-listed Arabic read-only quality queries.
- Extended Section 57 with aggregate-only customer-service intelligence: tenant-scoped open/response-SLA/resolution-SLA/unassigned/priority counts from a new RPC, strict detail-rejecting DTO, four Arabic intents, current-snapshot-only planner and an Arabic metrics panel. New matrix leaf `REF-NL-CUSTOMER-SERVICE-INTELLIGENCE-001`; Bolt handoff `docs/execution/contracts/P3_CUSTOMER_SERVICE_INTELLIGENCE_HANDOFF.md`.
- P3 handoff: `docs/execution/contracts/P3_TASK_QUALITY_REVIEW_P1_HANDOFF.md`. Added matrix leaf `REF-TASK-QUALITY-METRICS-ASSISTANT-001`. Detailed exact commit chain and boundaries are in `docs/bolt-source-reconciliation/PROGRAMMER_3_EXECUTION_CHECKPOINT.md`.
- P1 integration mounts are now present: P1 commit `4eb080d6ee44a74a36086a6cb9014e8d0fb4004b` mounts `TaskQualityReviewForm` in `TaskCenter.tsx` with actual task.id/task.updated_at, canManage, key={task.id} and loadTasks refresh; current `IntelligenceWorkspace.tsx` mounts `NaturalLanguageAssistant` with authorized source-navigation callbacks. P3 did not edit P1-owned components.
- Quality/scorecard/audit migrations and the new customer-service aggregate migration `20261106100000_customer_service_intelligence_summary.sql` remain source-only pending approved Bolt non-production acceptance. Focused parser/planner tests are committed but were not run; no tests/build/lint/CI/browser/DB/Bolt/Preview/Vercel/production PASS is claimed.
- P3 next action: extend Section 52 only with exact tenant-scoped operational evidence/formulas; do not infer baselines. For Section 57, historical SLA trend analytics remain unsupported until an append-only tenant-scoped event source and full-period aggregate exist. The new customer-service summary migration remains unapplied pending approved non-production Bolt acceptance. No weighted 95% closure ratio is certifiable without a defined matrix weighting denominator.

## P3 next action
Continue with the next P3-owned Section 52/remaining Section 53–56 and 59–63 gap grounded by the live matrix; do not duplicate completed engines and do not modify P1-owned workspace/routes.


## P1 sequential body update — BODY-COMPLETION-ON-MAIN-033

- Main source SHA: `86cdb16459cb65b28ca88d45749f751e23557fbf`.
- Existing atomic purchase receiving now persists supplier batch number and expiry date on saved receipt lines; UI captures them per received item; strict API/SQL validation requires batch with expiry and prevents posting already-expired lots into available stock. Saved receipt history and A4 print expose the metadata.
- This is receipt-level traceability only; the existing aggregate stock source is unchanged. No lot-level remaining balance or FEFO/FIFO claim is made.
- P1 Checkpoint has the full BODY-033 commit/file record. New leaf `DLV-007-PURCHASE-RECEIPT-BATCH-EXPIRY-TRACEABILITY-001` is `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.

## P1 sequential body update — BODY-COMPLETION-ON-MAIN-032

- Mounted P3's existing TaskQualityReviewForm inside the existing manager/admin Task Center cards with real task ID/version, task-key isolation and the existing reload callback. Closed tasks remain reviewable. P3 engine/client/DTO/persistence files were not changed.
- UI commit `4eb080d6ee44a74a36086a6cb9014e8d0fb4004b`; quality-review migration remains source-only pending Bolt.
- No tests/build/CI/browser/DB/Bolt/Preview/Vercel operations or runtime PASS are claimed for BODY-032/033.

## P1 sequential body update — BODY-COMPLETION-ON-MAIN-031

- Latest P1 UI source commit: `51daf271923dc89a654b35890b2f2faf3997dbd7`.
- Added an accountant/manager/admin Excel export action to the existing receivables-aging report using its loaded `fetch_staff_receivables_aging` RPC payload. Workbook separates the complete per-currency aging summary from the current 200-row detail page; six-bucket totals, full open counts, invoice cents, unique currencies and page continuation are validated before download.
- Internal IDs, tenant/profile identifiers, cost and margin are excluded. Unknown due dates remain a separate bucket. Business text is emitted as literal OOXML strings.
- New acceptance leaf `DLV-011-RECEIVABLES-AGING-XLSX-001`: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; builder commit `34eb38271f6abaa79b0cf048c5eff6173bc7238e`, UI commit `ec3bc25982caf13896ef59a74a31474a6e0ba8e9`, refresh fix `51daf271923dc89a654b35890b2f2faf3997dbd7`.
- No migration/dependency/test/runtime PASS claimed; no Vercel credit or deployment used.

## P1 sequential body update — BODY-COMPLETION-ON-MAIN-030

- Latest P1 product-code SHA: `61c40c123b2116ac1b6d149ccb94bcc194417dff`.
- Added an Arabic five-sheet XLSX download to the existing customer account statement using the same `get_customer_account_statement()` payload. Full-ledger per-currency balances remain distinct from bounded invoice/payment/posted-credit details (200/500/500); unknown amounts remain blank and the export requires the source summary/as-of/credit details to be present.
- New acceptance leaf `DLV-011-CUSTOMER-ACCOUNT-STATEMENT-XLSX-001` is `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No test/runtime PASS is claimed; no migration or dependency was added.
- Builder commit `61c40c123b2116ac1b6d149ccb94bcc194417dff`; UI commit `6e8a0ccec58587d47e5e278a42b6fe2d4f2a4fb3`.

## P1 sequential body update — BODY-COMPLETION-ON-MAIN-029

- Latest P1 product-code SHA: `82424db8079c512f84e87b69715453fe24b6330b`.
- Mounted P3's existing Task Performance Scorecard in the current manager/admin-gated `IntelligenceWorkspace`, wired to the real `fetchTaskPerformanceScorecard()` RPC client, and supplied loading/unavailable/denied/error/ready plus refresh/retry states. Only `src/components/intelligence/IntelligenceWorkspace.tsx` changed; no P3-owned file was edited.
- Scorecard/audit-window migrations remain unapplied in Bolt; source mount is `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`, with no runtime/test PASS claimed.
- No tests/build/lint/CI/browser/E2E/database/Bolt/Preview/Vercel operation or Vercel credit was used for this delivery.

## P1 sequential body update — BODY-COMPLETION-ON-MAIN-028

- Latest product code on `main`: `c24cbe1a4f324dfefd4418632de133eb23e303b0`.
- Campaign pricing preview parity is implemented in source: customer cart/order preview reuses `resolve_active_promotion_price` (same resolver as `place_order`), returns versioned source-calculated discounts/net totals, and the UI rejects legacy preview responses. Files and commit chain are recorded at the top of `docs/execution/P1_CHECKPOINT.md`.
- Migration `supabase/migrations/20261106082000_customer_order_pricing_preview_promotion_snapshots.sql` is not applied to Bolt/Supabase. Source implementation is `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; no runtime or test PASS is claimed.
- P1 continues with the next uncovered non-intelligence capability. P3 ownership and all existing cache/privacy/tenant boundaries remain unchanged.
- This source delivery used no tests/build/lint/CI/browser/E2E/database/Bolt/Preview/Vercel operation, no Vercel credit, no paid provider, and no new dependency.


- Repository: `Report-Engainall/Nasr1`; source branch: `main` only.
- BODY-024 source commits: valid timestamped migration creation `5e932cee090f33261f2417ba6aeec789328a0e2a`; DeviceManagement keyset UI `f782f04ccb009d107169ff05a87812ed47f288d3`; PostgreSQL acceptance source `ad744b92ef058a3cff9bb1f4ba5c494d748613f0`; final UI acceptance source `0940cce583bf826b6ecec51d86aebffe806ee586`. The invalidly timestamped migration predecessor was removed by `ff852f40a47492e9409d207ac0c76f8ef2359b78`.
- BODY-025 supplier quote comparison report commits: projection `f9fb84bb0e3dccc8e37b6277e5992be66592d1c1`; XLSX `7a61a5f92df2b9d4c8f488b74491e0601eda36da`; print sheet `a3bb03dd2c9eb1495019833ac2add8755c30707f`; UI `21c35a08da1e01c392962170e066dcc522a09fa3`; strict UUID fix `0c6b00322a737a042d1b5fc6aa30304299dfeb17`; CSS `4e7e01587b6129a812f9280ed7a4a3b917006038`. Latest code blob references are in P1_CHECKPOINT.md.
- **Only two implementers are active: P1 and P3.** P1 owns product-facing routes/workspaces, typed integration, UI, operational documents and print/XLSX. P3 owns intelligent engines, evidence lineage, tenant-scoped intelligence persistence, snapshot capture/correction and intelligence DTOs. Do not create or assign a P2 implementation stream.
- P1 delivered BODY-019 supplier account activity statement A4/PDF + four-sheet XLSX; BODY-020 supplier payment voucher A4/PDF; BODY-021 customer service desk SLA A4/PDF + three-sheet XLSX; BODY-022 supplier-return A4/XLSX; BODY-023 supplier-credit-note reconciliation A4/XLSX; BODY-024 stable cursor pagination for the organization device-session inventory; and BODY-025 supplier quote comparison A4/PDF + four-sheet XLSX. Source changes await Bolt database/runtime acceptance.
- P3 delivered Section 52 decision-memory persistence/capture; Section 53 shift operations, Section 54 process bottleneck/cycle-time analytics and Section 55 commerce policy governance/safe what-if simulations. P1 has now mounted ShiftOperationsCenter, ProcessBottlenecksPanel and CommercePolicyGovernancePanel in the existing IntelligenceWorkspace.tsx (workspace blob at inspected main head 08c8e58c19898be2432869ca069bc7353eda1). This closes the workspace mount only; migrations remain source-only and Bolt database/runtime/action acceptance remains pending. P1 must not recreate P3 intelligence logic.
- Latest P3 source product cursor: REF-TASK-QUALITY-REVIEWS-001 — IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING; latest P3 source SHA 1f09197ec8aa412428ae759353b32ede3b033e45. Added append-only same-tenant manager review events for task actionability, recommendation approve/reject/defer and post-review alert verdicts; typed reason codes, stale task-version guard, idempotent replay/conflict, manager-only metrics, false-alarm/actionability/rejection/deferral/repeated-cause aggregates; integrated into the existing task scorecard wrapper and Arabic UI; added TaskQualityReviewForm for P1 TaskCenter mount. PostgreSQL acceptance source and focused unit/component tests are committed but NOT run. Migration supabase/migrations/20261106090000_operational_task_quality_reviews.sql remains unapplied. P1 handoff: docs/execution/contracts/P3_TASK_QUALITY_REVIEW_P1_HANDOFF.md.
- Supplier invoice capture/three-way match, supplier payment/settlement, source evidence attachments, customer service case management/portal/SLA, Business Health Map and Growth Opportunity Radar are existing product capabilities and are reused rather than rebuilt.
- Existing PWA/cache boundary: `public/sw.js` caches only public home shell/static assets and excludes auth/API/RPC/Supabase traffic; `src/lib/offline-catalog-cache.ts` scopes data by profile/tenant/warehouse fingerprint; `src/lib/offline-cart.ts` stores product IDs and quantities only. Do not add prices, balances, order totals, finance documents or authenticated responses to offline cache.
- This continuation ran no tests, build, lint, CI, CodeInspector, browser, E2E, migration application, Bolt runtime, Preview, Vercel or production operation. No PASS or production acceptance is claimed. Migrations remain source-only until Bolt New sync/apply. No Vercel credits or paid providers were used. GitHub commits are the delivery record; notification receipt depends repository watch settings and is not claimed.

## Current sequential product cursor

- `BODY-COMPLETION-ON-MAIN-025` — supplier quote comparison A4/PDF + four-sheet XLSX — **IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING**.
- Projection: `src/lib/supplier-quote-comparison-print.ts`; XLSX: `src/lib/supplier-quote-comparison-xlsx.ts`; Arabic print sheet: `src/components/SupplierQuoteComparisonPrintSheet.tsx`; role-gated UI: `src/components/SupplierQuoteWorkspace.tsx`; scoped A4 CSS in `src/styles.css`.
- It uses the existing fetched quote snapshot only, excludes quote notes/internal IDs, groups comparisons by product and currency, and computes lowest recorded unit cost for status=`received` only. No new DB object or award operation was added.
- BODY-025 feature/source commits: projection `f9fb84bb0e3dccc8e37b6277e5992be66592d1c1`; XLSX `7a61a5f92df2b9d4c8f488b74491e0601eda36da`; print sheet `a3bb03dd2c9eb1495019833ac2add8755c30707f`; UI `21c35a08da1e01c392962170e066dcc522a09fa3`; strict UUID fix `0c6b00322a737a042d1b5fc6aa30304299dfeb17`; CSS `4e7e01587b6129a812f9280ed7a4a3b917006038`.
- Historical BODY-024 remains complete on source; migration `supabase/migrations/20261106000000_device_session_keyset_pagination.sql` is not applied. Its stable cursor pagination is in `src/components/DeviceManagement.tsx`; source acceptance contracts in `src/test/device-management-session-cap.test.tsx` and `scripts/test-session-management.mjs` were edited but not executed.
- Historical BODY-023 supplier credit note reconciliation and BODY-022 supplier return document outputs remain preserved in the P1 checkpoint.
- P1 next action: continue the next genuinely uncovered mandatory non-intelligence product capability; use the acceptance matrix to avoid duplicating implemented routes, source workflows or reports.
- P3 next action: extend the existing decision-outcome/learning-loop measurement path to comparable operational outcomes (order lateness, collections, receiving, settlement and inventory variance), with a persisted pre-change baseline and post-change source evidence. Only compare matching metric definition, formula, unit/currency, period and tenant; keep impact unavailable when baseline or source coverage is incomplete. P1 mounts TaskQualityReviewForm in the existing TaskCenter cards using real task.updated_at; the quality migration remains source-only until Bolt applies it and proves exact-SHA acceptance.

## Bolt handoff boundary

- Sync `Report-Engainall/Nasr1` from `main` into Bolt New.
- Bolt New owns DB connection, migration application, environment-specific integration and end-to-end runtime acceptance. The source repository does not claim those operations have happened.
- Preserve one source of truth: official GitHub `main`; no side branch/PR workstream for this continuation.

---

# P3 SOURCE DELIVERY — 2026-11-05 — REF-DECISION-MEMORY-BOOK-001

- Current main integration head: `0fb407c784f0c7e4ffa1b097b2b81c07319f8368`; P3 code commit: `6c91b244e14036e07b5a88bc066c77ef3b241e59`. The later P1 commit touched only `SupplierInvoiceWorkspace.tsx`.
- Section 52 capture/persistence delivered in the P3 code commit: `supabase/migrations/20261105270000_intelligence_decision_memory.sql`; engine, UI and clients are committed on main.
- The decision-memory flow now has immutable tenant-scoped versions, an append-only event trail, idempotent server capture/correction, source-validated invoice/payment evidence and the `memorySnapshot` read DTO. No P1-owned files were changed by P3.
- Migration is source-only until applied in Bolt/Supabase. Runtime acceptance remains pending; no tests/build/CI/browser/DB/Preview/production proof is claimed.
- Next P3 body after migration acceptance: canonical section 53. Do not redo sections 50/51. P1 sequential pointer `BODY-COMPLETION-ON-MAIN-018` remains separate.
- No Vercel credits or paid providers were used.

---

# PARALLEL P3 PRODUCT CHECKPOINT — 2026-11-05 — REF-DECISION-MEMORY-BOOK-001

- Repository `Report-Engainall/Nasr1`; only branch `main`.
- Exact product code cursor: `f2c10b37031cba3551e0f0acef5d868afb3a756e`.
- Final P3 blobs: `src/lib/intelligence/decision-memory.ts` = `8f673ed4f7ec265212ddd1326d8a87d64bd44c50`; `src/components/intelligence/DecisionMemoryBook.tsx` = `b4289972ab6ae0293a69bad7cc982f642ea1efdf`.
- The component is mounted in `IntelligenceWorkspace.tsx`. The current P2 DTO still supplies no immutable memory snapshots; the workspace intentionally passes `snapshots: []` and renders current decisions as PARTIAL/UNVERIFIED. Do not mark complete until P2 delivers the snapshot DTO.
- Canonical reference: section 52 — decision memory and learning.
- P3 files committed: `src/lib/intelligence/decision-memory.ts`, `src/components/intelligence/DecisionMemoryBook.tsx`, P3 library/component exports, and the mount inside `IntelligenceWorkspace.tsx`.
- Engine validates versioned decision snapshots, evidence-bound facts, labelled opinions/hypotheses and assumptions, alternatives/chosen option, action/review state, lessons, append-only corrections, and comparable expected/actual metric snapshots. It checks actual metric agreement with the existing decision lifecycle summary and withholds mismatched formula/unit/currency/period/as-of comparisons.
- Current P2 DTO lacks full decision memory snapshots and full measured-outcome lineage. The panel deliberately displays existing rows as PARTIAL/UNVERIFIED and identifies missing fields; it does not synthesize snapshots. P2 contract is appended to `P3_INTELLIGENCE_AGGREGATE_CONTRACT.md`.
- State: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; P2 persistence/RPC/read DTO integration remains outstanding. No tests/build/CI/browser/DB/Preview/production check run; no PASS claimed.
- No Vercel credit, paid provider, new dependency or production change.
- Existing sequential `BODY-COMPLETION-ON-MAIN-018` pointer and P1/P2 owner paths remain unchanged.

---

# PARALLEL P3 PRODUCT CHECKPOINT — 2026-11-05 — REF-BUSINESS-HEALTH-MAP-001

- Repo `Report-Engainall/Nasr1`, branch `main`; base `4f2ebcee064f399b53c15f2ed919a8395e939bd7`.
- Initial product commit `d32a833490a79b5bbc60f866ba258d18ad1e7107`; evidence hardening `f924e0cc2288866a99ae2faad68b069f64335e41`.
- Final integrated P3 code cursor `f2c10b37031cba3551e0f0acef5d868afb3a756e`; final blobs: engine `755a3a75595d12e2a3d2fa2ccf2975a228800c19`, component `f52738ce674b7fc8c07d9481f7f350efaf81744d`.
- The component is mounted in the existing intelligence workspace and exposes each source's own period/as-of; mismatched scopes are not compared or silently summed.
- Delivered canonical section 51 using P3 intelligence paths only: `business-health-map.ts`, `BusinessHealthMap.tsx`, exports, P1/P2 contracts.
- Composes existing verified liquidity, cashflow, dead-stock, replenishment and customer-retention engines. Does not requery or mutate financial/stock records.
- Prevents double counting: expected collections/due obligations already in net liquidity; stagnant stock is non-cash; same exposure requires matching amount plus shared evidence; 7/30/90-day cashflow horizons remain distinct; no grand capital total without proof of disjoint populations.
- CCC/DSO/DPO and product/supplier concentration stay NOT_CALCULABLE where inputs are missing. Customer concentration only appears when the full customer aggregate is verified.
- P1 handoff: mount `BusinessHealthMap` in the current intelligence surface; P2 handoff: provide same-tenant source outputs and matching as-of/period/lineage.
- Status `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. No tests/build/CI/browser/DB/Preview/production verification run; no PASS claimed.
- Next P3 feature after P1/P2 mount/data handoff: canonical section 52, decision memory and outcome learning using existing decision-outcome and learning-loop engines.
- Sequential BODY-COMPLETION-ON-MAIN-018 supplier-finance UI remains separate and unchanged.

---

# PARALLEL P3 PRODUCT CHECKPOINT — 2026-11-05 — REF-GROWTH-OPPORTUNITY-RADAR-001

- Repository: `Report-Engainall/Nasr1`; only branch: `main`.
- Base code SHA: `52ef0b3f92ea5cd063b78eca16a95e92dc8d7a11`; initial feature/hardening SHA: `7736d661746c5c663fa0b55d468b42a93c64fa2c`.
- Final integrated P3 code cursor: `f2c10b37031cba3551e0f0acef5d868afb3a756e`; final blobs: engine `c5ba2e2af3906c60bfff34ac8b6daad20fb1f98d`, component `dbb2b92c60c78e6009886d59320d65ffb1561c4b`.
- Current connected aggregate provides customer repeat-purchase and decline signals; quote, unavailable-search and product-performance signals stay withheld until their source contracts are delivered.
- Delivered `REF-GROWTH-OPPORTUNITY-RADAR-001` (canonical intelligence specification section 50): deterministic growth-opportunity engine plus reusable Arabic RTL display component.
- Files: `src/lib/intelligence/growth-opportunities.ts`, `src/components/intelligence/GrowthOpportunityRadar.tsx`, their barrel exports, and the P3→P2 aggregate / P3→P1 component contracts.
- Five signal families: unconverted quotes, unavailable-product demand, customer decline, repeat purchase and product performance. Only unique, source-backed, VERIFIED/COMPLETE/ACCEPTABLE metrics are admitted; same currency/UOM and comparable equal-length periods are mandatory. Incomplete signals are withheld with reason codes.
- Financial source amounts are shown only as actual source evidence; no expected profit, lost revenue, conversion probability, FX, causal reason or automatic task/action is created.
- Main commits: `40dbab10982faefc64e35901d03eb4de0b4b5df3`, `7736d661746c5c663fa0b55d468b42a93c64fa2c`.
- Current acceptance: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; no tests/build/CI/browser/database/Preview/production checks run; no PASS claimed.
- P2 handoff: publish same-tenant verified aggregates and exact source evidence described in `docs/execution/contracts/P3_INTELLIGENCE_AGGREGATE_CONTRACT.md`.
- P1 handoff: mount exported `GrowthOpportunityRadar` and connect authorized source navigation per `docs/execution/contracts/P3_INTELLIGENCE_P1_COMPONENT_CONTRACT.md`.
- Keep sequential BODY-COMPLETION-ON-MAIN-018 supplier finance UI work in its existing owner paths; no overlap.
- Next independent P3 body: canonical specification section 51, business-health and trapped-capital map, composed from existing evidence engines with explicit overlap elimination.
- Exact current sequential cursor remains recorded below in the existing state file; this parallel P3 checkpoint does not replace BODY-COMPLETION-ON-MAIN-018.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — BODY-COMPLETION-ON-MAIN-018 — SUPPLIER INVOICE THREE-WAY MATCH

- Repository: Report-Engainall/Nasr1; branch: main only.
- Base code SHA: 6ca6f9700b797eb120dec6bfe6f8fc278d010858; current code SHA: da9d6495ef36a4f37ca91ce21153e0b6c7b9bcf5.
- Sequential work completed: BODY-COMPLETION-ON-MAIN-017 supplier payment settlement, then BODY-COMPLETION-ON-MAIN-018 source-backed supplier invoice capture and three-way match.
- Ownership: P2 owns the migration and typed service paths below. P1 owns new finance/procurement UI components and their route mounts. P3 remains owner of intelligence modules and release/governance integration. No P1 component or P3 intelligence file was changed in this delivery.

## Product functionality delivered

### Supplier invoice document and three-way matching
- Added supabase/migrations/20261105240000_supplier_invoice_three_way_matching.sql and src/lib/supplier-invoices.ts.
- The invoice is a separate immutable supplier document tied to one same-tenant canonical purchase order and its actual physical receipt lines. It is not a second payable ledger or a duplicate purchase order/receipt.
- Header capture requires the real supplier invoice number, invoice date, explicit merchandise subtotal, explicit tax amount and invoice total; server derives supplier identity and currency from the saved PO / organization.
- The server requires the invoice merchandise subtotal to equal the exact sum of line values; invoice total must equal merchandise subtotal + explicitly supplied tax. No tax rate, withholding, freight, discount or FX value is inferred.
- Each line references an actual receipt_item_id from the same purchase order; it checks received quantity, prior non-rejected invoice quantities, the PO ordered unit cost, physical receipt unit cost and supplier-invoiced unit cost. Source cost gaps block matching rather than become zero.
- Duplicate invoice number is rejected per supplier (case-insensitive); idempotency key is payload-bound and replay-safe. PO-scoped advisory locking serializes quantity reservations to prevent concurrent over-invoicing.
- Exact three-way matches are accepted as matched. Price discrepancies are placed in variance_pending. Only a different finance actor can approve or reject the variance with a reason; source, line and review history are immutable/append-only.
- Actual tax is retained as invoice evidence. If tax is non-zero its tax_accounting_status is pending; no tax-account mapping, tax journal or payable adjustment is invented. The PO receipt accounting remains the existing payable source, preventing a duplicate payable journal.
- Workspace RPC returns eligible submitted/partially_received/received POs with physical receipts, receivable quantities, actual source costs, invoices, line comparisons and review history with bounded pagination.

## Delivery records

- Base before BODY018: 6ca6f9700b797eb120dec6bfe6f8fc278d010858.
- BODY018 code commit: da9d6495ef36a4f37ca91ce21153e0b6c7b9bcf5.
- Migration blob: b5c78a5b8c5fe77ec9115641146be87a8fffb773.
- Typed client blob: 0cfe8b0b87774697755421f7695b8a5d6ae44529.
- Prior BODY017 payment source final code: 6ca6f9700b797eb120dec6bfe6f8fc278d010858; final payment migration blob 44c15006822acc4367cce1cde504bfc13f95fe8f; typed client src/lib/supplier-payments.ts; statement extension src/lib/supplier-account-activity.ts.
- Acceptance row: DLV-007-SUPPLIER-INVOICE-THREE-WAY-MATCH-001, IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING.
- P1 handoff is at the top of docs/execution/P1_CHECKPOINT.md and requests mounting both payment and invoice service contracts without modifying P2 paths.
- No tests/build/lint/typecheck/CI/browser/E2E/database migration application/Bolt Preview/hosted or production verification was run in this product-body batch. No PASS is claimed. Migration is source-only and unapplied.
- No Vercel build/preview/deployment, no Vercel credit, no paid service/provider/dependency, no production mutation or live integration. GitHub main commit notifications remain subject to repository watch settings; no delivery receipt is claimed.

## Next action

- NEXT_ACTION_ID: P1-SUPPLIER-FINANCE-UI-MOUNT-001.
- P1: mount the supplier payment and invoice service contracts into the existing supplier/General Ledger/purchasing experience, preserving loading/empty/error/retry/unauthorized/unavailable states. Do not recreate server workflows or edit P2-owned paths.
- P2 next backend body after the UI mount begins: complete invoice evidence attachment and controlled tax/price-variance accounting only after explicit same-tenant storage and chart-of-account contracts are established. No tax inference or duplicate payable.
- Keep current product-body priority; do not start another broad scan or test loop.

---

# HISTORICAL CHECKPOINT — 2026-11-05 — BODY-COMPLETION-ON-MAIN-017 — SUPPLIER PAYMENT SETTLEMENT

- Repository: Report-Engainall/Nasr1; branch: main only.
- Base SHA: 16fdfc348f37d4b9db844339048bf308642d0d61; current code SHA: 6ca6f9700b797eb120dec6bfe6f8fc278d010858.
- Owner: P2 — finance source / database RPC / typed client. P1 owns visible UI. P3 retains intelligence paths and release-governance integration.
- Completed action: BODY-COMPLETION-ON-MAIN-017. No P1 component, route, stylesheet, P3 intelligence module, test, workflow or Vercel path was changed.
- Product paths:
  - supabase/migrations/20261105235000_supplier_payment_settlement.sql
  - src/lib/supplier-payments.ts
  - src/lib/supplier-account-activity.ts

## Implemented supplier-payment body

- Added tenant-scoped supplier-payment source documents, payment allocations, configurable cash/bank settlement-account mappings, journal handoff linkage, append-only lifecycle events and append-only reconciliation evidence.
- Settlement account setup explicitly maps an existing active same-tenant ASSET chart account to cash/bank + one currency. It is configuration, not a live bank feed, bank API, cleared-transfer proof or paid service.
- Payment entry is finance-authorized, payload-bound/idempotent, exact to two decimal places, and requires a real supplier, instrument reference, configured settlement account and unique posted-receipt allocations. Allocation amounts must add exactly to the saved payment; receipts must belong to that supplier/currency and use one payable ledger account. No FX is performed.
- Reconciliation retries return the original idempotent result even after draft handoff; new reconciliation events are blocked after handoff. A recorded payment reserves its allocation but does not reduce verified remaining payable. A different finance actor must append a matching instrument evidence event (bank statement line, cash voucher or cheque clearance) with exact amount and currency before General Ledger handoff. A later exception event prevents handoff until a new matching event is recorded.
- The accounting handoff creates one balanced DRAFT only: debit the exact linked payable account / credit the mapped cash-bank asset account. It does not post automatically. Only a matching POSTED, balanced, non-reversed journal is counted as paid.
- Payment cancellation is manager/admin-gated; if a draft was created it must first be voided in the existing General Ledger. Source and allocation history is not deleted.
- supplier_payment_open_receipts() derives receipt balances only from verified POSTED receipt journals, verified POSTED source-linked credit notes and valid posted supplier-payment journals; pending allocations are shown separately and currencies remain isolated.
- Extended fetch_supplier_account_activity() to include supplier payment entries and source-derived remaining-payable / pending / available amounts only when receipt-source coverage is complete for that supplier/currency. The response scopes balances to receipt-backed posted journals; supplier invoices outside this model are not silently inferred.
- Added strict typed client functions for workspace fetch, settlement-account registration, payment capture/replay, journal-draft handoff, void and manual reconciliation; extended supplier statement parsing for payment rows and settlement fields.

## Delivery records and handoff

- Migration initial delivery: 10e88e7ae54054fe8a77fd1696a35deeed474dde; maker-checker/order correction and typed client final delivery: 722ff732895f460073d8dd4f357ee19addd5de3e, 6ca6f9700b797eb120dec6bfe6f8fc278d010858.
- Final migration blob after replay-order correction: 44c15006822acc4367cce1cde504bfc13f95fe8f; typed-client blob: 422bd4e245174e446fcb3dec9b127ec1f189615b; supplier-statement parser blob: 0d4ace3af1f95bb2f727b69e1eead94e5430b177.
- Acceptance row: DLV-008-SUPPLIER-PAYMENT-SETTLEMENT-001, IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING.
- P1 request: mount the src/lib/supplier-payments.ts contracts in the existing General Ledger / supplier finance experience; see the new entry at the top of docs/execution/P1_CHECKPOINT.md. P1 must not recreate payment RPCs or edit P2 paths.
- Verification boundary: no test, build, lint, typecheck, CI, browser/E2E, DB migration application, Bolt Preview, hosted/production DB change or release proof was run. Source implementation is not runtime acceptance. Migration remains unapplied.
- Cost boundary: no Vercel build/preview/deploy, no Vercel credit use, no paid service/provider/dependency. No live bank/WhatsApp/Onyx/AI integration was enabled.
- GitHub commit updates exist on main. Notification delivery depends on repository watch settings; no inbox/email receipt is claimed.

## Next product action

- NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-018.
- Build source-backed supplier invoice capture and three-way matching against the saved purchase order and receipt: supplier/document identity, date, currency, line quantities/prices/taxes only when explicitly evidenced, tolerance/review state, duplicate prevention, immutable evidence, maker-checker and draft-only payable journal handoff. Do not infer tax/FX, auto-post, auto-pay or duplicate the purchase-order/receipt workflows.
- Do not start this while claiming the new payment UI is mounted; P1's UI handoff is separate and must be tracked in its checkpoint.

---

# HISTORICAL CHECKPOINT — 2026-11-05 — BODY-COMPLETION-ON-MAIN-016 — SUPPLIER ACCOUNT ACTIVITY STATEMENT

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main head before this checkpoint write: `9eba58c1e01874ae11b75ada475773822c8344d8`.
- Completed action: `BODY-COMPLETION-ON-MAIN-016`, continuing from supplier credit-note matching `BODY-COMPLETION-ON-MAIN-015`. The statement reuses the existing posted receipt/credit-note journals and source links; it does not create a parallel supplier ledger or payment record.
- Source and documentation changes were committed sequentially to official `main`. No branch, PR, tests/build/scan cycle or Vercel operation was used.

## Product functionality delivered

### Source-linked supplier account activity
- Added `supabase/migrations/20261105234000_supplier_account_activity_statement.sql` with finance-authorized `fetch_supplier_account_activity()`.
- The statement derives supplier activity only from POSTED purchase-receipt journals linked through `purchase_receipt_accounting_postings` and POSTED supplier-credit-note journals linked through `purchase_supplier_credit_note_accounting_drafts`, their credit-note records, returns, receipts, purchase orders and suppliers.
- A receipt activity row is included only when the journal references that exact receipt and the complete original journal contains exactly two balanced lines with the expected inventory/payable source amount and saved payable account.
- A credit-note activity row is included only when the original source receipt journal and the posted credit-note journal remain valid, the payable-account debit equals the actual supplier credit-note amount, and both journals have no reversal record.
- Draft, void, reversed, foreign-tenant, unmapped and unlinked liability entries are excluded. Data is grouped by supplier and currency; different currencies are never added together.
- The read RPC returns bounded detail pagination, per-supplier/per-currency debit and credit totals, net credit movement, activity count and last activity date. It explicitly reports that settlement is not included.
- No cash payment, bank transfer, supplier invoice due date or payment allocation is inferred. The UI labels the result as ledger movement rather than a final payable balance.

### Typed client and General Ledger interface
- Added `src/lib/supplier-account-activity.ts` with strict UUID/date/currency/amount/row parsing and bounded RPC pagination.
- Added `src/components/SupplierAccountActivityWorkspace.tsx`: Arabic RTL statement, date filtering, per-currency totals, per-supplier summaries, detailed source-linked movements and pagination.
- Mounted the statement in the existing `src/components/GeneralLedgerWorkspace.tsx` alongside supplier credit-note matching, cash-expense journal handoff and customer-payment journal workflows. The existing General Ledger remains the only journal.

## Main delivery records
- Statement migration: `68307e40708b36386d4b22ef8147e9f42233d586`.
- Full balanced-source-line validation: `add6e4162a6eac24d088725ba57c5a8a864c9b0f`.
- Typed client: `2bba5e24c5797ca1b47eade78a79c6fb6497ec23`.
- UI: `8483fbd13dd266d3c658010fe0df3f3b371e4046`; server-offset pagination cap: `b73ec7504137b75b2c5bcd68c87997f75dbbfd0f`.
- General Ledger mount: `90e99e44b71bc1a584c357f369aa40f70e14471a`.
- Acceptance matrix leaf `DLV-008-SUPPLIER-ACCOUNT-ACTIVITY-001): `9eba58c1e01874ae11b75ada475773822c8344d8`, state `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.

## Delivery and acceptance boundary
- Source files and the acceptance row are committed to official GitHub `main`.
- The migration is source-only; it has not been applied to local, hosted, production or Bolt databases. No database was connected or modified.
- No tests, build, lint, typecheck, CI, browser/E2E, Bolt Preview or production verification were run in this batch, in line with the requested product-body priority. No PASS or runtime acceptance is claimed.
- No Vercel build, preview or deployment occurred; no Vercel free credits were used. No paid service or dependency was added.
- GitHub commits provide the delivery record. Actual push/inbox notification delivery depends on repository watch settings; no notification receipt is claimed.

## Next product action
- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-017`.
- Build the real supplier payment/settlement lifecycle: reuse the existing treasury/cash/bank transaction source if one exists, or add a tenant-scoped source-backed payment document linked to the supplier and a verified cash/bank account; support partial allocation against posted supplier activity, idempotent capture/replay, reconciliation evidence and atomic double-entry draft handoff. Show payment and remaining payable only from actual saved instrument/transaction and allocation records. Do not infer a payment from a credit note or net journal movement.

---

# PARALLEL P3 DELIVERY CHECKPOINT — 2026-11-05 — P3-ROLE-TASK-ATTENTION-001

- Repository: `Report-Engainall/Nasr1`; branch: `main`.
- Product code delivered at SHA: `34b9c401d87ed71d6c882a42349f491b249e1df4` (P3 task-prioritization and existing Task Center only).
- Completed parallel task: `P3-ROLE-TASK-ATTENTION-001` / `REF-ROLE-TASK-ATTENTION-001`.
- Changed paths: `src/lib/intelligence/task-prioritization.ts`, `src/components/TaskCenter.tsx`.
- New experience: role-scoped top-five "What should I do now?" action list with deterministic due/priority ordering, explanation, due date and next step; CTA opens the original task through existing filters.
- Assignment support: manager/admin creation form suggests the eligible person with the lightest visible open workload, using explicit task/priority/overdue weights. Suggestion is opt-in; no automatic assignment. Existing server command remains the only save path.
- Main product commits: `125a7b69477b560a7dca76324190c6e1f3b662a4`, `8151baab0415b66481f4c3c8ddca90c7b644b659`, `d7ecd3bc1226c5ae453c130b0a1145701259aeb8`, `34b9c401d87ed71d6c882a42349f491b249e1df4`, and ranking correction `263d0d83546521ee23c7df61c7eb8f55faf3d98a`.
- Acceptance leaf `REF-ROLE-TASK-ATTENTION-001` added to the sole matrix and requirement registry; state `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No tests/build/lint/typecheck/CI/browser/E2E/DB/Bolt Preview/production checks run. No PASS or runtime verification claimed.
- No Vercel operation or credit use; no paid dependency/provider; no DB/schema/production changes.
- The prior sequential task `BODY-COMPLETION-ON-MAIN-016` (supplier account activity statement) was completed independently by the other programmer. The current sequential next action `BODY-COMPLETION-ON-MAIN-017` is supplier payment/settlement lifecycle and remains outside this P3 scope.
- GitHub main commits are the delivery surface; inbox notifications are subject to watch settings. No receipt claimed.
- The sequential global next action remains `BODY-COMPLETION-ON-MAIN-017` — source-backed supplier payment/settlement lifecycle. This P3 delivery is separately tracked as `P3-ROLE-TASK-ATTENTION-001`; do not conflate the IDs or edit the payment paths.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — SUPPLIER CREDIT-NOTE MATCHING

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main head before this checkpoint write: `84b59d50d52fbe4051ce9dd9188b8032f46aacd3`.
- Completed action: `BODY-COMPLETION-ON-MAIN-015`, continuing directly from `BODY-COMPLETION-ON-MAIN-014` receipt-linked supplier returns. Existing purchase orders, source receipts, inventory movements, purchase-receipt accounting and general ledger were reused; no parallel ledger or duplicate purchasing workflow was created.
- All product and checkpoint changes were committed sequentially to official `main`; no branch, PR, secondary repository, test/build/scan cycle or Vercel operation was used.

## Product functionality delivered

### Supplier credit-note evidence and matching
- Added `supabase/migrations/20261105233000_supplier_credit_note_matching.sql`.
- Added tenant-scoped `purchase_supplier_credit_notes`, append-only `purchase_supplier_credit_note_review_events`, and `purchase_supplier_credit_note_accounting_drafts`. Direct browser writes are revoked; financial reads and mutation commands are finance-role RPCs.
- `record_purchase_supplier_credit_note()` accepts the actual supplier document number, issue date, amount and currency. Supplier identity, posted return, source amount and return currency are derived server-side. It rejects missing source cost, nonmatching currency, invalid evidence and duplicate active matching; requests are idempotent.
- Exact matches are eligible for journal handoff. A non-zero difference is held at `variance_pending`; an accountant must approve or reject with a reason. Decisions are recorded with actor, timestamp, document and reason in append-only history. A rejected document remains in history and a corrected document can be recorded without deleting prior evidence.
- The read RPC exposes the posted return queue, active source note, accounting linkage and review history to finance roles only.
- Journal draft creation is controlled: it requires an exact match or approved variance; a matching source receipt accounting posting; an original purchase-receipt journal that is posted, references the same receipt, has the proven balanced inventory/payable lines, and has no reversal record; and the saved inventory/payable accounts must remain active with their correct types.
- The draft reuses the original source inventory/payable mapping. A variance requires an explicitly selected active revenue account when the credit note exceeds source cost or an expense account when it is lower. The function creates a balanced `purchase_supplier_credit_note` DRAFT only. It does not auto-post, infer tax/FX, create supplier evidence, or make a payment.

### Typed client and finance UI
- Added `src/lib/supplier-credit-notes.ts` with strict parsing and RPC commands for read, record, variance review and accounting-draft handoff.
- Added `src/components/SupplierCreditNoteWorkspace.tsx` with Arabic RTL workflow for the accountant: source/actual amount display, note capture, variance decision with reason, variance account selection, source-journal eligibility explanation and immutable review history.
- Mounted the workspace in `src/components/GeneralLedgerWorkspace.tsx`. The new draft returns to the existing General Ledger queue for manual review and posting; the existing ledger remains the sole accounting journal.

## Main delivery records
- Migration create: `6498e9ad162b684846293ea585bad6b9474fc453`.
- Migration hardening: `c49340fcb7bfa6ebd479c06af5b15f3380683e8f`, `2a2d13aecfbdedab2cc31109340c0106aa6533e8`, `59bf034a50d16d1f52ff42bea39c1af6703b5249`, `d065037d534e9ab51099aff628a1e52192f4f83d`.
- Typed client: `55cfaa4382cb28dda13e13bf3b82fa04b69320a8`, `a8864430261ce78f4e468c312a2ad9230ceef4ea`, `16fca8ccbbb9b40879746844db07e0ed4d554d4e`.
- Finance UI: `9bb158573d4abde3f4564723d38745215eb90d24`, `8b1d1f604845172f9a4041af928ededdaed99ad7`.
- General Ledger mount: `2dcbcaad3a73e6352b51edca80b58d1a8e7c8f84`.
- Acceptance leaf: `DLV-008-SUPPLIER-CREDIT-NOTE-MATCHING-001`, committed in matrix update `84b59d50d52fbe4051ce9dd9188b8032f46aacd3`; state is `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.

## Delivery and acceptance boundary
- Product source and acceptance records are committed to official GitHub `main`.
- The migration has not been applied to local, hosted, production or Bolt databases. No database was connected or modified.
- No tests, build, lint, typecheck, CI, browser/E2E, Bolt Preview or production checks were run in this batch, in line with the requested product-body priority. No PASS or runtime acceptance is claimed.
- No Vercel build, preview or deployment occurred; no Vercel free credits were used. No paid service or dependency was added.
- GitHub commits are the source delivery record. Actual notification delivery depends on repository watch settings; no notification receipt is claimed.

## Next product action
- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-016`.
- Extend the supplier finance body with a source-evidenced supplier account activity statement: aggregate only POSTED purchase-receipt journals and POSTED supplier-credit-note journals through their immutable source links; show each supplier's dated debit/credit activity and document references; exclude drafts, void/reversed source journals and unlinked liability rows from supplier attribution; do not describe net journal activity as payable settlement unless an actual supplier payment source exists.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — RECEIPT-LINKED SUPPLIER RETURNS

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main head before this checkpoint write: `6e62815fd07e64f83ff0753b1261c0917e131e9d`.
- Completed action: `BODY-COMPLETION-ON-MAIN-014`, building on the replenishment-to-draft and supplier-offer comparison workflows in `BODY-COMPLETION-ON-MAIN-013`. All changes were committed sequentially to official `main`; no branch, PR, secondary repository or Vercel operation was used.

## Product functionality delivered

### Receipt-linked supplier-return lifecycle
- Added `supabase/migrations/20261105232000_supplier_return_processing.sql` with tenant-scoped `purchase_supplier_returns` and `purchase_supplier_return_items`, RLS, direct authenticated/anon table privileges revoked, service-role grants, restricted sequence access and a composite tenant/header foreign key.
- The read RPC `fetch_purchase_supplier_returns()` derives the active organization and manager/admin role from the session. It lists persisted source receipts and returnable receipt lines with received, already-posted-returned and remaining quantities, source unit and source unit cost; it also returns a bounded history of return documents.
- `create_purchase_supplier_return()` locks the source receipt and source items, verifies that each line belongs to the original receipt, rejects duplicate or invalid item quantities and prevents a return above the remaining source quantity. It creates a same-tenant idempotent draft and audit event only; it does not move stock.
- Supplier, purchase order, warehouse and currency are derived from the source receipt/order and organization. Cost is copied only from `purchase_receipt_items.unit_cost`; missing cost leaves total cost NULL. No FX, zero cost, standard cost or supplier-credit evidence is fabricated.
- `post_purchase_supplier_return()` locks the return, source receipt and source lines, revalidates remaining quantities, locks the current inventory balance, and requires enough `quantity_available` (on-hand less reserved). It atomically decrements on-hand, updates last movement time, appends a negative `supplier_return` movement, marks the document posted and writes audit evidence. Any failed line rolls back the whole posting; a replay returns the same posted document without a second movement.
- Successful posting creates exactly one source-linked follow-up task: purchasing/cost review when source costs are incomplete, or accountant supplier-credit-note review when source cost and currency exist. No journal, credit memo, payment, supplier message or FX conversion is posted.

### Typed client and purchasing interface
- Added `src/lib/supplier-returns.ts` with strict UUID/date/currency/status/quantity parsing and typed fetch/create/post RPC clients.
- Added `src/components/SupplierReturnWorkspace.tsx` and mounted it in the existing `src/components/PurchaseOrdersPage.tsx` adjacent to supplier quote comparison.
- Managers can select a source receipt, review per-line received/already-returned/remaining quantities and source cost, record reason/notes, save a draft, then explicitly confirm stock posting.
- The UI distinguishes a draft from a posted stock movement. It explains that draft returns do not reserve source quantity and the server rechecks under receipt locks at posting.
- The client retains the same idempotency key for a retry of the same payload after an ambiguous response.

## Main delivery and acceptance records
- Migration: `489f5dfa626b8e3c8e1c19f6171e91e39407237e`; tenant linkage and total-cost precision hardening: `8cc7dddc8df35c8d49e3b78589d91861ab4f3c93`.
- Typed client: `3acf7a0b94c02b98e66562822137b4deece37adb`.
- UI: `d51c101d7468a76685a87c17fca530ea3fa25b2b`; Purchase Orders mount: `9c7110fc11c0909566e16981f86016e4c4743e3d`; retry-safe idempotency key: `acdd1d7e20abc9e56c89c20122efa2eae21398a2`.
- Acceptance matrix: `470759ed71d7cfd893601b0e9c784872186386fe`, reconciled at `9806b374b4fe7bda1d3c834bbe24d85d59fc240e`.
- Requirement registry: `cd3e4295027ea0dcaee1d4cd952dffefe2d9e569`, acceptance mapping at `2991f07f517b879fa19184ca98ad6f12399738d5`.
- Execution report: `6e62815fd07e64f83ff0753b1261c0917e131e9d`.
- Acceptance leaf `DLV-007-SUPPLIER-RETURN-001` remains `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.

## Delivery and acceptance boundary
- Source and documentation are committed to official GitHub `main`.
- The supplier-return migration has not been applied to local, hosted, production or Bolt databases. No database was connected or modified.
- No tests, build, lint, typecheck, CI, browser/E2E, Bolt Preview or production checks were run for this batch. No PASS or runtime acceptance is claimed.
- No Vercel build, preview, deployment or free-credit use occurred. No paid service or dependency was added.
- GitHub commits are the source delivery and notification surface; actual push/inbox notification delivery depends on repository watch/notification settings and is not claimed without a receipt.

## Next product action
- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-015`.
- Build accountant-controlled supplier credit-note matching for POSTED supplier returns: record the supplier's credit-note number/date/actual amount/currency from the supplier document, match it to the same supplier and posted return, enforce currency consistency and an explicit amount-variance approval policy, persist immutable review/audit history, and provide a controlled accounting-draft handoff only where the original receipt's source journal and approved account mapping are proven. Do not auto-post GL, infer tax/FX or manufacture supplier-credit evidence.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — REPLENISHMENT PURCHASE DRAFT + SUPPLIER QUOTE COMPARISON

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main head before this checkpoint write: `c6247c4702ba7aff93322259a50b6bdbc472d2b5`.
- Completed action: `BODY-COMPLETION-ON-MAIN-013`, building on `BODY-COMPLETION-ON-MAIN-012` open-purchase-order netting. Supplier quote comparison was delivered as an adjacent procurement workflow. All work was committed sequentially to official `main`; no branch, PR, secondary repository or Vercel operation was used.

## Product functionality delivered

### Evidence-backed replenishment → draft purchase order
- Added `src/components/intelligence/ReplenishmentPurchaseDraft.tsx` and connected it to `src/components/intelligence/ReplenishmentCard.tsx` and `src/components/intelligence/IntelligenceWorkspace.tsx`.
- Selection is limited to `VERIFIED` + `RECOMMEND` rows with positive quantity and a known unit. The component resolves `productRef` to the current active staff catalog, checks exact UOM equality, and excludes missing/inactive/mismatched rows with a visible reason.
- Recommended quantities are rounded upward to the persisted 0.001 precision, displayed beside the source recommendation and remain editable before confirmation.
- Admin/manager must explicitly choose an active supplier and active warehouse. The component reuses the existing typed `createPurchaseOrder` client and idempotent server RPC. Purchase cost remains NULL without a verified source cost.
- Output is a draft only. It is not submitted or sent to the supplier and causes no stock movement, journal, payable or payment mutation.

### Supplier offer capture, same-currency comparison and award
- Added `supabase/migrations/20261105231000_supplier_quote_comparison.sql`. The migration uses a unique version timestamp; the earlier duplicate-prefix file `20261105230000_supplier_quote_comparison.sql` was deleted after the corrected path was created.
- Added tenant-scoped `purchase_supplier_quotes` and `purchase_supplier_quote_items`, RLS with direct browser privileges revoked, admin/manager-only read/write RPCs, audit events, quote idempotency, expiry checks and row-locked award.
- Currency is derived from `organizations.currency`; browser input cannot change it and FX is not inferred. The comparison groups same-product unit costs in the single organization base currency.
- Added typed `src/lib/supplier-quotes.ts` and `src/components/SupplierQuoteWorkspace.tsx`, mounted inside the existing Purchase Orders screen.
- Awarding a current offer atomically calls the existing `create_purchase_order` contract using a stable quote-derived idempotency key and links exactly one draft PO. A retry returns that same PO. It does not submit the order, message the supplier, receive stock or post a journal.

## Main delivery and acceptance records
- Supplier quote migration final path: `supabase/migrations/20261105231000_supplier_quote_comparison.sql`, create/fix commit `67ab6de1093e6a685072af5744a34c5a63f4e24e`; duplicate-version removal commit `413349dca667b60f32ca104c575e01684f7165d3`.
- Supplier quote client: `b881e204d08c88317dfb41696e5171e683e649bb`; comparison UI: `551e45f8b875829192caead6b0bd0e174385c31e`; Purchase Orders mount: `107af16be05f8e6335a172f55f90aa2471ed09b2`.
- Replenishment draft component: `65e628e3479ef8aa5aa317b47c493299d657bdaf`; card wiring: `1676e0bfda73ec65232789f0bf48041d1bd13d64`; precision: `ad9d46f31256746e41e1df8ba5d6b61f66f0f79a`; manager capability wiring: `7adfba306a611bfb32bcd42956e506503cd7d1fc`; final UI corrections: `28886f27598c83a45386c4523a4a8569c095b8a3`, `70d89e6b8f2e05163cd62b70f1702b52408eaeef`.
- Acceptance matrix update: `2b960cf6e285cb725ae2094d4bb011bd1d3779da`; requirement registry: `fba37fe382dab66b8472de75cdde47bd1c02022d`; execution report: `c6247c4702ba7aff93322259a50b6bdbc472d2b5`.
- New acceptance leaves: `DLV-007-INVENTORY-REPLENISHMENT-PURCHASE-DRAFT-001` and `DLV-007-SUPPLIER-QUOTE-COMPARISON-001`; both remain `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.

## Delivery and acceptance boundary
- Source and documentation are committed to official GitHub `main`.
- The new supplier-quote migration has **not** been applied to any local, hosted, production or Bolt database. No database was connected or changed.
- Per the current implementation instruction, no tests, build, lint, typecheck, CI, browser/E2E, Bolt Preview or production checks were run for this batch. No PASS or runtime acceptance is claimed.
- No Vercel build, preview, deployment or free-credit use occurred. No paid dependency or provider was added.
- GitHub commits are the source delivery and native notification surface. Actual push/inbox notification delivery depends on repository watch/notification settings and is not claimed without a GitHub delivery receipt.

## Next product action
- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-014`.
- Build supplier-return processing from original purchase receipts: select source receipt lines and returnable remaining quantities; enforce same-tenant manager authorization; persist one idempotent/audited supplier-return document; write one stock-decrease movement; and link a payable credit/financial entry only from proven receipt cost and approved currency/account mappings using the existing authorized accounting lifecycle. Do not invent FX, cost basis, supplier credit, tax or direct journal posting.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — REPLENISHMENT OPEN PURCHASE-ORDER NETTING

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main head before this code slice: `e209c556f885fab9c248c327c7be0e706042cc1d`.
- Product-code SHA: `310c41e3d2e68f57b45b2cd117f489d9244d608f`.
- Completed action: `BODY-COMPLETION-ON-MAIN-012`. Prior customer service portal/desk source remains on main; no CRM screen was rebuilt here.

## Product functionality delivered

- Added `supabase/migrations/20261105230000_intelligence_replenishment_open_purchase_orders.sql`, replacing the existing tenant-scoped `get_inventory_intelligence_aggregate(date,date,timestamptz)` implementation with an additional measured field for remaining confirmed purchase-order quantities.
- For each active product, only same-organization purchase-order lines whose parent order is `submitted` or `partially_received`, submitted by the as-of timestamp, and still have a positive unreceived quantity contribute. Draft, cancelled and fully received orders are excluded.
- The aggregate compares each historical `unit_snapshot` with the product's current unit. If an outstanding purchase line uses a different unit, the incoming quantity is returned as NULL with `NEEDS_REVIEW`; the engine withholds the recommendation instead of summing unlike units.
- Added a dedicated evidence record and metric `inventory.incoming_purchase_order_quantity`, including source identity, timestamp, formula and transformations.
- Updated `src/lib/intelligence/inventory-intelligence-client.ts` to require and parse that metric under the existing tenant/role/evidence envelope.
- Updated `src/lib/intelligence/replenishment.ts`: projected replenishment quantity is now `max(0, targetStock - (availableToPromise + incomingPurchaseQuantity))`. Existing reorder point, demand period, supplier lead-time, UOM and evidence checks remain in force. Automatic purchasing remains disabled.
- Updated `src/components/intelligence/ReplenishmentCard.tsx` to show confirmed incoming quantity and total coverage after incoming orders, and to explain when existing stock plus inbound commitments already cover the target.
- Updated source acceptance fixtures/cases for netting, coverage and unit-mismatch withholding.

## Source files committed

- `supabase/migrations/20261105230000_intelligence_replenishment_open_purchase_orders.sql`
- `src/lib/intelligence/replenishment.ts`
- `src/lib/intelligence/inventory-intelligence-client.ts`
- `src/components/intelligence/ReplenishmentCard.tsx`
- `src/lib/intelligence/replenishment.test.ts`
- `src/lib/intelligence/inventory-intelligence-client.test.ts`
- `src/components/intelligence/ReplenishmentCard.test.tsx`
- `src/components/intelligence/IntelligenceWorkspace.test.tsx`

## Delivery and acceptance boundary

- Source commit is on official `main`: `310c41e3d2e68f57b45b2cd117f489d9244d608f`.
- Regression cases were added to the source test files but were **not executed**. No build, lint, typecheck, database migration, CI, browser, Bolt Preview or production check was run in this product-body batch. No PASS is claimed.
- The new migration has not been applied to a local, hosted, production or Bolt database. Runtime acceptance remains pending the later Bolt database handoff.
- No Vercel build, preview, deployment or credit usage occurred. No paid service or dependency was added.
- GitHub commit is the source delivery record; push notification delivery remains controlled by GitHub repository watch/notification settings.

## Next product action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-013`.
- Connect the existing evidence-backed replenishment recommendations to the existing purchase-order draft workflow: let an authorized manager select recommended product lines, prefill the net recommended quantities into a new draft, and require explicit supplier and warehouse selection plus final user confirmation. Reuse the existing idempotent `create_purchase_order` command; never create, submit or send an order automatically. Do not duplicate the purchase-order subsystem.

- `BOLT-RUNTIME-001` remains deferred until the source/product body reaches practical handoff readiness; do not sign in, import, provision or run Bolt Preview during this phase.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — ORGANIZATION-WIDE CUSTOMER SERVICE DESK

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main head before this checkpoint/documentation update: `0f45e6d5c62c5ba7cee907160a7f7c08033aa637`.
- Latest product-code commit: `1a49cf47446c85ae33dce93b456026b723af1707`.
- Acceptance-matrix commit for this slice: `0f45e6d5c62c5ba7cee907160a7f7c08033aa637`.
- Completed action: `BODY-COMPLETION-ON-MAIN-010`. The preceding `BODY-COMPLETION-ON-MAIN-009` SLA/assignment/escalation slice is preserved. All source commits are sequential on official `main`; no parallel branch, PR or secondary repo was created.

## Product functionality delivered

### Organization-wide customer service work queue
- Added `supabase/migrations/20261105210000_customer_service_desk.sql` with `get_customer_service_work_queue`, an active same-organization staff RPC returning the canonical case and linked-task records without cost, margin, invoice or pricing fields.
- The queue uses keyset pagination ordered by `created_at,id`, with a bounded page size and explicit continuation cursor. It supports active/all/status, priority, assigned/unassigned, overdue-only and bounded search across case code, subject, customer business name and customer code.
- The server returns organization-wide workload counts for active cases, overdue first responses, overdue resolutions, unassigned cases, urgent cases and high-priority cases. These summary counts are independent of the current page and filters; the visible queue rows remain filter-scoped.
- Each row carries customer identity, case classification and content, status/priority, creator, first-response and SLA deadlines, escalation level, linked task, task due date and current assignee. It exposes no finance values.
- Added `src/lib/customer-service-desk.ts` with strict envelope, UUID, date, status, priority, pagination and summary validation.
- Added `src/components/CustomerServiceDesk.tsx`: organization-wide Arabic RTL queue, search, status/priority/assignment/overdue filters, workload metrics, paginated load-more, case status workflow, manager assignment/deadline/escalation controls and Task Center navigation for the canonical linked task.
- Registered the new `/admin/service-desk` workspace in `src/components/AghbariApp.tsx`, `src/routes/admin_.service-desk.tsx` and `src/routeTree.gen.ts`; added responsive styles in `src/styles.css`.
- The queue reuses existing case/task rows and existing manager/notification commands; it does not create duplicate case or task records.

### Source commits
- Tenant queue migration: `90718728ebe372f1b68aa7bc26e41a5eb06b37ab`.
- Typed queue client: `35ea4a5cba587c913bd841f8c33966ac9247efc6`.
- Queue UI: `1969a3017ddf0f277ff34f736d700205e30eadb8`.
- Button/navigation interaction correction: `8cfef88ee82cfbf3f0aae80c02bf4723bbca6601`.
- Admin navigation and workspace dispatch: `27f39a6d0e44fcfa3ada99916d11b0bd39dccd90`.
- Route file: `fd028361f2d2473d55f35b0413c3298618dbfbee`.
- Responsive queue layout: `1a44302b3e19ad4d2ed77df86b39775456db6bd6`.
- Generated route registry: `1a49cf47446c85ae33dce93b456026b723af1707`.
- Acceptance leaf: `DLV-010-CUSTOMER-SERVICE-DESK-001`, matrix commit `0f45e6d5c62c5ba7cee907160a7f7c08033aa637`.

## Explicit delivery and acceptance boundary

- Source implementation and documentation are committed to GitHub `main`.
- The new service desk migration has not been applied to any database. No Supabase, local, hosted, production or Bolt database was connected or modified.
- No build, tests, lint, code scan, CI, browser acceptance or Bolt Preview was run. This follows the owner's instruction to prioritize product-body implementation and reserve integration/runtime acceptance for Bolt New. No PASS is claimed.
- The new matrix leaf remains `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- No Vercel build, deployment, preview or credit consumption occurred. No paid provider, subscription or new paid dependency was added.
- GitHub commit history is the delivery record. Separate push-notification delivery depends on repository watch/notification preferences; do not claim a notification was delivered unless GitHub reports it.

## Next product action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-011`.
- Add secure customer-side service case visibility and response workflow: authenticated customer contacts can view only their own organization's cases, provide a bounded reply/update, receive case status/deadline notifications, and see public case history without exposing internal escalation notes, employee-only comments or management metadata. Preserve the staff case timeline, tenant boundaries, data-minimization rules and single canonical task. Implement with the existing authentication/notification/customer portal patterns; no paid service and no broad test loop during this phase.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — CUSTOMER SERVICE SLA, ASSIGNMENT AND ESCALATION

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main head before this checkpoint/documentation update: `c57bf623cab0c99223c84393b4b36562ead19695`.
- Latest product-code commit: `fe1d3961e6ab5db8073d3d578deba4617c5ae0b4`.
- Acceptance-matrix commit for this slice: `c57bf623cab0c99223c84393b4b36562ead19695`.
- Completed action: `BODY-COMPLETION-ON-MAIN-009`. All source changes were committed sequentially to official `main`; no feature branch, pull request, parallel repository or Vercel operation was used.

## Product functionality delivered

### Customer service SLA policy and deadlines
- Added `supabase/migrations/20261105200000_customer_service_case_sla.sql`.
- Added organization-scoped priority policies for first response and resolution targets. Manager/admin configuration is persisted and audited; policy changes affect new cases, while existing cases retain their recorded deadline snapshots unless a manager explicitly reschedules them.
- Default targets for organizations without overrides: urgent 15/240 minutes, high 60/1,440 minutes, medium 240/4,320 minutes, and low 480/10,080 minutes (first response / resolution).
- New cases receive server-generated `response_due_at` and `resolution_due_at`. Existing cases receive a one-time deadline backfill based on their creation time and the applicable policy/default.
- The linked operational sales task receives the resolution deadline as `due_at`; the corresponding manager override is stored in task payload so source reconciliation does not silently reset it. Existing linked case tasks with no due date are backfilled.
- First-response timestamp is recorded by the database when staff move a case into active handling, waiting-for-customer, resolved or closed.

### Manager assignment and escalation
- Added tenant-scoped case-operations read RPC and manager-only SLA policy/read/write RPCs.
- Added one manager command to reassign/unassign the case's existing linked task, reschedule response and resolution deadlines, and optionally escalate with a mandatory reason.
- Assignee validation reuses the existing canonical `assign_operational_task` command. This preserves active same-tenant/role checks, audit behavior and the existing assignment-notification trigger; no second assignment queue was introduced.
- Resolution deadline updates synchronize with the linked task and persist the same manager override.
- Assignment changes and SLA changes are recorded in append-only case events and audit logs. Assignment notifications use the current in-app task notification flow; deadline updates notify the assigned employee; escalation sends in-app notifications to active same-organization administrators/managers, excluding the actor.
- Escalation level and timestamp are preserved on the case. The source command requires an escalation reason.
- The Customer 360 case card displays response/resolution deadlines, first-response evidence, overdue state and escalation state. Managers receive assignment and deadline controls, a reasoned escalation action and a per-priority SLA policy editor. The controls preserve second-level precision when submitting deadlines.

### Source commits
- SLA migration: `e22c97d46d32a4ec258680826f45304cbfd1d3e7`.
- Typed case API/client: `e61bc5d02746f02dcbeb0d6e9d84820ee991e086`.
- Case SLA manager UI: `6617b74342824431e0e8ba5bdca9095d70c62cce`.
- Responsive SLA and manager styles: `0c3a518f66ed7a4ad5c052a78f9da3d22b0e448e`.
- Existing-case/task deadline backfill and overdue-escalation correction: `79ab62f47bd41fe3ceecf641a790e4a11e0cccc1`.
- Datetime precision correction: `fe1d3961e6ab5db8073d3d578deba4617c5ae0b4`.
- Acceptance leaf appended to the existing matrix: `DLV-010-CUSTOMER-SERVICE-CASE-SLA-001`, committed in `c57bf623cab0c99223c84393b4b36562ead19695`.

## Explicit delivery and acceptance boundary

- Application code, SQL migration and acceptance mapping are committed on GitHub `main`.
- The new migration has **not** been applied to any local, hosted, production or Bolt database. No database was connected or altered in this session.
- No build, test suite, lint, code scan, CI run, browser acceptance or Bolt Preview was executed in this implementation batch, by the owner's explicit instruction to prioritize product-body completion and leave synchronization/runtime verification for Bolt New. No PASS or runtime acceptance is claimed.
- The new acceptance leaf is `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING` until Bolt New applies migrations and performs the connected runtime acceptance.
- No Vercel build, deployment, preview, API operation or free-credit usage occurred. No paid provider, paid AI service or additional subscription was introduced.
- GitHub commit history is the code-delivery record. Delivery of separate GitHub push notifications depends on the account's repository watch/notification settings; no unsupported notification-delivery claim is made.

## Next product action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-010`.
- Build the organization-wide customer service desk from the existing case/task records: manager and permitted staff queue; filters for status, priority, assignee and SLA overdue; due-soon/overdue workload summaries; case-to-task navigation; and case ownership/next-action visibility. Keep the Customer 360 case view as the customer-specific detail, reuse the same RPC and task assignment contracts, and avoid duplicate case/task records. Continue source implementation on `main`; do not begin broad verification or consume Vercel credits.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — CRM RETENTION INTELLIGENCE + CUSTOMER SERVICE CASES

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Product-code SHA for this implementation batch: `100bc8ac26798854773bb38b24087c6c6b8fc555`.
- Acceptance-matrix/documentation SHA before this pointer update: `09e38b39b4a98aa0dce7e0e7d5cb11566aa7fdf9`.
- Completed product work: `BODY-COMPLETION-ON-MAIN-007` and the adjacent CRM case-management slice. Work was committed sequentially to official `main`; no branch or PR was created.
- Implementation priority for this phase is product body only. Comprehensive database synchronization, build, browser acceptance and end-to-end verification are intentionally deferred to the planned Bolt New handoff. Do not start repetitive broad tests, lint, scans or CI in this phase.

## Product functionality added

### Evidence-backed Customer 360 retention
- Added read-only `get_customer_retention_aggregate(period_days,as_of)` in `supabase/migrations/20261105180000_customer_retention_aggregate.sql`. It derives the organization from the authenticated active staff profile; clients cannot submit an organization, customer population or evidence record.
- Returns the full same-tenant customer population with current/previous equal-length non-cancelled order counts, last order timestamp and explicit coverage/evidence records. It returns no finance, invoice, balance, cost, margin or tier-price values.
- Hard bound: above 5,000 customers the function withholds the sampled list and marks coverage UNVERIFIED/PARTIAL; it never publishes a partial sample as a verified full population.
- Added `src/lib/customer-retention-client.ts` to validate the server envelope and run the existing `src/lib/intelligence/customer-retention.ts` engine. No second retention engine was created.
- Mounted the result in `src/components/AdminCustomer360.tsx`: tenant-level retention/repeat-purchase KPIs, selected-customer activity cohort, period selector (30/60/90/180/365 days), and evidence-backed next-step guidance. Cohorts and KPIs are hidden whenever the engine does not return VERIFIED.

### Customer service case workflow
- Added `supabase/migrations/20261105190000_customer_service_cases.sql` with tenant-scoped case and append-only event tables, protected from direct browser writes.
- Staff can open complaint, inquiry, service request, delivery issue and other cases with priority, subject and details. Creation is idempotent and returns a readable case code.
- Staff can move a case through open, in progress, waiting for customer, resolved and closed; resolution/closure requires a note. Reopening a closed case requires manager capability. Status, priority and note events are audited.
- Each case creates one source-linked sales task in the existing operational Task Center. Task completion follows case resolution/closure; explicit case reopening reopens the source task. Case readback shows the assigned employee from the linked task, so assignment remains in the existing single task queue.
- Added `src/lib/customer-service-cases.ts` and `src/components/CustomerServiceCases.tsx`; mounted in Customer 360 with responsive case creation, status actions and event history.

## Main commits

- Retention aggregate migration: `853ffdff49d15577f72618d39976efdd0f23c4ec`.
- Retention client: `53117efcc8d5124f60ddc897f66c0d491f2d69d4`.
- Retention panel: `202c51dc10cc46a3eb83c5589d2afbebc6c0ccc0`; layout `6f3ebf66ac8a8f16ef7868948cd8350b4e2432d4`; UI cleanup `0bb2ff5f82ef16265aab971c0a1eca58ba23f184`.
- Customer-case migration: `fd8a28229d68a2ba82e4d9aa6ebbfa29ddb8cbcc`.
- Customer-case client: `d31750beedf3814decca1b0d44ad559d56e39ff3`.
- Customer-case UI: `2eb2542b64ed0a0e18951b8842656ce7e4cd205c`.
- Customer 360 mount: `8062a8a40d932d485ae2a2adf37461dbe07af00c`; combined styles/product-code SHA `100bc8ac26798854773bb38b24087c6c6b8fc555`.
- Acceptance leaves added to the existing matrix: `DLV-010-CUSTOMER-RETENTION-INTELLIGENCE-001`, `DLV-010-CUSTOMER-SERVICE-CASES-001`, `DLV-015-CUSTOMER-SERVICE-CASE-TASK-001`.

## Explicit boundaries

- Source implementation is committed to GitHub `main`; both new migrations are **not applied** to local, hosted, production or Bolt databases.
- No tests, build, lint, CI, runtime browser check or Bolt Preview was run in this batch, in accordance with the owner's instruction to reserve integration/verification for Bolt New. No PASS or runtime claim is made.
- New matrix rows remain `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- GitHub is the only source delivery path. No Vercel deployment, preview, build or free credit was used.
- Full customer portal visibility, case SLA/manager assignment-escalation and customer-side case updates remain future product work; they are not claimed as implemented.

## Next product action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-009`.
- Extend customer service cases with manager assignment/escalation and configurable response/resolution deadlines; display due/overdue state from stored timestamps, and synchronize assignee/deadline with the linked operational task. Keep case history append-only and use existing task notification flow. Do not begin a general test loop or consume Vercel credits.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — CUSTOMER 360 FOLLOW-UP LIFECYCLE

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Base main at start of this product batch: `cd11f763024f38e3341cda645a9c629fa7739ed5`.
- Product-code SHA after implementation: `66558c300af38c6a49a4c98feb1b6c31636c7638`.
- Main SHA immediately before this checkpoint/documentation update: `96dbabfb317a9108b98cad6d76c5dca955b6864d`.
- Task: `BODY-COMPLETION-ON-MAIN-006`.
- Work was committed directly and sequentially to the official `main`; no feature branch, pull request or Vercel operation was used.

## Product capabilities implemented on main

### Customer 360 scheduled follow-up lifecycle
- Added `supabase/migrations/20261105170000_customer_interaction_followup_lifecycle.sql`.
- The original `customer_interactions` row stays append-only. Its recorded `next_follow_up_at` is not overwritten when the operational task changes.
- Added tenant-scoped `customer_interaction_follow_up_events` with immutable reschedule/cancel events, actor, task, old/new due time, reason, request idempotency key and timestamp. Organization/key uniqueness prevents duplicate command effects; direct browser table access is revoked.
- Added `manage_customer_interaction_follow_up` RPC:
  - Requires an authenticated active profile in the current organization and manager/admin capability.
  - Locks the interaction and linked task, checks the fixed `customer-follow-up:<interaction UUID>` source link and allows changes only to open tasks.
  - Reschedule requires a future date, changes task due date, and persists the manager due-date override so a later source upsert cannot silently restore the original date.
  - Cancellation requires a non-empty reason and records the cancellation marker, actor and time; source reconciliation preserves the cancelled state.
  - Same-key/same-input retry returns the original event; same key with different input is rejected.
  - Both actions add old/new audit evidence in the same transaction. No order, invoice, payment, stock or customer-balance mutation is part of this command.
- Corrected the follow-up task generator so the task remains in the sales role queue and is assigned to the interaction recorder, consistent with the existing Customer 360 task contract.
- Extended the history read model with the linked task id, effective due date, status, cancellation reason and latest task update. It preserves both the original interaction date and the effective task date.

### Typed API and Customer 360 interface
- `src/lib/types.ts`: strict follow-up status and linked-task fields.
- `src/lib/api.ts`: strict history response parsing and typed/idempotent `manageCustomerInteractionFollowUp` RPC client with input/output validation.
- `src/components/AdminCustomer360.tsx`: per-interaction display of original and current follow-up date, task status and cancellation reason; manager controls to reschedule or cancel with required reason.
- `src/styles.css`: responsive mobile layout for follow-up controls.

## Commits

- Migration: `b5e9afc84b62af0e399cd90b3db705aa335669d6`.
- Types: `890e8c0d5fad8b68be764286f29485de943cae7c`.
- API: `c19cec2bdd370dc0f872792b0c0ab97bb6437d25`.
- Customer 360 UI: `a6617fd5ab3a012299a49edfa9f58c3d6f8de174`.
- Responsive styles / product-code cursor: `66558c300af38c6a49a4c98feb1b6c31636c7638`.
- Acceptance-matrix correction + new leaf: `96dbabfb317a9108b98cad6d76c5dca955b6864d`.

## Evidence boundary — do not overstate

- Product source, RPC migration, API, UI and styles are committed on GitHub `main`.
- The migration has **not** been applied to local, hosted or production PostgreSQL; no database schema or customer data was changed.
- No unit suite, build, lint, CI, browser E2E, Bolt Preview or runtime check was run in this product batch, by deliberate owner instruction to prioritize product-body implementation. No PASS or production/runtime claim is made.
- New acceptance leaf `DLV-015-CUSTOMER-FOLLOW-UP-LIFECYCLE-001` is `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; it is not runtime-accepted.
- The existing customer interaction export remains bounded to the latest 50 rows; this change did not claim complete history export.
- GitHub commits are the delivery/notification path for this batch. Repository notification delivery depends on the account's GitHub watch/subscription settings; no separate notification service was configured.
- No Vercel command, deployment, preview or free credit was used.

## Next implementation action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-007`.
- Integrate the existing deterministic customer-retention intelligence engine into Customer 360 using only tenant-scoped, period-bound and complete evidence. Show activity cohorts (active/cooling/at-risk/inactive) and actionable follow-up context only when the engine returns VERIFIED; otherwise display NEEDS_REVIEW with the missing-evidence reason. Reuse `src/lib/intelligence/customer-retention.ts`; do not create a second scoring engine or infer a customer risk score from missing data.
- Continue connected product implementation batches. Do not begin broad test/build/lint/CI or consume Vercel credits during this product-body phase.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — CUSTOMER 360 INTERACTION CRM + FOLLOW-UP TASK FLOW

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Main at the beginning of this Customer 360 product batch: `5f9332843bc81b5bfacd1e8d973fecd317071ed5`.
- Last verified main head immediately before this checkpoint update: `b78e331134f70f44d2371e0eeae528da19f625fc`.
- The main head above includes the Customer 360 interaction implementation and acceptance-matrix updates. It also contains a subsequent main commit `feat(storefront): notify customer members about order lifecycle` (`b78e331...`); that independent commit was preserved and not overwritten.
- All work in this stream was committed directly to the official `main`; no feature branch was created.

## New product capabilities implemented

### Customer 360 — append-only interaction history
- Added `supabase/migrations/20261105130000_customer_interaction_history.sql`:
  - Tenant-scoped `customer_interactions` table with customer, server-derived recorder, contact type, subject, details, occurrence time, optional next follow-up, creation timestamp and organization-scoped idempotency key.
  - Direct client table privileges are revoked; the browser cannot insert, update or delete interaction rows.
  - `record_customer_interaction` checks an active staff profile and current organization, locks the customer row, verifies customer membership in that organization, validates the interaction payload and optional future follow-up, writes the immutable interaction and an `audit_logs` event.
  - `get_customer_interaction_history` returns latest bounded records with recorder display names, and verifies the active staff/tenant/customer scope.
  - No interaction write changes customer balances, orders, invoices, payments, stock or accounting.
- Idempotency:
  - A unique `(organization_id,idempotency_key)` index prevents duplicate saves.
  - Replaying the same key with the same customer/actor/type/subject/details/follow-up returns the original interaction ID without a second interaction, audit entry or follow-up task.
  - Reusing the same key with different input is rejected.
  - Replay is resolved before checking whether the original follow-up date is now in the past, so a delayed network retry remains safe.
  - The UI retains the key after an unsuccessful request and renews it after successful save or when the user changes input.
- Added `CustomerInteraction` and `CustomerInteractionType` models to `src/lib/types.ts`.
- Added strict response parsing plus `fetchCustomerInteractions` and `recordCustomerInteraction` RPC wrappers in `src/lib/api.ts`.
- Added the Customer 360 form and saved interaction timeline in `src/components/AdminCustomer360.tsx`, supporting call, visit, WhatsApp, email, meeting, internal note and other; each record shows timestamp, content, recorder and optional follow-up.
- Added responsive interaction form/history styles to `src/styles.css`.

### Scheduled follow-up becomes an operational sales task
- When an interaction includes a future follow-up date, the same database transaction creates one idempotent task using the existing `upsert_operational_task` contract.
- The task is in the `sales` role queue, carries the due date and concise interaction context, and links to its source interaction using a stable source event key.
- It is **not assigned to the employee who recorded the interaction**; it is made visible in the sales role queue for authorized staff. The Customer 360 UI wording reflects this.
- `src/components/TaskCenter.tsx` labels the source as `متابعة عميل 360`.
- No task is created when no follow-up date is supplied; same interaction replay does not create a second task.

### Customer 360 print/PDF and Excel outputs
- `src/lib/customer-360-print.ts` extends the explicit allowlisted print DTO with the latest interaction rows. It includes only interaction type, subject, details, occurrence date, follow-up date, record date and recorder display name; it excludes organization, customer, interaction, profile and other internal UUIDs.
- `src/components/Customer360PrintSheet.tsx` adds a dedicated interaction-history section.
- `src/lib/customer-360-xlsx.ts` adds a dedicated `سجل التواصل` worksheet.
- `src/components/AdminCustomer360.tsx` now synchronizes the fetched interaction list with print/export. Print and export remain disabled while interaction history is loading or failed, avoiding a seemingly complete file that silently omits the history.
- Interaction details are explicitly limited to the latest 50 entries in the UI and exports; older entries remain stored and are not claimed to be included.

## Files changed in this product batch

- SQL: `supabase/migrations/20261105130000_customer_interaction_history.sql`.
- Types/API: `src/lib/types.ts`, `src/lib/api.ts`.
- Customer 360 UI: `src/components/AdminCustomer360.tsx`, `src/styles.css`.
- Print/PDF projection: `src/lib/customer-360-print.ts`, `src/components/Customer360PrintSheet.tsx`.
- Excel export: `src/lib/customer-360-xlsx.ts`.
- Operational task source label: `src/components/TaskCenter.tsx`.
- Acceptance matrix: `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`.
- Added matrix leaves:
  - `DLV-006-CUSTOMER-INTERACTION-HISTORY-001`
  - `DLV-006-CUSTOMER-INTERACTION-IDEMPOTENCY-001`
  - `DLV-011-CUSTOMER-INTERACTION-EXPORT-001`
  - `DLV-015-CUSTOMER-FOLLOW-UP-TASK-001`

## Evidence boundary — do not overstate

- Source and documentation updates are committed on `main`. The latest Customer 360 interaction form/idempotency UI commit is `5f5a1f239e2e2ee9825f310987d0f192373b1a7e`; the full replacement migration commit is `3adc4e033e6addc94fb41b159e7add54b9a4934c`; the matrix update commit is `c24a8744cab044e488e6ea1c5344929169a84ca6`.
- The SQL migration was **not applied** to local, hosted or production PostgreSQL. No production data, schema, tenant, credentials or storage was changed.
- No tests, build, lint, local Supabase, CI, browser E2E, Bolt Preview or runtime check was run in this product batch. The owner asked to prioritize implementation and avoid spending the session on broad test cycles. No test PASS is claimed.
- DLV rows remain `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; implementation in source is not the same as runtime acceptance.
- The Customer 360 history read/export is bounded to the latest 50 rows. It is not described as the complete history in print/XLSX.
- Interaction follow-up tasks remain in the sales role queue and are not automatically assigned to the recording employee.
- Lovable detachment remains integrated from `b0a091e0a506da43a9b0d0dd0d1e9b992498ca63` and CI alignment `45ca19c47a985b2d12d23c846ba068222a4e17ce`. No Lovable dependency was reopened.
- Bolt runtime remains deliberately deferred until practical source/product handoff readiness.

## Bolt archive disposition

- Original archive remains available from the ChatGPT Library at `/mnt/data/project-bolt-github-8ccbjvhg (2).zip`.
- Verified outer SHA-256: `db56924e7d629e480c96652ada8090f9605f466ccb773580446ce5b45cb09bc9`; the ZIP listing contains 1,211 entries.
- The P3 dossier records 69/69 staged provenance files mapped to the existing integration ledger, the inner CSV helper as an exact target match, the product-image helper as superseded, and legacy privileged migrations as excluded.
- No new byte-for-byte comparison of all 1,211 ZIP entries was performed in this batch. Do not claim full archive parity or copy the historical ZIP over the newer NASR1 tree.

## Next implementation action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-006`.
- Extend the Customer 360 follow-up lifecycle: add a tenant-scoped command to reschedule or cancel an open customer-follow-up task from the interaction history while keeping the interaction as an immutable record and the linked `customer_follow_up:<interaction-id>` task synchronized in one transaction. Record old/new follow-up time and action in audit logs; cancellation must require a reason and must not be undone by source reconciliation. Keep the sales queue visible and preserve idempotency.
- Continue product work in multiple connected code changes per launch. Do not begin broad tests/build/lint/CI or Bolt Preview during this implementation phase.

---
# LIVE EXECUTION CHECKPOINT — 2026-11-05 — CUSTOMER 360 FOLLOW-UPS AND ACTIONABLE OPERATIONAL NOTIFICATIONS

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Product-code SHA at this checkpoint: `03cd108aad86c189be72c03a55ca0a05469ce49f`.
- Work was committed through GitHub directly to the official `main` line. No Vercel tools, deployments, previews or free-credit actions were used.
- The owner explicitly prioritized product implementation. No test suite, build, lint, CI run, local/hosted PostgreSQL application or Bolt Preview was run for this batch. No runtime PASS or deployed-database claim is made.

## Product functionality now present on main

1. Customer 360 now records typed interactions (call, visit, WhatsApp, email, meeting, note, other), subject, details, occurrence timestamp and optional next follow-up. The server derives organization and recorder, rejects cross-tenant customer IDs and invalid/future scheduling input, writes audit evidence, and exposes a bounded read history with recorder name.
2. A scheduled next follow-up creates one source-linked operational task in the same database transaction. The task is assigned to the staff member who recorded the interaction, carries the follow-up due date and customer/interaction lineage, appears in TaskCenter, and reuses the existing assignment notification pipeline. No follow-up date means no task.
3. Operational notifications now cover real source-event task creation and role queues, as well as individual assignment/reassignment and explicit role-queue return. Role delivery is limited to active, authenticated profiles in the same organization with compatible task roles. A dedupe key is unique per task/event/profile; source reconciliation updates do not rebroadcast.
4. Task notifications store a typed `ai_task` destination. The inbox exposes an action to open the linked task in TaskCenter; the target is retained until the task data has loaded and the search focuses the requested task. General notifications retain their mark-read action.
5. TaskCenter labels customer-follow-up source tasks as `متابعة عميل 360`.

## Source and migrations

- Customer interaction contract: `supabase/migrations/20261105130000_customer_interaction_history.sql`.
- Operational role queue notification contract: `supabase/migrations/20261105130000_operational_task_role_queue_notifications.sql`.
- Customer follow-up task generation: `supabase/migrations/20261105140000_customer_interaction_followup_tasks.sql`.
- Source-event role notifications: `supabase/migrations/20261105150000_operational_source_event_notifications.sql`.
- Notification task destinations: `supabase/migrations/20261105160000_operational_notification_destinations.sql`.
- UI/data paths: `src/lib/types.ts`, `src/lib/api.ts`, `src/components/AdminCustomer360.tsx`, `src/components/AdminPages.tsx`, `src/components/AghbariApp.tsx`, `src/components/TaskCenter.tsx`.
- GitHub application commits for the linked notification workflow include `f151674c607688f148b02ab79315999416d453da`, `648075edb4841708c1f1f0de59c87fc4b8cee9b7`, `6b0ebff9658d82e902b9d32f72cafbbd1773c29f`, `0d860e6e6bf183797e9a82fc733b780027df9312`, `f215ba4a57d9e214e538a0a755be80b353d3f0a6`, `48647cfcf55e6cd3cea7156b5612ed61f6029a8d`, and `03cd108aad86c189be72c03a55ca0a05469ce49f`.

## Evidence boundary

- Source files and SQL migrations exist on `main`; the schema migrations have not been applied to a live/local database in this batch.
- Customer interaction, follow-up task, source notification and destination-link acceptance leaves are `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; they are not marked PASS.
- No external WhatsApp, customer push or email delivery is claimed. The notifications described here are in-app notifications stored in the existing notifications table.
- No Vercel service was invoked or consumed. GitHub is the only source-control/update path for this batch.

## Next implementation action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-005`.
- Continue with the next real commerce journey, starting with customer-facing order lifecycle updates and the authenticated customer notification feed. Reuse the existing notification contract and order state source; derive the customer recipient from the existing verified profile/customer binding, never from a browser-supplied customer ID. Link each notification to its allowed order detail destination. Keep staff order-review/fulfillment task notifications intact.
- Continue source/product work in connected batches. Do not start a broad test loop or consume Vercel credits in this phase.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — TASK LIFECYCLE, BULK OPERATIONS AND ASSIGNEE NOTIFICATIONS

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Initial main for this implementation stream: `294f85c2a4eae8d9a32109684f8166872eacb44d`.
- Last recorded main head before this checkpoint update: `816c6ba961098678ed1d2769eabfe1bec9535aa9`.
- No feature branch was created. Application code, SQL migrations and the acceptance matrix are on the official `main` tree.

## Product capabilities added

### Operational task lifecycle
- Reassign or unassign a single open task with same-tenant active-user and task-role validation; row lock, idempotent no-op and old/new audit evidence.
- Change task priority and due date after creation; same-tenant manager authorization, row lock, input guard and persisted `manager_overrides` so source refresh will not silently revert an intentional manager decision.
- Edit title/description only for open manual tasks. The server rejects system-generated tasks that have source entity references; old/new values are audited.
- Cancel an open task only with a mandatory reason. The reason is stored in `resolution_note`, a `manager_cancellation` payload marker and the audit log.
- Explicit manager reopen clears the cancellation marker. The source reconciliation upsert preserves the marker and cancellation until this explicit reopen, avoiding accidental reactivation.
- Require a non-empty execution outcome (up to 1,000 characters) before task completion. The result is passed to the existing status RPC, stored in `resolution_note`, shown in task details and reused by the current print projection. The UI retains the typed result if persistence fails.

### Bulk task operations
- Atomic bulk reassignment/unassignment for up to 100 selected open tasks. The RPC rejects duplicate IDs and validates every task/assignee; deterministic row locks plus one transaction mean a bad member rolls back the complete batch. Audit is written per changed task; identical assignment replay is a no-op.
- Atomic bulk priority/deadline update for up to 100 selected open tasks. The user must choose an explicit new deadline (blank cannot silently clear existing dates); the manager override is stored and audit is recorded per changed task.
- The manager toolbar filters completed/cancelled tasks out of the bulk payload and uses responsive controls.

### Task assignment notifications
- `supabase/migrations/20261105120000_operational_task_assignment_notifications.sql` creates/aligns the notification contract used by the existing `fetchNotifications` UI, enables row-level security and adds a restrictive tenant/profile guard.
- A database trigger inserts one in-app notification when a task is created already assigned, assigned/reassigned to a different profile, or an unassigned task is first claimed. An unchanged assignment produces no new notification; source reconciliation without an assignee change does not create notification spam.
- Browser privileges are restricted to reading the fields consumed by the UI and updating `is_read`; direct client insert/delete and general update are revoked. The API now requests only `id, organization_id, profile_id, title, body, type, is_read, created_at`.

## Files added/updated

- New SQL:
  - `supabase/migrations/20261105100000_operational_task_reassignment.sql`
  - `supabase/migrations/20261105103000_operational_task_details_update.sql`
  - `supabase/migrations/20261105104500_manual_operational_task_edit.sql`
  - `supabase/migrations/20261105110000_operational_task_cancel_reason.sql`
  - `supabase/migrations/20261105113000_operational_task_bulk_assignment.sql`
  - `supabase/migrations/20261105114000_operational_task_reopen_cancel.sql`
  - `supabase/migrations/20261105115000_operational_task_bulk_details_update.sql`
  - `supabase/migrations/20261105120000_operational_task_assignment_notifications.sql`
- Updated application:
  - `src/components/TaskCenter.tsx`
  - `src/lib/api.ts`
  - `src/styles.css`
- Updated acceptance matrix:
  - `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`
  - Rows now cover task lifecycle editing/cancellation/reopen, bulk reassignment, bulk priority/deadline, completion outcome and assignee notifications.

## Exact implementation status

- Source and SQL migrations are committed on `main`; this is implementation evidence, not runtime acceptance.
- No tests, build, lint, local PostgreSQL, Supabase, CI, Bolt Preview or end-to-end browser check was run in this stream. The owner's instruction is to prioritize the actual product body instead of spending this session in another broad test cycle.
- These SQL migrations have not yet been applied to a local, hosted or production database. No production data, tenant records, credentials or external storage were changed.
- The task leaves remain `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`; no PASS, release GO or Bolt runtime claim is made.
- Lovable build/editor-preview/telemetry detachment remains from the earlier merged commits `b0a091e0a506da43a9b0d0dd0d1e9b992498ca63` and CI alignment `45ca19c47a985b2d12d23c846ba068222a4e17ce`. No Lovable dependency was reopened here. Bolt runtime remains deferred until practical product-body readiness.

## Bolt archive disposition

- Original archive found in the ChatGPT Library and materialized at `/mnt/data/project-bolt-github-8ccbjvhg (2).zip`.
- Outer SHA-256 verified as `db56924e7d629e480c96652ada8090f9605f466ccb773580446ce5b45cb09bc9`; ZIP listing contains 1,211 entries.
- The P3 dossier records 69/69 staged provenance files mapped to the existing integration ledger, inner CSV helper exact-matched, product-image helper superseded and legacy privileged migrations excluded. Archive checkpoint `3f33dba1d1879fc1426a2428e331b496c6241dae` is recorded as an ancestor of the reviewed main line.
- This session did not perform a new byte-for-byte comparison of all 1,211 archive entries against latest main. Do not claim complete entry-by-entry parity or overlay the historical ZIP over current NASR1.

## Next implementation action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-004`.
- Move beyond the task center to the next source-level product gap in the customer/storefront/commerce domain. Start with the existing customer 360 interaction/history flow: inspect its current read contracts and customer detail entry point, then add a real tenant-scoped interaction record/write workflow that preserves customer privacy, appends audit evidence and displays the saved history. Do not begin with broad test execution.
- Continue with multiple connected product features per launch, preserving existing screens, SQL history, role controls, price privacy and business contracts. Keep Bolt import/Preview deferred until source/product work is practically ready.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — OPERATIONAL TASK LIFECYCLE PRODUCT BUILD

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Initial main for this work: `294f85c2a4eae8d9a32109684f8166872eacb44d`.
- Latest application-code cursor: `1206932ea38f25905ec07b29bb7655260730630c`.
- Matrix/checkpoint update cursor before this document refresh: `8f3349983cbe8f25bae8754163d574a4c1b9492a`.
- No branch was created. All work was written directly to the official main line.

## Product functionality implemented in this batch

1. **Reassign or unassign one existing open task**
   - Migration: `supabase/migrations/20261105100000_operational_task_reassignment.sql`.
   - RPC: `assign_operational_task(uuid,uuid)`.
   - Manager/admin only; derives actor and organization server-side, locks the task, rejects cross-tenant/closed tasks, validates that the assignee is active in the same organization and has a compatible role, and writes old/new assignment data to `audit_logs`. Returning to the role queue is supported. Exact no-op is not audited.

2. **Change priority and deadline after creation**
   - Migration: `supabase/migrations/20261105103000_operational_task_details_update.sql`.
   - RPC: `update_operational_task_details(uuid,text,timestamptz)`.
   - Manager/admin only; same-tenant row lock, open-task restriction, bounded priority values, idempotent no-op and audit evidence. The manager override is retained in `task_payload.manager_overrides` so a later source refresh does not revert the chosen priority/deadline.

3. **Edit the title and description of a manual task**
   - Migration: `supabase/migrations/20261105104500_manual_operational_task_edit.sql`.
   - RPC: `update_manual_operational_task(uuid,text,text)`.
   - Manager/admin only; validates title/description limits, edits only `manual_operational_task` records with no source entity, and rejects completed/cancelled tasks. Old/new text is audited. System-generated order, invoice, inventory and other source tasks remain read-only through this control.

4. **Cancel an open task with a mandatory reason and explicitly reopen it**
   - Migration: `supabase/migrations/20261105110000_operational_task_cancel_reason.sql`.
   - RPC: `cancel_operational_task(uuid,text)`.
   - Cancellation reason is stored in `resolution_note`, a `manager_cancellation` payload marker and `audit_logs`. The source upsert preserves that marker and cancellation state during later source reconciliation.
   - Migration: `supabase/migrations/20261105114000_operational_task_reopen_cancel.sql`.
   - The existing status RPC is replaced so an explicit manager reopen clears the cancellation marker and records that removal in the status audit. The UI exposes Reopen for cancelled and completed tasks.

5. **Atomic bulk reassignment of selected tasks**
   - Migration: `supabase/migrations/20261105113000_operational_task_bulk_assignment.sql`.
   - RPC: `assign_operational_tasks(uuid[],uuid)`.
   - Supports up to 100 distinct open task IDs, same-tenant active compatible assignee validation, deterministic row-lock order, all-or-nothing rollback if any task is missing/closed/incompatible, a per-changed-task audit row, and no-op replay handling. The UI sends selected open tasks only and can return them to their role queues.

6. **Require an execution outcome before task completion**
   - `src/components/TaskCenter.tsx` now opens an outcome editor before allowing completion. An empty result cannot be submitted; a result of up to 1,000 characters is passed through the existing status RPC into `resolution_note`, which is displayed in task details and the established print projection.
   - The UI keeps the entered result visible when the RPC fails; the draft closes only after a successful status update and reload.

## Application files changed

- `src/components/TaskCenter.tsx`: manager edit controls, manual-text editor, reasoned cancellation/reopen, selected-task bulk reassignment, and completion outcome capture.
- `src/lib/api.ts`: validated RPC wrappers for single assignment, bulk assignment, task-detail updates, manual-task text updates and reasoned cancellation. No direct browser write to `ai_tasks` was added.
- `src/styles.css`: responsive styles for the added controls.
- `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`: added/updated the task lifecycle, bulk assignment and completion-outcome acceptance leaves.

## Evidence and limits — do not overstate

- The changes above were committed directly to `main`. The last application-code commit is `1206932ea38f25905ec07b29bb7655260730630c`; the matrix update commit is `8f3349983cbe8f25bae8754163d574a4c1b9492a`.
- No tests, build, lint, local PostgreSQL, Supabase, CI, Preview or Bolt runtime check was run in this implementation batch. The user explicitly prioritized implementing product features over repeated testing. Existing focused UI specs remain in the repository but are not reported as executed or PASS.
- The new SQL migrations have not been applied to a live or local database. No production data/schema, external credentials, tenant records or storage were changed.
- DLV-015 task leaves are marked implemented in source but **acceptance pending** until the relevant bounded runtime evidence is requested. No PASS or release readiness is claimed.
- This batch did not change the Lovable detachment or activate the Bolt handoff. Lovable source/build/preview/telemetry detachment remains in the earlier merged work (`b0a091e0a506da43a9b0d0dd0d1e9b992498ca63`, with CI alignment `45ca19c47a985b2d12d23c846ba068222a4e17ce`). Bolt runtime remains intentionally deferred until practical product-body readiness.

## Bolt archive disposition

- The original ZIP was located in the ChatGPT Library and materialized at `/mnt/data/project-bolt-github-8ccbjvhg (2).zip`.
- Verified outer SHA-256: `db56924e7d629e480c96652ada8090f9605f466ccb773580446ce5b45cb09bc9`; the ZIP contains 1,211 entries.
- The P3 dossier in the repository records 69/69 staged provenance files mapped to the existing integration ledger, the inner CSV helper as an exact target match, the product-image helper as superseded, and legacy privileged migrations as excluded. The recorded archive checkpoint `3f33dba1d1879fc1426a2428e331b496c6241dae` is an ancestor of the reviewed main line.
- This session did not perform a fresh byte-for-byte comparison of all 1,211 entries against the latest main tree. Do not claim entry-by-entry archive parity and do not copy the historical archive wholesale over newer NASR1 files. No secrets, `.env` files or old generated build output were imported.

## Next action — continue product implementation, not test loops

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-003`.
- Extend the operational-task workflow with tenant-scoped in-app notifications on task creation/assignment/reassignment and explicit role-queue return. Reuse the existing notifications contract only after inspecting its current schema and read path; notify only the intended profile/role audience, avoid duplicate notifications on no-op replay, and do not create trigger-driven notification spam from source reconciliation.
- After that, continue with the next genuinely incomplete storefront/customer/commerce feature from the live acceptance matrix. Keep the current rule: implement source/product functionality in batches; do not run broad test suites or Bolt Preview during this phase.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-05 — OPERATIONAL TASK REASSIGNMENT + TASK DETAIL EDITS

- Repository: `Report-Engainall/Nasr1`; branch: `main` only.
- Source code/test cursor before this documentation batch: `5c6a2a5b170afa65de1456ca7204d74540302ddf`.
- Main before this checkpoint: `926d57faa7585eef193f4e816819b47e40eda865` (the matrix now records the new leaf).
- Starting main for this implementation batch: `294f85c2a4eae8d9a32109684f8166872eacb44d`.

## Product functionality added

1. `supabase/migrations/20261105100000_operational_task_reassignment.sql`
   - Adds `assign_operational_task(uuid,uuid)`.
   - Manager/admin only; derives the active organization and actor from the authenticated server context.
   - Locks the task row, checks the task belongs to the active organization and is not completed/cancelled.
   - Validates the target profile is active, authenticated, in the same organization and compatible with the task role.
   - Supports assigning or returning the task to its role queue; identical replay is a no-op; real changes write old/new assignment, role and status into `audit_logs`.
2. `supabase/migrations/20261105103000_operational_task_details_update.sql`
   - Adds `update_operational_task_details(uuid,text,timestamptz)`.
   - Manager/admin only; row-locks a same-tenant open task; validates priority; updates priority/deadline together; identical replay is a no-op; real changes are audited.
3. `src/lib/api.ts`
   - Adds validated wrappers `assignOperationalTask` and `updateOperationalTaskDetails`; no direct browser-side write to `ai_tasks`.
4. `src/components/TaskCenter.tsx`
   - Adds manager controls to reassign/unassign open tasks, edit priority and deadline after task creation, and reload the persisted task after each saved change.
   - Assignee options reuse the existing same-tenant active-user list and role-compatibility rule. Completed/cancelled tasks do not expose edit controls.
5. `src/styles.css`
   - Adds compact responsive controls for the manager task editing actions.
6. `src/test/task-center-ui.test.tsx`
   - Adds focused UI regression specs for compatible reassignment/unassignment and priority/deadline updates.

## Evidence boundary

- Direct-to-main source commits in this batch: migration `5b0b08f99d31bf37f7832dbf551691578b50071e`; API `4f65332d570c578640dba38b58de70b903ad41ba`; TaskCenter `a05f05f835793d4acf733fcff0cfd0b31be2c88d`; styles `cf3930a1cb4e803161ed56150cf79a92ce6db709`; focused test `68535c56ea3e433020af7ca3fde447f62448676a`; details migration `2941ef90c7ac3fc48c25130043a7cccac1f9b207`; API details `7556725dfef1b15582d8a33d4bc65cde670a8367`; TaskCenter details `369494b01ff440f54d3787aba151802fcd6c33bd`; styles `37b95385ac353aaabb16ed57faf6502405091c63`; focused details test `5c6a2a5b170afa65de1456ca7204d74540302ddf`.
- Acceptance row added: `DLV-015-OPERATIONAL-TASK-MANAGEMENT-EDIT-001`, explicitly `IMPLEMENTED_ON_MAIN; ACCEPTANCE_PENDING`.
- The focused unit/UI specs were added but not run in this session. The new SQL migrations were not applied to PostgreSQL/Bolt or production; no database, tenant, storage, secrets or production records were changed. No CI PASS is claimed.
- This batch deliberately did not rerun the historical broad test suite or Bolt Preview.

## Archive and platform disposition

- The original user archive was recovered from the ChatGPT Library and materialized as `/mnt/data/project-bolt-github-8ccbjvhg (2).zip`.
- SHA-256 verified locally: `db56924e7d629e480c96652ada8090f9605f466ccb773580446ce5b45cb09bc9`; ZIP listing contained 1,211 entries.
- The in-repository P3 dossier records 69/69 staged provenance files mapped to existing ledger decisions, identifies the inner CSV helper as an exact target match, the image helper as superseded, and old privileged migrations as excluded. The archive checkpoint `3f33dba1d1879fc1426a2428e331b496c6241dae` is recorded as an ancestor of the reviewed main line.
- This session did not perform a new byte-for-byte comparison of all 1,211 ZIP entries against current main, and did not import/copy the old ZIP over the repository. Therefore full entry-by-entry archive parity is not claimed. Continue only for a concrete unmatched archive item; never copy `.env`, old lockfiles, generated artifacts or stale configuration over current files.
- Lovable build/editor/preview/telemetry detachment remains integrated from `b0a091e0a506da43a9b0d0dd0d1e9b992498ca63` and CI alignment `45ca19c47a985b2d12d23c846ba068222a4e17ce`; this batch did not reopen or alter it.
- Bolt runtime remains intentionally deferred until practical product-body handoff readiness. No Bolt project, database, authentication, storage, server functions or Preview was provisioned or tested.

## Next action

- `NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-002`.
- Extend the existing TaskCenter with manager-only editing of title and description for open **manual** tasks, preserving source-generated task text as read-only. Use one tenant-scoped, row-locked RPC; validate length and ownership; write old/new values to `audit_logs`; expose it through `src/lib/api.ts` and the existing task card; add a focused regression spec. Continue direct-to-main and update the same four central records. Do not run broad suites or Bolt tests as a substitute for product implementation.
\n---\n\n## P3 ARCHIVE DOSSIER POINTER — 2026-11-05

- Shared reference: `docs/bolt-source-reconciliation/نماذج/2026-11-05-project-bolt-archive/` (Arabic report + per-file decision CSVs).
- Outer archive SHA-256: `db56924e7d629e480c96652ada8090f9605f466ccb773580446ce5b45cb09bc9`; nested archive SHA-256: `0a71e066357d59e60e33e7f63d8afa3c645d48dc3a29c69ed64decb9ab131a20`.
- 69/69 staged provenance files map to the existing integration ledger. Do not re-extract or duplicate them.
- Inner CSV helper is an exact target match; product-image helper is superseded; legacy privileged migrations are excluded.
- Documentation-only reference update; no runtime code, SQL, secrets or production data changed. Application tests/build/Preview not run.
- Current phase remains `BODY-COMPLETION-ON-MAIN-001`; Bolt runtime remains deferred.

---

## P3 REFERENCE DOSSIER — 2026-11-05

- Durable dossier: `docs/bolt-source-reconciliation/نماذج/2026-11-05-project-bolt-archive/` (Arabic report + two per-file decision CSVs).
- Archive SHA-256: `db56924e7d629e480c96652ada8090f9605f466ccb773580446ce5b45cb09bc9`; nested ZIP SHA-256: `0a71e066357d59e60e33e7f63d8afa3c645d48dc3a29c69ed64decb9ab131a20`.
- Archive Git checkpoint `3f33dba1d1879fc1426a2428e331b496c6241dae` is an ancestor of the reviewed main line; main was 75 ahead / 0 behind.
- 69/69 staged provenance files map to existing ledger decisions. Do not re-extract or re-copy. Inner CSV helper exact-matches target; image helper is superseded; privileged migrations excluded.
- Docs-only. No application code, migrations, secrets or production data changed. No app build/tests/Preview were run.
- Product phase remains `BODY-COMPLETION-ON-MAIN-001`; deferred Bolt runtime remains deferred.

---

# SOURCE ACCEPTANCE RECONCILIATION — 2026-11-05 — MULTI-INVOICE CUSTOMER RECEIPT PRINT

- Verified that DLV-011's previously listed next leaf, the customer multi-invoice payment receipt print, is already implemented and accepted; do not reimplement or rerun it without a regression.
- Exact tested application code SHA: 45ca19c47a985b2d12d23c846ba068222a4e17ce. Exact P2 run 41940874520 completed SUCCESS on that SHA; authenticated local Supabase/PostgreSQL 17 + Chromium job step 31 (“Run finance document and operational-task print acceptance in Chromium”) completed SUCCESS and runs the full e2e/finance-task-print.spec.ts file.
- Dedicated test: manager records one receipt across two same-customer, same-currency invoices and safely reprints the saved allocation. It asserts the two exact allocations and total, saved server-side receipt retrieval, Arabic RTL/A4, no private note/internal IDs/UUIDs, two identical print outputs, no duplicate financial movement or balance change after reprints/reload, and ordinary-customer denial.
- Source evidence: e2e/finance-task-print.spec.ts; src/components/CustomerPaymentReceiptPrintActions.tsx; supabase/migrations/20261102183100_customer_payment_receipt_print.sql. The exact source blob SHAs and detailed assertions are recorded in DLV-011-CUSTOMER-MULTI-INVOICE-RECEIPT-PRINT-001 in the original acceptance matrix.
- DLV-011 remains PARTIAL, with seven accepted leaves; other role/template pairs and hosted/production gates remain open. Hosted customer/order/tenant was SKIPPED_EXTERNAL, not PASS.
- Current phase remains BODY-COMPLETION-ON-MAIN-001. BOLT-RUNTIME-001 remains deferred until the practical product-body handoff gate.

---
# OWNER EXECUTION ORDER OVERRIDE — 2026-11-05 — BUILD THE PRODUCT BODY BEFORE BOLT HANDOFF

**This override supersedes every older instruction in this file that says to import/sync into Bolt immediately, to make BOLT-RUNTIME-001 the current task, or to stop DLV/product-body implementation until Bolt runtime is verified.** The owner clarified the intended sequence: complete the greatest practical amount of the existing product body on NASR1 first; only then hand the current main source to Bolt for its one-time environment integration and full Preview/E2E validation.

## Current execution phase: PRODUCT BODY ON NASR1/MAIN
- Work only in Report-Engainall/Nasr1 on main.
- Continue implementing the existing storefront, customer and admin screens, real workflows, backend/business rules, commerce/finance/inventory engines, Onyx, Customer 360, intelligence, exports/printing, PWA, and all remaining source-level acceptance items in the original matrix.
- Preserve the current source architecture, SQL migrations, RPC contracts, authorization boundaries, tests and prior work. Do not rebuild, remove, disable, or prematurely replace the existing backend contract with guessed Bolt APIs.
- Lovable source/build/editor-preview/telemetry detachment is already merged. Do not reopen or repeat it unless a new source-backed Lovable dependency is found.
- Do not sign in to Bolt, create/import a Bolt project, sync the repository to Bolt, provision Bolt DB, or run Bolt Preview now. Bolt-specific runtime work is deliberately deferred.
- Do not repeat CI, local database, or Preview tests already accepted on their exact SHA; continue the next genuinely unaccepted source/product acceptance leaf and add focused tests for new code.

## Bolt handoff activation gate
Activate BOLT-RUNTIME-001 only after the source/product body has reached practical handoff readiness: all remaining feature work that can be implemented and accepted on NASR1 without access to Bolt's own provisioned resources has been implemented or has a precise, evidence-backed blocker. Do not invent a fixed completion percentage or claim that all screens/features are done without matrix evidence.

## Deferred Bolt integration phase
At the activation gate, import/sync the latest main head into the intended Bolt workspace (never overlay the historical ZIP). Bolt must then use its own built-in database, authentication, storage and server-function resources; map and preserve every existing schema/migration/RPC/transaction/tenant/RBAC/privacy/audit/idempotency contract; run Bolt Preview and full real-browser/E2E/security/commerce acceptance on one exact SHA. No separate external Supabase connection, Lovable service, paid plan, billing change, or weakening of security is allowed. Only after this runtime integration is proven should any remaining environment-dependent matrix work be closed.

- Current baseline at the start of this correction: c63dcb6d23254558ef3965457ca51eb0aac86dca; the documentation corrections that follow are docs-only.
- CURRENT_NEXT_ACTION_ID: BODY-COMPLETION-ON-MAIN-001.
- DEFERRED_NEXT_ACTION_ID: BOLT-RUNTIME-001 (activate only at the handoff gate above).

---
# FINAL LIVE EXECUTION UPDATE — 2026-11-05 — MAIN `9cb9d23ee1149fbe2a66988da48a6c076c8e15fe` / CODE SHA `45ca19c47a985b2d12d23c846ba068222a4e17ce`

- REPOSITORY: `Report-Engainall/Nasr1`; branch `main` only.
- LAST_VERIFIED_MAIN_BEFORE_THIS_DOC_UPDATE: `9cb9d23ee1149fbe2a66988da48a6c076c8e15fe` (documentation-only descendant of tested code SHA `45ca19c47a985b2d12d23c846ba068222a4e17ce`; compare confirms five documentation paths only).
- VERIFIED_APPLICATION_CODE_SHA: `45ca19c47a985b2d12d23c846ba068222a4e17ce`.
- SOURCE_PORTABILITY_COMMIT: `b0a091e0a506da43a9b0d0dd0d1e9b992498ca63`.
- CI_FIX_COMMIT: `45ca19c47a985b2d12d23c846ba068222a4e17ce`.
- EXACT CORE: [41940874587 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874587) on code SHA `45ca19c47a985b2d12d23c846ba068222a4e17ce`: 272/272 test files; 1,786/1,786 unit tests; PostgreSQL 17 migrations and workflow acceptance; RPC inventory; finance, inventory, import and tenant checks; isolated backup/restore; lint; build; Nitro/Vite production preview; dev smoke; and five Chromium price-visibility tests all PASS.
- EXACT P2: [41940874520 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874520) on the same code SHA. Public browser suite: 17/17 PASS. Local PostgreSQL 17/Supabase authenticated E2E job: SUCCESS; migrations, build/launch, endpoint guard, atomic price writes/rollback/audit, cash-expense idempotency/concurrency, purchase receipt accounting, order persistence/cross-tenant denial, stock-count XLSX, purchase-order XLSX, lost-response checkout replay, returns/credit memo, Onyx order XLSX, financial/task printing (5/5), customer-manager authorization/privacy/audit (1/1), and device-session revocation (2/2) PASS. The separate hosted customer/order/tenant job was SKIPPED_EXTERNAL because the dedicated hosted auth gate was absent; do not report it as PASS.
- OTHER EXACT-SHA CHECKS: [P1 targeted TypeScript 41940874537 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874537); [Free Static Analysis 41940874495 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874495); [Secret Scan 41940874667 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874667); [one-main-branch cleanup 41940874526 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874526).
- VERCEL: status check FAILURE on code SHA `45ca19c47a985b2d12d23c846ba068222a4e17ce`; no Vercel deploy PASS is claimed. Vercel is not the target runtime for this migration.
- LOVABLE: source changes in `b0a091e` removed the Lovable Vite wrapper/dependency, preview-auth bridge, and editor telemetry. Commit `45ca19c47a985b2d12d23c846ba068222a4e17ce` corrected CI preview commands to match Nitro/Vite and aligned the Bolt bootstrap regression tests. Source tree contains no Lovable-named implementation files or preview bridge paths. Historical documentation retains provenance only.
- BOLT: `BOLT-RUNTIME-001 = SOURCE_PORTABILITY_PREPARED / NOT VERIFIED IN BOLT`. No Bolt project import, Bolt DB provision, Bolt auth/storage/server-function change, or Bolt Preview test was performed through ChatGPT. All CI DB tests above used isolated GitHub Actions/local Supabase fixtures, not Bolt Database.
- NEXT_ACTION_ID: `BOLT-RUNTIME-001`. Fetch the live `main` ref (last verified pre-update docs cursor: `9cb9d23ee1149fbe2a66988da48a6c076c8e15fe`) and import that latest head into the existing Bolt workspace; use its built-in Bolt Database (not the separate external Supabase connection); inspect actual database/auth/storage/server-function interfaces; map all existing migrations, tables, indexes, triggers, RPCs, transaction boundaries, tenant/RBAC policies, audit and idempotency; then run Bolt Preview and full browser/security/commerce acceptance on one exact SHA. No paid plan, external DB connection, or billing change without owner authorization. Do not resume DLV feature work until this runtime gate is proven.
- PRODUCT PRESERVATION: no storefront/admin screen, route, business engine, SQL migration, RPC, test suite or feature was removed, rebuilt or disabled by this batch.

---

# LIVE EXECUTION OVERRIDE — 2026-11-05 — BOLT SOURCE PORTABILITY + EXACT-SHA CI ACCEPTANCE

- REPOSITORY: `Report-Engainall/Nasr1`; branch: `main` only.
- CURRENT_MAIN_SHA: `45ca19c47a985b2d12d23c846ba068222a4e17ce`.
- APPLICATION_PORTABILITY_SHA: `b0a091e0a506da43a9b0d0dd0d1e9b992498ca63`.
- CI_ALIGNMENT_AND_REGRESSION_SHA: `45ca19c47a985b2d12d23c846ba068222a4e17ce` (parent `a4eb51f0a28c9e3110f29030d2d43f2cde2c5ff9`; four paths changed).
- CHANGED_PATHS_ON_CI_ALIGNMENT_SHA:
  - `.github/workflows/commerce-checks.yml`: use `vite preview` for the actual Nitro/Vite build output; remove the obsolete Wrangler-only `wrangler.json` expectation.
  - `.github/workflows/p2-playwright-critical-paths.yml`: replace all three obsolete Wrangler preview launchers with `vite preview`; keep all browser acceptance routes and assertions.
  - `src/test/auth-bootstrap.test.tsx`: expect Bolt-native setup messaging rather than obsolete Lovable-era copy or raw environment variable names.
  - `src/test/runtime-error-reporting.test.ts`: add regression coverage that diagnostics expose only approved error metadata and never error messages, response bodies, tokens or customer data.
- EXACT_SHA_CORE: [run 41940874587 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874587) on `45ca19c47a985b2d12d23c846ba068222a4e17ce`. Unit suite: 272/272 test files and 1,786/1,786 tests PASS. Focused outbox TypeScript check PASS. PostgreSQL 17 migrations and acceptance, RPC inventory, atomic finance/inventory/import checks, isolated backup/restore, lint, build, Nitro/Vite production preview, dev smoke and Chromium price-visibility acceptance all PASS.
- EXACT_SHA_STATIC_AND_GUARDS: [Free Static Analysis 41940874495 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874495); [P1 Targeted TypeScript 41940874537 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874537); [P1 Secret Scan 41940874667 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874667); [one-main-branch cleanup 41940874526 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874526).
- EXACT_SHA_P2: [run 41940874520 IN PROGRESS at last observation](https://github.com/Report-Engainall/Nasr1/actions/runs/41940874520). Authenticated infrastructure gate PASS; public UI smoke PASS (17/17 Chromium tests); local Supabase/PostgreSQL 17 setup and migrations PASS; endpoint guard, pricing atomicity/rollback/audit, cash-expense source posting/idempotency/void-post concurrency, purchase receipt accounting, exact build + local launch, authenticated order persistence/cross-tenant denial, stock-count XLSX, purchase-orders XLSX, lost-response checkout replay, customer returns/receipt/credit memo and Onyx XLSX all PASS. Finance-document/operational-task print was the active step; customer-manager privacy/audit and device-session stages remained pending at that observation. Hosted customer/order/tenant job was SKIPPED by its external-auth gate and is NOT PASS.
- LEGACY VERCEL STATUS: the Vercel check reports FAILURE on this SHA; this is not Bolt Preview evidence and does not satisfy or invalidate Bolt's separate runtime acceptance. Do not claim a deployment passed.
- LOVABLE SOURCE REVIEW: application package/lock and Vite integration had already been decoupled in `b0a091e`; the source tree now has no Lovable-named files or preview-auth bridge paths. Historical documentation may retain source provenance. This is not a substitute for full runtime behavior verification.
- BOLT_RUNTIME_STATUS: `PARTIAL_SOURCE_PORTABILITY_ON_MAIN / NOT VERIFIED IN BOLT`. ChatGPT performed no Bolt project import, no Bolt Database provisioning, no Bolt auth/storage/server-function mutation, and no Bolt Preview run. CI used isolated GitHub Actions/local Supabase fixtures only.
- NEXT_ACTION_ID: `BOLT-RUNTIME-001`. Import the latest `main` into Bolt; use the built-in Bolt Database (do not select a separate external Supabase connection); inspect the actual Bolt DB/auth/storage/server-function capabilities; map and preserve all existing SQL/RPC/transactions/authorization contracts; then run Bolt Preview and full auth/session, tenant/RBAC, privacy, commerce, finance, storage and server-function acceptance on one exact SHA. Do not continue DLV feature work until this runtime gate is proven.
- PRESERVATION: no storefront/admin screen, route, engine, SQL migration, function, test suite, workflow or historical document was removed or rebuilt.

---

# LIVE EXECUTION UPDATE — 2026-11-05 — LOVABLE BUILD/PREVIEW DETACHMENT

This section is newer than the historical Bolt-preparation notes below. It updates the implementation state without deleting earlier evidence.

- REPOSITORY: `Report-Engainall/Nasr1`; branch: `main` only.
- APPLICATION_SOURCE_SHA: `b0a091e0a506da43a9b0d0dd0d1e9b992498ca63`.
- SOURCE CHANGE: native `vite` + `@tanstack/react-start/plugin/vite` + `nitro/vite` + React + Tailwind + tsconfig paths now replace the Lovable Vite wrapper. The `@lovable.dev/vite-tanstack-config` dependency was removed from `package.json` and `bun.lock`.
- SOURCE CHANGE: removed the Lovable editor-preview auth `postMessage` bridge and its file; Supabase browser auth now uses the SDK's normal origin-local storage behavior.
- SOURCE CHANGE: removed Lovable editor telemetry and replaced it with provider-neutral, metadata-only browser error diagnostics; raw messages, stacks, URLs and user data are not sent to a vendor.
- SOURCE CHANGE: replaced Lovable-specific setup messages with Bolt Database setup guidance, added `SUPABASE_ANON_KEY` compatibility aliases, and updated the auth bootstrap regression test.
- EXACT FILES CHANGED: `vite.config.ts`, `package.json`, `bun.lock`, `.env.example`, `src/integrations/supabase/client.ts`, `src/integrations/supabase/client.server.ts`, `src/integrations/supabase/auth-middleware.ts`, `src/lib/auth.tsx`, `src/test/auth-bootstrap.test.tsx`, `src/routes/__root.tsx`, and new `src/lib/runtime-error-reporting.ts`.
- EXACT FILES REMOVED: `src/lib/lovable-error-reporting.ts`, `src/integrations/supabase/previewAuthStorage.ts`.
- STATIC REVIEW: the updated package manifest and lock no longer contain the Lovable Vite package; the updated auth/client/root files no longer contain the Lovable preview or telemetry hooks.
- NOT TESTED: ChatGPT did not run `bun install`, Vite build, typecheck, unit tests, Bolt Preview, Bolt Database, authentication, storage, server functions or browser E2E. These results must be produced by Bolt on the imported current mainline. No PASS is claimed.
- NOT MIGRATED: the existing app still contains Supabase JS/RPC/auth contracts and the existing PostgreSQL migrations. They were intentionally preserved. Bolt must now identify its actual built-in Database interface and either prove Supabase-compatible endpoint/key support or implement a secure server-side compatibility adapter. Do not guess endpoint names or replace transactions/RPC/RLS with client CRUD.
- DATABASE SAFETY: no schema, production database, customer/order/payment/inventory data, credentials, storage objects or deployed functions were changed. The production backup/restore and authoritative tenant gates remain NO-GO until proven.
- BOLT PLAN: use Bolt Database included with the current account; do not select external Supabase connection or enable paid services/auto-billing. Current Bolt documentation says built-in DB/auth/storage/server functions are provided inside Bolt, while connecting an external Supabase DB requires Pro or Teams.
- NEXT_ACTION_ID: `BOLT-RUNTIME-BOLT-DB-PORT-001`. Import/sync latest `main`, provision the built-in Bolt Database, map the existing schema/RPC/transaction/auth/storage/function contracts, then complete Preview + full E2E acceptance on an exact SHA. Do not resume DLV-011 feature leaves until this portability batch has reached a verified working Bolt runtime.

## One-shot Bolt instruction
Use `docs/bolt-source-reconciliation/BOLT_EXECUTION_PROMPT_AR_2026-11-05.md` as the exact single message to execute inside Bolt. It includes the owner's 90% readiness target, preservation rules, native Bolt resource selection, implementation order and acceptance evidence.

---

# EXECUTION OVERRIDE — 2026-11-05 — KEEP ALL WORK; MOVE ONLY THE RUNTIME TO BOLT

This is the highest-priority continuation instruction. It supersedes older NEXT_ACTION pointers only for the Bolt-runtime portability workstream. It does NOT supersede, delete, downgrade or close any earlier product requirements, acceptance records or completed features.

## Owner decision — non-negotiable
- Product: Aghbari Commerce / متجر الأغبري. Canonical repository: `Report-Engainall/Nasr1`; `main` only.
- Preserve every existing completed or partial part of the product: customer storefront, admin console, every route/screen/component/style, RTL and translations, workflows, business rules, tests, SQL migrations, RPC contracts, Edge functions, Onyx, accounting, AI engines, task/decision intelligence, PWA, reports, integrations and documentation.
- Delete NOTHING merely to simplify migration. Do not rebuild, redesign, downscope, replace working engines or create duplicate screens/engines. Continue developing the existing product.
- The ONLY strategic environment change is to remove all operational/build dependence on Lovable and run the existing product inside the user's Bolt environment, using the database/auth/storage/server-function resources Bolt makes available there.
- The user does not want any Lovable account, Lovable Cloud, Lovable preview broker, Lovable telemetry, Lovable build wrapper, or other operational service. Do not ask for access or credentials to Lovable.
- The user expects Bolt itself to bind the existing application to the database resources available inside Bolt, then run Preview and perform its own environment tests. Do not waste the user's remaining Bolt credits on repeated planning or ChatGPT-side speculative tests. The code and contracts must be prepared so Bolt can perform that work directly.
- No paid service, paid plan, automatic billing or auto-recharge may be enabled without explicit owner approval. Do not invent Bolt feature support; use the actual database/auth/storage/server functions available in the target Bolt workspace.

## Verified source archive and prior work
- Exact archive filename: `project-bolt-github-8ccbjvhg (2).zip`.
- Exact prior ChatGPT container path: `/mnt/data/project-bolt-github-8ccbjvhg (2).zip`.
- Archive SHA-256: `db56924e7d629e480c96652ada8090f9605f466ccb773580446ce5b45cb09bc9`.
- Size: approximately 6.5 MiB; 1,119 files; root directory inside archive: `project/`; archive contains no `.git` metadata.
- Archive checkpoint SHA: `3f33dba1d1879fc1426a2428e331b496c6241dae`.
- Comparison against the code mainline at audit time `a15b4751920c0678fbe8edb7c9a6b545206cf8b2` gave 46 commits ahead / 0 behind. Therefore the archive checkpoint is an ancestor of that mainline, not a newer code branch.
- The full archive path above is local to the prior ChatGPT container and is not directly readable by Bolt. If the target Bolt workspace must inspect the archive, attach `project-bolt-github-8ccbjvhg (2).zip` to Bolt directly. Do not tell Bolt it can fetch the previous ChatGPT local path.
- Reconciliation record: `docs/bolt-source-reconciliation/BOLT_ARCHIVE_RECONCILIATION_2026-11-05.md`.
- The customer return-review XLSX feature and its 4 source/test files from the Bolt archive match canonical main exactly by Git blob SHA. Do not add them again.
- Later current-main work absent from the archive (including purchase-order and stock-count XLSX E2E and production backup/restore workflow) must be preserved. Never overwrite current main with the older ZIP.
- The archive `.env` contains values/secrets and MUST NOT be committed, pasted or exposed. Do not replace `bun.lock` with the archive npm lockfile, do not import generated `tsconfig.tsbuildinfo`, and do not blindly overwrite current `supabase/config.toml`.

## Supplied patch
- `auth-session-refresh-race.patch`, SHA-256 `28ba873d4f31ca547851003434d623154ff4564f3c234eb0a22f70c0097926fd`, is already integrated in `src/lib/auth.tsx` and `src/test/auth-session-cache-boundary.test.tsx`.
- Preserve its generation-guard/session-boundary behavior when adapting auth. Do not reapply the patch or delete its regression tests.

## Documentation already extended — preserve all sections
- Original master spec: `docs/canonical/AGHBARI-MASTER-PROJECT-SPECIFICATION.md`, now includes §24 for Bolt-native runtime portability without product rebuild.
- Existing addendum: `docs/bolt-source-reconciliation/UPDATED_SPEC_ADDENDUM.md`, now includes exact archive and patch provenance plus the no-Lovable runtime migration decision.
- Supplemental smart merchant-engine specification: `docs/canonical/AGHBARI_COMMERCE_UNIFIED_MERCHANT_INTELLIGENCE_AND_EXECUTION_MASTER_AR_2026-10-17.txt`, now includes §64. Its prior §§1–63 are retained, not replaced.
- Sole canonical acceptance matrix: `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`, includes `BOLT-RUNTIME-001`.
- Session resume instructions: `docs/bolt-source-reconciliation/CHATGPT_SESSION_RESUME_BRIEF_2026-11-05.md`.
- This file is the current execution checkpoint; execution history is in `EXECUTION_LOG.md`.

## Lovable references to replace (do not blindly delete)
- `vite.config.ts`: `@lovable.dev/vite-tanstack-config` wrapper; replace with Bolt-supported Vite/TanStack build/SSR/preview configuration while preserving the same routing and server behavior.
- `package.json`: Lovable-specific config package. Remove only after a replacement exists and Bolt can build/run it.
- `src/lib/lovable-error-reporting.ts` and its root import: replace telemetry callback with neutral/Bolt-compatible diagnostics; retain safe runtime error reporting without secrets or PII.
- `src/integrations/supabase/client.ts`, `client.server.ts`, `auth-middleware.ts`, `previewAuthStorage.ts`: inspect and replace Lovable-specific preview/session bridging with Bolt's actual session/auth mechanism.
- `src/lib/auth.tsx` and `src/test/auth-bootstrap.test.tsx`: remove obsolete messages that instruct users to connect Lovable Cloud; preserve the sign-in/session/profile logic and security behavior while adapting to Bolt auth.
- Search runtime/build code for `lovable`, `lovable.dev`, `Lovable Cloud`, and `__lovable`. Distinguish live runtime dependency from historical documentation. Do not delete historical provenance merely because it names Lovable; target zero operational dependency.

## Backend migration — what changes and what must not change
- Use Bolt's built-in database and native auth/storage/server functions available in the actual target workspace. The user expects Bolt to bind the project to its available DB resource and run tests there.
- Keep all UI and business workflows. Replace the backend/runtime adapters and connection mechanism only as necessary.
- Preserve all current SQL migration files as the historical/schema source. Map every table, relation, index, constraint, trigger, SQL function/RPC, RLS policy, storage bucket, Edge Function, auth flow and queue contract to the corresponding Bolt implementation.
- Do not do blind global string replacement for `supabase.from`, `rpc`, `auth`, `storage`, or `functions.invoke`; each operation has distinct transactional/security semantics.
- Do not replace server-side RPC/transactions with browser CRUD. Preserve atomicity, tenant isolation, role authorization, pricing privacy, audit, retry/idempotency and financial/inventory invariants.
- If Bolt cannot reproduce an exact PostgreSQL feature, implement a proven equivalent with server-side authorization and no-side-effect denial; if no safe equivalent exists, record the exact blocker instead of weakening security.
- Creating a new schema does NOT transfer old auth users, customers, orders, balances, stock, financial history or storage objects. Only claim continuity after a verified export/backup has been restored and reconciled.

## Smart engines — all remain in scope
- Preserve original spec §§1–24, approved AI section 23 and the supplemental smart-merchant specification §§1–64.
- Retain/extend existing engines: double-entry accounting, treasury/liquidity, receivables/credit, procurement/suppliers, WMS/inventory, cost/profitability/pricing, B2B commerce, CRM/retention, workflow/approvals, BI, AI Gateway/free-quota routing/privacy/fallback, decisions/actions/outcomes, daily task intelligence, growth radar, business health/working capital/dead stock, decision memory/learning loop, shift/day close, bottleneck/cycle time, policy/what-if simulator, data reliability/evidence passport, natural-language assistant, health/error center, RBAC capability matrix, integrations/reconciliation, PWA/offline and backup/recovery.
- Do not start by adding more smart features or duplicate engines during environment portability. First ensure the existing product and engines keep working in Bolt; then resume unclosed feature requirements from the canonical matrix.

## Immediate work batch for Bolt — substantial real delivery, no loop
1. Import latest canonical `main` into the new Bolt workspace. Fetch the live SHA; preserve all newer mainline work. The archive is an additional source reference only, not a replacement project.
2. Inspect the actual Bolt database/auth/storage/server-function controls once. Do not repeatedly revisit setup or write multi-page plans. Map the existing backend and start implementation.
3. Remove the Lovable build/SSR/preview/error-reporting coupling and configure the existing application to run under Bolt. Preserve the current route tree, SSR/loaders and all screens.
4. Connect the existing app to the available Bolt database/auth/storage/server functions. Reuse the complete schema/business logic and migrations; map all backend contracts rather than creating a minimal substitute.
5. Replace the obsolete Lovable setup message with actionable Bolt-native initialization/error states. No fake environment keys or silent fallback to demo/localStorage.
6. Keep the existing app and engines intact. Deliver one coherent large batch, use Bolt Preview and Bolt's own environment to validate it, and continue to the next batch without waiting for the user between safe steps.
7. Update the checkpoint/matrix/log with actual changed files and outcomes. Bolt owns runtime, integration and acceptance testing; ChatGPT should not spend time repeating those same tests outside Bolt.

## ChatGPT continuation rules
- At a new ChatGPT session, fetch live main and read this checkpoint; do not ask the user to repeat the archive name, target repo, no-Lovable decision or preservation rules.
- Do not re-run archive reconciliation, repeat the auth patch, or repeat already integrated feature work.
- Do not consume the user's time with long status messages, alternative paths already rejected, or circular tests. Make the next concrete doc/source operation immediately.
- The user expressly prioritizes serious multi-item progress per launch. A response must contain actual changes or a precise blocker, not a plan alone.
- Do not claim source code has been ported or app has run in Bolt until Bolt actually does it. Be honest about work performed by ChatGPT vs work pending in Bolt.
- On any session handoff, record: live main SHA, code SHA, changed paths, accepted test results (Bolt exact SHA only), unresolved blockers and one concrete NEXT_ACTION_ID.

## Current status of this override
- Scope and documentation have been prepared and stored in the canonical repository.
- No application source code was changed in the documentation-preparation batch.
- No Bolt runtime build, Bolt Preview, Bolt DB operation or environment test was run by ChatGPT.
- `BOLT-RUNTIME-001` is SPECIFIED / NOT VERIFIED. The implementation and Bolt-side testing are the next real work.

# LIVE EXECUTION CHECKPOINT — 2026-11-03 — DLV-011 PURCHASE RECEIPT + TRIAL BALANCE EXACT-SHA ACCEPTANCE

This is the newest execution pointer. It supersedes earlier role/template checkpoints only for the next-task pointer; all historic evidence remains bounded to its recorded code SHA and environment. The production database NO-GO checkpoint below remains active.

- REPOSITORY: `Report-Engainall/Nasr1`; sole source of truth: `main`.
- TESTED_RUNTIME_CODE_SHA: `821135ab4c59c890435b8988347b72bf76d69272`.
- MAIN_AT_TEST: `821135ab4c59c890435b8988347b72bf76d69272`; documentation update is a separate direct-to-main commit and changes only the three central execution documents.
- BRANCHES: `main` only. OPEN_PULL_REQUESTS: 0. No feature branch or pull request was created.
- LAST_COMPLETED_TASK_IDS: `DLV-011-PURCHASE-RECEIPT-PRINT-001`; `DLV-011-TRIAL-BALANCE-XLSX-001`.
- DLV-011 status: **PARTIAL**. Six accepted leaves now recorded; the four previously accepted financial statements, cash expense, return-review queue and stock-count XLSX leaves are preserved unchanged.
- RELEASE: **NO-GO**. The hosted customer/order/tenant P2 job was SKIPPED, not PASS. Production database backup/restore, authoritative Aghbari commercial tenant identity and live migration/Edge Function/RPC reconciliation remain unverified. No production data, schema, storage, function or credentials were changed.

## Accepted on the exact runtime SHA

- Core run [41698495869 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41698495869): **271/271 test files; 1,784/1,784 unit tests passed**, PostgreSQL 17 repository migration/database acceptance, isolated backup/restore, Lint, Build, preview/dev smoke and focused browser price-visibility acceptance.
- P2 run [41698496169 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41698496169): local Supabase/PostgreSQL 17 + Chromium. The test workflow authenticated its fixture users, used an isolated E2E tenant, applied repository migrations locally, then stopped Supabase and removed the local app successfully.
- P2 completed browser/database scopes: order persistence and cross-tenant denial; stock-count XLSX; purchase-order XLSX plus one posted receipt and saved receipt print; replay after lost checkout response; return request/review/warehouse receipt and credit memo; audited Onyx 27-column order XLSX; finance documents and operational-task print; full trial-balance XLSX manager/accountant/customer authorization; customer-manager financial privacy/audit; device-session authorization and immediate revocation.
- Purchase receipt browser proof: `e2e/purchase-orders-xlsx.spec.ts` **1 passed** (3.5s; P2 job step 1 passed in 4.1s). The test created one physical test receipt; proved the persisted receipt was selected, `window.print()` invoked, Arabic `lang`/RTL and A4 portrait, PO/supplier/warehouse/item/quantity parity, incomplete source costs and internal metadata withheld, two repeated print documents identical, and one saved receipt remaining after reprint/refresh. This is isolated browser acceptance, not a production stock-movement audit.
- Trial-balance export browser proof: `e2e/finance-task-print.spec.ts` **3 passed (24.7s)**. The authorized manager and accountant paths each downloaded and parsed the actual workbook; summary, full details and methodology/limits worksheets, all accounts matching the live UI, and formula/internal-ID/tenant/cost exclusion were asserted. An ordinary customer was denied the finance page/export.
- P2 authenticated local artifact: [13262877122](https://github.com/Report-Engainall/Nasr1/actions/runs/41698496169/artifacts/13262877122), SHA-256 `502116ed4a6d02b86653991e4a744d7269f5c70a335083738b762f8b558a3715`. Public no-write smoke artifact: [13263056374](https://github.com/Report-Engainall/Nasr1/actions/runs/41698496169/artifacts/13263056374).
- Free Static Analysis [41698495873 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41698495873); P1 TypeScript [41698496139 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41698496139); Secret Scan [41698495795 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41698495795); main-only cleanup [41698495840 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41698495840); Vercel status SUCCESS on the same SHA.
- Hosted customer/order/tenant run item: **SKIPPED** because hosted-auth fixtures are not configured; local test users are not a substitute for hosted tenant proof.

## Files and test-only changes for the accepted leaves

- `e2e/purchase-orders-xlsx.spec.ts`: persisted purchase receipt browser print/reprint proof; Arabic quantity rendered using actual `ar-YE` formatting; browser print invocation and identical repeated output.
- `src/components/PurchaseReceiptPrintActions.test.tsx`: unit regression for the Arabic localized fractional quantity.
- `src/lib/trial-balance-xlsx.ts` and `src/components/GeneralLedgerWorkspace.tsx`: existing workbook builder and UI reused; no parallel export engine added.
- `e2e/finance-task-print.spec.ts`: actual manager/accountant workbook download and stored OOXML member assertions, plus customer denial.
- No production migration, SQL DDL/DML, Supabase deployment, Storage change, Vercel configuration change or credential mutation was made by this batch.

## Next action — continue immediately

- NEXT_ACTION_ID: `DLV-011-CUSTOMER-MULTI-INVOICE-RECEIPT-PRINT-001`.
- Inspect the existing `CustomerPaymentReceiptPrintActions`, `record_customer_payment_allocation`, `get_customer_payment_receipt_print_options` and `get_staff_customer_payment_receipt_print_data` contracts. Do not recreate the receipt table/RPC or print component; they already exist and have unit/SQL acceptance coverage.
- First inspect the isolated P2 seed for two open invoices with identical customer and currency. If absent, extend only the local P2 seed fixtures to create two realistic test invoices under the E2E tenant, keeping fixture data out of production and using valid source order/invoice relationships.
- In authenticated local Supabase/Chromium, use the real finance UI to allocate one payment across both invoices; assert one receipt with two exact allocation rows, correct total/currency and refreshed invoice balances; print the saved receipt twice from the receipt register; verify the saved receipt and child-payment counts do not increase; inspect Arabic RTL/A4 and the exact allocation/invoice lines; exclude notes, references, IDs, idempotency keys and tenant/actor metadata; assert an ordinary customer cannot enumerate or print the staff receipt snapshot.
- Add a stable leaf to the existing canonical matrix only after the test is exact-SHA PASS. Preserve the production backup/restore and tenant identity gate; no production write or deployment before those gates.
- DLV-011 remains PARTIAL and the global release remains NO-GO.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-03 — PRODUCTION DATABASE SCHEMA DRIFT / BACKUP GATE

This checkpoint supersedes the previous live execution pointer for the production-database workstream. Earlier acceptance checkpoints remain valid only for their recorded code SHAs and isolated test environments; they are not production database acceptance.

- REPOSITORY: `Report-Engainall/Nasr1`; source of truth: `main`.
- CODE_SHA_AT_CAPTURE: `8badc2765650c8f85fb094d8d81fc44ca8178453`.
- DOCUMENTATION_UPDATE_ONLY: YES. The change that records this checkpoint does not alter application code, migrations, database objects, production data, Storage, Vercel or credentials.
- SUPABASE_PROJECT: `mrcyqezbhpncuvaehwgf` (`aghbari-commerce`).
- PROJECT_STATUS: `ACTIVE_HEALTHY`; PostgreSQL `17.6.1.166`; region `ap-southeast-1`.
- PRODUCTION_MIGRATIONS: 133 recorded; latest version `20260925040254` (`harden_client_ui_settings_admin_boundary`).
- REPOSITORY_MIGRATIONS: 182 SQL files under `supabase/migrations` on the captured `main` head; newest file reported in the production audit: `20261102193000_purchase_receipt_print_history.sql`.
- PRODUCTION_TENANT_IDENTITY_QUERY: two active organizations returned: `E2E Tenant A` (`a0000000-0000-4000-8000-000000000001`) and `E2E Tenant B` (`b0000000-0000-4000-8000-000000000002`). Two active warehouses returned: `E2E Warehouse A` (`a0000000-0000-4000-8000-000000000111`) and `E2E Warehouse B` (`b0000000-0000-4000-8000-000000000222`). No verified commercial Aghbari organization identity was established by this query.
- SOURCE_MIGRATION_CONFLICT: `20261015110000_public_storefront_tenant_scope.sql` seeds organization `a0000000-0000-0000-0000-000000000001` and prefers warehouse `d0000000-0000-0000-0000-000000000001`; these do not match the active E2E IDs returned by the production query. It also references tenant/auth/admin/catalog structures that must be reconciled against the restored production schema. Do not apply this file unchanged to production.
- STOREFRONT: production report records missing publication config and catalog/context/search/pricing RPC dependencies; the public catalog remains NO-GO until the complete contract is restored and tested.
- BACKUP_GATE: no production dump or isolated restore was performed in this execution. The only registered Desktop Commander device, `PC01`, was OFFLINE at the time of verification (last seen 148 hours earlier). Therefore no claim is made that production backup, restore, or migration reconciliation has passed.
- PRODUCTION_MUTATIONS: NONE. No SQL DDL/DML, migration application, data edits, Storage policy/bucket changes, Edge Function deployment, Vercel configuration change or tenant binding was performed in this checkpoint.
- RELEASE_DECISION: **NO-GO**.

## Required next actions — strict order

1. Restore a controlled, authorized execution device or isolated environment with PostgreSQL 17, Supabase CLI, `pg_dump` and `psql`; enter connection credentials only in that environment, never in chat or GitHub files.
2. Produce and securely retain role, schema and data dumps; separately inventory Auth, Storage metadata/policies/objects, extensions, triggers, Edge Function deployments/configuration and secret names (never secret values).
3. Restore the full backup into an isolated PostgreSQL 17/Supabase environment and reconcile object counts and critical constraints against production before any schema work.
4. Identify the real Aghbari commercial organization and intended warehouse from an authoritative business/admin source. E2E tenants are not acceptable as an automatic default.
5. Classify the migration lineage and schema preconditions against the restored database. Treat the original baseline and the current 182-file chain as non-replayable until proven otherwise; do not blindly run `supabase db push` against production.
6. Prepare forward-only compatibility migrations for tenant identity, profiles/roles, products/media, inventory, customer tier pricing and catalog RPC dependencies. Test anon/authenticated grants, tenant isolation, role boundaries and zero leakage of cost/margin/other-tier pricing on the isolated restore.
7. Only after backup restoration, migration rehearsal, rollback rehearsal and acceptance pass, prepare a production change window and an explicit, ordered apply plan.
8. Continue external Supabase organization-transfer checks only after backup/restore and source/target ownership, membership, quota and integration prerequisites are established.

## Read-only production runtime / integration audit — 2026-11-03

This supplement records a fresh connected production audit. It does not supersede the backup/restore gate above and does not authorize production mutations.

- REPOSITORY: `Report-Engainall/Nasr1`; current main at audit start: `98e6cd3e1cf5fd59b86957a41b816369aa10a67b`; runtime source tree is unchanged from `8badc2765650c8f85fb094d8d81fc44ca8178453` because the only intervening commit modified this state document.
- EXACT-SHA CI: Core `41573098194` SUCCESS on `98e6cd3`; its test-and-build job passed unit tests, focused P2 TypeScript, all repository migrations on isolated PostgreSQL 17, exact-head RPC inventory, accounting/import/stock/export acceptance, isolated PostgreSQL 17 backup/restore, lint, build and preview/dev smoke. Free static analysis, targeted P1 TypeScript, secret scan and branch cleanup also report SUCCESS on `98e6cd3`.
- P2 local-browser proof: run `41568300061` SUCCESS on runtime SHA `8badc276`; local PostgreSQL 17/Supabase and Chromium passed customer order/tenant denial, stock-count and purchase-order XLSX, checkout replay, returns/credit memo, Onyx export, finance/task print, customer-manager authorization/privacy/audit and device-session revocation. Hosted authenticated customer/order/tenant job was SKIPPED, not PASS.
- PRODUCTION EDGE FUNCTIONS: Supabase currently lists only `outbox-worker` version 1 and `customer-invitations` version 3. Repository `main` contains `ai-gateway`, `async-export-download`, `async-export-worker`, `outbox-worker`, and `product-image-upload`. Four current-source functions are absent from the production deployment inventory; the live `customer-invitations` function has no corresponding current source directory.
- OUTBOX CONTRACT DRIFT: deployed `outbox-worker` version 1 uses `OUTBOX_WORKER_TOKEN`, `claim_outbox_events(p_limit)`, `ack_outbox_event`, and legacy `fail_outbox_event(p_error)`. Current `main` expects `OUTBOX_WORKER_SECRET`, the `x-outbox-worker-secret` header, `claim_outbox_events(p_worker,p_limit,p_lease_seconds)`, `process_outbox_event`, and `fail_outbox_event(p_worker,p_error_class,p_error_message)`. Do not replace the live worker until the production database and secret contract have been reconciled.
- PRODUCT IMAGE CONTRACT DRIFT: production has only private bucket `product-media` with a 5 MiB limit; current `main` migrations create public `product-images` with an 8 MiB limit and move all writes/deletes behind the authenticated `product-image-upload` Edge Function. That function is absent in production. Source migrations `20261018100000`, `20261018110000`, and `20261018120000` own this boundary. Do not change the client to target the older bucket or deploy this function before migration rehearsal.
- MISSING PRODUCTION RPC CONTRACTS: read-only `pg_proc` query found zero overloads for 14 required names: `get_ai_gateway_runtime_config`, `record_ai_gateway_no_provider_attempt`, `reserve_ai_gateway_usage`, `complete_ai_gateway_usage_v2`, `claim_outbox_events`, `process_outbox_event`, `fail_outbox_event`, `ack_outbox_event`, `get_async_export_download`, `claim_async_export_jobs`, `complete_async_export_job`, `get_public_storefront_context`, `get_storefront_catalog_page`, and `get_storefront_product_prices`. The `export_jobs` table exists, but this does not satisfy its missing RPC/download/worker contract. The production storefront publication/configuration and customer price/catalog contract remain incomplete.
- SECURITY ADVISORS: the connected project reports 62 authenticated-executable public `SECURITY DEFINER` functions and zero anon-executable SECURITY DEFINER functions. All 62 have a fixed `search_path`; 60 contain visible auth/role/tenant guard markers, while the other two are thin overload wrappers delegating to guarded overloads (`create_order` and `upsert_product`). This structural inspection is not a complete semantic authorization proof; do not bulk-revoke execution. Supabase also reports leaked-password protection disabled; official Supabase docs state that feature is Pro-plan-only, while this organization is Free. The performance advisor's 149 unused-index notices are informational; do not drop indexes based solely on usage counters.
- TENANT IDENTITY: the only organizations observed in the earlier production identity query remain E2E tenants; a real Aghbari commercial tenant/warehouse was not verified.
- MUTATIONS: none. No production SQL, migration, bucket/policy, function, tenant binding, secret, Storage object or Vercel setting was changed. No production dump or isolated production restore was performed. The successful CI backup/restore step is isolated test evidence only.
- RELEASE: **NO-GO**. No Edge Function deployment is safe until backup/restore, migration-lineage reconciliation, required RPC/table contracts, secrets and real tenant identity are verified together.
- NEXT_ACTION_ID remains `PROD-DB-BACKUP-RESTORE-RECONCILIATION-001`. Use only an already-authorized, no-cost controlled PostgreSQL 17 execution path if available; do not create a paid Supabase branch, do not expose credentials in chat/GitHub, and do not apply `db push` blindly.

## Evidence boundary

The project metadata, migration count/tail and organization/warehouse identities above were read from the connected Supabase project during this checkpoint. The migration-file count and source SQL were read from GitHub `main`. The detailed table-column and missing-RPC findings remain tied to the separately supplied read-only production audit; this checkpoint does not upgrade them into a migration or release PASS.

- NEXT_ACTION_ID: `PROD-DB-BACKUP-RESTORE-RECONCILIATION-001`.
- NEXT_ACTION: obtain a connected controlled PostgreSQL 17 execution environment and create/restore the production backup; do not choose a tenant or apply migrations before those preconditions are met.
- UPDATED_AT: 2026-11-03.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-03 — WAREHOUSE STOCK-COUNT XLSX BROWSER ACCEPTANCE

This checkpoint supersedes the earlier November 3 customer-return XLSX checkpoint for the live execution pointer. Earlier checkpoints remain historical evidence only.

- REPOSITORY: `Report-Engainall/Nasr1`; only source of truth: `main`.
- TESTED_CODE_SHA: `a6cd76ff50e3cb37c4c1c6eea6b2f34c85486d46`.
- DOCUMENTATION_MATRIX_COMMIT: 28e568c124bb7e343dee5ca3f824a8a5b4b56970 (acceptance matrix + live checkpoint commit; runtime code SHA remains a6cd76ff50e3cb37c4c1c6eea6b2f34c85486d46).
- DELIVERY_METHOD: direct-to-`main` fast-forward with expected-SHA lease. The latest runtime change fixes a Playwright native-confirmation deadlock; it does not change product runtime source.
- BRANCHES: `main` only. OPEN_PULL_REQUESTS: 0. GitHub branch metadata reports `protected=false`; do not assume branch protection is enabled.
- LAST_COMPLETED_TASK_ID: `DLV-011-STOCK-COUNT-XLSX-001`.

## Completed deliverable — Warehouse physical stock-count XLSX browser acceptance

- The product builder and UI already existed: `src/lib/stock-count-xlsx.ts`, `src/lib/stock-count-xlsx.test.ts`, and `src/components/InventoryStockCountPage.tsx`. This batch adds the missing end-to-end browser acceptance in `e2e/stock-count-xlsx.spec.ts` and wires it into `.github/workflows/p2-playwright-critical-paths.yml`.
- In an isolated local Supabase/PostgreSQL 17 environment, an authenticated manager starts a stock-count session from actual warehouse inventory snapshot rows, saves counted quantity `99`, downloads the XLSX from the real UI and parses the downloaded ZIP/OOXML members.
- The acceptance checks both Arabic worksheets (`ملخص الجرد`, `تفاصيل الجرد`), the session note, saved item code/name, exact persisted quantity, source/scope disclosure, and exclusion of UUIDs/internal identifiers, cost/profit fields and formula cells.
- The test then cancels its isolated session through the application's confirmation dialog without applying stock movements and confirms an ordinary customer is denied the stock-count workspace/export.
- The first browser attempt exposed a test-only deadlock: the test awaited `click()` before accepting the native `confirm`, so the browser click waited for a dialog that the test would only accept afterward. The corrected test accepts the dialog concurrently with the click; no product runtime code was changed for this correction.

## Exact-SHA acceptance

All evidence below is bound to runtime code SHA `a6cd76ff50e3cb37c4c1c6eea6b2f34c85486d46`.

- Core [41558451448 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41558451448):
  - Vitest: **271/271 test files passed; 1,784/1,784 tests passed**.
  - PostgreSQL 17 migrations/core acceptance and exact-head RPC/function inventory passed.
  - Cash expense/accounting/journal concurrency and reversal, purchase receipt accounting, invitation/address concurrency, tenant analytics, stock-count/database security, async export, import idempotency, storefront saved-products, and isolated PostgreSQL 17 backup/restore passed.
  - Focused Outbox TypeScript check, Lint, Build, production preview smoke (4173), dev-server smoke (5173) and Chromium price-visibility acceptance passed.
- P2 [41558451369 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41558451369):
  - Local Supabase/PostgreSQL 17 + authenticated Chromium passed order persistence/cross-tenant denial, stock-count XLSX download/parse, checkout replay after lost response, customer return/manager review/receipt/credit memo, audited Onyx order XLSX, finance/task print, customer-manager financial privacy/audit, and central device-session revocation.
  - The new `stock-count-xlsx.spec.ts` passed: **1 test in 3.6 seconds**. It verifies the actual manager browser download, both parsed worksheets, saved count, no sensitive identifier/cost/formula leakage, test-session cancellation without inventory movement and customer access denial.
  - P2 local evidence artifact: [13195379874](https://api.github.com/repos/Report-Engainall/Nasr1/actions/artifacts/13195379874/zip). The P2 job report logs are available in the run.
  - Public Storefront browser smoke passed. The distinct hosted customer/order/tenant job was **SKIPPED**, not PASS.
- Free Static Analysis [41558451410 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41558451410): TypeScript AST structural proxy, Semgrep, CodeQL JavaScript/TypeScript and CodeQL Python passed.
- P1 Targeted TypeScript [41558451345 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41558451345).
- Secret Scan [41558451413 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41558451413).
- One-main-branch cleanup [41558451337 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41558451337).

## Boundaries and remaining work

- This closes only the stock-count XLSX acceptance leaf. `DLV-011` remains **PARTIAL** because more role/template pairs and full print/export acceptance remain open. This workbook is a saved stock-count session snapshot, not a full historical movement export.
- The hosted authenticated customer/order/tenant E2E remains **SKIPPED** by the external-auth credential gate. Local Supabase/Chromium is not hosted or production evidence.
- Other external/production proof remains unverified: live Onyx Pro target-version import/round-trip, official WhatsApp Business delivery receipts, live AI provider operation, production deployment/migration/rollback/backup/restore, and owner sign-off.
- DLV-001..DLV-018 remain unclosed as a release group. The matrix is NO-GO; do not infer an overall completion percentage.
- RELEASE DECISION: **NO-GO** for full production release until all applicable requirement, hosted/external integration, production operation and owner-approval gates have evidence.

## Acceptance matrix and next action

- Updated matrix: `docs/bolt-source-reconciliation/REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`.
- Matrix cardinality: **149 unique populated acceptance IDs**, **18 DLV roll-up groups**, **0 duplicate IDs**. Added `DLV-011-STOCK-COUNT-XLSX-001`. DLV-011 remains PARTIAL; `DLV-ROLLUP-001` remains NO-GO.
- NEXT_ACTION: select the next genuinely uncovered DLV-011 role/template pair from the live matrix. Inspect its real UI-to-server source and existing print/export engine; implement only an actual gap. Preserve accepted leaves, and require exact-SHA role authorization, tenant scope, source reconciliation, Arabic RTL/A4, pagination and no-leakage evidence before closing another acceptance ID.
- UPDATED_AT: 2026-11-03.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-02 — FINANCE RECEIPT REGISTER AND FULL LEDGER STATEMENTS XLSX

This checkpoint supersedes the older November 1 checkpoint below. Older checkpoints are retained as historical evidence only and must not be treated as the current execution pointer.

- REPOSITORY: `Report-Engainall/Nasr1`; source of truth: `main`; no alternate repository or feature branch used.
- TESTED_CODE_SHA: `6c73065cc8a2d9c6ff29ff491b7ed91444016b80`.
- DELIVERY_METHOD: changes were committed directly to `main` with expected-SHA fast-forward ref updates; no PR was created for this batch.
- OPEN_PULL_REQUESTS_AT_CHECKPOINT: 0 (search restricted to this repository and `is:open`).
- COMPLETED_DELIVERABLE_1 — multi-invoice customer receipt recovery and print:
  - `supabase/migrations/20261102183100_customer_payment_receipt_print.sql` adds a tenant-unique sequential receipt number, a paginated finance-authorized register, and an allowlisted receipt print snapshot.
  - The snapshot is derived again from the active organization and server records at print time; it reconciles 2–50 allocations, invoice uniqueness, same customer, same currency, positive amounts, exact allocation count and exact total before returning printable data.
  - `src/components/CustomerPaymentReceiptPrintActions.tsx` exposes the saved register, page navigation, most-recent receipt selection and browser print/PDF. Printing does not create a new payment or change balances.
  - `src/components/CustomerWorkflows.tsx` retains the server-acknowledged receipt ID and mounts the register. `src/lib/finance-document-print.ts` provides the allowlist parser and receipt rendering; unit and PostgreSQL acceptance cover reconciliation and role denials.
- COMPLETED_DELIVERABLE_2 — full-period General Ledger financial statements XLSX:
  - `src/lib/financial-statements-xlsx.ts` builds a four-sheet workbook: summary, income statement, balance sheet and methodology/limits.
  - `src/components/GeneralLedgerWorkspace.tsx` exposes “تصدير Excel الكامل” next to the existing print and refresh actions.
  - Export uses the already projected server-authorized statement DTO, not the visible 50-row journal page. Amounts are reconciled with exact BigInt cents; exact cents are included for audit, unsafe Excel precision is rejected, formulas are emitted only as escaped inline text, and real imbalance remains visible rather than being silently zeroed.
  - The workbook explicitly describes the source boundary: posted-ledger facts only, unlinked commercial rows excluded, no invented opening balances or artificial closing entries.
- EXACT-SHA ACCEPTANCE — all evidence below was produced for `6c73065cc8a2d9c6ff29ff491b7ed91444016b80`:
  - Core [41506444711 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41506444711): 263 test files and 1,745 tests passed (including all four new XLSX tests); all migrations and PostgreSQL 17 acceptance passed; cash-expense posting/concurrency, journal reversal idempotency, purchase receipt accounting, invitations, addresses, tenant-scoped analytics, quotes, stock-count audit, export/import lifecycle, inventory-import snapshot, favorites, isolated backup/restore, Lint, Build, preview smoke, dev-server smoke and Chromium price visibility passed.
  - P2 [41506444756 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41506444756): local Supabase/PostgreSQL 17 and authenticated Chromium passed order persistence, cross-tenant denial, lost-response Checkout replay, return/credit memo, audited Onyx XLSX, finance/task printing, customer-manager financial privacy/audit and immediate device-session revocation.
  - P1 Targeted TypeScript [41506444633 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41506444633).
  - Secret Scan [41506444685 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41506444685).
  - Free Static Analysis [41506444642 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41506444642).
  - One-main-branch cleanup [41506444781 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41506444781).
- SKIPPED_NOT_PASS: P2's externally hosted customer/order/tenant job was SKIPPED by the external-auth credential gate. The local Supabase/Chromium job passed; this does not prove hosted authentication against the production service.
- DLV-008 REMAINS PARTIAL: same-currency multi-invoice allocations and printable saved receipt are implemented and exact-SHA tested. Cross-currency settlement still fails closed without side effects. Do not invent an FX rate, rate source, rounding policy, or cash-disbursement rule; those require an authoritative source and approved business policy.
- DLV-011 REMAINS PARTIAL: the financial-statements workbook leaf is delivered, not the complete DLV-011 family of print/export templates and role-specific acceptance.
- RELEASE BOUNDARY: hosted tenant E2E, live Onyx target import, official WhatsApp delivery receipts, live external AI-provider operation, production deploy/rollback/restore and owner sign-off remain unproven.
- NEXT_ACTION: continue from the updated acceptance matrix, choose the next uncovered production function, inspect its actual UI-to-RPC-to-database behavior, implement it directly on `main`, and require exact-SHA Core/P2 before counting it delivered. Do not repeat receipt allocation or financial-statements XLSX.
- UPDATED_AT: 2026-11-02.

---

# LIVE EXECUTION CHECKPOINT — 2026-11-01 — CODEINSPECTOR QUALITY HARDENING

- REPOSITORY: `Report-Engainall/Nasr1`; integration branch: `main`; no feature branch or PR created.
- BASE_MAIN_SHA: `12496925453ea8656177de36e064d0998346f126` (parent of this checkpoint update). Verify the live main ref at every resume; this update advances it.
- CODE_FIX_COMMIT: `db88ff6718094f4814d8e4282e08825d066fdb77`.
- SOURCE_REPORT: CodeInspector scan dated 2026-10-31 22:02 UTC; 703 files, 127,555 LOC, 239 reported findings.
- TRIAGE: 18 critical detector records (TS0004/TS0009) across test fixtures are duplicate heuristic detections of fabricated test-only tokens/credentials: `example.test` identities, `fixture-only` JWTs, placeholder invitation tokens, and a fake API key. These are not live credentials; do not replace them with real CI secrets.
- IMPLEMENTED in `db88ff6`: database-test teardown/savepoint failures are written to stderr instead of swallowed in AI/Onyx/catalog acceptance scripts; service-worker install/navigation async failure paths now have explicit handling; archive reconciliation scripts use Python logging for caught failures and unreadable inputs.
- EXACT-SHA WORKFLOW EVIDENCE on `db88ff6`:
  - Source-release snapshot audit [41247667193 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41247667193).
  - Import-finalizer PostgreSQL 17 [41247667243 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41247667243).
  - One-main-branch cleanup [41247667216 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41247667216).
  - Core [41247667204] and P2 Playwright [41247667220] were IN_PROGRESS at last observation; hosted customer/order/tenant job is SKIPPED, not PASS.
  - Bolt recovery archive validation [41247667305 FAILURE] completed both ZIP downloads, hashes, CRC/decompression and safe extraction (717 member rows; 340 identical, 18 changed, 1 before-only); it failed only in evidence persistence because the helper required a legacy heading absent from the current state file. No archive content was executed and no SQL was applied.
- REMAINING REPORT FINDINGS: TS0003 nesting-depth findings (170 records), TS0002 oversized functions (3), PY0002 long Python main functions (3), PY0003 nested Python flow (2), plus accepted CLI/test logging patterns. TS0010 on `InventoryTransferHistoryPage.tsx` does not correspond to an `any` type in the inspected current file and needs analyzer revalidation. The 239 count includes duplicated detector records; no claim of full CodeInspector clearance.
- RELEASE BOUNDARY: hosted tenant E2E is skipped; live Onyx round-trip, official WhatsApp delivery receipts, live AI-provider operation, production deployment/rollback/restore and owner sign-off remain unproven. Production release remains NO-GO.
- NEXT_TASK_ID: `CODEINSPECTOR-REMAINING-FINDINGS-001`.
- NEXT_ACTION: repair and retest archive evidence persistence under the current checkpoint schema; poll exact-SHA Core/P2; then refactor the highest-impact production nesting/long-function findings in bounded groups and rerun CodeInspector. Preserve fixture-only tests and CLI status output; do not rewrite them just to suppress heuristic rules.
- UPDATED_AT: 2026-11-01.

---

---

# LIVE EXECUTION CHECKPOINT — 2026-10-31 — CUSTOMER 360 PRINT MERGED; PRODUCT ACTIVITY PRINT ACTIVE

- CURRENT_MAIN_SHA: `8ec0f0d0f656aaef4b382170c78e46dd7e4ec0c6` (current main ref immediately before this checkpoint-only update; latest product-code merge SHA is `605e212ddc9c58e0e2601ecf48fe325c7f15987a`).
- LAST_COMPLETED_TASK_ID: `DLV-011-CUSTOMER360-PRINT`
- LAST_COMPLETED_TASK: PR #332 merged by squash at `605e212ddc9c58e0e2601ecf48fe325c7f15987a`. Replaced direct Customer 360 modal printing with a dedicated staff A4/RTL print sheet and explicit allowlist DTO. The output preserves full server order aggregates and complete per-currency ledger totals while stating latest-20 limits for detail rows; payment amount/currency is withheld when its invoice is outside the returned recent-invoice window. The projection removes customer/contact PII, tenant metadata, internal customer/order/invoice/payment IDs, cost and margin. Existing Customer 360 eight-sheet XLSX remains unchanged.
- ACTIVE_TASK_ID: `DLV-011-PRODUCT-ACTIVITY-PRINT`
- ACTIVE_TASK_STATUS: `IMPLEMENTED ON BRANCH — PRE-PR REVIEW; BRANCH HEAD 54e6e669af87a1c086689fcd599813d4d8006ffb; NO PR YET`
- BASE_SHA: `605e212ddc9c58e0e2601ecf48fe325c7f15987a`
- HEAD_SHA: `54e6e669af87a1c086689fcd599813d4d8006ffb`
- FILES_CHANGED (last completed unit PR #332):
  - `src/components/AdminCustomer360.tsx`
  - `src/components/Customer360PrintSheet.tsx`
  - `src/lib/customer-360-print.ts`
  - `src/styles.css`
  - `src/test/admin-customer-360-display.test.tsx`
- ACTIVE_FILES_CHANGED (product activity print branch):
  - `src/components/ExecutiveStoreAnalytics.tsx`
  - `src/components/ProductActivityPrintSheet.tsx`
  - `src/lib/product-activity-print.ts`
  - `src/styles.css`
  - `src/test/product-activity-report-ui.test.tsx`
- IMPLEMENTATION_RESULT: DLV-011 remains PARTIAL. PR #331 and #332 are merged. Product activity print work is implemented on branch `feat/dlv-011-product-activity-print`: full-report allowlist projection, A4 landscape Arabic RTL template, body print-mode isolation, disabled print for loading/truncated/inconsistent data, all source rows regardless of UI filter/sort/page, and unknown stock preserved as unknown. The existing product-activity Excel implementation is untouched. This branch has 10 commits ahead of the merge base due file-per-commit updates; it has not yet passed CI and has no PR.
- TESTS_RUN_WITH_RESULTS:
  - PR #331: exact head `f845750e4a6a50d4e7c43a5f2d45a62883f0d52f`: Core [41238642737 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41238642737), P2 [41238642699 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41238642699). Merge SHA `64cb1abebaee6dd547cbb4b5b7818b76e20f3813`: post-merge Core [41239115663 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239115663), P2 [41239115645 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239115645), cleanup [41239115683 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239115683).
  - PR #332 exact head `254b2c2b430f91cabb418b9166f0241e8323f43c`: Core [41240011959 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41240011959), P2 [41240011938 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41240011938). Merge SHA `605e212ddc9c58e0e2601ecf48fe325c7f15987a`: post-merge Core [41240395534 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41240395534), P2 [41240395532 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41240395532), cleanup [41240395555 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41240395555). The P2 local Supabase/Chromium job completed successfully.
  - Product activity branch head `54e6e669af87a1c086689fcd599813d4d8006ffb`: no CI has been launched yet; run focused Core + P2 only after final review and PR creation.
- FAILED_OR_SKIPPED:
  - PR #331 and #332 hosted customer/order/tenant P2 job was `SKIPPED` due unavailable hosted test credentials. Local Supabase/Chromium acceptance passed. Hosted auth/tenant acceptance is not proven.
  - Actual Onyx Pro target-version import, official WhatsApp delivery receipt, live free-AI provider response, production deploy/rollback/restore, and owner sign-off remain external/unverified.
- MERGE_STATUS: `PR #331 MERGED at 64cb1ab; PR #332 MERGED at 605e212; post-merge Core/P2/cleanup on 605e212 SUCCESS; Product Activity branch pending PR`.
- BLOCKERS: DLV-011 remains PARTIAL. Hosted customer/order/tenant proof and external integration/production evidence remain unproven. Product Activity print branch must pass Core and P2 on its exact PR head before merge.
- NEXT_TASK_ID: `DLV-011-PRODUCT-ACTIVITY-PRINT`
- NEXT_ACTION: Review `src/lib/product-activity-print.ts` against the authoritative summary reconciliation in `src/lib/product-activity-report.ts`; confirm all four activity classes sum to `total_products`, unknown-stock count equals the complete returned rows, 30/90-day bounds match the server contract, and `truncated` or any incomplete result disables print. Inspect `src/components/ExecutiveStoreAnalytics.tsx` to confirm `printProjection`, `printFullReport`, and the portal exist only inside `ProductActivityReport`; verify the portal is a direct child of body, body print mode hides the app root to avoid blank pages, and `afterprint` restores any prior mode. Run/validate the exact Product Activity UI tests for every row despite UI filtering/pagination, IDs excluded, null stock preserved, truncated report disabled, no report disabled, and print-mode restoration. Compare branch `54e6e669af87a1c086689fcd599813d4d8006ffb` with base `605e212ddc9c58e0e2601ecf48fe325c7f15987a`; open a PR only after the five-file diff is coherent. Require Core and P2 SUCCESS on the exact PR head; repair only evidenced failures and rerun on the new exact head. Squash-merge with expected-head SHA only after both pass; verify post-merge Core/P2/cleanup on merge SHA; update this checkpoint and DLV-011 matrix row, then continue the next uncovered role/template.
- UPDATED_AT: `2026-10-31T20:53:47.484Z`


---

# LIVE EXECUTION CHECKPOINT — 2026-10-31 — EXECUTIVE ANALYTICS PRINT MERGED; CUSTOMER 360 PRINT ACTIVE

- CURRENT_MAIN_SHA: `e117488ae220fad1952558eba53e38ae688790e3` (latest main commit before this checkpoint-only update; verified product-code merge SHA remains `64cb1abebaee6dd547cbb4b5b7818b76e20f3813`).
- LAST_COMPLETED_TASK_ID: `DLV-011-ADMIN-EXECUTIVE-REPORT-PRINT`
- LAST_COMPLETED_TASK: PR #331 merged by squash at `64cb1abebaee6dd547cbb4b5b7818b76e20f3813`. Added an Arabic RTL A4 browser-print/PDF report for the existing tenant-scoped `fetchStoreExecutiveAnalytics` result. The explicit DTO includes all returned KPIs, every returned sales-trend day, top product display values, top customer display name/order count/sales, and only the deterministic 7-day forecast when available; otherwise it prints the exact unavailable reason. It excludes raw IDs, tenant metadata, cost and margin. Page-size rules are scoped to this report, preserving existing landscape print templates. The five-sheet executive XLSX and product-activity XLSX remain unchanged. DLV-011 remains PARTIAL overall.
- ACTIVE_TASK_ID: `DLV-011-CUSTOMER360-PRINT`
- ACTIVE_TASK_STATUS: `PR #332 OPEN — Core IN_PROGRESS; P2 IN_PROGRESS — both on exact head 85d903a2af8092885057c80d98c4b7b2b82f5824`
- BASE_SHA: `64cb1abebaee6dd547cbb4b5b7818b76e20f3813`
- HEAD_SHA: `85d903a2af8092885057c80d98c4b7b2b82f5824`
- FILES_CHANGED (last completed unit PR #331):
  - `src/components/ExecutiveStoreAnalytics.tsx`
  - `src/components/ExecutiveAnalyticsPrintSheet.tsx`
  - `src/lib/executive-analytics-print.ts`
  - `src/styles.css`
  - `src/test/executive-analytics-print-acceptance.test.tsx`
- IMPLEMENTATION_RESULT: PR #331 is merged and verified. The following unit is now implemented on PR #332: replace direct printing of the Customer 360 modal DOM with an explicit staff allowlist DTO and A4/RTL print sheet. The new projection strips customer UUID, internal order/invoice/payment IDs, organization metadata, phone, email, contact name, cost and margin. It preserves full per-currency ledger aggregates separately from latest-20 detail lists; payment currency is shown only when linked to an invoice within the returned recent-invoice window. The existing Customer 360 eight-sheet XLSX is unchanged.
- TESTS_RUN_WITH_RESULTS:
  - PR #331 exact head `f845750e4a6a50d4e7c43a5f2d45a62883f0d52f`: Core [41238642737 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41238642737); P2 [41238642699 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41238642699).
  - PR #331 post-merge exact SHA `64cb1abebaee6dd547cbb4b5b7818b76e20f3813`: Core [41239115663 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239115663); P2 [41239115645 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239115645); cleanup [41239115683 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239115683). P2 local Supabase/Chromium job passed. These are exact merge-SHA results.
  - PR #332: head `85d903a2af8092885057c80d98c4b7b2b82f5824`; Core [41239645052 IN_PROGRESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239645052); P2 [41239645058 IN_PROGRESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41239645058). Do not transfer a PASS from another SHA.
- FAILED_OR_SKIPPED:
  - PR #331 hosted customer/order/tenant P2 job was `SKIPPED`; local authenticated Supabase/Chromium acceptance passed. Hosted authentication/tenant isolation is not proven.
  - PR #332 hosted customer/order/tenant acceptance remains environment-gated and is not a PASS.
  - Actual Onyx Pro target-version import, official WhatsApp delivery receipt, live free-AI provider response, production deploy/rollback/restore and owner sign-off remain external/unverified.
- MERGE_STATUS: `PR #331 MERGED at 64cb1ab; PR #332 OPEN; branch cleanup 41239115683 SUCCESS.`
- BLOCKERS: DLV-011 remains PARTIAL. Hosted customer/order/tenant proof and external integration/production evidence remain unproven. PR #332 must pass Core and P2 on its exact head before merge.
- NEXT_TASK_ID: `DLV-011-CUSTOMER360-PRINT`
- NEXT_ACTION: Poll Core run `41239645052` and P2 run `41239645058` for exact head `85d903a2af8092885057c80d98c4b7b2b82f5824`. If either fails, inspect only the failing job/log, fix the underlying defect or assertion, and rerun the required gates on the new exact head. If both are SUCCESS, verify PR #332 remains based on the current main ancestry and squash-merge using expected-head SHA; then verify post-merge Core, P2 and one-main-branch cleanup on the merge SHA. Update this checkpoint and the DLV-011 acceptance row with that evidence, then continue the next still-unclosed role/template without repeating completed finance, task, transfer, purchase-order, stock-count, customer-order, admin sales-order, customer/staff quote or executive analytics print templates.
- UPDATED_AT: `2026-10-31T20:37:15.817Z`


---

## LIVE EXECUTION CHECKPOINT — 2026-10-31 — TASK PRINT FIELD ALLOWLIST
- merged_main_sha: `e7a24c67a4422a68a32dea8ac41cd9a8ef0750b8`; PR #318: [security(print): explicit operational task print field allowlist](https://github.com/Report-Engainall/Nasr1/pull/318).
- tested_head_sha: `1790e309eaec6235a9735f3584fbb5d236c78b69`; exact-head Core [41225137019 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41225137019); exact-head P2 [41225136994 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41225136994).
- merged_change: operational-task print rows are now projected through an explicit 12-field allowlist before HTML print rendering. The allowlist excludes organization_id, source_entity_id, source_event_key, assigned_to, created_by, completed_by, updated_at and task_payload. A sentinel unit test verifies exact keys and rejects tenant/source/assignment/event and internal cost/margin sentinels. P2 local Chromium passed finance/task print, customer-manager finance privacy/audit and device-session immediate revocation.
- DLV-011 remains PARTIAL: only task-print field projection closed in this slice. Do not claim all sales/accounting/warehouse/purchasing/admin PDF/XLSX templates or hosted acceptance complete. Preserve prior finance-document PDF/statement/credit-memo and 27-column Onyx XLSX successes; no redundant reruns absent regression.
- PR #317 remains open for responsive/RTL acceptance. Current head after instrumentation: `a36f5bcb581772ff363f108ca05a41ae38c07af1`; next action: run exact-head P2 and use overflowingElements diagnostics to fix the concrete offscreen finance page element. The 360px page-width assertion previously measured 859px after the journal scroller itself passed; do not hide overflow globally.
- exact_NEXT_ACTION: finish PR #317 mobile finance overflow with exact offending-element evidence; then continue remaining DLV-011 role×template exports and the hosted authenticated DLV-005/DLV-011 gaps. Do not repeat merged mobile drawer PR #312, supplier search task in PR #316, or task print allowlist PR #318.
 
## LIVE EXECUTION OVERRIDE — 2026-10-31 — ADMIN ROUTE LOADING + SUPPLIER DIRECTORY
- merged_main_sha: `b4485d7488659f4ef20da8376c47b32f2878dbac`; source PR: [#316](https://github.com/Report-Engainall/Nasr1/pull/316); tested head SHA: `48025c1766d89f0730af3862edf3cb16d2070143`.
- exact-head Core: [41222120485 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41222120485) on `48025c1`; exact-head P2: [41222120473 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41222120473) on the same SHA. P2 public UI smoke, authenticated E2E infrastructure, and local Supabase/Chromium functional paths passed, including order+tenant denial, returns/credit memo, Onyx XLSX, finance/task print, customer-manager authorization/privacy/audit, and device-session authorization/immediate revocation. Hosted customer/order/tenant Playwright is `SKIPPED`, not PASS.
- merged changes: accessible Arabic RTL loading fallback replaced blank hydration on 21 admin routes; reports/exports retained their existing dedicated fallbacks. Supplier directory now has client-side search over name/code/contact/phone/email, active/inactive filters, accurate result count and filtered-empty state; create flow unchanged. Added fallback component and supplier acceptance tests.
- no-repeat: mobile drawer focus/route-remount fix is already in merged PR #312; DeviceManagement was already mounted directly by AghbariApp; do not claim a duplicate device UI fix. Do not repeat the exact PR #316 Core/P2 suite absent code regression.
- exact_next_command: continue the next unclosed, code-owned screen acceptance gap from the current CSV, starting with one concrete catalog/product path (DLV-003) or one measured responsive/RTL defect (DLV-017). For DLV-017, do not close the roll-up until agreed performance thresholds and exact-browser evidence exist. Never infer hosted proof from local Chromium.
 
## P3 LIVE IMPLEMENTATION UPDATE — 2026-10-30 — LIQUIDITY FIELD EVIDENCE + REPLENISHMENT UOM
- Current code candidate: `1500b2592b8bdb6d7c2b75b3818a3e18cf5c9eb2`; parent `43d111bd736e496e61d0c627776e5c081b2375bf`; main-only branch; writes are direct to GitHub main using expected-SHA CAS and force=false.
- `b8ced781`: liquidity DTO separates net-liquidity status from per-field evidence statuses for available balance, expected collections, overdue receivables, obligations and stagnant-stock exposure. Each amount is labeled independently; a VERIFIED net calculation no longer implies supplemental data is VERIFIED.
- Exact Core on predecessor `b8ced781`, [41024068742 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41024068742): 237 test files / 1,534 tests passed; two `LiquiditySummary.test.tsx` assertions failed because new status labels split expected text across nested DOM nodes. Liquidity engine tests passed; replenishment tests 4/4 passed. Matchers corrected in `43d111bd`.
- `24c4ece1`: replenishment requires source `unitOfMeasure` for every quantity MetricSnapshot (ATP, reorder point, sold, MOQ and multiple) and exact match with product `quantityUnit`; mismatch -> UNVERIFIED, missing -> NEEDS_REVIEW, no recommendation/quantity. Sold quantity period must exactly match the requested lookback; missing period is not accepted. UI shows the UOM only after validation.
- `1500b259`: runtime guard for absent/non-string/blank product UOM and regression test. Exact Core [41024527658](https://github.com/Report-Engainall/Nasr1/actions/runs/41024527658) is IN_PROGRESS on this exact code SHA; no PASS claimed. Exact P2 [41024527683](https://github.com/Report-Engainall/Nasr1/actions/runs/41024527683) is pending on the same SHA. Core [41024426851](https://github.com/Report-Engainall/Nasr1/actions/runs/41024426851) on predecessor 43d111bd is not proof for 1500b.
- P1 mobile drawer initial-focus blocker remains open. P2 tenant-safe aggregates/outcome persistence, AI/privacy/quota, health and RBAC remain pending. Prior P2 [41024068514](https://github.com/Report-Engainall/Nasr1/actions/runs/41024068514) on b8ced is still completing local Supabase cleanup after finance/task print failure; not a pass.
- Matrix: 143 IDs / 16 REF / 18 DLV groups / no duplicates. REF-LIQUIDITY and REF-REPLENISHMENT remain P2 aggregate + P1 mounting/CI dependent; no DLV roll-up closed.
- exact_next_command: poll Core `41024527658` and P2 `41024527683` on `1500b259`; repair only exact-head P3 failures, then accept tested P1/P2 patches with base SHA and evidence using expected-SHA CAS.

## P2/P3 DOCUMENTATION CI CORRECTION — 2026-10-30
- Docs cursor `4c0918c6a0536e13cf94f90ae0c83487a88adbbe`: Core [41022861275 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41022861275) completed on that exact SHA. This run is documentation-only; P3 code proof remains Core 41022452845 SUCCESS on code SHA 7c7d28c.
- Latest docs cursor observed before this note: `bf5a5023d4e9870c23c2b546069a4aad230510b9`; exact docs Core [41023269485](https://github.com/Report-Engainall/Nasr1/actions/runs/41023269485) is IN_PROGRESS on that SHA (Unit tests active at last poll); cleanup [41023269477 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41023269477). Poll the existing run only; do not transfer predecessor PASS.
- Exact app-code P2 result remains [41022452961 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41022452961) on code SHA 7c7d28c due initial mobile nav focus; print acceptance not reached; hosted/customer-manager/device-session skipped.
- Resume from the current remote `main` head; app-code SHA remains 7c7d28c unless a newer code commit is observed.

## LIVE RESULT OVERRIDE — 2026-10-30 — EXACT CODE CORE PASS / P2 MOBILE FOCUS FAILURE
**Observed main parent before this docs correction: `4c0918c6a0536e13cf94f90ae0c83487a88adbbe`; code-bearing SHA: `7c7d28cb16d125462bf6a6e3a7870a6fcf2a532b`. Re-read live main before next mutation.**
- Core [41022452845 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41022452845) on exact 7c7d28c: all Unit, PG17, RPC inventory, finance/inventory/import, backup/restore, lint/build/smoke and Chromium price-visibility steps passed.
- P2 [41022452961 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41022452961) same SHA: local authenticated data flows and Onyx passed; finance/task printing failed twice at initial mobile navigation focus (`e2e/finance-task-print.spec.ts:69`, expected focused/received inactive); print assertions not reached; hosted tenant/customer-manager/device-session skipped.
- P1 one-shot focus defect remains unpatched; P2 aggregate/outcome persistence, free-only AI/privacy, health and RBAC remain pending. P3 measured-outcome contract hardened and exact-head Core passed.
- Authoritative matrix separator repaired in-place and validated: 143 records, 8 columns each, 143 unique IDs, 16 REF, 18 DLV + rollup. No DLV close.
- Parent docs Core [41022861275](https://github.com/Report-Engainall/Nasr1/actions/runs/41022861275) IN_PROGRESS on 4c0918c; cleanup [41022861203 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41022861203). Do not transfer code PASS to the docs SHA.
- exact_next_command: poll 41022861275; integrate only tested P1/P2 changes using expected-main-SHA CAS. Release NO-GO.

## LIVE MAIN CURSOR — 2026-10-30 — P3 MEASURED-OUTCOME HARDENING
**Code-bearing main candidate observed immediately before this documentation checkpoint; re-read GitHub main before any subsequent write.**
- Repository `Report-Engainall/Nasr1`; branch `main` only.
- Code-bearing SHA `7c7d28cb16d125462bf6a6e3a7870a6fcf2a532b`, parent `9ba831d89f894ccda3036b8908be7e86331bbb94`.
- P3 bounded change [7c7d28c](https://github.com/Report-Engainall/Nasr1/commit/7c7d28cb16d125462bf6a6e3a7870a6fcf2a532b): strengthens `DecisionMeasuredOutcome` and P2 source-evidence contract; no P1 routes or P2 backend/E2E files changed.
- Exact Core [41022452845](https://github.com/Report-Engainall/Nasr1/actions/runs/41022452845) on 7c7d28c IN_PROGRESS (Unit tests active at last poll). Predecessor Core [41022240078 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41022240078) is only for 9ba831d; do not transfer PASS.
- Exact P2 Playwright [41022452961](https://github.com/Report-Engainall/Nasr1/actions/runs/41022452961) IN_PROGRESS on 7c7d28c: public no-write smoke/auth gate passed, local Supabase/Chromium active, hosted tenant job SKIPPED. Prior [41021594114 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41021594114) failed mobile first-item focus at `e2e/finance-task-print.spec.ts:69`; print assertions not reached.
- P1 owns `AghbariApp.tsx` focus repair; P2 owns server aggregates/RPC, outcome persistence, AI/privacy/quota, health and E2E; P3 owns engines/contracts/global cursor/CSV/integration.
- Acceptance: keep all 16 REF dependencies visible; no DLV roll-up closed. Release NO-GO pending hosted tenant, integrations, production deployment/rollback/restore and owner approval.
- exact_next_command: poll runs 41022452845 and 41022452961 on exact 7c7d28c; do not rerun active jobs.

# CURRENT EXECUTION STATE — LIVE MAIN CURSOR — 2026-10-30 — CORE PASS / P1 MOBILE FOCUS BLOCKED

## LIVE MAIN OVERRIDE — 2026-10-30 — CODE SHA `da7f7af886ab6c6b0ec42c10c0778c215da7fb4e`
**This record supersedes all earlier status lines below.**

- Remote repository `Report-Engainall/Nasr1`; branch `main` only; no PR or P1/P2 owner patch is waiting for integration. Exact code/main SHA before this documentation update: `da7f7af886ab6c6b0ec42c10c0778c215da7fb4e`.
- **P3 code batches:** `5c1c3e63` empty dead-stock population -> UNAVAILABLE; `3451e9be` currency-safe/per-unit decision impacts, period scope checks, invalid cashflow schedule -> NEEDS_REVIEW and dead-stock severity rollup; `193c8141` Evidence Passport as-of/source timestamp/period validation and unknown-currency cashflow withholding; `9f76ead3` test assertion correction; `da7f7af8` liquidity arithmetic overflow status, duplicate-currency severity preservation and currency-required CURRENCY_PER_UNIT measured outcome. These changed only P3 intelligence modules/tests.
- **Exact-head Core [41021594088 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41021594088):** on `da7f7af886ab6c6b0ec42c10c0778c215da7fb4e`, Unit tests PASS; PostgreSQL 17 migrations/workflow acceptance PASS; PG17 backup/restore PASS; Lint PASS; Build PASS; production/dev smoke PASS; Chromium price-visibility PASS. Cleanup [41021594129 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41021594129) on the same SHA.
- **Exact-head P2 [41021594114 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41021594114):** authenticated infrastructure/public UI smoke PASS; local Supabase start/migrations PASS; authenticated order persistence and cross-tenant denial PASS; customer return/review/receipt/credit memo PASS; audited Onyx XLSX export PASS; finance/task print FAILED on first attempt and retry because the first admin navigation button did not receive focus (20s) at `e2e/finance-task-print.spec.ts:69`; print assertions not reached. Hosted customer/order/tenant test SKIPPED; customer-manager and device-session suites SKIPPED. This is P1-owned UI focus, not a P3 engine failure.
- Previous same blocker [41020479040 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41020479040) on code SHA 9f76ead3 shows the identical mobile-focus assertion. P1 fix has not landed.
- **PG17 receipt observation history:** [41019708261 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41019708261) on 5c1c3e63 was an intermittent P2 lock-observation race at scripts/test-database-migrations.mjs:3105. It passed unchanged on 3451, 9f76 and current da7f Core. No P2 harness repair is claimed.
- **P1 next:** fix first-item mobile drawer focus in `AghbariApp.tsx`, preserving Escape/route-close/focus-return; then mount the six P3 intelligence components only on real P2 tenant-safe DTOs.
- **P2 next:** deliver full-period aggregate DTO/RPC, atomic DecisionOutcome persistence/idempotency/audit, zero-paid AI privacy/quota/fallback, live health evidence and canonical server RBAC. Hosted tenant proof remains absent.
- Matrix integrity remains 143 unique task IDs / 16 REF / 18 DLV groups / no duplicates. All 16 REF remain P1/P2 dependent; no DLV roll-up closed. Release **NO-GO** pending hosted tenant, real integrations, production operations and owner approval.
- **Exact next command:** poll the Core run triggered by this documentation-only cursor; then wait for a bounded P1 mobile-focus patch or P2 aggregate/outcome patch and integrate only tested owned paths using expected-main-SHA CAS.


## LIVE RESULT CORRECTION — 2026-10-30 — P2 FINAL ON CODE SHA `9f76ead3`
**Supersedes the previous line in this file that called P2 run 41020479040 IN_PROGRESS.**

- Main currently has documentation cursor `16511cd55776237df47871341e5337d4634c6460`; code-bearing SHA remains `9f76ead379fe52711bc8b9ed58a66605317bb68f`.
- Core on exact code SHA [41020479004 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41020479004) remains PASS for unit, full PostgreSQL 17 migrations and core workflows, RPC inventory, backup/restore, lint/build, smoke and price-visibility acceptance.
- P2 [41020479040 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41020479040) completed on exact code SHA `9f76ead3`. Authenticated E2E infrastructure and public UI smoke SUCCESS; local Supabase migration/startup SUCCESS; authenticated order persistence and cross-tenant denial SUCCESS; return/review/receipt/credit memo flow SUCCESS; audited Onyx order XLSX export SUCCESS; finance-document and operational-task print test FAILURE on first attempt and retry at `e2e/finance-task-print.spec.ts:69` due first admin navigation button not focused (20s timeout). Invoice/statement/credit-memo/task print assertions were not reached. Hosted customer/order/tenant job SKIPPED. Customer-manager and device-session browser suites SKIPPED.
- P1 owns mobile focus correction in `src/components/AghbariApp.tsx`; keep first-item focus, Escape, route-close and focus restoration assertions intact. No P1 patch is yet integrated.
- Core [41021159462](https://github.com/Report-Engainall/Nasr1/actions/runs/41021159462) on the documentation-only cursor `16511cd55776237df47871341e5337d4634c6460` is IN_PROGRESS at last observation; do not transfer the previous Core PASS to it. Cleanup [41021159709 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41021159709) on the same doc cursor.
- exact_next_command: poll existing run `41021159462`; meanwhile P1 must fix the focus behavior and P2 waits for that fix before the next finance/task print rerun. Hosted tenant remains SKIPPED, not PASS.


## LIVE MAIN OVERRIDE — 2026-10-30 — CURRENT CODE SHA `9f76ead379fe52711bc8b9ed58a66605317bb68f`
**This block supersedes every older cursor, run status and next-action statement below it.** Historical entries remain for audit and must not be followed as current instructions.

- **Remote cursor:** repository `Report-Engainall/Nasr1`; only branch `main`; no open PRs; exact observed main/code SHA `9f76ead379fe52711bc8b9ed58a66605317bb68f`. No P1/P2 owner patch or commit has been delivered to integrate.
- **P3 code batches on main:** `5c1c3e63` fixes empty dead-stock populations reporting VERIFIED; `3451e9be` fixes currency-safe decision impacts, period scope, cashflow invalid-date status and dead-stock status severity; `193c8141` adds metric/source as-of, source timestamp and period alignment checks plus unknown-currency cashflow withholding; `9f76ead3` corrects the new cashflow regression-test assertion. No P1 routes, P2 SQL, or P2 migration/test scripts were changed by these P3 code commits.
- **Exact-head Core:** [run 41020479004 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41020479004) on `9f76ead379fe52711bc8b9ed58a66605317bb68f`. Unit tests, all isolated PostgreSQL 17 migrations/workflow acceptance, exact-head RPC inventory, purchase/concurrency/tenant workflow checks, PG17 backup/restore, lint, build, production preview smoke, dev-server smoke and Chromium price-visibility acceptance all completed SUCCESS on this same SHA. Cleanup [41020478974 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41020478974) on the same SHA.
- **P3 test correction audit:** Core [41020442872 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41020442872) on intermediate `193c8141` failed one newly added assertion due to calling `.every()` on a boolean in `cashflow-forecast.test.ts:39`. Corrected in `9f76ead3`; exact-head Unit tests and full Core run are SUCCESS. Do not report the intermediate run as PASS.
- **Current P2 browser run:** [run 41020479040](https://github.com/Report-Engainall/Nasr1/actions/runs/41020479040) on `9f76ead379fe52711bc8b9ed58a66605317bb68f` is IN_PROGRESS at last poll. Authenticated E2E infrastructure and public UI smoke completed SUCCESS; hosted customer/order/tenant job is SKIPPED; local Supabase order persistence/tenant-denial job is active at `Run authenticated order persistence and cross-tenant denial in Chromium`. Poll this exact run; do not rerun.
- **Confirmed P1 accessibility blocker:** [P2 run 41020194728 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41020194728) on `3451e9be`: auth gate/public smoke PASS; local Supabase setup reached finance/task printing; first admin navigation button focus timed out at `e2e/finance-task-print.spec.ts:69` (test begins line 94), on first attempt and retry; invoice/statement/credit memo/operational-task print assertions were not reached; hosted customer/order/tenant job SKIPPED. P1 owns production focus correction in `src/components/AghbariApp.tsx`; do not weaken the focus, Escape, route-close or restoration assertions.
- **PG17 receipt contention observation:** [41019708261 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41019708261) on `5c1c3e63` failed the P2 harness assertion at `scripts/test-database-migrations.mjs:3105`: sample saw connection A active on advisory lock while connection B was still idle waiting on transactionid in `set_config('application_name',...)`; both RPC outcomes were successful. It was not a double-receipt/data-corruption result. The same test passed on [3451 Core 41020194758](https://github.com/Report-Engainall/Nasr1/actions/runs/41020194758) and current [9f76 Core 41020479004](https://github.com/Report-Engainall/Nasr1/actions/runs/41020479004). This is an intermittent test-observation race, not a verified script repair; reopen only if reproduced. Do not weaken concurrency/idempotency assertions.
- **Remaining P1:** fix initial focus on the first visible mobile drawer action; prove focus, Escape, route-change close and restoration at 360px; then mount ActionCard, EvidencePassport, LiquiditySummary, CashflowForecastCard, DeadStockCard and ReplenishmentCard against actual P2 tenant-safe DTOs and real loading/empty/error/retry/unavailable states.
- **Remaining P2:** deliver server-authenticated full-period aggregate DTO/RPC, atomic DecisionOutcome persistence/idempotency/audit, free-only quota/privacy/fallback enforcement, evidence-backed health probes and canonical server RBAC. Do not trust browser tenant/actor/role; denial must prove no side effects. Hosted tenant proof remains SKIPPED.
- **Acceptance integrity:** single CSV retained; 143 populated task IDs / 143 unique IDs / 16 REF rows / no duplicate IDs / 18 DLV groups. All 16 REF rows remain P1/P2-dependent; no DLV roll-up closed. Production release remains **NO-GO** pending hosted tenant proof, live integrations, production deployment/rollback/restore and owner sign-off.
- **Exact next command:** poll P2 run `41020479040` on `9f76ead379fe52711bc8b9ed58a66605317bb68f`; record the actual local Playwright result and explicit hosted SKIPPED status. Then take the first bounded P1/P2 owner patch with base SHA, inspect ownership/path diff, and integrate by expected-main-SHA CAS only.


## LIVE EXECUTION OVERRIDE — 2026-10-30 — VERIFIED REMOTE CURSOR (P3)
- **Cursor refresh base:** `3f54e9917779ebb35407882afa1c0f5ba88408d8` (remote main read immediately before this pointer-only update). Branch inventory remains `main` only; no open PRs. This SHA is documentation-only; application/code-bearing tree remains `b52271629f054f5d9750e2d4dbf247e22c90f8c7`.
- **Exact latest Core:** predecessor `41018827283 SUCCESS` on `6d25c8c1ff3010996c1fcfce52a1fe0f580d65be`; all test/build/isolated PG17 steps passed on that SHA. Current cursor Core `41019366359 IN_PROGRESS` on exact SHA `3f54e9917779ebb35407882afa1c0f5ba88408d8`; cleanup `41019366286 SUCCESS` on the same exact SHA. Poll the current run only.
- **Observed remote main at this write:** `6d25c8c1ff3010996c1fcfce52a1fe0f580d65be`; branch inventory: `main` only; open PR inventory: none. Latest application/code-bearing SHA remains `b52271629f054f5d9750e2d4dbf247e22c90f8c7`; commits `47865baa`, `31d1bef2`, and current `6d25c8c1` are documentation-only descendants. The comparison `b522716..47865baa` lists only six execution/governance documents.
- **P3 implementation already integrated:** Evidence Passport, deterministic Daily Decisions, liquidity by currency, cashflow 7/30/90, dead-stock classification/exposure, full-population customer retention, replenishment recommendations, existing What-if scenario wrapper, DecisionOutcome pure lifecycle, Learning Loop variance, free-AI policy/ops summary, evidence-backed System Health, canonical RBAC reader, and the six exported intelligence presentation components. Do not recreate these modules or rescan reference images.
- **Core evidence:** `41017608436 FAILURE` on `b522716` historically failed the PG17 receipt-lock observation. Subsequent Core runs `41018275584 SUCCESS` on `47865baa` and `41018520349 SUCCESS` on `31d1bef2` both completed Unit tests and PostgreSQL 17 acceptance successfully. The intervening commits changed docs only; this demonstrates the race failure was not reproduced twice, **not that a code repair was made**. Do not repeat the same PG17 run unless the current run regresses.
- **Current-main checks:** cleanup `41018827282 SUCCESS` and Core `41018827283 SUCCESS` on exact SHA `6d25c8c1ff3010996c1fcfce52a1fe0f580d65be`; run `41018827283` completed all unit, PostgreSQL 17 acceptance, RPC inventory, backup/restore, lint/build and smoke steps. The subsequent documentation-only cursor SHA `3f54e9917779ebb35407882afa1c0f5ba88408d8` triggered cleanup `41019366286 SUCCESS` and Core `41019366359 IN_PROGRESS` on that exact SHA. Poll `41019366359`; do not transfer the predecessor PASS.
- **P2 browser evidence:** `41017608501 FAILURE` on `b522716`: authenticated infrastructure/public smoke and local order/tenant, returns/credit memo and audited Onyx XLSX paths passed; mobile first-item focus failed at `e2e/finance-task-print.spec.ts:69`; finance/task-print assertions were not reached; hosted tenant path was SKIPPED. P1 owns the production focus correction; P2 reruns browser proof only after the P1 patch. No later P2 Playwright run was found.
- **P1 next:** fix mobile drawer first-item focus while retaining Escape, focus restoration and route-close behavior; mount the intelligence workspace/components using only P2 server DTOs and real loading/empty/error/retry/unavailable states. No fixtures, zero sentinels or browser-supplied tenant/actor/role.
- **P2 next:** deliver the tenant-safe full-period aggregates defined in `P3_INTELLIGENCE_AGGREGATE_CONTRACT.md`, then atomic DecisionOutcome persistence/idempotency/audit, free-only zero-paid AI quota + sanitized egress, evidence-backed probes and server-canonical RBAC. Denial tests must prove before/after snapshots unchanged. PG17 receipt race remains historical/non-reproduced unless current Core fails again.
- **P3 next:** preserve the single CSV and global cursor; wait for current exact-head Core result, then integrate only bounded P1/P2 owner commits with ownership/path checks and expected-SHA CAS. No P1/P2 commit is currently present in an integration queue.
- Acceptance remains 143 populated task IDs / 18 DLV groups / 16 REF rows. All 16 REF rows retain P1/P2 dependencies; no DLV roll-up closes from P3 implementation alone. Release remains **NO-GO** pending hosted tenant, real integrations, production operations and owner sign-off.
- **Exact next commands:** P3: poll Core run `41019366359` on `3f54e9917779ebb35407882afa1c0f5ba88408d8`. P1: complete mobile focus + intelligence route mounting. P2: deliver aggregate DTO/outcome persistence slice, then rerun P2 Playwright after P1 focus fix.
> **Observed remote main at this checkpoint:** `31d1bef20a2dfe909e92078c94de8c07545d4348` (latest docs cursor); application/code-bearing head: `b52271629f054f5d9750e2d4dbf247e22c90f8c7`. Main-only branch remains in force; no local checkout was changed.
> **P3 intelligence code:** existing deterministic engines/contracts and tests remain integrated. New presentation batch is on main: `32c2fe451bb783af2a76388e9811ffb52ec28e7f` (LiquiditySummary, CashflowForecastCard, DeadStockCard, ReplenishmentCard, common state/evidence display and tests), `8ccc68aaf8ea65718b35c1fc9f5b23c54a6988ce` (accessible labels and locale-aware assertions), `b52271629f054f5d9750e2d4dbf247e22c90f8c7` (7/30/90 horizon assertion). Components are exported through `@/components/intelligence`. They keep currencies separate, null as unavailable, stock exposure outside net cash, dead-stock exposure withheld unless verified, and replenishment recommendation-only.
> **Exact Core:** [41017608436 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41017608436) on exact SHA `b52271629f054f5d9750e2d4dbf247e22c90f8c7`. Unit-test phase completed successfully; PostgreSQL 17 acceptance failed at `scripts/test-database-migrations.mjs:3105`. The receipt race assertion did not observe both named authenticated sessions active waiting on locks in one sample: `ci-po-receive-a` was active on the warehouse advisory lock; `ci-po-receive-b` was still in `set_config`/transactionid wait. After gate release both RPC outcomes were successful. This is a P2-owned lock-barrier/observation test failure, not proof of duplicate receipt or corrupted inventory. Do not change/loosen P2 scripts from P3.
> **Exact P2 workflow:** [41017608501 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41017608501) on `b52271629f054f5d9750e2d4dbf247e22c90f8c7`. Authenticated infrastructure and public UI smoke: SUCCESS. Local Supabase/Chromium: order persistence + cross-tenant denial SUCCESS; return/review/receipt/credit memo SUCCESS; audited Onyx XLSX export SUCCESS. Finance/task-print browser test FAILED at e2e/finance-task-print.spec.ts:69: first mobile navigation item was not focused; finance/operational-task print assertions were NOT reached. Hosted customer/order/tenant is SKIPPED, not PASS. P1 owns the AghbariApp.tsx focus fix; preserve P2 accessibility assertions.
> **Mobile menu accessibility:** P2 run [41014864616 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41014864616) on code SHA 68fccf. Stable sidebar locator/label/expanded/visibility checks pass, but first navigation item focus fails at `e2e/finance-task-print.spec.ts:69`; finance/task print was not reached in that older run. P1 owns the production fix in `src/components/AghbariApp.tsx`; keep focus, Escape, return-focus and route-close assertions intact.
> **P1 integration:** intelligence workspace/route and mounting to live aggregate DTO remain pending. P1 may consume the new exported components but must not supply fixtures, zero sentinels, browser tenant/actor/role or invented totals. Keep aggregate-backed content UNAVAILABLE until P2 server DTO exists.
> **P2 integration still pending:** tenant-safe full-history aggregate service/RPC; atomic decision lifecycle persistence with idempotency/audit/no-side-effects; zero-paid free-AI enforcement and sanitized egress; actual health probes; canonical server RBAC DTO. The current PG17 concurrency harness needs deterministic session-readiness/barrier observation without weakening the dual-request lock/idempotency guarantee.
> **Acceptance:** authoritative CSV remains 143 populated task IDs / 18 DLV groups / 16 REF rows. All 16 REF rows remain `P3_IMPLEMENTED / CI_PENDING / P1_P2_PENDING`; no DLV roll-up is closed by this batch.
> **Release:** **NO-GO**. Hosted tenant path, target Onyx Pro round-trip, official WhatsApp receipt, live AI response, production deploy/migration/rollback/restore and owner sign-off remain unproven.
>
> ## Exact next commands
> 1. P2: repair the P2-owned purchase-receipt concurrency test setup at `scripts/test-database-migrations.mjs:3105`: complete both authenticated connections' identity/JWT/application_name initialization before issuing the two RPCs and observe actual blocking states reliably; preserve concurrent two-session, one canonical create/replay, one receipt, one inventory movement and audit assertions. Re-run PG17/Core on exact SHA.
> 2. P2: retain the finance/task-print blocker from [41017608501](https://github.com/Report-Engainall/Nasr1/actions/runs/41017608501); rerun only after P1 repairs `AghbariApp.tsx` focus. Hosted acceptance remains SKIPPED.
> 3. P1: repair first-item mobile drawer focus in `AghbariApp.tsx`, retain Escape and trigger-focus restoration, then mount typed intelligence components using only P2 server DTO and explicit unavailable states.
> 4. P2: deliver aggregate/outcome/AI/privacy/health/RBAC backend slices with PG17/no-side-effect proof; P3 integrates only tested exact-SHA patches.
>
> **P3 integration rule:** read live main immediately before each write; inspect only changed owner paths; one bounded batch per commit; CAS expected-head; `force=false`; verify resulting SHA and its own Actions.
---
# CURRENT EXECUTION STATE — 2026-10-30 — AUTHORITATIVE RESUME SNAPSHOT
> **P3 current execution cursor (2026-10-30):** live `main` = `2761904cfa661ac4fd221d9b2ff801cd970aaad8`. Exact-head Core: no Core workflow returned for this exact SHA. This status applies only to the exact SHA above; ancestor PASS results are not transferable. P3 source engines are implemented; P1 route mounting and P2 authenticated tenant aggregate/persistence remain separate acceptance dependencies. No DLV roll-up is closed.


> **P3 live cursor:** application code reviewed against main `e0915690c25f579d80bda0fcc7c41b4b92e7559a`. Exact-head Actions observed at cursor: One-main-branch cleanup #41013287453 completed/success; Aghbari Commerce checks #41013287473 in_progress/PENDING; P2 Playwright Critical Paths #41013287475 in_progress/PENDING. Do not transfer PASS from ancestor SHAs. P3 REF engines exist; all listed rows remain open for current-head CI and P1/P2 integration. This note is a cursor refresh, not a release gate.

## 1) Live repository snapshot
- Repository: `Report-Engainall/Nasr1`; remote branch: `main` only. GitHub returned no open pull requests.
- **Current code-bearing main SHA:** `a23c0b5cea98730f59093aa2f3e8f658509eddb4` (P3 evidence/decision engine batch; verify this exact SHA for code acceptance).
- P3 batch Core workflow: [41010611128 IN_PROGRESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41010611128) on exact code SHA `a23c0b5cea98730f59093aa2f3e8f658509eddb4`; poll this run, do not duplicate it.
- Prior one-main cleanup: [41007817667 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41007817667) on ancestor SHA `af0d73aa50a73ebc6c86fb02977296f3e106d2e0`; it is not a check of the P3 code batch.
- Prior code/doc head `cf4418bd6bb5ea1b901663bfef3cc430ce6e049f` passed Core [41006802574](https://github.com/Report-Engainall/Nasr1/actions/runs/41006802574) and cleanup [41006802669](https://github.com/Report-Engainall/Nasr1/actions/runs/41006802669).
- P3 code commit `a23c0b5cea98730f59093aa2f3e8f658509eddb4` adds typed provenance/decision contracts, deterministic rules, focused tests and composable intelligence components. This is IMPLEMENTED / CI_PENDING until run 41010611128 completes.
- GitHub reports `main` as the only branch and no open PRs at the P3 batch integration check. Do not create remote branches/PRs, force-push, reset, or delete another programmer's work.

## 2) Exact evidence and unresolved blocker
- P1's Customer 360 source-lineage UI slice is included in main. Its Core run [41004028451 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41004028451) proves SHA `9f5d3af8e4f57bd758f3eb779cb6971be0a7d829`; do not poll or rerun that completed workflow. Current-main Core 41006802574 is also green.
- The latest P2 local Supabase/Chromium workflow [41006679265 FAILURE](https://github.com/Report-Engainall/Nasr1/actions/runs/41006679265) ran on parent SHA `63918d1af702f938353892f9fc9efd9709b9bf57`. The failing test is `e2e/finance-task-print.spec.ts:51`: Playwright's `getByRole('complementary', { name: 'القائمة الإدارية' })` cannot locate the deliberately `visibility:hidden` sidebar while the mobile drawer is closed. The DOM exposes stable `#admin-sidebar` with `aria-label="القائمة الإدارية"`. Fix the P2-owned test locator to `page.locator('#admin-sidebar')`, assert its accessible label and hidden/visible CSS states, and preserve focus/Escape/route-close checks. Do not change the production component unless a separate UI defect is reproduced.
- In that P2 workflow, authenticated-E2E infrastructure and public UI smoke passed; the local Supabase/Chromium job failed at the hidden-sidebar locator; hosted customer/order/tenant was SKIPPED because dedicated hosted credentials/approval were absent. SKIPPED is not PASS. This is a browser-test blocker, not evidence of a database authorization failure.
- The immediately following main commit `cf4418b` is documentation-only; the failing E2E file was not changed by it. P2 must re-run the P2 Playwright workflow after the locator correction on one exact new SHA.
- Acceptance remains open: DLV-001 through DLV-018 and their roll-up. DLV-002, DLV-003, DLV-010 and DLV-017 remain not globally closed. The existing CSV contains 143 unique populated task IDs, including the 16 REF-* reference-parity requirements. Keep this single CSV; do not create another matrix.
- Full production release remains **NO-GO**. No overall completion percentage is computable from partial evidence.

## 3) Active work allocation — these are the only live next tasks
- **P1 — UI/product journeys:** continue the first uncovered P1-owned acceptance leaf under DLV-002 / DLV-003, beginning with a route-level customer/admin state gap (loading, empty, error, retry or unauthorized) found in the existing focused tests and screen. Add a direct regression test and improve the real UI only where needed. The P1 Customer 360 slice already passed Core; do not repeat it or edit `e2e/**`, backend files or P3-reserved intelligence components.
- **P2 — backend/database/security/browser integration:** own DLV-017's failed P2 browser acceptance first. In `e2e/finance-task-print.spec.ts`, replace the hidden sidebar role lookup with the stable `#admin-sidebar` locator; assert `aria-label="القائمة الإدارية"`, closed `visibility:hidden`, opened `visibility:visible`, keyboard focus/Escape and return focus. Do not weaken the assertion or change the live UI merely to satisfy the test. Then rerun P2 Playwright on the exact resulting SHA. After it passes, respond to P3's secure aggregate request and continue the highest-risk OPEN P2 row from the existing CSV (tenant/security → finance/ledger → inventory/atomic orders → import/Onyx → health/backup).
- **P3 — business intelligence / integration captain:** first batch is IMPLEMENTED / CI_PENDING on `a23c0b5`. Read `docs/execution/contracts/P3_INTELLIGENCE_AGGREGATE_CONTRACT.md` for the P2 server-side aggregate/RPC request and `docs/execution/contracts/P3_INTELLIGENCE_P1_COMPONENT_CONTRACT.md` for P1's import/props contract. P3 owns `src/lib/intelligence/**` and `src/components/intelligence/**`. Only verified, complete, acceptable, lineage-backed signals can trigger decisions; unknown remains null; currency groups never combine without an approved FX source.
- W01–W10 remain parallel workstreams, not ten separate branches. P1 owns UI, P2 owns backend/data/security and `e2e/**`, P3 owns intelligence and global integration/governance.

## 4) Automatic resume / change-detection algorithm (mandatory)
1. Read only this file's first 80 lines, the role's execution command and its checkpoint. The live allocation above overrides historical task pointers below.
2. Run `git fetch origin main`, `git status --short --branch`, `git rev-parse HEAD`, `git rev-parse origin/main`, and `git worktree list --porcelain` once. Never assume a saved SHA is still HEAD.
3. Compare the saved resume SHA to `origin/main` with `git diff --name-status <saved-sha>..origin/main`. Inspect only paths changed since that SHA which intersect your ownership. If only governance/checkpoint files moved, reconcile the cursor and continue; do not rediscover the app or repeat completed inventories.
4. Inspect your own checkpoint and all listed local worktrees for uncommitted paths, local commits and in-progress tasks before editing. Preserve dirty work. Never `reset`, `clean`, force-push, discard, overwrite or stash another programmer's work.
5. Poll already-recorded workflow run IDs first. If a run is IN_PROGRESS, poll that same run. If SUCCESS, retain evidence and continue. If FAILED, open failed job logs and identify the root cause before retrying. Maximum two attempts for the same root cause, then use the safest alternative and move on.
6. Before taking a task, confirm its ID exists in the current acceptance CSV and is still OPEN/PARTIAL/BLOCKED with an executable local slice. The former pointer `AUTHZ-GL-DRAFT-STAFF-DENIAL-001` is **not present** in the current CSV; do not execute it. Existing AUTHZ GL post/void/reversal rows already have exact-SHA evidence on `5e53622`.
7. Use a separate detached worktree per programmer from the observed base SHA when available. P1/P2 commit locally and update only their own checkpoint. P3 alone owns the integration queue and remote `main`; integrate one commit at a time after ownership and duplicate-work checks, then run required checks on the merged SHA.
8. Checkpoint at least every 10 minutes and immediately after a task, commit, test failure, quota interruption or network loss. Record UTC, task ID, base/result SHA, dirty paths/local commit, run IDs, root cause, retries, blockers, cross-programmer contracts and one executable `exact_next_command`.
9. A local dirty tree or local commit is recoverable in the same workspace but is **not** remotely durable until P3 integrates it. Never claim it is on GitHub before the remote SHA confirms it.
10. If a task is externally blocked, record the exact missing dependency and continue the next independent safe task. Do not let one blocked integration stop the other workstreams.

## 5) Global ownership and truth rules
- P3 alone owns this global cursor, the existing acceptance CSV, requirement registry, execution log, master specification, protocol, reference gallery, command files and integration queue.
- P1 owns `docs/execution/P1_CHECKPOINT.md`; P2 owns `docs/execution/P2_CHECKPOINT.md`; P3 owns `docs/execution/P3_CHECKPOINT.md` and consolidates global state.
- The reference images are design/feature references only. Do not copy the other app's identity, customer data, financial figures or errors. All 84 source images remain available through seven committed contact sheets in `docs/reference-app/images/`.
- AI policy: paid spend = 0; no paid model/provider/fallback, billing method or auto-recharge. Deterministic/local logic first; official free API quota only when actually available and authorized. No account rotation or quota evasion. ChatGPT Free consumer UI is not an API. No raw PII, private price tiers, costs/margins, payment or customer financial data may be sent to external free models. When free quotas are exhausted, continue with deterministic code and label `RULE_BASED` / `MODEL_UNAVAILABLE` honestly.
- Proof labels remain distinct: IMPLEMENTED ≠ TESTED ≠ BROWSER_PROVEN ≠ HOSTED_PROVEN ≠ PRODUCTION_PROVEN. Never move a PASS from one SHA to another.
- Global release decision: **NO-GO** until REL-GATE-002 is satisfied.

**Sole live resume cursor.** Read this file first. Follow `docs/execution/CONTINUOUS_PARALLEL_EXECUTION_PROTOCOL.md`. Do not rescan the repository or regenerate the 330-RPC inventory. Detailed evidence remains in `EXECUTION_LOG.md`; acceptance remains in `REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv`.

## Historical batch — P2 API-OPS semantic authorization and no-side-effect proofs (verified on SHA 5e53622; do not use its old NEXT ACTION)

- Repository: `Report-Engainall/Nasr1`; branch: `main` only; no branches or PRs.
- **P2 code SHA:** `5e53622b66de3947758b14026432953560b267bb`.
- **P2 code-bearing SHA:** `5e53622b66de3947758b14026432953560b267bb`. The immediately following main movement was P1 checkpoint documentation only; this checkpoint itself is recorded in documentation-only commits.
- **Last verified database SHA:** `5e53622b66de3947758b14026432953560b267bb`.
- **PostgreSQL 17:** [41003314472 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41003314472), exact P2 code SHA above. Both `npm run test:db` baseline acceptance and focused import-finalizer tenant-scope test completed SUCCESS.
- **Core:** [41003314314 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41003314314), same exact P2 code SHA; Unit tests, migrations/Core, lint/build/smoke completed.
- **One-main cleanup:** [41003314373 SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41003314373), same exact P2 code SHA.
- **P2 Playwright:** [41003314335 IN_PROGRESS](https://github.com/Report-Engainall/Nasr1/actions/runs/41003314335), same exact P2 code SHA. Authenticated-E2E infrastructure gate SUCCESS; public UI Chromium smoke SUCCESS; local Supabase/Chromium order-persistence and tenant-isolation job IN_PROGRESS; hosted customer/order/tenant test SKIPPED because dedicated hosted credentials and explicit non-production write approval are absent. SKIPPED is not a pass.
- No production DB writes, live Onyx/WhatsApp/AI calls, paid service, or secrets were used.

## Implemented and exact-SHA PostgreSQL 17 verified on 5e53622

1. **DLV-007 reorder-point denial** was already accepted on `7fe83d3`; not repeated.
2. **Import finalization approval guard:** migration `20261030010100_import_finalizer_manager_approval_guard.sql` restricts snapshot approval to active `admin/manager` roles. The prior `is_staff()` check admitted ordinary staff.
   - Same-tenant ordinary staff and customer receive `42501`; foreign-tenant caller receives opaque `P0002`.
   - Admin and manager pass the role gate and reach verified-manifest validation (`22023`); snapshots remain unchanged. Successful publication still requires a valid upload manifest.
3. **Import rollback:** same-tenant ordinary staff receives `42501`; foreign-tenant manager receives opaque `P0002`. Both denials compare the full import job, staged rows, request keys, upload sessions/chunks, snapshots, snapshot rows and audit entries byte-for-byte before/after.
4. **General-ledger posting:** same-tenant ordinary staff cannot post a balanced draft (`42501`); full entry/lines/reversal-links/audit snapshots remain identical. Admin then posts the same draft successfully.
5. **General-ledger void:** same-tenant ordinary staff cannot void a draft (`42501`); complete mutation snapshot remains identical.
6. **General-ledger reversal:** same-tenant ordinary staff cannot reverse a posted manual journal (`42501`); original/reversal entries, lines, mapping and audit snapshots remain identical.

No extra migration was needed for rollback or general-ledger post/void/reversal; their existing guards were correct and the acceptance evidence was missing.

## Resume coordination

- `active_task_id`: `API-OPS-001` — targeted semantic authorization is improved, but the historical 330/330 source mapping is not a complete semantic permission matrix.
- `next_task_id`: `AUTHZ-GL-DRAFT-STAFF-DENIAL-001`.
- `exact_next_command`: in `scripts/test-general-ledger-reversal.mjs`, create a manual draft as admin, switch to a profile whose only role is `staff`, call `create_general_journal_draft` with a new idempotency key and valid balanced payload, require SQLSTATE `42501`, and compare full accounting-entry, line, idempotency/reversal-link and audit snapshots before/after. Restore admin identity safely. Add no migration unless the guard fails. Run Core/PG17/P2 on one resulting SHA.
- P2 owns `supabase/**`, `scripts/**`, service logic and these central evidence files. P1 owns `src/components/**`, `src/routes/**`, `src/styles.css` and assigned UI tests. Do not edit P1-owned paths.
- Reserved/shared files: do not change package/lock/workflows/router root without a real dependency and separately coordinated owner.
- Retry policy: at most two attempts for the same failure/diagnosis; then isolate/fix or use a safe alternative and move on.
- External blockers: hosted customer E2E, live Onyx Pro round-trip, official WhatsApp delivery receipt, live AI provider response, production deploy/restore/rollback and owner sign-off remain `BLOCKED_EXTERNAL` or `UNVERIFIED`.
- Full production release remains `NO-GO`; no overall completion percentage is computable from partial acceptance evidence.

## Historical exact-SHA verification — code SHA eb83f6c only

All runs below test the same code SHA `eb83f6cd8824449ef3a1cbf2b5b55c823fdf517d`:

- Core [40991758166 — SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/40991758166): unit tests; ordered migrations and full PostgreSQL 17 semantic acceptance; DLV-011 exact finance print JSON key sets and real posted credit row in a rolled-back fixture transaction; customer-payment and quote-revocation tests; role-assignment denial/no-side-effect matrix; stock transfer/batch/reorder-point/stock-count and accounting tests; exact-head RPC inventory; backup/restore; lint; build; smoke and Chromium price visibility.
- P2 [40991758229 — SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/40991758229): public storefront smoke and local Supabase/Chromium authenticated order/tenant, return→credit memo, real Onyx XLSX download/parse, invoice/statement/credit-memo/task printing, customer-manager privacy/audit and immediate device-session revocation.
- Import finalizer tenant scope PostgreSQL 17 [40991758251 — SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/40991758251).
- One-main cleanup [40991758252 — SUCCESS](https://github.com/Report-Engainall/Nasr1/actions/runs/40991758252).
- Exact-head RPC artifact [12948614805](https://api.github.com/repos/Report-Engainall/Nasr1/actions/artifacts/12948614805/zip): 330 runtime public functions, 330/330 matched to migration/extension source, 0 unmatched, 174 migrations. Structural source mapping is not semantic security closure.

**Proof boundary:** P2 external customer/order/tenant Playwright was `SKIPPED`; local Supabase/Chromium passed. No hosted or production proof is claimed.

## Evidence and proof boundaries

- DLV-004: server rejects below-minimum / wrong pack-multiple quantity without order/stock side effects; authenticated local order persistence and cross-tenant denial passed.
- DLV-007: exact Core SHA `7fe83d3c35a2b8c5b28012c0207c3eb8e3468159` PASSes ordinary-staff reorder-point denial with SQLSTATE 42501 and byte-identical balance/on_hand/reserved/available/updated_at, full `stockKey` task and all reorder-point audit entries. Core/P2-local/PG17/cleanup succeeded on that SHA; broader stock lifecycle remains PARTIAL.
- DLV-008: historical payment/idempotency/lock proofs remain accepted on eb83f6c. DLV-008-OVERPAYMENT-ATOMIC-DENIAL-001 is TESTED_EXACT_SHA on `f6a3a9355dc25b37ca14364c0f19af8587121be7` (Core/P2/PG17/cleanup SUCCESS). DLV-008-INVOICE-PAYMENT-MULTICURRENCY-SETTLEMENT-002 is TESTED_EXACT_SHA on `f6bc9ca0ef9f47292093651b7bfcc298a5b7f518` (Core 41000407674, P2 41000407635, PG17 41000407668 and cleanup 41000407659 all SUCCESS): source-linked USD settlement, USD audit, source invoice found by existing keyset paging beyond 200-row detail cap, exact-cent statement delta (+40.25 paid/-40.25 outstanding; invoice total unchanged), YER unchanged, FX denial snapshot unchanged under SAVEPOINT and outer rollback verified. FX conversion and multi-source allocation remain PARTIAL.
- DLV-011: exact Core SHA `eb83f6cd8824449ef3a1cbf2b5b55c823fdf517d` asserts exact root/nested JSON keys for finance selector, invoice PDF, account statement and credit-memo PDF across admin/manager/accountant; the account statement contains a real source-linked posted credit row, reconciles invoice credit/outstanding/summary, then transaction rollback restores draft state. Existing staff/customer/foreign-tenant denials and UUID fallback pass. P2 local Chromium invoice, statement, reversed-credit-memo and task PDFs; real audited 27-column Onyx XLSX download/parse pass. Full role×template/export/hosted acceptance remains PARTIAL.
- DLV-015: exact Core SHA `cbbe9d02750f38e8006f501bd17adc884b70c603` PASSes ordinary-staff payment denial (`42501`) with complete invoice/customer/payment/audit snapshots unchanged byte-for-byte. Core [40996667761 SUCCESS], P2 [40996667698 SUCCESS], PG17 [40996667757 SUCCESS], cleanup [40996667712 SUCCESS]. Hosted customer/order/tenant path SKIPPED / BLOCKED_EXTERNAL; broader semantic RPC coverage remains PARTIAL.
- Matrix contains 123 unique populated task IDs and 18 DLV groups; 0/18 are fully release-closed. Global completion percentage is NOT COMPUTABLE from current evidence.
- Branch API returned only `main`; GitHub reports `protected=false`. No protection change was attempted.

## No-repeat set

- Do not repeat DLV-011 finance print RPC exact JSON allowlist checks and posted-credit statement row / rollback fixture on `eb83f6cd8824449ef3a1cbf2b5b55c823fdf517d`; do not repeat role-assignment denial/no-side-effect matrix on this SHA.
- Do not repeat DLV-007 ordinary-staff reorder-point denial on `7fe83d3`, DLV-015 ordinary-staff payment denial on `cbbe9d0`, manager reorder-point lifecycle, transfer race, stock-count stale snapshots or Onyx reconciliation absent regression. Do not repeat customer/foreign-tenant payment denial on historical `eb83f6c` or quote-response membership-revocation race,

Do not rerun these accepted tests without regression or changed dependencies: customer-payment same-tenant/foreign-tenant denial; customer quote-response membership-revocation/quote-lock race on `7fb457e832bfcf96072aa596ce437874bfc0447f`; customer order MOQ/pack-multiple rejection; confirmed-order reservation release; the tested stock transfer race and stock-count stale-snapshot guards; general journal customer-denial and void-state posting guard; generic reversal concurrency; purchase-receipt accounting; finance invoice/statement/reversed-credit-memo/task print browser paths; 27-column audited Onyx XLSX parse; customer-manager local privacy and device-session revoke flows; current SHA RPC inventory generation.

## External blockers / release

- Hosted customer/order/tenant Playwright remains `SKIPPED` on `7fb457e832bfcf96072aa596ce437874bfc0447f`; local Supabase/Chromium passed but is not hosted proof.
- Actual Onyx Pro target-version round-trip, official WhatsApp delivery receipt, live AI-provider response, production migration/deploy/rollback/restore evidence, and owner sign-off remain `BLOCKED_EXTERNAL` / `UNVERIFIED`.
- Isolated local PostgreSQL 17 backup/restore succeeded in Core; production restore is still unproven.
- release_decision: `NO-GO` for full production release.

Before every future write: fetch live `main`, inspect changed files/ownership, set `expected_main_sha` to the exact observed SHA, update only if it still matches, and never force-push/reset/rewrite published history.

## نتيجة NASR1-BOLT-RECOVERY-ARCHIVE-RECONCILIATION-001

- Source: Report-Engainall/report-insight-engine@b1ca62ec277ff9f55c8e850e0470d61d81aaa138.
- Before_Failure.zip: 1,003,172 bytes; Git blob SHA-1 7c35f3ecde19dc5596fd22053be61924ef3d5318; SHA-256 d59b3084a0b51e26646cf08ffc9239d2ee440298e9799f079827a4939d31b365; 359 members; CRC/decompression/safe extraction PASS.
- Restored_Current.zip: 997,589 bytes; Git blob SHA-1 f01684a56e093a33a173b0965d1d7239c48f0936; SHA-256 9e012da1795cb9549413f78366c3bd6885c593e5a56e2fea10d4cf3fe810b214; 358 members; CRC/decompression/safe extraction PASS.
- Pair comparison: 340 identical, 18 changed, 1 before-only. Member inventory 717 rows. Archive content was not executed; no archived SQL applied.
- Evidence: ARCHIVE_MANIFEST.csv, ARCHIVE_MEMBERS.csv, ARCHIVE_PAIR_DIFF.csv, READY_TO_REUSE_FILE_AUDIT.csv, SOURCE_INTEGRATION_LEDGER.csv.
- READY_TO_REUSE path/blob audit: 4 exact, 2 differing target contents, 63 target paths missing. This does NOT mean every donor feature is absent; semantic review of all 69 rows remains incomplete.
- The legacy audit screen was adapted to active route /admin/audit with actual columns, same-tenant admin/manager SELECT RLS, no direct authenticated DML, search and filtered printing. Code SHA bb08320b690203f7f9b1ce65287e389e847c2dea passed Actions run 39154450426.
- IMPLEMENTED=YES; INTEGRATED=YES; TESTED=PASS on that exact code SHA. BROWSER-PROVEN=NOT PROVEN; PRODUCTION-PROVEN=NOT PROVEN. Production migrations=NOT RUN; Onyx vendor round-trip=NOT RUN.

## نقطة الاستئناف الوحيدة

- next_task_id = NASR1-READY-TO-REUSE-SEMANTIC-INTEGRATION-001
- Review each of 69 READY_TO_REUSE candidates against live app contracts and implement useful missing behavior only. Prioritize security/data correctness, commerce/inventory/import/Onyx, then finance/admin/analytics.
- Do not blind-copy old React Router screens or apply legacy SQL with DROP FUNCTION ... CASCADE. Do not invent historical invoices or demo data. No paid services.

## نتيجة NASR1-BOLT-RECOVERY-ARCHIVE-RECONCILIATION-001

- Source: Report-Engainall/report-insight-engine@b1ca62ec277ff9f55c8e850e0470d61d81aaa138.
- Before_Failure.zip: 1,003,172 bytes; Git blob SHA-1 7c35f3ecde19dc5596fd22053be61924ef3d5318; SHA-256 d59b3084a0b51e26646cf08ffc9239d2ee440298e9799f079827a4939d31b365; 359 members; CRC/decompression/safe extraction PASS.
- Restored_Current.zip: 997,589 bytes; Git blob SHA-1 f01684a56e093a33a173b0965d1d7239c48f0936; SHA-256 9e012da1795cb9549413f78366c3bd6885c593e5a56e2fea10d4cf3fe810b214; 358 members; CRC/decompression/safe extraction PASS.
- Pair comparison: 340 identical, 18 changed, 1 before-only. Member inventory 717 rows. Archive content was not executed; no archived SQL applied.
- Evidence: ARCHIVE_MANIFEST.csv, ARCHIVE_MEMBERS.csv, ARCHIVE_PAIR_DIFF.csv, READY_TO_REUSE_FILE_AUDIT.csv, SOURCE_INTEGRATION_LEDGER.csv.
- READY_TO_REUSE path/blob audit: 4 exact, 2 differing target contents, 63 target paths missing. This does NOT mean every donor feature is absent; semantic review of all 69 rows remains incomplete.
- The legacy audit screen was adapted to active route /admin/audit with actual columns, same-tenant admin/manager SELECT RLS, no direct authenticated DML, search and filtered printing. Code SHA bb08320b690203f7f9b1ce65287e389e847c2dea passed Actions run 39154450426.
- IMPLEMENTED=YES; INTEGRATED=YES; TESTED=PASS on that exact code SHA. BROWSER-PROVEN=NOT PROVEN; PRODUCTION-PROVEN=NOT PROVEN. Production migrations=NOT RUN; Onyx vendor round-trip=NOT RUN.

## نقطة الاستئناف الوحيدة

- next_task_id = NASR1-READY-TO-REUSE-SEMANTIC-INTEGRATION-001
- Review each of 69 READY_TO_REUSE candidates against live app contracts and implement useful missing behavior only. Prioritize security/data correctness, commerce/inventory/import/Onyx, then finance/admin/analytics.
- Do not blind-copy old React Router screens or apply legacy SQL with DROP FUNCTION ... CASCADE. Do not invent historical invoices or demo data. No paid services.

## نتيجة NASR1-BOLT-RECOVERY-ARCHIVE-RECONCILIATION-001

- Source: Report-Engainall/report-insight-engine@b1ca62ec277ff9f55c8e850e0470d61d81aaa138.
- Before_Failure.zip: 1,003,172 bytes; Git blob SHA-1 7c35f3ecde19dc5596fd22053be61924ef3d5318; SHA-256 d59b3084a0b51e26646cf08ffc9239d2ee440298e9799f079827a4939d31b365; 359 members; CRC/decompression/safe extraction PASS.
- Restored_Current.zip: 997,589 bytes; Git blob SHA-1 f01684a56e093a33a173b0965d1d7239c48f0936; SHA-256 9e012da1795cb9549413f78366c3bd6885c593e5a56e2fea10d4cf3fe810b214; 358 members; CRC/decompression/safe extraction PASS.
- Pair comparison: 340 identical, 18 changed, 1 before-only. Member inventory 717 rows. Archive content was not executed; no archived SQL applied.
- Evidence: ARCHIVE_MANIFEST.csv, ARCHIVE_MEMBERS.csv, ARCHIVE_PAIR_DIFF.csv, READY_TO_REUSE_FILE_AUDIT.csv, SOURCE_INTEGRATION_LEDGER.csv.
- READY_TO_REUSE path/blob audit: 4 exact, 2 differing target contents, 63 target paths missing. This does NOT mean every donor feature is absent; semantic review of all 69 rows remains incomplete.
- The legacy audit screen was adapted to active route /admin/audit with actual columns, same-tenant admin/manager SELECT RLS, no direct authenticated DML, search and filtered printing. Code SHA bb08320b690203f7f9b1ce65287e389e847c2dea passed Actions run 39154450426.
- IMPLEMENTED=YES; INTEGRATED=YES; TESTED=PASS on that exact code SHA. BROWSER-PROVEN=NOT PROVEN; PRODUCTION-PROVEN=NOT PROVEN. Production migrations=NOT RUN; Onyx vendor round-trip=NOT RUN.

## نقطة الاستئناف الوحيدة

- next_task_id = NASR1-READY-TO-REUSE-SEMANTIC-INTEGRATION-001
- Review each of 69 READY_TO_REUSE candidates against live app contracts and implement useful missing behavior only. Prioritize security/data correctness, commerce/inventory/import/Onyx, then finance/admin/analytics.
- Do not blind-copy old React Router screens or apply legacy SQL with DROP FUNCTION ... CASCADE. Do not invent historical invoices or demo data. No paid services.

## نتيجة NASR1-BOLT-RECOVERY-ARCHIVE-RECONCILIATION-001

- Source: Report-Engainall/report-insight-engine@b1ca62ec277ff9f55c8e850e0470d61d81aaa138.
- Before_Failure.zip: 1,003,172 bytes; Git blob SHA-1 7c35f3ecde19dc5596fd22053be61924ef3d5318; SHA-256 d59b3084a0b51e26646cf08ffc9239d2ee440298e9799f079827a4939d31b365; 359 members; CRC/decompression/safe extraction PASS.
- Restored_Current.zip: 997,589 bytes; Git blob SHA-1 f01684a56e093a33a173b0965d1d7239c48f0936; SHA-256 9e012da1795cb9549413f78366c3bd6885c593e5a56e2fea10d4cf3fe810b214; 358 members; CRC/decompression/safe extraction PASS.
- Pair comparison: 340 identical, 18 changed, 1 before-only. Member inventory 717 rows. Archive content was not executed; no archived SQL applied.
- Evidence: ARCHIVE_MANIFEST.csv, ARCHIVE_MEMBERS.csv, ARCHIVE_PAIR_DIFF.csv, READY_TO_REUSE_FILE_AUDIT.csv, SOURCE_INTEGRATION_LEDGER.csv.
- READY_TO_REUSE path/blob audit: 4 exact, 2 differing target contents, 63 target paths missing. This does NOT mean every donor feature is absent; semantic review of all 69 rows remains incomplete.
- The legacy audit screen was adapted to active route /admin/audit with actual columns, same-tenant admin/manager SELECT RLS, no direct authenticated DML, search and filtered printing. Code SHA bb08320b690203f7f9b1ce65287e389e847c2dea passed Actions run 39154450426.
- IMPLEMENTED=YES; INTEGRATED=YES; TESTED=PASS on that exact code SHA. BROWSER-PROVEN=NOT PROVEN; PRODUCTION-PROVEN=NOT PROVEN. Production migrations=NOT RUN; Onyx vendor round-trip=NOT RUN.

## نقطة الاستئناف الوحيدة

- next_task_id = NASR1-READY-TO-REUSE-SEMANTIC-INTEGRATION-001
- Review each of 69 READY_TO_REUSE candidates against live app contracts and implement useful missing behavior only. Prioritize security/data correctness, commerce/inventory/import/Onyx, then finance/admin/analytics.
- Do not blind-copy old React Router screens or apply legacy SQL with DROP FUNCTION ... CASCADE. Do not invent historical invoices or demo data. No paid services.

## نتيجة NASR1-BOLT-RECOVERY-ARCHIVE-RECONCILIATION-001

- Source: Report-Engainall/report-insight-engine@b1ca62ec277ff9f55c8e850e0470d61d81aaa138.
- Before_Failure.zip: 1,003,172 bytes; Git blob SHA-1 7c35f3ecde19dc5596fd22053be61924ef3d5318; SHA-256 d59b3084a0b51e26646cf08ffc9239d2ee440298e9799f079827a4939d31b365; 359 members; CRC/decompression/safe extraction PASS.
- Restored_Current.zip: 997,589 bytes; Git blob SHA-1 f01684a56e093a33a173b0965d1d7239c48f0936; SHA-256 9e012da1795cb9549413f78366c3bd6885c593e5a56e2fea10d4cf3fe810b214; 358 members; CRC/decompression/safe extraction PASS.
- Pair comparison: 340 identical, 18 changed, 1 before-only. Member inventory 717 rows. Archive content was not executed; no archived SQL applied.
- Evidence: ARCHIVE_MANIFEST.csv, ARCHIVE_MEMBERS.csv, ARCHIVE_PAIR_DIFF.csv, READY_TO_REUSE_FILE_AUDIT.csv, SOURCE_INTEGRATION_LEDGER.csv.
- READY_TO_REUSE path/blob audit: 4 exact, 2 differing target contents, 63 target paths missing. This does NOT mean every donor feature is absent; semantic review of all 69 rows remains incomplete.
- The legacy audit screen was adapted to active route /admin/audit with actual columns, same-tenant admin/manager SELECT RLS, no direct authenticated DML, search and filtered printing. Code SHA bb08320b690203f7f9b1ce65287e389e847c2dea passed Actions run 39154450426.
- IMPLEMENTED=YES; INTEGRATED=YES; TESTED=PASS on that exact code SHA. BROWSER-PROVEN=NOT PROVEN; PRODUCTION-PROVEN=NOT PROVEN. Production migrations=NOT RUN; Onyx vendor round-trip=NOT RUN.

## نقطة الاستئناف الوحيدة

- next_task_id = NASR1-READY-TO-REUSE-SEMANTIC-INTEGRATION-001
- Review each of 69 READY_TO_REUSE candidates against live app contracts and implement useful missing behavior only. Prioritize security/data correctness, commerce/inventory/import/Onyx, then finance/admin/analytics.
- Do not blind-copy old React Router screens or apply legacy SQL with DROP FUNCTION ... CASCADE. Do not invent historical invoices or demo data. No paid services.

## 2026-11-02 — shared data-fetch latest-request isolation

- EXECUTION_START_MAIN_SHA: 33b555faecbee3f9ec2515eec33e961617cc5c0c.
- CODE_ACCEPTANCE_SHA: a44a6fd21aff5a5e921bb14c8bcd1802c33b4b2a (parent is the recorded start SHA; fast-forwarded directly to main).
- ROOT_CAUSE: useFetch allowed overlapping asynchronous calls to commit out of order. A stale success could overwrite newer data; a stale rejection could overwrite the current error state; and an older finally block could clear loading while a newer request remained active.
- IMPLEMENTATION: src/lib/useFetch.ts now assigns a monotonically increasing request generation. Only the current generation can update data/error/loading. Dependency-effect cleanup invalidates in-flight work on dependency changes and unmount.
- REGRESSION_TESTS: src/test/useFetch-race.test.tsx — (1) stale response resolves before the current response and cannot modify data/loading, (2) stale rejection after current success cannot replace success or create an error.
- EXACT_SHA_CI:
  - Aghbari Commerce checks run 41466910936: SUCCESS on a44a6fd21aff5a5e921bb14c8bcd1802c33b4b2a. Unit tests, focused TypeScript, complete isolated PostgreSQL 17 migration/workflow checks, exact-head RPC inventory, targeted concurrency tests, backup/restore, lint, build, production-preview smoke, development smoke and browser price-visibility acceptance all succeeded.
  - P2 Playwright Critical Paths run 41466910834: SUCCESS on the same SHA. Public UI smoke and local Supabase order persistence/tenant-isolation browser acceptance succeeded. Hosted customer/order/tenant E2E job was SKIPPED by its external-auth infrastructure gate; it is not counted as PASS.
  - P1 Targeted TypeScript Assurance run 41466911047: SUCCESS.
  - P1 Secret Scan run 41466910883: SUCCESS.
  - Free Static Analysis run 41466910887: SUCCESS (Semgrep and both CodeQL jobs).
  - One-main-branch cleanup run 41466910831: SUCCESS.
- CHANGED_FILES: src/lib/useFetch.ts; src/test/useFetch-race.test.tsx.
- DELIVERY_STATUS: IMPLEMENTED=YES; MERGED_TO_MAIN=YES; UNIT_TESTED=PASS; POSTGRESQL_17=PASS; BUILD=PASS; P2_LOCAL_BROWSER=PASS; HOSTED_CUSTOMER_E2E=SKIPPED_EXTERNAL.
- DLV-001 remains OPEN: this verified shared hook regression does not complete the full live requirement-to-test mapping. Other DLV roll-ups remain at their independently evidenced statuses.
- NEXT_ACTION: continue the existing canonical unresolved-work pointer NASR1-READY-TO-REUSE-SEMANTIC-INTEGRATION-001; do not redo this request-generation fix unless a new regression appears.


## 2026-11-02 — Customer invoice PDF projection allowlist hardening

- EXECUTION_START_MAIN_SHA: `ff0c968a53d2c4f6b496e23d9c56207cffea57bd`.
- CODE_ACCEPTANCE_SHA: `d91c0566092f95ead112cf83fe46699ca9299b38`, committed directly to `main` using a non-force expected-SHA ref update. No feature branch or PR was created.
- ROOT_CAUSE: `parseCustomerInvoicePdfPayload` rejected a hidden `tier_label` but accepted arbitrary invoice and line fields when `financial_details_visible=false`. The current SQL RPC already omitted financial fields, but a regressed or malformed projection could still pass hidden subtotal/tax/total or line unit-price fields to the PDF builder.
- IMPLEMENTATION: `src/lib/customer-invoice-pdf-contract.ts` now applies explicit allowlists to the top-level RPC envelope, invoice, line and customer projections; rejects unexpected keys such as cost, margin, internal notes and tenant metadata; rejects invoice `subtotal/tax_amount/total_amount` and line `unit_price/line_total` while financial visibility is false; and keeps the existing tier-label visibility guard. The existing SQL projection and authorization logic were not changed.
- REGRESSION_TESTS: `src/test/customer-invoice-pdf-contract.test.ts` now covers each hidden invoice/line amount, authorized visible financial fields, unexpected cost/margin/internal fields, hidden tier data, foreign-tenant keys, malformed rows and malformed envelope metadata.
- EXACT_SHA_CI:
  - [Aghbari Commerce checks 41479784504](https://github.com/Report-Engainall/Nasr1/actions/runs/41479784504): SUCCESS on exact code SHA `d91c0566092f95ead112cf83fe46699ca9299b38`. Unit tests, focused TypeScript, full isolated PostgreSQL 17 migrations and acceptance, RPC inventory, finance/inventory/import and concurrency checks, backup/restore, lint, build, production-preview/dev smoke and browser price-visibility checks all completed successfully.
  - [P2 Playwright Critical Paths 41479784538](https://github.com/Report-Engainall/Nasr1/actions/runs/41479784538): SUCCESS on the same SHA. Public UI smoke and local Supabase/Chromium acceptance passed for order persistence, cross-tenant denial, lost-response checkout replay, return/credit memo, Onyx XLSX export, finance/task printing, customer-manager authorization, financial privacy/audit, and device-session management. The separate hosted customer/order/tenant E2E job was SKIPPED by its external-auth gate and is not counted as PASS.
  - [P1 Targeted TypeScript Assurance 41479784461](https://github.com/Report-Engainall/Nasr1/actions/runs/41479784461): SUCCESS.
  - [P1 Secret Scan 41479784423](https://github.com/Report-Engainall/Nasr1/actions/runs/41479784423): SUCCESS.
  - [Free Static Analysis 41479784430](https://github.com/Report-Engainall/Nasr1/actions/runs/41479784430): SUCCESS (Semgrep, TypeScript AST proxy and both CodeQL jobs).
  - [One-main-branch cleanup 41479784772](https://github.com/Report-Engainall/Nasr1/actions/runs/41479784772): SUCCESS.
- CHANGED_CODE_FILES: `src/lib/customer-invoice-pdf-contract.ts`; `src/test/customer-invoice-pdf-contract.test.ts`.
- OPEN_PRS: #407 remains open and mergeable but is scanner-only; #351 remains open and non-mergeable. Neither is part of this product change.
- DELIVERY_STATUS: PDF boundary hardening IMPLEMENTED=YES; MERGED_TO_MAIN=YES; UNIT_TESTED=PASS; POSTGRESQL_17=PASS; BUILD=PASS; LOCAL_SUPABASE_PLAYWRIGHT=PASS; HOSTED_CUSTOMER_TENANT_E2E=SKIPPED_EXTERNAL. DLV-005 remains PARTIAL and no DLV roll-up is closed. Production deployment/hosted workflows remain unproven.
- ACCOUNTING_RECONCILIATION: The main-tree database acceptance script already contains `FIN-LEDGER-STAFF-DRAFT-DENIAL-001` for `create_general_journal_draft` (SQLSTATE 42501 and unchanged journal/line/audit snapshots); Core passed this test on the exact SHA. Do not recreate it. DLV-008 still lacks an integrated multi-invoice allocation model and approved FX source/rounding policy; no rate or financial posting rule is to be invented.

## نقطة الاستئناف الحالية

- `CURRENT_MAIN_CODE_SHA=d91c0566092f95ead112cf83fe46699ca9299b38`.
- `NEXT_TASK_ID=DLV-008-SAME-CURRENCY-MULTI-INVOICE-ALLOCATION-001`.
- NEXT_ACTION: design and implement payment-header/allocation semantics atomically across invoice locks, idempotency, tenant/customer/currency constraints, audit and statement/PDF/export aggregates; add PostgreSQL concurrency and negative-case tests before wiring the finance UI. Keep FX conversion out until a trusted rate source and approved rounding policy are supplied.
- EXTERNAL_BLOCKERS: hosted customer/order/tenant E2E credentials; production deployment and production backup/restore authorization; live Onyx target receipt/sandbox; official WhatsApp Business API account/credentials; any live external AI provider quota confirmation.

## نتيجة NASR1-BOLT-RECOVERY-ARCHIVE-RECONCILIATION-001

- Source: Report-Engainall/report-insight-engine@b1ca62ec277ff9f55c8e850e0470d61d81aaa138.
- Before_Failure.zip: 1,003,172 bytes; Git blob SHA-1 7c35f3ecde19dc5596fd22053be61924ef3d5318; SHA-256 d59b3084a0b51e26646cf08ffc9239d2ee440298e9799f079827a4939d31b365; 359 members; CRC/decompression/safe extraction PASS.
- Restored_Current.zip: 997,589 bytes; Git blob SHA-1 f01684a56e093a33a173b0965d1d7239c48f0936; SHA-256 9e012da1795cb9549413f78366c3bd6885c593e5a56e2fea10d4cf3fe810b214; 358 members; CRC/decompression/safe extraction PASS.
- Pair comparison: 340 identical, 18 changed, 1 before-only. Member inventory 717 rows. Archive content was not executed; no archived SQL applied.
- Evidence: ARCHIVE_MANIFEST.csv, ARCHIVE_MEMBERS.csv, ARCHIVE_PAIR_DIFF.csv, READY_TO_REUSE_FILE_AUDIT.csv, SOURCE_INTEGRATION_LEDGER.csv.
- READY_TO_REUSE path/blob audit: 4 exact, 2 differing target contents, 63 target paths missing. This does NOT mean every donor feature is absent; semantic review of all 69 rows remains incomplete.
- The legacy audit screen was adapted to active route /admin/audit with actual columns, same-tenant admin/manager SELECT RLS, no direct authenticated DML, search and filtered printing. Code SHA bb08320b690203f7f9b1ce65287e389e847c2dea passed Actions run 39154450426.
- IMPLEMENTED=YES; INTEGRATED=YES; TESTED=PASS on that exact code SHA. BROWSER-PROVEN=NOT PROVEN; PRODUCTION-PROVEN=NOT PROVEN. Production migrations=NOT RUN; Onyx vendor round-trip=NOT RUN.

## نقطة الاستئناف الوحيدة

- next_task_id = NASR1-READY-TO-REUSE-SEMANTIC-INTEGRATION-001
- Review each of 69 READY_TO_REUSE candidates against live app contracts and implement useful missing behavior only. Prioritize security/data correctness, commerce/inventory/import/Onyx, then finance/admin/analytics.
- Do not blind-copy old React Router screens or apply legacy SQL with DROP FUNCTION ... CASCADE. Do not invent historical invoices or demo data. No paid services.


## P3 LIVE EXECUTION OVERRIDE — 2026-11-06 — DECISION LIFECYCLE + DEFERRED ASSISTANT

- Main SHA at this cursor update: `90c8791458f08e46d0bd080890e381d8dcd5a291`; source-code cursor: `bfb053715498d4fb09a5e45247b35dc8ef8127d4`.
- Latest P3 source delivery: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`. Detail: `docs/execution/P3_CHECKPOINT.md`, addendum `REF-DECISION-DEFERRAL-RESUME-AND-ASSISTANT-001`.
- Section 52: repaired `20261105270000_intelligence_decision_memory.sql` at `fe035887434a417b6c8c95a163475348273a2eaf`; one save function, one fetch function, complete expected-receivables metric continuation and currency validation; unsafe variance arithmetic is withheld at `e61b5ed78f691cb231081f16736ed0630ef6f473`.
- Decision lifecycle: reasoned manager/admin `IN_REVIEW → DEFERRED → IN_REVIEW` via separate versioned/idempotent commands, append-only event and audit history. Deferral/resubmission migrations are source-only and await authorized non-production database acceptance.
- Section 57: `DECISIONS_DEFERRED` added to Arabic assistant planning/resolution and state-count display through existing `fetch_decision_outcomes`; historical windows remain unsupported.
- Central matrix rows updated: `REF-DECISION-MEMORY-BOOK-001`, `REF-DECISION-OUTCOME-LIFECYCLE-001`, `REF-NL-DECISION-OUTCOMES-001`; matrix commit `b2b38323addd291156e8da03b064d2f1f69de632`.
- No P1-owned workspace, app shell, task center or commerce route was changed. Section 61 quality-review form still requires P1's mount.
- No test/build/lint/typecheck/CI/browser/Bolt/database application/Preview/Vercel/production operation was executed in this body-only pass. No PASS, runtime proof or production readiness is claimed.
- No weighted remaining-P3 denominator was reconciled; no 95% claim is made. Prior P1/P2/Bolt dependencies remain open.

### Current P3 next action

`P3-SECTION-52-63-INDEPENDENT-GAPS-002`: continue only independently implementable, source-backed P3 gaps from the canonical intelligence reference; do not rebuild existing Section 50–63 engines, do not change P1/P2-owned integration files, and preserve migrations as source-only until the authorized database workflow is available.


## P3 LIVE EXECUTION OVERRIDE — 2026-11-06 — NOTIFICATION DELIVERY POLICY AUDIT

- Main SHA at checkpoint: `41626b93cbb32fc2e52cb32133c8e8065cb6e35b`.
- P3 leaf: `REF-NOTIFICATION-DELIVERY-AUDIT-001`, canonical Section 59.
- Added the payload-free `createNotificationDeliveryAuditMetadata()` contract in `src/lib/intelligence/personalization-governance.ts`; it recomputes the exact delivery-policy decision and rejects tampering before producing attempt-scoped metadata. It can reference a single matching external consent ID/version while omitting destination, email/phone, message content and financial/customer payload.
- Fail-closed hardening rejects malformed consent collections and invalid recipient context as REVIEW, and refuses malformed/tampered audit input.
- Exact source commits: `66396cffebeeabec964a66c325a6368930051170`, `2ed055480c1f4c58aac538449aeb8d8d8423b235`, `ddd1666e72f6d4ad2329789560e5c717fc7bc864`; final engine blob `91697a41adae66f09506e079c95a832ef27bc96d`.
- Focused source tests added in `personalization-governance.test.ts`; commits `357028bf17819a551a926afcecace454243789f7`, `a004a3b0ff7beff7582d2b1227da772c945dec90`, `58be8bf4b1155165f90f55c22d52cc2421962243`; final test blob `98780d383a3a4e2238aee6d522af6b11b06a1015`. Authored but not run.
- Acceptance leaf added to the existing central matrix: `REF-NOTIFICATION-DELIVERY-AUDIT-001`, commit `fe331f264281f43c2710b4b4611c1d34724bd011`.
- Ownership: P1 still owns mounting `PersonalizationPrivacyPanel`; P2 owns the atomic audit writer and sender enforcement. This P3 contract does not dispatch, persist consent, write database rows or prove the sender is wired through policy.
- No tests/build/typecheck/lint/CI/browser/DB/Bolt/Preview/Vercel/production operation was run; no PASS or production claim. External email/WhatsApp/SMS remains disabled/unproven until consent/audit/sender integration and provider receipt are accepted.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.

### P3 next action

`P3-SECTION-52-63-INDEPENDENT-GAPS-005`: continue the next independently implementable source-backed Section 53–63 item, without touching P1 routes or P2 sender/persistence paths.


## P3 LIVE EXECUTION OVERRIDE — 2026-11-06 — EVIDENCE SOURCE COMPARISON

- Main SHA at cursor update: `d09f7ba540efdf74874e6a9af9f77f598a7ca920`.
- P3 leaf: `REF-EVIDENCE-SOURCE-COMPARISON-001`, canonical Section 56.
- Added deterministic `compareEvidenceMetricSources()` and Arabic `EvidenceSourceComparisonPanel`. It preserves two values/source timestamps separately; computes a difference only for same key/unit/currency/UOM/period/as-of/formula and independently VERIFIED/COMPLETE/ACCEPTABLE evidence; otherwise returns NOT_COMPARABLE or WITHHELD. No average or source write.
- Engine final blob: `455b05d48c81f430efcad118bbde8179b22ce9e5`; component blob: `066119a863c9d4d16ea193a25645ca6504ee5f98`; engine tests blob: `6a268fc838eb8d2298c495db8939daebcd0661ef`; UI tests blob: `56e0ef43c8bdcd2d282c69485defabefb1b16a6a`.
- Source code commits: `e71e4562c924af9b0c4be3184019fb3c0bc6bd34`, `a3089b9ec6786a4c48d2e17c25b364156f081938`, `17bdd9065698f28e2ef46b7ff908a0c8b48ef0d7`, `5963ee490af24188d7399d8eff97ff78c5192333`, `255e7e540fa52ceb3b3e04b794e2c7eaee227e28`, `2ff9958c4f8f6750838897a5f8009bde2cc54123`, `9dc03531d7266e1fa93da7b42607349f4a44081b`.
- Handoff appended to existing P1 component contract: `52e4c1804e9f0291ef0a19e659e43b117fa2770d`. Matrix row `REF-DATA-RELIABILITY-EVIDENCE-PASSPORT-001` updated at `4e8b58bf1d496ec5880a649802c9c36fbef3d808`.
- P1 still must mount the component beside the existing Evidence Passport. Persisted reconciliation disposition/audit remains P2-owned. No P1 routes/workspace or P2 persistence path changed.
- Tests authored but not run; no build/typecheck/lint/CI/browser/DB/Bolt/Preview/Vercel/production action was performed. No PASS/runtime/production claim.
- Status: `IMPLEMENTED_ON_MAIN / P1_MOUNT_PENDING / ACCEPTANCE_PENDING`.

### P3 next action

`P3-SECTION-52-63-INDEPENDENT-GAPS-007`: continue only a remaining independent P3-owned source-backed Section 53–63 requirement; preserve the comparison/page/tenant scope and do not add a parallel reconciliation writer.


## P3 LIVE EXECUTION OVERRIDE — 2026-11-06 — PROCESS COMPARABLE WINDOWS

- Main SHA at cursor update: `0e1d7e09a7f23062190e3051629e3de726ecbc94`.
- P3 Section 54 leaf: `REF-PROCESS-COMPARABLE-WINDOWS-001`.
- `buildProcessBottlenecks()` now calculates before/after deltas only when the baseline is strictly earlier than the current window and both inclusive UTC periods have the same duration. Otherwise, current findings remain available but all period comparisons are withheld with a clear reason.
- Code commit `043e1697489b8d6ecc1af7a8c64bb7898f53b823`, final engine blob `597ac5476df3b9be0f04b4ba06317df9db1b9431`. Tests authored at `src/lib/intelligence/process-bottlenecks.test.ts`, commit `a8a3b0c2923eba508723d3cfc984f20a1eca4317`, blob `111bf261a0727e1354c1fdb3090ca235d5873855`; not run.
- Existing matrix row `INT-PROCESS-001` updated at `780f1ea0622972e4e622e397bda4e2ca11eec44f`; P3 checkpoint `0e1d7e09a7f23062190e3051629e3de726ecbc94`.
- No P1/P2-owned paths, DB migrations, queries or routes changed. No employee/causal attribution was added.
- No tests/build/typecheck/lint/CI/browser/DB/Bolt/Preview/Vercel/production operation was performed; no PASS/runtime claim.
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.

### P3 next action

`P3-SECTION-52-63-INDEPENDENT-GAPS-008`: proceed to another independent, source-backed Section 53–63 requirement; preserve the equal-period comparison guard.


## P3 body update — 2026-11-06 — REF-DECISION-MEMORY-PAGED-READ-001

- Latest P3 code-bearing delivery on official `main`: `23be2d51ce0c6cab19fad18ff0be16ca058e70b0`; latest P3 checkpoint: `3633af43382ec91a9e98ec08960ad317d530de23`.
- Section 52/57 Arabic decision-memory reads now page through the existing authenticated `fetch_decision_outcomes` RPC in batches of 100, up to 5,100 records. Completion requires stable totals, exact page sizes, unique IDs and an unchanged first-page fingerprint. Any inconsistent read or source population over the bound remains `PARTIAL`.
- Decision-memory composition receives page-coverage certainty; it cannot report VERIFIED merely because a returned item count happens to equal the server total after a consistency failure. DecisionMemoryBook presents 25 cards per view while precedent search operates over the entire loaded collection.
- Code commits: `fd8e4f3d5cf35bdcc4ced4e6378913c40414f12d`, `2aa90f254aa4d8b05ad18f4a926a858f4072d492`, `a630a85b813e586f4ecd613c5efb95fe24c8a10b`, `22dd4ed30c4d08e4290d94cc6e6abc1dc2a6343c`, `4763dae8c959efa304f388d1aee52d982c4f8ebb`, `0e436a9734b04e55010915aee266ca3407b9a17b`, `23be2d51ce0c6cab19fad18ff0be16ca058e70b0`.
- Existing matrix leaf `REF-DECISION-MEMORY-BOOK-001` updated in place at `4805bff266e815cf6335d31694af25bc3ae7610c`; P3 checkpoint `docs/execution/P3_CHECKPOINT.md` and execution log are maintained separately.
- No migration, new RPC, new table, P1-owned route/workspace, P2 persistence path, production database, paid provider, AI quota or Vercel credit was used. No tests/build/typecheck/lint/CI/browser/E2E/DB/Bolt operation was run; no PASS/runtime/production claim.
- Next P3 work remains constrained by source evidence: additional operational decision metrics require persisted pre-change baselines and same-tenant post-change evidence with matching metric formula, units/currency, period and source lineage. Bolt must later verify page authorization, tenant isolation, consistency guards, older-page precedent selection and no side effects on this exact main lineage.


## P3 follow-up — decision memory empty-state semantics — 2026-11-06

- Commits `abbcb4701bde27621abd26a72466b36404bf20fc` and `3528578d591d27329234c515b2ffdc16db91392e` distinguish an authorized, fully covered zero-decision result (`EMPTY`) from source failure (`UNAVAILABLE`) and incomplete coverage (`PARTIAL`).
- P3 checkpoint commit: `35a24e0200e1051fcc6ae8bc874a9b67659bb47a`; matrix follow-up: `dbc43cd1e3b7c0e6a1a69cdde314694f2082c671`.
- No database, migration, RPC, P1 route, paid provider, Vercel credit or runtime/test operation was used. Acceptance remains pending.


## P3 body update — 2026-11-06 — Section 53 shift actions connected

- P3 code delivery: migration `dc492566a0c97e06b3389a7605a4b965b150dbc4`; client commits `b1de680dd84170d924ad15430e7f1bedf508a2bd`, `44fd4cfb31c4cac312f8f924c2adb37c8ac92d9a`; UI commits `64c0b2d2223f0ad14b41dfdf1952357756aea761`, `adb06cda0bc8ecb3c8faac034af5676c1d74a312`, `233640c0e58e93baee375044d873947c742952d4`.
- The existing `ShiftOperationsCenter` now has server-confirmed actions for opening/operational-closeout snapshots, per-currency physical cash counts, outgoing-owner/manager handover recording and incoming-owner acceptance. Handover reference lookup is a new additive RPC restricted to the incoming owner; acceptance remains the existing append-only server command.
- Retry keys stay stable across ambiguous outcomes; edited payloads reset the key. UI does not post a journal, payment, inventory mutation, task-status change or financial close.
- P3 checkpoint: `8cfaaa55352d1e1d07f00dd564839393b2ffeff0`; existing matrix leaf `INT-SHIFT-001` updated at `3319c21e9919a5f9e5f8df0b85e2cb25e862d0b7`.
- Migrations `20261106010000_intelligence_shift_operations.sql` and `20261106180000_intelligence_shift_handover_acceptance_lookup.sql` remain source-only. No tests/build/typecheck/lint/CI/browser/DB/Bolt/Preview/Vercel/production operation was run; no PASS/runtime/production proof is claimed.


## P3 follow-up — Section 53 start-next-shift action — 2026-11-06

- Extended the P3 `ShiftOperationsCenter` with a role-gated start-next-shift form using the organization time zone and current authorized shift ID from the source DTO; business date and label are explicit user inputs.
- Calls the existing `start_operational_shift` RPC with `previousShiftId` and a retained caller-side idempotency key. It creates a linked next shift but does not close the previous shift or post any financial/inventory movement.
- UI commit: `c7b52a0eb4f6b2b6c49aa0bb10710de63aa67c78`, component blob `bee0642ccad9d38f73312450fb8dba527a87a7c5`.
- Matrix `INT-SHIFT-001` updated at `57655ad7c359ace1747aa4990b28daca36e71509`; P3 checkpoint follow-up `3c6aeaefc980c295e43354c286a789d8bac13563`.
- No tests/build/runtime/database/Bolt/Preview/Vercel/production operation was run; migration application and exact-SHA acceptance remain pending.


## P3 follow-up — first-shift bootstrap from empty workspace — 2026-11-06

- The Arabic assistant now preserves the typed shift query plan on a confirmed shift-workspace `NOT_FOUND` result and renders `StartFirstOperationalShiftForm`; it does not show this action for denied, unavailable or malformed-source responses.
- The form requires explicit IANA organization time zone, shift label and business date, reuses the existing tenant-scoped `start_operational_shift` command with an idempotency key, and refreshes the same assistant query only after a server receipt. No device time zone is inferred and no prior shift is closed.
- Commits: `42c953e5f38764eff2e51a8a1acf8ee2440b01f4`, `ea3d0fb1c3a931b3cf5367404926b6123ad5a998`, `b855a403b7040a8fe9cd55fa17917418dee17847`. Matrix `INT-SHIFT-001` updated at `76ed7934bfc6de85d3fd30ffa881cee54e94db7a`; P3 checkpoint at `37762f2e4a1d649ad4a1de9c2c8fd337c089d5b5`.
- No new database contract was introduced for the form; existing Section 53 source migration remains unapplied pending authorized non-production acceptance. No tests/build/runtime/DB/Bolt/Preview/Vercel/production operation was run.


## P3 body update — 2026-11-06 — Section 57 sales-order status query

- Added a tenant-scoped, active-staff-only aggregate RPC for sales-order status counts. It returns no customer/order identities, amounts, line items or payment details; null/future status values remain a separately counted PARTIAL population.
- The Arabic assistant now recognizes explicit customer-sales-order questions, asks for clarification when generic "orders" could mean purchase orders, refuses unsupported historical windows, and renders overview/open/processing/shipped/cancelled counts from the fixed aggregate source.
- Code commits: migration `d7876f7cb7aff2dea08f6f570219ef9309b43a66`; strict engine `cc3cffec727464c34612a17b7873cd87583f3004`; client `a8e19dafa119056128423424c019f06b5080a3e9`; planner `f3921721d4623d63395d04885492bff82f8a694a`; client route `09bdf840e915236638a8790d870c50e017fb6db0`; Arabic UI `ef1717bf8a0f1b9ae248dffb511defbf1ef1ea74`.
- Acceptance row `REF-NL-ADMIN-ASSISTANT-057` updated at `eec22f0d982765afc40b3a7c7bdb55e79b8f237a`; P3 checkpoint appended at `263928a9bff577c5d4684e0619c493ad78204377`.
- Migration remains source-only. No tests/build/typecheck/lint/CI/browser/DB/Bolt/Preview/Vercel/production operation was run; no PASS/runtime/production claim.


## P3 body update — 2026-11-06 — Section 55 promotion overlap review

- Added a deterministic, read-only review over the existing commerce-policy catalog. It flags only potential promotion pairs where both registry/source windows overlap and an explicit same product ID or same category ID is shared, with both source fingerprints unchanged and both sources active.
- Unchanged facts only: the review does not infer discount stacking conflict, choose which priority executes, activate/deactivate policies or modify prices, credit, inventory or the registry.
- Uncertain source fingerprint/status/date, malformed/mixed/empty product-category scope and cross-dimension comparisons remain withheld; an incomplete 200-row catalog remains PARTIAL.
- Engine commits: `279073a02c636475082bfb1e5f42257b66f50d74`, hardening `29ab0ec2afa8353bc433e5e935ccf87ff52e5041`; existing policy panel integration `339a6abc51d193f3d34cd5ad8a749b3a4196d9cb`, label hardening `0a8e43444891d34f1fbc9f3d715d9b48c9ae6b42`.
- Matrix `INT-POLICY-001` updated at `296c2b64973d9ad446b00ea2b08a95c010f953b2`; P3 checkpoint appended at `fdf7ea3e9887b6dbd70c0cf511082d08a304c83a`.
- No tests/build/typecheck/lint/CI/browser/DB/Bolt/Preview/Vercel/production operation was run. Status: IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING.


## P3 body update — 2026-11-06 — Section 50 product performance added to existing growth radar

- Added source-only tenant staff RPC `fetch_product_performance_growth_aggregate()` in migration `20261106200000_product_performance_growth_aggregate.sql` (commit `bbd487b4025d3eb302c6caa952d42073677234c2`). It measures same-tenant order-line quantities and distinct qualifying orders by product/UOM across current and immediately preceding equal-length UTC periods. No customer/order identity, amount, price or row-level detail leaves the aggregate source.
- Added strict client `src/lib/intelligence/product-performance-growth-client.ts`: commits `224af6d3b6d777c999a4439aa430b445f08f14f9`, `9854f7e73e088b47ad048bb39cc2f3d6e77b6ea3`, `58f2bd52d9611019fb0a455bb39a0b8750d31323`, `0558c2b1f5a5f0da854e4b243326a3590b523c8e`.
- Strengthened the existing growth engine zero-period sample and exact metric/formula/UOM compatibility gates: `61eb5ca932394b34c449fa196600c0e5cb805449`. It can now identify genuine new activity from a verified zero baseline and decline-to-zero while preserving the five-order minimum for non-zero samples.
- Combined the source with the existing customer retention growth inputs and the same `buildGrowthOpportunityRadar()`: `79ee40119bd306b29044ca51fe7c1ba167327390`, `a5656010c4f719fc498b70375a00ec4c578bd208`, `4fb9da37286ccd1757a45aacdc1683a5f0b7106f`, `3a3d98a0767345eb7c40c7e8c514bdda141b5f11`.
- Arabic UI displays product-source status, product/UOM population counts and unit-withheld count. A no-opportunity claim is shown only when the combined source/evidence status is VERIFIED: `b367eb50c2cf2f1183f25c60218c1efd966ea74d`, `22cfe6fdcd78f81de65ff8f555734617ea8febac`.
- Matrix leaf `REF-NL-GROWTH-RADAR-READ-001` updated in place at `71793af7877ecceb0641a0f858a130bfeb130116`; P3 checkpoint appended at `080319dd2608765853c762363b8cb8929cb5005a`.
- The product SQL migration remains unapplied/source-only. No tests/build/typecheck/lint/CI/browser/E2E/DB/Bolt/Preview/Vercel/production operation was run. No PASS/runtime/production claim. Quote conversion remains unsupported without a persisted quote-to-order link; unavailable-product demand remains unsupported without a retained search-event source.


## P3 body update — 2026-11-06 — Section 51 product invoice concentration

- Added finance-authorized, same-tenant product revenue-concentration aggregate from issued customer invoice lines, net of only same-line posted return credit memos. Results stay separated by currency; missing product links, invoice lines, mismatched/over-credited memos and non-positive denominators withhold net amount/concentration rather than fabricate ratios.
- Added strict client with formula/version/count/coverage/period/as-of checks; timestamp comparison is by instant. Existing BusinessHealthMap consumes the new source and exposes a dedicated calculation state. The assistant reads it in parallel with the existing inventory/cashflow/retention sources; denied/unavailable source does not erase other map components but keeps the overall map under review.
- Key commits: SQL `bbd8255bffe167cfa967ed7a4096748bd62a3fe5`; SQL hardening `cccf643182face731eac3fff115f35b79f5ae7fa`, `841e5d5833ceea93260ec9a3b2acf14a0e3ddb7a`; client `c0c3659e705a25ff24e848c818b5ca574f48cf70`, `da0d0dcd6083b7dfac064d6a36dbef402a3d2848`, `0a5969993e5047e501602c22dfa82352e05e59d7`; map engine `38ad8b3476f7da603cb251e9c0adad6a620eb50f`, `279065411c40c83488a760500aade3223226f5e3`; assistant `3a34cd32a77bed51d4cbc0a0ecb1624aaec2146c`; map UI `dc8f0d3936df3f0b60c674bf5ad8486c61c11bfb`.
- Matrix leaves `REF-BUSINESS-HEALTH-MAP-001` and `REF-NL-BUSINESS-HEALTH-ASSISTANT-001` updated at `3e754b58984fddbc546f9a4d3218441253df458d`; P3 checkpoint `103599e30692d6114ec0dc44409807c207bd81ed`.
- Migration source-only. No tests/build/typecheck/lint/CI/browser/E2E/DB/Bolt/Preview/Vercel/production operation was run; no PASS/runtime/production claim.

## P3 state update — 2026-11-06 — supplier payable concentration trend

- Main code commit: a632ff99e1cd3f2e478cbb81872bb8033e586e80 (based on P1 descendant f8f4b10c66b0a86bc0b50a4f5d227af1c42d567b); later P1 work was preserved by appending documentation on current main.
- Section 51 BusinessHealthMap now compares top-five concentration of source-linked POSTED supplier receipt payable credits across the current and immediately preceding equal-length UTC period, by currency, using one identical asOf.
- The assistant/UI disclose both periods and percentage-point movement; no cash/settlement, complete supplier spend, closing payable or same-five-suppliers inference is made. Missing/incomparable currencies remain withheld; partial results remain PARTIAL.
- Source files: business-health-map.ts, business-health-assistant-client.ts, BusinessHealthMap.tsx, new supplier-payable-concentration-trend.ts and its tests.
- Exact blob SHAs: b50bc2b8014adb81d247c8c36aa207660a63fa22, 3a3f133221ba0c34c8e68ebca1fad07e332aed31, a7601662d91125757b881434a8b677b050cac7b9, 30271edd3eb20b5b7f195e1b29735a4758f10b2c, a2686cb1fde5a3779bf981c16647493d36c22366.
- Status: IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING. Tests authored but NOT run. Existing 20261106220000_business_health_supplier_posted_payable_activity.sql remains unapplied; no DB/runtime/production operation performed. No PASS claim.

## P3 state update — 2026-11-06 — decision outcome calibration

- Code commit cd64707787b8506a28614c215a856563e7080bf0 extends Section 52 decision review drafts with calibration statistics across verified measured outcomes sharing an exact rule version and metric/formula context.
- Added arithmetic reconciliation for supplied difference/percentage; inconsistent outcomes are excluded. Outputs include signed mean/median, mean absolute difference, relative deviation only for nonzero baselines, and above/below/equal counts.
- UI explicitly avoids quality and causal claims. Human approval/simulation remains mandatory; no automatic rule or business mutation.
- Files: src/lib/intelligence/decision-memory.ts; src/components/intelligence/DecisionMemoryBook.tsx; src/lib/intelligence/decision-memory-search.test.ts.
- Blobs: e16be29136bba9ce7a40ab304ee9dec9f34ed130; e355254b8f3b51be2b54b28f5b00bf495c8d7c3a; da72d66f89ea5dd46b0fa6b6e55eee5750b267aa.
- Status: IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING. Tests authored but NOT run; no build/runtime/DB/production acceptance. No PASS claim.

## P3 state update — 2026-11-06 — Section 56 evidence comparison

- P3 code commit c2e358dce286c49c91157c9d0a4d0ec2d1a06e75 fixes cross-source asOf equivalence by parsed instant, not timestamp text formatting.
- Added source-to-measurement age (milliseconds) to source references and duration presentation in EvidenceSourceComparisonPanel. Invalid/future timestamps remain unavailable; no stale label without a source SLA.
- Files: evidence-source-comparison.ts; evidence-source-comparison.test.ts; EvidenceSourceComparisonPanel.tsx.
- Blobs: bb666a0438706859704a55aa9d44f439d4cdcd53; 5cffc6dc7cb5616688d558b579a9e3fda449be65; ea49c1959acedf96ff6ded44f03108314687a123.
- Status: IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING. Tests authored but NOT run; no runtime/DB/production claim.

## P3 state update — 2026-11-06 — Section 54 process bottleneck evidence guards

- Code commit 07685959ba93f96b31daeb0acb625c3b5ff7518d hardens process-bottleneck parsing: duplicate metric identity, out-of-period completion timestamps, P90 below median, future queue start and inconsistent queue age are rejected.
- Before/after comparisons now explicitly disclose low current/baseline samples and stages missing from either period; missing stages are not zero-filled.
- Files: src/lib/intelligence/process-bottlenecks.ts; src/lib/intelligence/process-bottlenecks.test.ts.
- Blobs: a999aef73f201b5c242eb8fa4761143a3ebeb4a8; e7ac0eca0df3e1713922cff6cd62ecd60ade3870.
- Status: IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING. Tests authored but NOT run; no SQL/build/runtime/DB/production acceptance.


## P3 state update — 2026-11-06 — daily decision board and account privacy center

- Code commit: `1cedea3670f24596abca76744c30703d575aeac7`; parent `7181d46a5f8397fc9c258596f021e8ec654a3014`. The P1 liquidity-evidence update on the parent was preserved; no changed-path overlap was found before the expected-SHA update.
- Section 52: added `DailyDecisionBoard` and mounted it in the existing Arabic assistant `DECISION_MEMORY` response. It uses only validated persisted decision-memory records, prioritizes overdue review and current lifecycle stage, displays recorded recommendation reason, problem/risk, facts/hypotheses, source evidence, owner, review date, and verified expected-versus-measured metric comparison. It reuses the existing audited DecisionOutcome lifecycle controls and exposes the deferred-to-review path correctly.
- Contract boundary: persisted DecisionOutcome/Memory does not store P0–P3 priority or a separate numeric impact for every saved outcome. The board marks those fields as unavailable and does not invent values. Current sorting is supported follow-up order (overdue date, state, verified deviation), not the full P0–P3 engine priority ranking. P2 DTO/schema extension is still required for that portion.
- Section 59: mounted `PersonalizationPrivacyPanel` inside authenticated `/profile`; added `AccountPersonalizationSettings`, strict account-scoped client and source migration `20261107000000_profile_personalization_preferences.sql`. Preferences are saved by the authenticated profile's RPC with expected timestamp concurrency and server-side validation. Defaults are IN_APP only, external processing disabled, role-based personalization disabled and UTC quiet-hours until the user changes it.
- Consent display reads only the active account's typed consent records; destination identifiers are masked. Consent rows have no browser write grants. External capabilities are currently false for EMAIL/WHATSAPP/SMS; no provider is enabled and no consent is inferred. The external-processing preference is an additional gate, not consent to any provider/destination.
- P2 boundary remains OPEN: notification sender/outbox has not been connected to the new preference RPCs and existing policy audit metadata; verified destination and explicit consent capture/provisioning are also not added. The screen states reasons and fails closed but does not claim live external delivery enforcement.
- Source paths: `src/components/intelligence/DailyDecisionBoard.tsx`; `src/components/intelligence/NaturalLanguageAssistant.tsx`; `src/components/intelligence/DecisionOutcomeLifecycleControls.tsx`; `src/components/intelligence/PersonalizationPrivacyPanel.tsx`; `src/components/AccountPersonalizationSettings.tsx`; `src/lib/intelligence/personalization-governance.ts`; `src/lib/intelligence/personalization-preferences-client.ts`; `src/routes/profile.tsx`; migration `supabase/migrations/20261107000000_profile_personalization_preferences.sql`.
- Exact changed blobs: DailyDecisionBoard `c7199ebd582dc33aa7ddffcbe0704188e7474273`; assistant `29b257fefbf3b1849e9541cca911cefb2bf52397`; lifecycle controls `6774df94264df1f105d4d365db9a94707775012b`; privacy panel `8e13f04ab0fe4c09c6f7d1d2c15d7c50fa7cf54d`; account wrapper `7d8c478995942c15495810a9053254c1fbb25827`; preferences client `40f803fb40ad98bf17fc58f264df6e04c72d74bf`; governance `f0e287a82ecdcc19849816832d38d915af5baf30`; profile route `bb0d02604286b023dfc73923d2310a272bc85f3a`; migration `17b06495f833770b30c3ed5bd3136074407877f5`.
- Status: IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING. The preference migration is source-only/unapplied. No tests/build/typecheck/lint/CI/browser/DB/Bolt/Preview/Vercel/production operation was run; no PASS/runtime/production claim.

### Next P3 action
Continue the next unimplemented intelligent product-body function from the latest P3 checkpoint. Do not reopen decision-board UI or privacy preference storage unless P2 adds the missing outcome priority/impact contract or sender/consent dependencies.

## P3 incremental delivery — AI Gateway Operations partial read surface — 2026-11-06

- Code-bearing SHA: `91bee9d04cd5ea80f4d6f99228a798529fd1e769`; source commits: `befd0017595d987723331280b29dadad7d072f0f`, `819a8faf06b431897c9021e0a0336ad605fad269`, `50c60626332ab48c2bc6bfb0e6fb54ade4bbb1e6`, `91bee9d04cd5ea80f4d6f99228a798529fd1e769`.
- P3 added a strict reader and reusable Arabic operations panel over the existing admin/manager `get_ai_gateway_budget()` RPC. It shows configured state, stored primary/fallback models, cost/token totals, active reservations and limits; omits tenant IDs, base URLs, secrets and prompts.
- The view is read-only and does not reserve quota, call a model or mutate provider configuration. It warns that gateway cost estimates/limits do not certify provider billing or zero paid spend.
- It explicitly withholds free-tier verification, zero-rate proof, quota remaining/reset, cooldown, privacy classification, last response, per-attempt errors and fallback counts because the current RPC does not return them.
- P1 mount handoff: `docs/execution/contracts/P3_INTELLIGENCE_P1_COMPONENT_CONTRACT.md`. Keep the mount within the existing admin AI view.
- Status: `PARTIAL_P3_IMPLEMENTED_ON_MAIN / P1_MOUNT_PENDING / P2_PROVIDER_STATUS_SOURCE_OPEN / ACCEPTANCE_PENDING`. No tests/build/CI/browser/DB/Bolt/Preview/Vercel/production execution was performed; no PASS or production claim.

## P1 body update — centralized task-quality review center — 2026-11-06

- P1 added `src/components/intelligence/TaskQualityReviewCenter.tsx` and mounted it in the existing manager/admin `TaskCenter`, above task summary counters. The panel consumes the existing `fetch_operational_task_quality_metrics` RPC through `fetchOperationalTaskQualityMetrics` and the strict `parseTaskQualityMetrics` contract; it does not add a second source, new database schema or new review engine.
- The centre renders the existing metrics presentation with explicit RESTRICTED, UNAVAILABLE (including migration-pending), EMPTY and READY states. It never replaces missing evidence with zero. It has an explicit refresh action, suppresses stale async responses, and refreshes metrics after a review save while retaining the existing append-only per-task `TaskQualityReviewForm`.
- Fixed the malformed JSX `detail` prop in `TaskQualityReviewMetrics.tsx` that produced the reported parser error at line 95. This corrects that source-level parser defect only; it is not evidence that the full public build now passes.
- Main commits: quality panel `efa932da592aa4f0ca3e141144a64f189e72732e`; barrel export `0bac6dc4f78b3a064028616afb2169917c6261e9`; metrics JSX fix `b80ecf52c37ba9385ce671e9110900cc3ca76c9b`; TaskCenter mount and post-save refresh `7e447bb2e1fcf4d2e98601814ef0e4f2cf4da4ae`.
- Verified main blobs: `TaskQualityReviewCenter.tsx=a30c3e7296e0ef540a584b9b066d9f212b976ead`; `intelligence/index.ts=7408f9626b95e0b59f1e063b617386d2cd61d09a`; `TaskQualityReviewMetrics.tsx=74699e3160afbb77266ce557ad9fd1c04d1ea205`; `TaskCenter.tsx=dd1a62ac0719cabb2b90c1bded3023139b75e79a`.
- Acceptance remains pending: quality-review migrations `20261106060000`, `20261106070000`, `20261106080000`, `20261106081000` and `20261106090000` must be applied in approved non-production before confirming persisted reads/writes and exact aggregate counts. This session did not run tests/build/browser/CI, apply migrations, or access Bolt/Supabase; no runtime PASS is claimed.
- The two parser defects recorded by the prior P2 public build are now corrected at source: `TaskQualityReviewMetrics.tsx` uses a valid JSX expression for its `detail` prop (commit `b80ecf52c37ba9385ce671e9110900cc3ca76c9b`), and `SupplierQuoteWorkspace.tsx` now wraps the workspace section and comparison print portal in a JSX Fragment (commit `42cb6d23ce51e92e7c44c2779b556ac3e921d9d4`). These are source corrections only; a fresh exact-head public build is still required and no build PASS is claimed.

## NEXT_ACTION — P1 body continuation

1. Preserve the task-quality review form and centre; apply the five quality-review migrations only in approved non-production, then confirm manager save, customer denial, append-only event protection, stale/idempotent replay and aggregate denominators.
2. Re-run the public build/Playwright critical path on the latest exact `main` SHA to confirm both JSX parser corrections; no re-test or build PASS is recorded yet.
3. Keep the three customer amendment migrations and open-PO ATP migration unapplied until approved database access is available; then run their documented runtime acceptance in sequence.

## P3 hardening increment — Growth Radar source confidence — 2026-11-06

- Exact code/test cursor: `f677a0abe6c6626907affb6bcdf3cac041392e6f`.
- `buildGrowthOpportunityRadar` now requires an explicit `sourceSnapshotVerified === true` before publishing VERIFIED population status. Omitted coverage is unknown, not complete; active signals remain NEEDS_REVIEW and an empty unconfirmed population stays UNAVAILABLE.
- Added warning codes for explicit incomplete versus unconfirmed population coverage.
- Enforced `distinctSearchers <= searchCount` inside the reusable deterministic engine, in addition to the source-client validation.
- Regression source test file covers omitted/true/false/empty coverage and impossible sample ratios. Tests are authored but NOT RUN.
- Commits: `51cebd4a47c9cfaa23888e3d0b9799f96beab61c`, `13858915589ecbf990adf87a777f444a12bf87c8`, `d5d24e7879c1701c76310b0ec61a896bb7359a0b`, `f677a0abe6c6626907affb6bcdf3cac041392e6f`.
- Status: IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING; no build/CI/browser/DB/Bolt/production acceptance or PASS claim.


## P3 cross-workstream reconciliation — 2026-11-06 — six requested body areas

- Source review cursor before this documentation reconciliation: `3b985599bd4940a467f1277861f29855bad65606`. Matrix synchronization commit: `764f2cd2768206eca01855329a6532991a727996`.
- This is a source/status reconciliation only. No feature code, P1-owned route, P2 migration, or database was changed by this reconciliation. No test, build, typecheck, browser, CI, Bolt, Supabase, Preview or production operation was run.

### 1. Customer returned-order amendment — SOURCE IMPLEMENTED / MIGRATION APPLY PENDING
- P1 source includes the reasoned staff return command, customer quantity-only resubmission, admin review/approval/rejection, append-only before/after line snapshots and same-order version history.
- The current actor-history reader returns submitter, reviewer and returning staff names/timestamps plus the original return reason. Pending-before-staff-review amendments are also supported.
- Required migration sequence for non-production acceptance: `20261106230000`, `20261106250000`, `20261106260000`, `20261106270000`, `20261106280000`, `20261106290000`. Apply in timestamp order, preserving the cumulative status guard. The exact active database application state is not proven here.
- Legacy submitted proposals whose staged line values had already been cleared cannot be reconstructed; new snapshots are captured going forward.

### 2. Executive liquidity — P1 MOUNT PRESENT / P2 SOURCE PARTIAL
- `ExecutiveLiquidityCommandCenter` is mounted in the existing IntelligenceWorkspace (P1 commit `d11cbead3b363c6325065b2223dae4203fa44f4b`; mount test source commit `137d81ef7249738a1f29b3df73316860ebfefeeb`).
- The P2 migration `20261106233000_executive_liquidity_command_center.sql` and strict client return shift cash counts, registered cash/bank account identities, source-linked posted period movements, posted supplier payables, and receivable/partial-payment ageing by currency.
- The current DTO deliberately leaves account balances null and supplier due-date status unavailable. It has no reconciled opening cash/bank balance or complete future supplier/expense outflow schedule. Therefore net available liquidity and projected closing cash remain withheld. Do not reinterpret shift cash counts or period movements as an account balance.
- Existing 7/30/90 forecast is scheduled receivable collections only, not complete inflow/outflow cashflow. Dead-stock capital remains withheld without verified acquisition-cost/currency basis and suitable snapshots. Migration application/runtime acceptance remains pending.

### 3. Replenishment — UI AND DRAFT WORKFLOW PRESENT / SOURCE APPLY PENDING
- Existing IntelligenceWorkspace mounts ReplenishmentCard. The card displays ATP, reorder point, confirmed open-PO remainder, coverage after incoming, demand/lead-time, target and recommended quantity/UOM.
- Manager/admin may select only VERIFIED positive recommendations; the existing ReplenishmentPurchaseDraft requires active supplier/warehouse selection and creates an idempotent purchase-order draft. It does not auto-submit, notify suppliers, move stock or post GL.
- `20261105230000_intelligence_replenishment_open_purchase_orders.sql` is present on main but application/runtime acceptance is pending. Keep unit-mismatched or partial source evidence withheld.

### 4. Daily decisions — BOARD/LIFECYCLE PRESENT / PRIORITY-IMPACT PERSISTENCE GAP
- DailyDecisionBoard is rendered through the existing Arabic assistant in IntelligenceWorkspace and shows reason, risk text, evidence, owner, review date, lifecycle, and verified expected-versus-measured comparison; existing controls reuse the audited review/approve/reject/defer/resubmit/assign/execute/measure RPC workflow.
- Persisted DecisionMemory/DecisionOutcome does not currently retain the originating P0–P3 priority/priority score or a general verified impact snapshot. Current ordering is supported follow-up order (overdue date, lifecycle state, verified deviation), not the requested complete priority-impact ranking.
- P2 must extend the immutable same-tenant proposal/outcome snapshot and RPC read DTO with the verified candidate priority/impact/risk/expiry lineage. P1 then renders that server snapshot and completes the mobile/keyboard focus acceptance. No rank or impact is inferred in the client.

### 5. Account privacy and personalization — PROFILE MOUNT/PREFERENCE SAVE PRESENT / SENDER ENFORCEMENT OPEN
- `AccountPersonalizationSettings` is mounted in authenticated `/profile`; preferences load/save through account-scoped RPCs with optimistic concurrency. Severity/detail, timezone-aware quiet hours, reduced motion (root effect), personalization and external-processing gate are present. Consent status is read-only/masked and external channels stay disabled.
- P2 still owns the transactional sender/outbox enforcement and verified destination/explicit consent capture. Preference values alone do not prove that messages are suppressed or delivered correctly. Preference migration `20261107000000` remains source-only until database acceptance.

### 6. Task quality review — PER-TASK FORM/CENTRE MOUNTED / MIGRATION APPLY PENDING
- `TaskCenter` mounts `TaskQualityReviewCenter` for manager/admin and `TaskQualityReviewForm` on eligible per-task cards, using task ID and updated-at concurrency evidence.
- The source RPC stores append-only same-tenant events with role authorization, optional same-tenant decision link, idempotency/replay protection, optimistic task version and audit. The centre refreshes metrics after saved reviews and distinguishes restricted/unavailable/empty states.
- Apply prerequisites `20261106060000`, `20261106070000`, `20261106080000`, `20261106081000`, then `20261106090000_operational_task_quality_reviews.sql` in approved non-production and perform the full negative-role/replay/stale-version acceptance before marking operational.

### Ownership/next actions
- P1: preserve existing mounts and finish responsive/keyboard interaction acceptance for the decision/finance surfaces; do not rebuild the returned-order, replenishment, privacy or task-quality UI.
- P2: apply the above migrations in approved non-production, supply the missing liquidity opening-balance/future-outflow sources, extend immutable decision priority/impact persistence, and connect preference/consent policy to the transactional notification sender.
- P3: retain fail-closed currency/evidence semantics and deterministic engines; do not infer missing values or mark any workstream accepted from source presence alone.
- The central acceptance matrix rows for these nine affected IDs were updated in place. Status remains source-implemented/partial with runtime acceptance pending; no PASS/production claim.

## P1 delivery — AI Gateway operations mount and executive liquidity evidence coverage — 2026-11-06

### AI Gateway Operations — P1 mount completed / P2 telemetry source remains open
- Mounted the P3 `AiGatewayOperationsPanel` inside the existing manager/admin `AiCenter` only, immediately after the existing gateway configuration and before the alerts/tasks tabs. The existing `canManageGateway` guard controls rendering; the server-side `get_ai_gateway_budget()` authorization remains authoritative.
- The panel is read-only and consumes the strict P3 `fetchAiGatewayBudget()` reader. It does not configure providers, reserve quota, call a model or transmit user content. It avoids a second route/workspace.
- Main code commit: `f4571d5b6c197cb0d5fc129c3730e41b0fb8c9a6`; `src/components/AdminPages.tsx` blob `277f9e13e9df5f1c0edf3599eefc0e9231287c5d`. Acceptance row `REF-AI-OPS-001` updated in place by docs commit `3b985599bd4940a467f1277861f29855bad65606`.
- P2 still must provide verified free-tier/zero-rate evidence, provider remaining quota/reset, cooldown, privacy classification, last response, safe per-attempt errors and fallback counts. The current budget RPC does not supply these fields; no zero-paid-spend claim is possible.

### Executive liquidity — P1 source-coverage visibility and refresh added
- Extended `ExecutiveLiquidityCommandCenter` with a dedicated refresh/retry button. Its source-coverage block now shows VERIFIED/NEEDS_REVIEW/etc. status, COMPLETE/PARTIAL/UNKNOWN completeness, unclassified posted cash journal-line count, unlinked cash-expense count, unlinked customer-payment count, formula/version and calculation timestamp.
- No source facts or RPCs were changed. Counts are displayed exactly as returned by the typed, tenant-scoped client; the component continues to withhold null cash/bank balances, net available liquidity and projected closing balance when opening-balance/future-outflow evidence is absent.
- Main commit: `92b65449fe31d486b0bd0b5df9aa890a54b30625`; component blob `35c26048003b9676d7051435ee7773ff06cb450e`. Matrix row `REF-LIQUIDITY-001` updated in place by docs commit `560819ef4c5654c3ceddb3abb8fe45da29cd38b8`.
- P2 still must apply `20261106233000_executive_liquidity_command_center.sql` in approved non-production and deliver reconciled opening balances, bank reconciliation, supplier due dates and complete future outflow schedules. The existing 7/30/90 forecast remains scheduled receivables only, not a complete cashflow forecast.

### Exact evidence boundary
- These source commits and docs updates were confirmed on `main`; no database migration was applied, and no tests/build/typecheck/CI/browser/Preview/production run was performed during this increment.
- Current build status is not a pass: the latest available Vercel status continued to return the build-rate-limit failure URL. No source-build success is inferred from the commits.

## P1 UI reconciliation — mobile admin navigation focus — 2026-11-06

- The current `main` source already contains the P1 mobile drawer focus repair in `src/components/AghbariApp.tsx`, commit `05148d4683878e4b9c9b178a9261c21d88135433`. It waits for the drawer's own clip-path transition and no longer waits on descendant hover animations; the existing route-remount handler restores focus to the newly mounted menu trigger.
- Current behavioral test source `src/test/admin-mobile-navigation-acceptance.test.tsx` blob `c0e093190c5dbd1f96ec9fafbe23ee3e96ff3abb` contains four cases for initial focus/Escape/trigger restoration, descendant hover transitions, delayed drawer transition, and route-remount focus restoration.
- The historical P2 finance/task-print focus failure referenced `b52271629f054f5d9750e2d4dbf247e22c90f8c7` (commit created 2026-10-30), which predates the focus source repair dated 2026-11-02. This corrects the stale-evidence boundary only; the exact current-head P2 Playwright replay is still required. No CI status was returned for the focus-fix commit and no Playwright PASS is claimed.
- Acceptance row `DLV-002` was updated in place in matrix commit `8aae4a009dd868927297bd104dc53320b9fe33d6`; status remains OPEN pending current-head browser/route/viewport acceptance.


## P3 PRODUCT BODY DELIVERY — TASK QUALITY INSIGHT PACK — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Starting main SHA: `d77b4fb3bf794b535754c5c38cab16a58cc47459`.
- Code commit: `9bfb207f2e9c4cd8074866d2f320d7ce3305080e`.
- Regression test correction: `277e01f20a21b5634a36fad0bc26cdc2c4cd8405`.
- Documentation base: `1d73d601f9ec813ca1d82fb128e5ff8e69816b1d`; concurrent work was incorporated as parent, not overwritten.

### Delivered
- Added deterministic `buildTaskQualityInsights()` over the existing validated manager-scoped `TaskQualityMetrics` DTO. No new RPC, table, migration, external provider or tenant selector.
- Integrated six Arabic operational readings inside the existing `TaskQualityReviewMetrics` panel already mounted by `TaskQualityReviewCenter` in `TaskCenter`:
  1. Review coverage over visible tasks, including unreviewed count.
  2. Actionability among decisive ACTIONABLE/NOT_ACTIONABLE judgments; DEFERRED stays outside the denominator.
  3. Approval share among APPROVED/REJECTED only; deferred decisions stay outside the denominator.
  4. False-alarm rate among TRUE_POSITIVE/FALSE_POSITIVE; NEEDS_REVIEW remains outside the denominator.
  5. Deferred disposition share, reported separately rather than treating deferred as rejected.
  6. Most repeated reason across distinct task IDs, using existing repeated-cause evidence.
- Zero denominators are withheld, not rendered as 0%. Samples below five decisive judgments are explicitly marked LOW_SAMPLE. Empty, restricted and unavailable states remain explicit.
- Each insight carries evidence counts, interpretation boundaries and a safe next review action.
- No composite task-quality score, employee performance rating, causal inference, unsupported historical trend, synthetic baseline, task mutation or automatic policy change.
- Existing metrics DTO remains the only data authority; raw review event rows are not read by the browser.

### Exact files and blobs
- `src/lib/intelligence/task-quality-insights.ts` — `ecfbad3e16608f1b3e94c331dfb9850518f46b4d`
- `src/lib/intelligence/task-quality-insights.test.ts` — `1e58e6c9fb053a3f459eb5415db1738cbf50da2e`
- `src/components/intelligence/TaskQualityInsightsPanel.tsx` — `2da48b56c21bef8334eac0585f5cd8cc083ce66d`
- `src/components/intelligence/TaskQualityReviewMetrics.tsx` — `aea17e5f14f32ae2e986569b651f997d724e1e56`
- `src/lib/intelligence/index.ts` and `src/components/intelligence/index.ts` export the engine and panel.

### Acceptance boundary
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Regression tests are authored/updated but NOT RUN per current instruction. No build, typecheck, lint, CI, browser, database, Bolt, Preview, Vercel or production operation was run.
- The threshold of five is an evidence-quality label only, not a business-risk threshold. The pack does not assert trend stability or decision quality from small cohorts.
- Existing task-quality prerequisite migrations and RPC still require approved non-production application and server authorization/replay/stale-version acceptance.
- No PASS, runtime, browser or production proof is claimed.

### Next P3 action
Continue with a separate existing-source intelligent capability; do not expand this pack into a composite score or cause attribution unless source contracts add independently verified outcome and timing dimensions.


## P3 ENGINE HARDENING — COMMERCE POLICY CATALOGUE AND PROMOTION OVERLAP — 2026-11-06

- Exact parent main SHA: `c8e129025d92c362ee29302b9ce4e7f28972a336`.
- Code commit: `843fd8e952f385686fcefc45b28be69cc7ab2134`.
- Section 55 existing `CommercePolicyGovernancePanel` already consumes `buildPromotionPolicyOverlapReview()`; this increment hardens its source boundary rather than creating another panel or policy engine.

### Delivered
- Extracted `parseCommercePolicyCatalog()` as the strict testable boundary used by `fetchCommercePolicyCatalog()`.
- Catalog response is rejected unless:
  - as-of is a parseable timestamp;
  - total/returned counts are non-negative safe integers and returned does not exceed total;
  - returned count equals the actual array length;
  - `completePopulation` exactly agrees with returned count versus total count;
  - all policy entries parse and policy IDs are unique.
- This protects the overlap analyzer from treating a truncated, inconsistent or duplicated policy registry response as a complete population.
- Added engine regression cases for matching explicit product scopes and intersecting effective windows; different products; disjoint windows; changed source fingerprint; unavailable activation status; missing source date; malformed IDs; product/category cross-scope non-comparability; incomplete catalog; no self-pairing; invalid as-of; and candidate display cap preserving the full pair count.
- Added client parser regression cases for complete/partial populations, inconsistent count/flag metadata, duplicate IDs and invalid as-of.
- Existing overlap engine remains deliberately conservative: candidate means "potential overlap requiring review", never proof of forbidden discount stacking. No commercial rules, discounts, inventory, GL or policy precedence are modified.

### Exact files/blobs
- `src/lib/intelligence/commerce-policy-governance-client.ts` — `7d9c9b808fe14ac7c264568d450236f8f1b7c83a`
- `src/lib/intelligence/commerce-policy-governance-client.test.ts` — `34fcc2f4f6cc697d262544dd7a036a64c005cb40`
- `src/lib/intelligence/commerce-policy-overlap-review.test.ts` — `1447689e542bf5b8655eba7cb903274c1a328feb`

### Acceptance boundary
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- The new tests are source-only and NOT RUN. No build, typecheck, lint, CI, browser, DB, Supabase migration, Bolt, Preview, Vercel or production operation was run.
- The catalogue migration `20261106030000_intelligence_commerce_policy_governance.sql` remains subject to the existing non-production migration and authorization acceptance process.
- No test PASS or runtime/production claim is made.

### Next P3 action
Continue only from source-backed intelligence gaps in Sections 45–64; do not add a second policy engine or infer discount-stacking semantics.


## P3 ENGINE HARDENING — TYPED POLICY SIMULATION AND HISTORY EVIDENCE — 2026-11-06

- Exact parent main SHA: `10f674255e15ab5b0e7cb4d8433405ad566f7366`.
- Code commit: `e2bb8d269b4e379b7f1bf6d6e45c05966277ca8c`.
- This increment extends the existing Section 55 simulation client; it does not create another simulator or change SQL/business policy semantics.

### Delivered
- Added pure strict parser `parseCommercePolicySimulation()` and routed `simulateCommercePolicy()` through it.
- The parser now requires:
  - run UUID and exact requested allow-listed simulation type;
  - valid as-of instant;
  - 32-character lowercase hexadecimal input and source fingerprints;
  - object outcome carrying the same simulation type;
  - explicit `noWrite:true` on both outer result and nested outcome.
- Added strict `parseCommercePolicySimulationHistory()` and routed the history RPC reader through it.
- History validates source as-of, returned count versus actual items and requested cap, each item UUID/type, source reference UUID array (unique and bounded), fingerprints, nested no-write outcome, valid creation instant not later than the response as-of, and unique history IDs.
- Tightened `CommercePolicySimulationHistoryItem.sourceRefs` to `string[]` after validating UUID references.
- Invalid or contradictory simulation evidence is withheld as an error; it is not displayed as a successful preview. NoWrite is a contract boundary, not proof of live runtime acceptance.

### Exact files/blobs
- `src/lib/intelligence/commerce-policy-governance-client.ts` — `07b540fdaeb0a4cab6f116a465176d7931de8960`
- `src/lib/intelligence/commerce-policy-simulation-evidence.test.ts` — `c825e0d7a8f77fbe6a2cec43193b0b7c93b2bfe7`

### Acceptance boundary
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Regression tests are authored but NOT RUN. No build, typecheck, lint, CI, browser, Supabase migration, database, Bolt, Preview, Vercel or production operation was run.
- Existing manager/pricing authorization and finance-only restriction for customer credit simulation history remain server enforced by the existing RPC. This client validation does not replace the server check.
- The simulation migration `20261106030000_intelligence_commerce_policy_governance.sql` remains subject to approved non-production application and authorization/no-write acceptance.
- No PASS or runtime/production proof is claimed.

### Next P3 action
Continue with another source-backed Section 45–64 gap; keep the simulator read-only and do not turn simulation outcomes into live policy writes.


## P3 ENGINE FIX — PROCESS BOTTLENECK COMPARISON CAVEAT LIFECYCLE — 2026-11-06

- Parent/current main code line: `6424bb824220642598b911e73d29f9f7ad4b0a1e` plus subsequent concurrent P1 acceptance commits; exact final P3 code/test SHA: `52898135ec0aabdc8d34fdbb5a1dde6c8438d9f6`.
- Source fix commit: `c5cea02ce9dc2b7f7258de874659c38cd221f247`.
- Regression coverage commit: `52898135ec0aabdc8d34fdbb5a1dde6c8438d9f6`.

### Delivered
- Fixed a use-before-initialization defect in `buildProcessBottlenecks()`: the comparison loop appended to `withheld` before the variable existed, while the declaration was below the loop. The function now initializes the caveat accumulator before any comparisons, seeded with unavailable-source messages.
- The change preserves and returns source-unavailable caveats, small-current-sample caveats, small-baseline-sample caveats, and missing-stage caveats in the same result.
- Added an explicit regression case covering a current-period sample below three and a baseline-period sample below three; both comparisons must be withheld, not converted to zero or emitted as a numeric comparison.
- The existing period equality, non-overlap, stage identity, quantile order, queue-age and complete-source checks remain unchanged.
- No new RPC, table, migration, route or UI was added; existing bottleneck panel and its authorized snapshot source remain the single path.

### Exact files/blobs
- `src/lib/intelligence/process-bottlenecks.ts` — `bef9bb9954f47ffb47e5b5b087c27db4a2b1d2da`
- `src/lib/intelligence/process-bottlenecks.test.ts` — `a1eb251756a1ba28f2e13889a2859e1bf5076fd7`

### Acceptance boundary
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Test source added but NOT RUN. No build, typecheck, lint, CI, browser, DB, Supabase, Bolt, Preview, Vercel or production operation was run.
- No runtime PASS is claimed; the exact-head regression remains for the later Bolt/CI acceptance pass.


## P3 ENGINE HARDENING — TASK INTELLIGENCE REPORT SOURCE RECONCILIATION — 2026-11-06

- Final code/test main SHA: `e4f8912995480d3cd933beae22a2427bf7eb7f38`.
- Parser change commit: `5d45c3f742d6c17838cbad9cfeda80ecbcf772d2`.
- Regression source creation: `dbd4e3ba7c693540f4ff8551454c5ff54c0d82f7`.
- Regression fixture typing correction: `e4f8912995480d3cd933beae22a2427bf7eb7f38`.

### Delivered
- Aligned the client parser with the existing Section 58 SQL contract in `20261106050000_intelligence_task_reports.sql`.
- Manager risk population now must reconcile exactly: returned rows = returned count = min(total count, 25); completePopulation must equal total <=25. Non-manager scope must return null totals/counts, false completeness and no manager risk rows.
- Removed the incorrect client assumption that a non-MANAGER report cannot contain manager risk rows. A manager-authorized DAILY/WEEKLY/MONTHLY report may contain the same server-authorized high/critical risk summary; the MANAGER report still requires manager authorization.
- Manager risk rows now validate task/profile/source UUIDs, non-future creation time, ageMinutes recomputation from asOf, isOverdue and overdueMinutes recomputation from dueAt/asOf. Contradictory rows are rejected.
- Role summaries validate open-risk subsets, reopened event/task ordering, resolved/completed parity and nullability of reopen/average metrics when there are no resolved tasks. Source and weekly summaries validate reopened event count >= distinct reopened task count.
- Duplicate visible roles, duplicate source-group identities, duplicate weekly points and non-Monday/out-of-window week starts are rejected.
- Added parser regressions for normal and manager-authorized daily reports, exact 25-row cap behavior, risk population contradictions, forged/future task ages, overdue mismatches, duplicate dimensions and subset-count violations.
- No SQL, migration, route, backend function or data was changed; the source-of-truth remains the existing tenant-scoped report RPC.

### Exact files/blobs
- `src/lib/intelligence/task-intelligence-reports.ts` — `d4cf6fa16ff2f38ed40a4d9a3ef3f3768dd7db23`
- `src/lib/intelligence/task-intelligence-reports.test.ts` — `6a51d26b11c81df69991217dfae9be13226ff1d8`

### Acceptance boundary
- Status: `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- Regression tests are authored/typed but NOT RUN. No build, typecheck, lint, CI, browser, DB, Supabase migration, Bolt, Preview, Vercel or production operation was run.
- No test PASS or authenticated manager/non-manager runtime proof is claimed.

## P1 decision board and mobile keyboard/responsive coverage — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main` only. The work resumed from the current main history and preserved concurrent P2/P3 updates.
- P1 changed the existing `src/components/intelligence/DailyDecisionBoard.tsx`; it did not create a new board or route. The board now has a labelled region and decision headings, an ordered semantic list for saved decisions, live status for source coverage, mobile-first two-column summary metrics, a 2/4/7-column progress layout, safe wrapping/min-width handling, and explicit unavailable priority text.
- P1 improved the existing `NaturalLanguageAssistant.tsx` query surface with a labelled region, `aria-busy`, mobile-safe form sizing, minimum touch height and visible keyboard focus outlines. The existing assistant remains the sole mount for the decision board.
- Added `src/test/daily-decision-board-accessibility.test.tsx` for keyboard DOM order/focusability, visible focus classes, mobile grid structure, progress-grid breakpoints, partial-coverage announcement, and the no-invented-priority state. This is test source; do not count it as PASS until an exact-SHA completed run reports it.
- Code commits: `b7984c75f792970482b639436206b9ae4b63af25` (DailyDecisionBoard); `9e721686d60aab6a2af6d448ac4dde6c9706fbac` (NaturalLanguageAssistant); `317064549b7cdb158cd9419bbac6ddbb70c00da8`, `701ec6185d6568977c0c45e62f2ac7015408000e`, `8ea8332941ddafbf3091f18b6314108d54806730` (new focused test and assertion corrections).
- Preserved the existing `AghbariApp.tsx` drawer focus repair (commit `05148d4683878e4b9c9b178a9261c21d88135433`) and its four behavioral test cases in `src/test/admin-mobile-navigation-acceptance.test.tsx`. No rewrite or replacement of that fix occurred.
- Decision-priority contract boundary: current `DecisionMemoryRecord` / `DecisionOutcome` read DTO still does not persist originating immutable P0–P3 priority/score or generic verified impact fields. The board therefore retains only its existing supported due/state/verified-deviation ordering and displays priority as unavailable. P2 must supply tenant-scoped immutable priority, impact value/unit/currency/formula/source references, risk/expiry and impact status before P1 implements that rank; no values are inferred from labels or amounts.
- Liquidity, returned-order amendment, replenishment/purchase draft, privacy settings and task-quality review surfaces were not rebuilt or duplicated.

### Acceptance matrix updates

- Updated existing rows `DLV-002` and `REF-DAILY-DECISIONS-001` in `REMAINING_SCREEN_ACCEPTANCE_MATRIX_2026-10-22.csv` in place. They now include the new decision-board source-level accessibility/responsive changes and retain OPEN / acceptance-pending state until current-head browser evidence and the missing P2 snapshot contract are delivered.

### Verification boundary

- Latest main SHA observed immediately before this checkpoint update: `8d4b1d0673d48b1918295f8fbf18781c7383082e`.
- GitHub Actions results for the exact new test commit must be checked before any PASS claim. Vercel returned `failure` with the `build-rate-limit` target URL; this is a deployment/build-quota blocker, not a source-code PASS or a verified source build failure.
- No live DB migration, Supabase/Bolt runtime, production operation or Playwright browser acceptance was performed by this P1 UI increment. The focused test was authored but not executed locally in this session.

## NEXT_ACTION

1. Retrieve the completed workflow result for exact test SHA `8ea8332941ddafbf3091f18b6314108d54806730`; inspect only any failed job affecting the new test, and run the current-head P2 mobile Playwright acceptance when a supported current-head run is available.
2. P2: add the immutable saved candidate priority/impact/risk/expiry snapshot to the tenant-authorized DecisionOutcome read contract. Then P1 will rank/render using those exact persisted fields without recreating the board.
3. Preserve all listed already-mounted surfaces. Do not rebuild them; proceed only on a concrete source-field handoff or a reproduced keyboard/mobile defect.

## P1 exact-SHA focused UI verification update — 2026-11-06

- The completed `Aghbari Commerce checks` run `42181984854` on exact test SHA `8ea8332941ddafbf3091f18b6314108d54806730` completed with overall conclusion `failure` in its Unit tests step.
- Focused results extracted from that exact run:
  - `src/test/daily-decision-board-accessibility.test.tsx`: **2/2 passed**.
  - `src/test/admin-mobile-navigation-acceptance.test.tsx`: **4/4 passed**.
  - The full unit run: **143 failed tests across 42 files; 256 test files passed out of 298**. The build, lint, PostgreSQL migration/core and smoke steps were skipped after the unit-test failure; this is not a full CI PASS.
  - `src/lib/intelligence/natural-language-assistant.test.ts` reported **7/22 failed** in the P3-owned intent/engine test file. P1 did not change that engine/client logic; keep the underlying P3 failures separate for owner triage.
- `Free Static Analysis` run `42181984925` on the same SHA was cancelled. Vercel status remained `failure` with the `build-rate-limit` target URL; no source build/deployment success is inferred from it.
- The focused keyboard/responsive and existing mobile drawer tests are therefore verified as passing on their exact SHA, but the repository-wide suite, P2 current-head Playwright and full route/viewport browser acceptance remain open.
- Matrix rows `DLV-002` and `REF-DAILY-DECISIONS-001` were updated in place with these exact test results. This result does not supply the missing P2 persisted P0–P3 priority/impact snapshot and does not authorize any inferred ranking.

### Verification next action

1. P3 triage the seven failing `natural-language-assistant.test.ts` cases against its current engine/client commits; P1 should not alter P3-owned rule resolution.
2. Run the focused test and existing mobile navigation test on a current exact main SHA after relevant owner fixes; then execute current-head P2 Playwright for the drawer, route remount, decision-board keyboard sequence and mobile overflow.
3. Wait for the P2 immutable candidate snapshot DTO before adding priority/impact sorting. Until then the board remains ordered only by currently persisted due/state/verified-deviation facts.

## P1 decision board deterministic order and isolated Chromium acceptance — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main` only. This increment continued the existing DailyDecisionBoard and did not create another production route/component or touch P2/P3-owned engines.
- Deterministic ordering: `DailyDecisionBoard.tsx` now adds the immutable `decisionId` as the final tie-break after its supported due/state/verified-deviation ranking and creation timestamp. This prevents visually changing card order when the saved records tie on all displayed ranking fields. Code commit `0c28982c3812a6a0535c4fbecb4376334172e753`; the source-level regression test asserting A/Z ordering is `47ff507b16f073f044b7f4b6116ae40d870ab40b`.
- Added an isolated Chromium fixture for the actual production `DailyDecisionBoard` component:
  - `public/e2e/fixtures/daily-decision-board.html` — commit `9c511005dfce023575046f32b6495a1bd1730e16`.
  - `src/test/daily-decision-board-harness.tsx` — commit `7c7b217a1fdf832cacf9f3c78b15ddccf72438a4`, then imported the production Tailwind stylesheet in `6c703f322f95c508a18b0d0de570575632e2b543`.
  - `e2e/public-storefront-smoke.spec.ts` — commit `17e49830373aec2b9b8a7c8eb882cd530c00778a`; it checks the same React component at 360px and 1280px, RTL/language, document and board overflow, ordered decision titles (including the ID tie-break), real keyboard Tab sequence, and computed focus outline.
- The fixture is deterministic, has no credentials, blocks no real external resource because it makes no backend request, and does not mutate an account or database. P2 public UI smoke already launches the isolated Vite harness at `E2E_PRICE_FIXTURE_BASE_URL` and runs `e2e/public-storefront-smoke.spec.ts`; the new test is included in that existing invocation without a new workflow.
- The source-level board keyboard/responsive tests previously passed 2/2, and the existing drawer focus tests passed 4/4 on exact SHA `8ea8332941ddafbf3091f18b6314108d54806730` in run `42181984854`. These do not constitute a browser PASS for the new Chromium fixture.
- P2 saved priority/impact contract remains absent in `DecisionMemoryRecord` / `DecisionOutcome`: no immutable P0–P3 priority or score, generic verified impact, risk or expiry fields. Board continues using only due/state/verified-deviation order, creation time and immutable decision ID; no values are inferred.
- No change to the AghbariApp mobile drawer focus repair, returned-order amendment, executive liquidity, replenishment draft, account personalization, task-quality center, or P3 intent/decision engines.
- Matrix rows `DLV-002` and `REF-DAILY-DECISIONS-001` were updated in place. DLV-002 and the daily-decision leaf remain acceptance-pending until the exact-head Chromium job and current authenticated P2 coverage complete.

### Verification and handoff

- Main SHA before this checkpoint documentation update: `57b19f73a7f793cedd045a2eca8740f8a3d4e1da`.
- P1 Targeted TypeScript had passed on the preceding source SHA `b8c3431e3b613363e5da8f675a967b36d2373c1d`; the tie-break/fixture/spec changes are newer and require their own exact-head result.
- The prior full Commerce unit suite failed globally (143 tests across 42 files failed, 256 test files passed); the new focused decision-board unit test and existing drawer test were green. Do not transfer that focused PASS or the predecessor TypeScript PASS to later SHAs.
- P2 Playwright run `42182226394` was still running on older SHA `e4f8912995480d3cd933beae22a2427bf7eb7f38`, with its public smoke in progress and authenticated customer/tenant job skipped. New commits touching `e2e/**` trigger the same P2 workflow on this newer head; read its exact-head result before claiming browser acceptance.
- No Supabase/Bolt database operation, production deployment, authenticated customer/tenant write, or live data mutation was made by this increment.

## NEXT_ACTION

1. Retrieve the P2 Playwright run triggered by the latest `e2e/public-storefront-smoke.spec.ts` update. Inspect the exact public UI smoke logs/artifact for the new 360/1280 decision-board keyboard/focus/overflow test. Fix only a reproduced defect and rerun on the new exact SHA.
2. Retrieve P1 Targeted TypeScript and Commerce results for the resulting latest main SHA. If the seven P3-owned natural-language intent failures persist, hand their failing assertions to P3; do not change P3 rule resolution from P1.
3. P2 must deliver the immutable saved candidate priority/impact/risk/expiry snapshot. Then P1 will render/sort by those saved fields in the already-mounted board.

## P1 exact-head verification update — decision board Chromium run — 2026-11-06

- Current main source SHA at this update: `dc4da3fd281b237e99f6595f7b125f6fdd7da821`.
- `P1 Targeted TypeScript Assurance` run `42183802484` completed **SUCCESS** on exact main SHA `6e9f2aa65455228c8ad3508d8d360d4fbc159d71`. The source tree under test contains the P1 stable tie-break, static no-backend fixture and Chromium spec; the only later commits before that SHA were acceptance/checkpoint documentation.
- P2 run `42183688281` on source SHA `17e49830373aec2b9b8a7c8eb882cd530c00778a`:
  - authenticated infrastructure gate: SUCCESS;
  - authenticated customer/tenant write path: SKIPPED (external test infrastructure gate did not authorize it);
  - exact-source build: SUCCESS;
  - local Vite preview startup: SUCCESS;
  - Vite component harness startup: SUCCESS;
  - public Chromium test command: IN_PROGRESS at last retrieval. No browser result is claimed yet.
- The P2 public smoke now includes the isolated real-component board check: exact Arabic RTL board rendered at 360px and 1280px; two saved cards sorted A/Z on tied saved ranking fields; no document/board horizontal overflow; real Tab navigation to the first reason field and its action; and computed visible focus outlines.
- P1 current-head typecheck is PASS; Chromium acceptance remains pending until the P2 command completes. The older repository-wide unit suite still has its recorded failures and is not reclassified as green.
- Matrix rows `DLV-002` and `REF-DAILY-DECISIONS-001` updated in place with these exact results.
- No database write, migration application, hosted authentication test, Bolt runtime, or production operation was performed.

### NEXT_ACTION

1. Fetch run `42183688281` and its public job once complete. If the daily-board browser test failed, inspect its exact trace/error, fix only that reproduced problem, and let a fresh source SHA run again.
2. Continue to keep authenticated DLV-002/route-wide acceptance pending while the external write gate skips its job.
3. Wait for P2's immutable persisted priority/impact snapshot before implementing full priority-impact rank. No data is inferred from descriptions or amounts.


## P3 ENGINE HARDENING — DECISION OUTCOME SNAPSHOT INTEGRITY — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Starting main SHA for code work: `2199ebf05bbd824ccebed057852dab7c324160e8`.
- Exact code/test commit on main: `9b70d56c1502e679698e65e576289dd5b1e9a3a8`.
- This P3 increment is limited to the existing authenticated DecisionOutcome read client and its regression source. No P1-owned route, page, App shell, workspace mount or P2-owned server migration was changed.
- Hardened `src/lib/intelligence/decision-outcome-client.ts`:
  - `eventCount` must equal the full returned history length and the persisted outcome version.
  - History must begin with `CREATE`/version 1, use contiguous increasing versions, contain unique event IDs, and end in the event type corresponding to the current lifecycle state.
  - Event actors require valid profile UUIDs and roles; event timestamps must be monotonic and within the outcome creation/update window.
  - Approval actor/time fields are validated as a pair.
  - A `MEASURED` outcome now requires complete, VERIFIED, ACCEPTABLE measurement evidence, a three-letter currency, a valid period, formula identifiers, ordered measurement timestamps and unique bounded evidence IDs. A malformed non-null measurement is rejected rather than projected as null.
  - ASSIGNED/EXECUTING/EXECUTED/MEASURED states require their already-reached lifecycle timestamps.
- The only data authority remains the existing authenticated `fetch_decision_outcomes` RPC. Server-derived tenant/actor scope and manager authorization are unchanged. No SQL/RPC, RLS, ledger, payment, inventory or pricing mutation changed.
- Regression source in `src/lib/intelligence/decision-outcome-client.test.ts` now covers event-count mismatch, version gaps, duplicate event IDs, terminal-state mismatch, missing/malformed/unverified measurement evidence, and a coherent seven-event measured lifecycle.
- Exact blobs:
  - `src/lib/intelligence/decision-outcome-client.ts`: `1c0bb3e7ab0b9645f29e46d5d4d840107bb15ea2`.
  - `src/lib/intelligence/decision-outcome-client.test.ts`: `3cb696236e8b77c588d4106e13952cc157e37f63`.
- Acceptance boundary: implementation and regression source only. Tests were NOT RUN. No build, typecheck, CI, browser, database migration apply, Bolt, Preview, Vercel or production operation was performed. No PASS/runtime acceptance is claimed.
- Dependencies still open: apply and accept the existing decision outcome/deferral/resubmission/decision-memory migrations in approved Bolt non-production; verify role/tenant denials, idempotency and stale versions, append-only event/audit, history-count parity, exact measured evidence, and no financial/stock side effects. The persisted P0–P3 candidate priority/impact/risk/expiry snapshot is still absent and must not be inferred by P3 or P1.
- NEXT_ACTION_ID: `REF-DECISION-OUTCOME-001` — Bolt source/database acceptance on the exact code SHA; then continue to another independently source-backed P3 capability.



## P3 LEARNING LOOP HARDENING — EXPECTED/ACTUAL FORMULA COMPATIBILITY — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Starting main SHA: `c4898abc6091697b3a2eff8247467afe7eacfa1b`.
- Exact engine/test commit: `82899058fac253bdaafe5de4ad754b60e7c637ec`.
- Hardened the existing `evaluateDecisionLearning()` contract in `src/lib/intelligence/learning-loop.ts`: matching metric key/unit/currency/period is no longer sufficient to subtract expected and actual values when evidence-passport formula IDs or formula versions differ.
- A formula ID or version mismatch now emits `FORMULA_MISMATCH`, makes the evaluation `NEEDS_REVIEW`, and withholds expected value, actual value and variance. Existing source timestamp, evidence, currency, period, arithmetic-overflow and rule-version behavior remains unchanged.
- Added regression source for formula-ID mismatch and formula-version mismatch in `src/lib/intelligence/learning-loop.test.ts`.
- Exact blobs:
  - `src/lib/intelligence/learning-loop.ts`: `6fae5052f11ef58711fe6ae1ed69f154b1c10857`.
  - `src/lib/intelligence/learning-loop.test.ts`: `dc681cb4a1fe3f30817510f028ce8f65ad96021f`.
- Acceptance boundary: source and tests only. Tests NOT RUN. No build/typecheck/CI/DB/Bolt/browser/Preview/production operation or test PASS is claimed.
- No AI model training, automatic policy change, pricing change, credit change, stock movement or financial posting was added.
- NEXT_ACTION_ID: `REF-NL-DECISION-MEMORY-ASSISTANT-001` — exact-SHA acceptance of comparable/non-comparable expected-versus-actual evidence, then continue only with the next source-backed P3 gap.

## P1 staff customer-quote backlog and keyboard-safe pricing — 2026-11-06

- Continued on `Report-Engainall/Nasr1` / `main`; no new branch or alternate repository.
- `src/components/CustomerWorkflows.tsx`: staff quote requests now use stable server keyset pagination ordered by `created_at DESC, id DESC`, with bounded 100-row pages, UUID/timestamp cursor validation, composite timestamp+UUID continuation, duplicate suppression, and an explicit Arabic “تحميل عروض أقدم” control with a busy state.
- The existing staff pricing dialog now moves initial focus to the first price input after line data arrives, traps Tab/Shift+Tab within the modal, closes on Escape, exposes an accessible labelled dialog, and restores focus to the originating quote action after close, successful save, or line-load failure.
- `src/test/customer-quotes-route-acceptance.test.tsx` adds regression coverage for the complete dialog focus lifecycle and a 101-row backlog proving the 100-row page boundary, stable cursor continuation, no duplicate rows, and last-page control removal.
- Code commits: modal focus `542b75f2ed62e6a147c192775b6be85a85d7750c`; stable callback/effect lifecycle `2199ebf05bbd824ccebed057852dab7c324160e8`; pagination `2ea8af2f50d40459cfa329642a3f3cb68e7566bc`; regression tests `bbcd6d7647abd84a183bb8ebc779ecef88830c94`. Current source blob: `9930816b860e9785ad84dc4e833dc473e353519b`; current test blob: `ca3408fce63c52ba3ec84cb8e8a09cc44381eb22`.
- Focused unit evidence: `customer-quotes-route-acceptance.test.tsx` reports 10/10 tests passing in Commerce run `42185902498` on exact code/test SHA `bbcd6d7647abd84a183bb8ebc779ecef88830c94`. The repository-wide Commerce unit step on that SHA nevertheless failed in other suites; the whole Commerce pipeline is not green. A newer exact-main Commerce run `42186211708` on `9591f074d6266a3f2fca626d419bcf99ca9346b5` was still in progress at last retrieval.
- P1 targeted assurance run `42186211644` SUCCESS on exact main SHA `9591f074d6266a3f2fca626d419bcf99ca9346b5`: TypeScript project check, supplemental AST structural check, and the two P1-owned focused suites completed. This is not a repository-wide test PASS.
- P1 Secret Scan run `42186211757` SUCCESS on the same exact main SHA after adding three verified historical commit-hash findings to root `.gitleaksignore`. Each was independently confirmed as a Git commit SHA. Entries are exact commit:path:rule:line fingerprints, not broad rule/path suppressions; full fetched history reported no remaining leaks and the synthetic-secret canary passed.
- P2 Playwright run `42185902622` on code/test SHA `bbcd6d7647abd84a183bb8ebc779ecef88830c94` remained in progress at last retrieval; authenticated infrastructure gate SUCCESS, customer/tenant E2E SKIPPED by the explicit external-write gate. Earlier public smoke run `42183688281` had fixture failures including missing `fixture-ready`; do not claim decision-board Chromium acceptance.
- No database migration, hosted write, tenant-isolation run, Bolt/Preview/production operation, price mutation, customer message, purchase order, or financial/stock mutation was performed by this increment.

### NEXT_ACTION

1. Retrieve terminal outcome of exact-main Commerce run `42186211708`; separate the customer quote 10-test result from other suites and fix only reproduced P1-owned failures.
2. Retrieve P2 public job `127786605965` / run `42185902622`. Keep authenticated customer/tenant path marked SKIPPED_EXTERNAL until the explicit credentials/write gate is available.
3. Keep DLV-002 OPEN and DLV-011 PARTIAL; this staff quote increment does not establish complete route-wide or role-wide acceptance.


## P3 FINANCIAL HARDENING — SECTION 53 SHIFT CASH CENT PRECISION — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Starting source head for this increment: `9591f074d6266a3f2fca626d419bcf99ca9346b5`; the cash-cent implementation was extended on top of the intervening documentation-only main head `c647c6c608d2bfdb0e2595c2cb12a345aa22ff3b`.
- Source commits:
  - `2b12c1337f1ae9020dc186896d14611cb32ccc23` — safe two-decimal cent parsing and pre-RPC client validation.
  - `f2ae87962989fee6fcc9a904234220a6746ac083` — safe integer count parsing and helper/client regression source.
  - `990476392b22f97e68397ce969c2d71dddf0a0f7` — exact cash-variance classification; a one-cent difference is no longer silently called matched.
- Hardened the existing Section 53 source in `src/lib/intelligence/shift-operations.ts`:
  - `isSafeShiftCashAmount()` accepts only finite, non-negative amounts represented at two decimal places whose minor-unit count is a safe integer.
  - `calculateShiftCashVariance()` computes the difference in integer cents and withholds unsafe/non-cent values.
  - `classifyShiftCashVariance()` returns MATCHED only for an exact zero-cent difference; +0.01/-0.01 remain VARIANCE, and null/non-finite values are UNKNOWN.
  - Snapshot count fields use `Number.isSafeInteger` rather than accepting every JavaScript integer representation.
- Hardened `src/lib/intelligence/shift-operations-client.ts`: `recordOperationalShiftCashCount()` now rejects unsafe/sub-cent input before calling the existing authenticated RPC. Valid exact-cent input is sent unchanged. Server-derived organization/actor authorization, idempotency and append-only cash count contract remain unchanged.
- Regression source:
  - `src/lib/intelligence/shift-operations-cash-precision.test.ts` — accepted cent values, negative/non-finite/sub-cent/unsafe values, integer-cent arithmetic, and exact-zero/one-cent classification.
  - `src/lib/intelligence/shift-operations-client.test.ts` — pre-RPC rejection and unchanged exact-cent RPC payload.
- Exact final blobs:
  - `src/lib/intelligence/shift-operations.ts` — `fa1a39894e30a023b9ef03c35acdb00c286aec51`.
  - `src/lib/intelligence/shift-operations-client.ts` — `f52e925a488b2d2c0471b1bdae55296450aadd4c`.
  - `src/lib/intelligence/shift-operations-cash-precision.test.ts` — `c4d61543ea2aaa3636fe27dae2ba893074eb7afd`.
  - `src/lib/intelligence/shift-operations-client.test.ts` — `b02b02d3b1b4a7f9915aeea8cfc8112eff443a7c`.
- Acceptance boundary: source implementation and regression tests only. Tests NOT RUN. No build, typecheck, CI, browser, database migration apply, Bolt, Preview, Vercel, production database write or live shift/cash operation was run. No PASS/runtime acceptance is claimed.
- Existing migration `supabase/migrations/20261106010000_intelligence_shift_operations.sql` and the separate incoming-owner lookup migration remain source-only until approved Bolt non-production acceptance. No new SQL migration was added by this increment.
- NEXT_ACTION_ID: `INT-SHIFT-001` — Bolt non-production: apply existing shift migrations; verify role/tenant scope, same-key replay/conflict, immutable source evidence, per-currency opening/closing counts, exact cent comparison including one-cent variance, append-only corrections, and incoming-owner-only handover acceptance.



## P3 PROCUREMENT INTELLIGENCE HARDENING — SUPPLIER QUOTE SOURCE ROUNDING — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Starting source head for the engine change: `578e77ab4e27d4b4c0d8144eb49fddf992bd39d2`.
- Main commits for this increment:
  - `2144913e8bb22a5db38aed4eabf9335730cef321` — align quote line-total comparison to the SQL numeric rounding contract and add current comparison regressions.
  - `429f6a20a7cb9ea03d783c1c561288f1519b6b6d` — correct the fixed-decimal parser expression.
  - `94a168e8e670b373548953d1829c178962bc298d` — add regression coverage for historical price movement.
- Source contract read from `supabase/migrations/20261105231000_supplier_quote_comparison.sql`: quoted quantity is `numeric(15,3)`, unit cost and line total are `numeric(15,2)`, and the server persists line total from quantity × unit cost cast to `numeric(15,2)`.
- Hardened the existing `buildSupplierQuoteComparisonAssistant()` in `src/lib/intelligence/supplier-quote-comparison-assistant.ts`:
  - Replaced the former `0.011` floating tolerance with exact decimal-scale validation and BigInt integer arithmetic.
  - Mirrors the source rounding: quantity thousandths × unit-cost cents, rounded once to cents using the non-negative SQL numeric half-up rule.
  - Requires the persisted line-total cents to equal the source-calculated cents. A one-cent discrepancy is now `LINE_TOTAL_MISMATCH`; it is withheld from both live comparison and saved price history.
  - Uses the same validator for current supplier offers and historical quote observations, so history cannot retain a price movement from a malformed line total.
- Added regression coverage for a half-cent rounding boundary that should match the SQL source, a one-cent mismatch in current offers, and a one-cent mismatch in historical price observations.
- Exact final blobs:
  - `src/lib/intelligence/supplier-quote-comparison-assistant.ts` — `e541f81d84b07d4b4352167c118218da4bccb30e`.
  - `src/lib/intelligence/supplier-quote-comparison-assistant.test.ts` — `ae4956fa9c3494ee458e101796b72ef2e14f32ed`.
- No SQL migration, supplier quote reader, award workflow, PO, stock, payment, journal or supplier-performance authorization was modified. No quote is awarded and no procurement side effect is introduced.
- Acceptance boundary: source implementation and regression source only. Tests NOT RUN. No build/typecheck/CI/browser/DB/Bolt/Preview/Vercel/production operation or PASS is claimed.
- NEXT_ACTION_ID: `REF-NL-SUPPLIER-QUOTE-COMPARISON-ASSISTANT-001` — exact-SHA Bolt non-production acceptance for SQL rounding parity, same-tenant purchasing authorization, comparison basis, history basis, performance sample gates and zero-write behavior.



## P3 AI GOVERNANCE HARDENING — SANITIZER FALLBACK AND OPERATIONS TELEMETRY INTEGRITY — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Starting main SHA: `055313bc534bd2d8e68aa491f640c45530110398`.
- Exact source/test commit: `833b98cfa6ee3da43656214c761393b0a11b0a7c`.
- Updated the existing deterministic free-quota router in `src/lib/intelligence/free-ai-policy.ts`:
  - The sanitizer call is now fail-closed. If the sanitizer throws, reports success with a non-string question, returns an empty question, or exceeds the 1200-character gateway input limit, the route returns `UNSAFE_QUESTION` and falls back to `RULE_BASED` or `MODEL_UNAVAILABLE`; no provider is selected.
  - The sanitized question is trimmed and is the only question value returned in the selected route. `paidSpendLimit` remains exactly zero.
- Hardened `summarizeAiOperations()` in the same file:
  - Enforces a maximum of 5000 events, unique bounded event IDs, allow-listed provider/mode/status values, bounded safe reason codes, parseable event timestamps not later than `asOf`, and elapsed time null or a safe integer from 0–600000 ms.
  - A malformed, duplicate, future or unbounded event population throws and is withheld; it is not partially summarized as a healthy population.
  - Latest event time is selected by parsed instant; failure reason codes are de-duplicated and sorted. Arbitrary prompt/provider payload/secret properties are never projected.
- Regression source added to `src/lib/intelligence/free-ai-policy.test.ts` for sanitizer exceptions, malformed/non-text/overlong sanitized questions, duplicate/future/malformed telemetry events, and valid latest-event/error-code aggregation.
- Exact blobs:
  - `src/lib/intelligence/free-ai-policy.ts` — `11b47c74a8fd57f4547b85d85eca15c9b7ad5b88`.
  - `src/lib/intelligence/free-ai-policy.test.ts` — `1f88bcf6ec5e1374e7bd4faeb4fedea11d28f7f1`.
- The change does not activate, configure, or call an external AI provider. It does not alter Edge Function credentials, provider URLs, budget limits, quotas, privacy grants, database permissions or production settings. No paid spend, provider request, prompt, personal data or business data was sent.
- Acceptance boundary: source and regression tests only. Tests NOT RUN. No build/typecheck/CI/browser/DB/Bolt/Preview/Vercel/production operation or PASS is claimed.
- NEXT_ACTION_ID: `REF-AI-FALLBACK-001` — exact-SHA acceptance of sanitizer fail-closed behavior, quota evidence eligibility, deterministic fallback, telemetry population validation, privacy and zero-paid-spend boundaries. Keep runtime provider activation disabled until free-tier, zero-cost and data-egress claims are proven from current provider evidence and owner approval.



## P3 BUSINESS HEALTH SOURCE PRECISION — EXACT FINANCIAL CENTS AND CONCENTRATION ROUNDING — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Source commits:
  - `3c0e07c15f000174f53f27e0cc9e9c040e1cbe90` — introduced a shared exact-decimal minor-unit and SQL percentage-rounding helper.
  - `251051a4cff0bef51ed453cf77b4fc9b5e937f0e` — integrated exact arithmetic into both source-backed business-health readers and added regression tests.
- Added `src/lib/intelligence/financial-precision.ts`:
  - Converts decimal strings/numbers into bounded integer minor units without binary floating-point subtraction.
  - Uses a conservative 10^15 minor-unit bound so returned JS numbers preserve cent precision.
  - Implements PostgreSQL-compatible positive `round(numeric,2)` percentage rounding in integer arithmetic.
- Hardened `src/lib/intelligence/supplier-posted-payable-activity-client.ts`:
  - Net payable movement must now equal gross posted payable credits minus posted supplier credit-note debits exactly in integer cents; a one-cent difference is rejected.
  - Top-five concentration percentage must equal the source's rounded `top5/gross × 100` at exactly two decimal places; a 0.01 percentage-point discrepancy is rejected.
  - Count aggregation across currencies uses BigInt before comparison with the source total.
  - Missing nullable fields are distinguished from explicit nulls and malformed fields are rejected.
- Hardened `src/lib/intelligence/product-revenue-concentration-client.ts`:
  - Top-five net invoice-line amount must not exceed the verified net amount.
  - The top-five/net percentage must exactly match source rounding to two percentage decimals; no 0.011 tolerance remains.
  - Cross-currency invoice and invoice-without-lines population totals use BigInt.
  - Missing nullable fields are rejected rather than interpreted as an explicit null.
- Added regression files:
  - `src/lib/intelligence/financial-precision.test.ts` — exact decimal parsing, over-precision/unsafe values, negative values, and PostgreSQL percentage half-up boundaries.
  - `src/lib/intelligence/supplier-posted-payable-activity-client.test.ts` — accepted source-aligned totals, one-cent net mismatch, one-hundredth percentage mismatch and absent nullable field.
  - `src/lib/intelligence/product-revenue-concentration-client.test.ts` — accepted SQL-rounded ratio, one-hundredth percentage mismatch, top-five amount exceeding net and absent nullable field.
- Exact final blobs:
  - `financial-precision.ts`: `0bebd4c9d539dd67d8eb1de37e869a8cc78ca944`.
  - `financial-precision.test.ts`: `4a8fde6f7c13dce97f7e7a48cee56d4451762eed`.
  - `supplier-posted-payable-activity-client.ts`: `006598275108a8c884bbc8ad2bb9263cd65c2bc0`.
  - `supplier-posted-payable-activity-client.test.ts`: `cbeab59bd1c8a5690f003d00622c4cc05743c66f`.
  - `product-revenue-concentration-client.ts`: `26859285482c0ccfb9a5b47834dd4ef90e20bad1`.
  - `product-revenue-concentration-client.test.ts`: `d6a03c662bbd39533877237ffdaaa1f8a9d289ad`.
- No SQL migration, accounting entry, payment, supplier balance, inventory, customer invoice or external integration was changed. Existing migrations `20261106210000_business_health_product_revenue_concentration.sql` and `20261106220000_business_health_supplier_posted_payable_activity.sql` remain unchanged.
- Acceptance boundary: implementation and regression sources only. Tests NOT RUN. No build/typecheck/CI/browser/DB/Bolt/Preview/Vercel/production operation or PASS is claimed.
- NEXT_ACTION_ID: `REF-BUSINESS-HEALTH-MAP-001` — Bolt exact-SHA non-production acceptance for source-aligned decimal/percentage arithmetic, finance authorization, tenant isolation, source completeness and no financial side effects.



## P3 BUSINESS HEALTH TREND ENGINE — SOURCE POPULATION PARITY — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Starting source head: `b663351e54d8fb7e3b6577f2f04743093a5e27ee`.
- Exact code/test commit: `cef56b2e730d0e15da458e6933fba22da0a142d8`.
- Hardened the existing `buildSupplierPayableConcentrationTrend()` in `src/lib/intelligence/supplier-payable-concentration-trend.ts` so its pure engine boundary independently validates both current and baseline snapshots before creating currency maps:
  - `currencyCount` must reconcile exactly with the currency rows.
  - Currency codes must be valid and unique; duplicate rows can no longer be silently overwritten by `new Map()`.
  - Sum of per-currency `sourceEntryCount` must match the snapshot total using BigInt.
  - Formula ID/version, activity scope, complete aggregation marker and VERIFIED/NEEDS_REVIEW/EMPTY population semantics must reconcile.
  - Every row's exact cents must satisfy net movement = gross posted payable credits − supplier credit-note debits.
  - Top-five amount must not exceed gross amount and the percentage must equal the exact PostgreSQL two-decimal rounding of top5/gross.
  - A malformed current or baseline source returns `NOT_COMPARABLE` with `SUPPLIER_TREND_SOURCE_CONTRACT_INVALID`; no partial or overwritten currency result is produced.
- The engine reuses `financial-precision.ts`; no duplicate decimal arithmetic implementation was added.
- Regression source in `src/lib/intelligence/supplier-payable-concentration-trend.test.ts` now covers duplicate currency rows, inconsistent currency count/source-entry totals, one-cent net movement mismatch, one-hundredth percentage-point mismatch, in addition to existing equal-window, as-of, currency-missing and supplier-diversity cases.
- Exact blobs:
  - `src/lib/intelligence/supplier-payable-concentration-trend.ts`: `a2364998b9e0a0a041eba21a4f8f09393b605a6a`.
  - `src/lib/intelligence/supplier-payable-concentration-trend.test.ts`: `1b92c29cff24cdf98bd8580f89adb61a81054dce`.
- No SQL migration, RPC, accounting entry, payment, supplier balance, purchase order, inventory or external provider behavior changed.
- Acceptance boundary: code and regression sources only. Tests NOT RUN. No build/typecheck/CI/browser/DB/Bolt/Preview/Vercel/production operation or PASS is claimed.
- NEXT_ACTION_ID: `REF-BUSINESS-HEALTH-MAP-001` — exact-SHA Bolt non-production acceptance for current/prior snapshot population parity, per-currency exact cent and percentage arithmetic, same asOf/equal adjacent windows, sample diversity, finance authorization, tenant isolation and no side effects.



## P1 BODY HARDENING — CUSTOMER AMENDMENT IDEMPOTENCY PAYLOAD BINDING — 2026-11-06

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Base main SHA: `7781f1a31759f725d7142b1c69d7d104b54a66e9`.
- Added `supabase/migrations/20261106300000_customer_amendment_idempotency_payload_guard.sql`, replacing the existing customer amendment RPC after the immutable snapshot migration.
- A reused idempotency key now returns the original amendment only when the exact trimmed note, line count, unique full item set, and proposed quantity for every item match its append-only snapshot. Missing/incomplete snapshots, duplicate/missing item pairs, extra JSON properties, price/status fields, changed note, or changed quantities are rejected rather than reported as a successful replay.
- Customer UI retries retain the key only for the exact serialized order/note/quantity fingerprint. A changed proposal obtains a new key; a successful server acknowledgement clears both key and fingerprint.
- Added `src/test/customer-amendment-idempotency-migration.test.ts` covering the database replay contract, immutable snapshot dependency, quantity-only field boundary and UI fingerprint binding.
- No customer price, invoice, stock, reservation, ledger or payment write was added. The RPC continues to derive prices on the server and leaves order confirmation to staff.
- Acceptance boundary: source code and regression assertions only. No migration was applied in Supabase/Bolt; tests, full build, browser acceptance and runtime acceptance were NOT RUN. Do not claim the new migration is operationally accepted until migrations `20261106250000`–`20261106300000` are applied in order and the exact-payload replay / changed-payload rejection cases are run against the deployed schema.
- NEXT_ACTION_ID: `DLV-004-CUSTOMER-AMENDMENT-IDEMPOTENCY-001` — apply the pending-order/amendment migrations in order; verify same-payload retry returns the original amendment, changed note/quantity/key reuse rejects without mutation, all line snapshots are complete, and customer price/financial injection is rejected.


## P1 EXECUTIVE RECEIVABLE AGEING + IMMUTABLE DECISION PRIORITY — 2026-11-07

- Repository/branch: `Report-Engainall/Nasr1` / `main`.
- Exact current source SHA at this checkpoint: `ce87c0d6db6c04c0dffe82b160176b7db8fa3e42`.
- Added `supabase/migrations/20261107000100_executive_liquidity_customer_aging_decision_snapshots.sql`.
- Added a tenant-scoped customer receivable ageing RPC and strict TypeScript client. Receivables are grouped by customer and currency; ageing buckets are reconciled to the outstanding total and source invoice/payment references are retained. Currency totals are never merged. Malformed currency, inconsistent totals, incomplete rows or unauthorized finance access fail closed; partial source coverage stays explicitly PARTIAL.
- Extended the decision outcome contract with a server-validated, write-once candidate snapshot. It stores priority P0–P3, score, action, rationale, risk, next step, owner, expected outcome, impact amount/currency, impact status/reason, evidence identifiers, metric keys, as-of timestamp, formula versions, creation and expiry. The atomic proposal RPC persists the snapshot with the proposal and audit event under tenant/permission/idempotency checks.
- Connected collection follow-up and evidence-backed dead-stock actions to the persisted snapshot flow. A dead-stock action is withheld unless movement/availability evidence is verified; financial exposure is kept unavailable unless the source unit cost and currency are verified. No purchase, journal, payment or stock side effect is performed by the suggestion.
- Connected the daily decision board to the saved snapshot and deterministic priority ordering. Financial impact comparison is used only for the same unit and currency. Subsequent UI fixes add overdue/review ordering tie-breaks, complete deferred-state labels, narrow ATP null handling, and explicitly discriminate the natural-language assistant result types.
- Added regression tests for customer/currency aggregation, ageing-bucket reconciliation, malformed currency, partial coverage, finance denial, valid/invalid decision snapshot parsing and atomic snapshot persistence.
- Corrected the existing customer service portal entrypoint migration's function comment to point to the function that the migration actually creates; this removes a deterministic PostgreSQL import-finalizer blocker without changing the function behavior.
- Additional strict TypeScript fixes in AI gateway failure types, commerce policy scoping, liquidity completeness literals, explicit personalization consent, replenishment output types, scenario null-baselines, shift timezone parsing, customer directory DTOs and customer SLA RPC composition. These are type-contract fixes, not runtime acceptance claims.
- Exact source commits: `a6385eca11fb44b5961145817739f73841101322`; `58cc7e4fa05f834d306870fd256e1cb3930edbd1`; `c0ef76ca251caebaafb7b3512bac3af46735e351`; `ce87c0d6db6c04c0dffe82b160176b7db8fa3e42`.
- New acceptance leaf: `DLV-010-CUSTOMER-RECEIVABLE-AGING-DECISION-SNAPSHOTS-001` — `IMPLEMENTED_ON_MAIN / ACCEPTANCE_PENDING`.
- The exact-SHA GitHub workflows for `ce87c0d6db6c04c0dffe82b160176b7db8fa3e42` were started (P1 TypeScript, Aghbari Commerce checks, P2 Playwright, static analysis, secret scan, one-main cleanup). They have not yet produced final acceptance results in this checkpoint. No test/build PASS, migration application, Bolt database connection, browser acceptance, or production behavior is claimed.
- External acceptance prerequisites remain: apply the decision snapshot migration and all ordered dependencies to a controlled non-production tenant; verify tenant isolation, finance denial, exact balance/bucket reconciliation, snapshot immutability, same-payload replay and changed-payload rejection, UI loading/empty/error states, and no financial side effects.
- NEXT_ACTION_ID: `DLV-010-CUSTOMER-RECEIVABLE-AGING-DECISION-SNAPSHOTS-001` — finish exact-SHA CI, apply the migration on Bolt/Supabase non-production, and record database-backed acceptance evidence before enabling these analytics in operational decisions.
- NEXT_ACTION_ID (parallel): `DLV-001` — continue mapping all mandatory canonical requirements to stable leaf acceptance IDs and exact tests; the global 100% coverage gate remains OPEN.

## P1 DELIVERY — 2026-11-07 — UNIFIED ADMIN ROLE / PAGE / OPERATION ACCESS MATRIX

- Repository: `Report-Engainall/Nasr1`; branch: `main`.
- Exact current main SHA: `d81e2668c17f04ccb0beff8d9d17dcb93c284c85`.
- Source implementation commit: `61d707d4ae55e9e1663ab5b184ed5853a229cb07`.
- P1 workflow wiring commit: `fca5eba3a72aa78eeb5b4e99e717bff4084df088`.
- Test correction commit: `d81e2668c17f04ccb0beff8d9d17dcb93c284c85`.
- Changed paths:
  - `src/components/AdminAccessMatrix.tsx`
  - `src/test/admin-access-matrix-ui.test.tsx`
  - `.github/workflows/p1-targeted-typecheck.yml`
- Replaced the previous one-role-at-a-time default with a simultaneous comparison for all six defined roles. The matrix shows every registered admin page and operation, whether each role is allowed or denied, and the policy limit or role-level denial reason. Retained the single-role detailed view as an optional inspection mode.
- Added role summary counts and a clear boundary note: this matrix is explanatory only; server RPC authorization, tenant/resource scope, workflow state and RLS remain authoritative. No permission policy, SQL, RPC, RLS rule or role assignment was changed.
- Added UI regression tests for all role/page/operation cells, representative finance and pricing denials/allowances, and switching to single-role detail.
- Added the new test to the scoped P1 workflow so it runs on every exact-main P1 assurance cycle.
- Exact-SHA evidence on `d81e2668c17f04ccb0beff8d9d17dcb93c284c85`:
  - P1 Targeted TypeScript Assurance: run `42381047282` — SUCCESS.
  - Scoped Vitest: 5/5 files passed; `src/test/admin-access-matrix-ui.test.tsx` passed 2/2 tests.
  - Strict P1 typecheck and supplemental P1 TypeScript AST budget check: SUCCESS.
  - P1 Secret Scan: run `42381047237` — SUCCESS.
  - Free Static Analysis: run `42381047270` — SUCCESS.
  - One-main-branch cleanup: run `42381047292` — SUCCESS.
  - Full Aghbari Commerce run `42381047228`: FAILURE in unrelated existing test areas (including intelligence workspace, decision/evidence readers, promotion overlap, dead-stock and natural-language assistant tests). Do not transfer this result to the matrix UI test; do not mark the full project roll-up green.
  - P2 Playwright run `42381047251` was still IN_PROGRESS at this checkpoint. The authenticated customer/tenant job is separately skipped when protected fixtures are unavailable.
- Acceptance boundary: P1 component/targeted regression and type assurance pass on the exact SHA. Admin-authenticated browser proof of the settings surface at 360px/1280px, keyboard and screen-reader interaction remains pending. No Bolt database, production database, deployment or production operation was changed or verified.
- Matrix leaf: `DLV-002-ADMIN-ROLE-ACCESS-COMPARISON-001` — `IMPLEMENTED_ON_MAIN / P1_TARGETED_CI_PASS / P2_BROWSER_ACCEPTANCE_PENDING`.
- NEXT P1 ACTION: `DLV-002-ADMIN-ROLE-MATRIX-BROWSER-ACCEPTANCE-001` — obtain the authorized non-production admin browser fixture; verify the settings surface at 360px and 1280px, horizontal table access, keyboard navigation, accessible names and role/operation reasons. Keep this UI leaf separate from server-side authorization acceptance.
- Project-level open gates remain unchanged: DLV-001 coverage mapping is OPEN; finance receivable-ageing, supplier/cash opening and statement migrations remain database-acceptance pending; overall release remains NO-GO.

## P3 PERFORMANCE CHECKPOINT — 2026-11-12

- Dedicated checkpoint: `docs/performance/RESPONSE_TIME_OPTIMIZATION_CHECKPOINT_2026-11-12.md`.
- Exact code-bearing SHA: `9193f88b04b0681c539db735d649e4103949277b`.
- GitHub Actions run [43109175708](https://github.com/Report-Engainall/Nasr1/actions/runs/43109175708): **SUCCESS** on that exact SHA (16/16 Vitest files, the two new scoped-cache regressions, P1 strict TypeScript, client/SSR/Nitro build).
- Implemented route-level lazy admin workspace loading, 22 view-level lazy imports inside the existing role-checked boundary, bounded-parallel catalogue reads and explicit session-scoped in-memory stale-while-revalidate caching for low-risk category references only.
- Build evidence: `AghbariApp` client chunk moved from 1,891.64 KB / 459.49 KB gzip on baseline SHA `92940d4ba71aabfb7e71293e2208f92d088d6459` to 225.74 KB / 64.24 KB gzip on `9193f88`. Specialist code is now separate chunks.
- Acceptance remains **PARTIAL / OPEN**. No real-browser cold/warm route timings, P75/P95, query-plan evidence or database index acceptance has been collected. The first storefront `index` chunk remains 385.32 KB / 120.10 KB gzip in the latest build. Do not interpret the admin chunk reduction as a storefront-wide speedup.
- No Supabase migrations, indexes, live database state, production configuration or deployment were changed.
- Next: collect per-route browser waterfalls and P75/P95; profile the dashboard `fetch_staff_orders` and full `fetchProducts` reads; only then make plan-backed, tenant-safe SQL/RPC/index changes. See the dedicated checkpoint for exact files, sizes and acceptance boundaries.


---

# ACTIVE REFERENCE-MODEL RECONCILIATION CHECKPOINT — 2026-11-12

> Repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
> Reference/source review was performed against application-code HEAD `8aa5aefb25f3430092fa0b3d6e3426c1446b8af2`.
> Full programmer brief: [`docs/reference-model-reconciliation/REFERENCE_MODEL_GAP_CLOSURE_REPORT_2026-11-12.md`](../reference-model-reconciliation/REFERENCE_MODEL_GAP_CLOSURE_REPORT_2026-11-12.md).
> Report commit: `c148b23c0adfd531349072729698a8032727e32f` (documentation only).
> Original reference archive is durably retained in the ChatGPT Library at `/Nasr1-Reference-Model-2026-11-12/all.rar`; the report copy is stored beside it.
> Archive inventory: 84 PNG screenshots + architecture Markdown + architecture JSON + reference-links TXT; archive SHA-256 `76636460bd369a14ab821c3aa5f676b67b02fe29d0780c61e088d5f3ef8d464a`.
> Required implementation policy: preserve every current Nasr1 feature, reuse existing engines, and add only missing reference screens/capabilities. Main admin groups remain the existing six `ADMIN_NAV_GROUPS`; add the separate restricted Developer Tools group only for the four new developer pages. Build group cards from the same navigation registry. Complete the category hierarchy above existing `parent_id`; do not create a second category engine.
> Review boundary: source mapping only; no application code, Supabase schema/data/RLS, production deployment, or Vercel action was changed by this report task. The Vercel browser view was not accepted as runtime proof. Follow the evidence requirements in the linked report and do not transfer PASS across SHAs.
> Resume instruction: read the linked report and retrieve the archived `all.rar` from the Library path above, then fetch the current `main` HEAD before implementing. Do not repeat the archive inventory or source review unless a new code SHA materially changes the route/component map.


## Follow-up P2 failure diagnosis — 2026-11-13

- Failed job: [P2 local Supabase order persistence and tenant isolation](https://github.com/Report-Engainall/Nasr1/actions/runs/43333792309), job ID `131586016315`.
- Exact failing acceptance: `scripts/test-price-grid-atomicity.mjs` at manager identity/role precondition, before the atomic write/rollback/audit/stale-writer assertions.
- Recorded context: authenticated JWT subject `b5c1f633-106e-491c-95b7-4940c86eaa03`; `current_profile_id()=NULL`; `current_organization_id()=NULL`; direct authenticated profile visibility count `0`; profiles policies are `own_profile_read:PERMISSIVE:SELECT` and `tenant_org_scope_profiles:RESTRICTIVE:ALL`; profile table owner is `postgres`, `FORCE ROW LEVEL SECURITY=false`; `current_profile_id()` is owned by `postgres` and `SECURITY DEFINER=true`.
- The service-role fixture query finds exactly one active manager profile by the generated manager email, and the fixture creates that profile with the auth user ID returned by local Supabase Auth. Thus the visible evidence points to an authenticated-session/profile-context mismatch, but it does not yet isolate whether the cause is the local JWT/session test harness or a database policy/helper interaction.
- Do not weaken `tenant_org_scope_profiles`, `current_profile_id()`, price-grid manager authorization, or tenant isolation to force this test green. Next repair must add a focused isolated diagnostic/test for the profile helper under the authenticated role, then correct only the proven fixture or helper defect and rerun the exact local acceptance job.
- Since this step failed, the subsequent local cash expense, purchase receipt, built-source authenticated checkout, cross-tenant denial, XLSX, return, print and customer-manager browser checks in that job did not execute. No success is claimed for them.
- The separate public Storefront read-only Playwright smoke completed successfully. No hosted Supabase project or production data was used.

## Path A implementation checkpoint — 2026-11-13 — evidence source SHA `5d5fa012d53b6f3d6a22ec6096444740cecc1108`

- The existing product-image batch engine now provides local previews, file size/type, accessible progress and a formula-safe UTF-8 CSV export. P1 passed on prior code SHA `c022741e...` (74/74 files, 559/559 tests, strict TypeScript, production build).
- Fixed duplicate general-ledger rendering in `653c9e33...`; P1 run [#43350373053](https://github.com/Report-Engainall/Nasr1/actions/runs/43350373053) passed 74 test files / 559 tests, strict TypeScript and production build on that exact SHA.
- P2 on `653c9e33...` passed migrations, local endpoint guard, price-grid atomic rollback/audit/concurrency, cash-expense idempotency/concurrency, purchase-receipt accounting, persisted order + cross-tenant denial, stock/purchase XLSX, checkout replay, returns/credit memo, audited Onyx export and finance/task print. The only failed step was customer-manager UI acceptance due to a whole-body assertion that matched the `/admin/finance` breadcrumb.
- Corrected that test in `5d5fa012...`: access checks now inspect the actual customer-manager denial panel and separately assert that only customer navigation and no protected session/ledger/revocation/credit controls are exposed. No database authorization assertion was weakened.
- Enabled central device-session fixtures in `ee2a70c5...`: a distinct, confirmed local admin Auth profile and separate manager target are created in the same isolated local tenant. The verifier enforces loopback endpoints, active Auth-linked profiles, roles and tenant equality. No synthetic JWT or server-policy change is used.
- Current P2 exact-source run [#43351991031](https://github.com/Report-Engainall/Nasr1/actions/runs/43351991031) verifies source SHA `5d5fa012d53b6f3d6a22ec6096444740cecc1108`. At this checkpoint the terminal outcome has not been proven; prior SHA PASS labels do not transfer. Intermediate run [#43351800195](https://github.com/Report-Engainall/Nasr1/actions/runs/43351800195) was cancelled by the later commit and is not evidence.
- Release remains **NO-GO** until P2 succeeds on the final source SHA, including customer-manager privacy/audit and central device-session immediate revocation. No Vercel, hosted Supabase mutation, production migration, deployment or paid service was used.

---

## ACTIVE EXECUTION CHECKPOINT — 2026-11-13 — CUSTOMER LOCALIZED QUANTITY INPUTS

> Repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
> Merged commit: `7efcbf51b12b21963eeeec9c85e7a6938bd181fc`; PR [#429](https://github.com/Report-Engainall/Nasr1/pull/429) is **MERGED**.
> Implementation source SHA: `8efe6c1c4a2ed66f305d1818e9adeb955fc25d9b`.
> Record: [P1_CUSTOMER_LOCALIZED_QUANTITY_INPUTS_2026-11-13.md](../execution/P1_CUSTOMER_LOCALIZED_QUANTITY_INPUTS_2026-11-13.md).

## Implemented

- Shared normalizer `src/lib/localized-number-input.ts` and unit tests `src/lib/localized-number-input.test.ts`.
- Customer return quantity input in `src/components/CustomerReturnRequest.tsx` accepts Arabic-Indic and Persian digits and the Arabic decimal separator.
- Customer order amendment quantities in `src/components/CustomerOrders.tsx` use the same normalization before existing validation/submission.

## Preserved contracts

- Existing returnable-quantity ceiling, positive-value rule and three-decimal precision remain enforced by `buildCustomerReturnLines`.
- Existing order amendment ceiling, positive-value rule and three-decimal precision remain unchanged.
- Existing Supabase RPCs, idempotency, amendment version history, approval and inventory behavior remain unchanged.
- No SQL, migration, RLS, Auth, pricing, inventory-write or production data change; no Vercel or paid service.

## Exact proof boundary

- P1 PR run [#43353568219](https://github.com/Report-Engainall/Nasr1/actions/runs/43353568219), source SHA `8efe6c1c4a2ed66f305d1818e9adeb955fc25d9b`: **SUCCESS** — Vitest, strict TypeScript and production build.
- P2 PR run [#43353568302](https://github.com/Report-Engainall/Nasr1/actions/runs/43353568302), source SHA `8efe6c1c4a2ed66f305d1818e9adeb955fc25d9b`: **SUCCESS**. Public read-only Storefront smoke and isolated local Supabase/PostgreSQL 17 acceptance both passed; the local acceptance job completed all 43 workflow steps, including authenticated order persistence and cross-tenant denial, stock/purchase-order XLSX, checkout replay, full customer return request/review/receipt/credit-memo workflow, audited Onyx export, finance/operational print, customer-manager authorization, and device-session revocation. The separate generic order/tenant job was **SKIPPED**, but the dedicated local Supabase job executed and passed the authenticated order/tenant assertions.
- P1 push run [#43353836138](https://github.com/Report-Engainall/Nasr1/actions/runs/43353836138), merged main SHA `7efcbf51b12b21963eeeec9c85e7a6938bd181fc`: **SUCCESS** — Vitest, strict TypeScript and production build.
- Overall product release remains **NO-GO** until the unrelated database/tenant/finance/order acceptance gates in this document are closed. This commit closes only localized quantity entry.


---

## FOLLOW-UP CHECKPOINT — STOREFRONT LOCALIZED PURCHASE QUANTITY — 2026-11-13

- PR [#430](https://github.com/Report-Engainall/Nasr1/pull/430) merged to `main`: `f90f03e65a77733fbfa4c438757d2a072f856635`.
- Reused `normalizeLocalizedDecimalInput` in product-detail quantity and Quick Order Matrix; added `Storefront.localized-quantity.test.tsx`.
- Existing product quantity policy (minimum, package multiple, stock and safe whole-number check) and `validateQuickOrderLines` remain the authority; no pricing, stock, RPC, SQL or RLS change.
- P1 PR run [#43355136346](https://github.com/Report-Engainall/Nasr1/actions/runs/43355136346), source SHA `ff20fe008862ebea1e4bc721d983f28253e652e3`: **SUCCESS** (Vitest, strict TypeScript, production build).
- P2 PR run [#43355136206](https://github.com/Report-Engainall/Nasr1/actions/runs/43355136206): public Storefront smoke **SUCCESS**; generic customer order/tenant job **SKIPPED**; local Supabase acceptance was **IN_PROGRESS** at service startup. Do not treat P2 as complete for PR #430.
- Push runs on merged SHA: P1 [#43355464142](https://github.com/Report-Engainall/Nasr1/actions/runs/43355464142) and P2 [#43355464084](https://github.com/Report-Engainall/Nasr1/actions/runs/43355464084) were **PENDING** at this checkpoint.
- Expanded implementation record: [P1_CUSTOMER_LOCALIZED_QUANTITY_INPUTS_2026-11-13.md](../execution/P1_CUSTOMER_LOCALIZED_QUANTITY_INPUTS_2026-11-13.md).


---

## ACTIVE PATH A CHECKPOINT — MY AGHBARI RECENTLY VIEWED PRODUCTS — 2026-11-13

- Base main SHA: `184da04ef620f8df9f5e07283c536e80a33a76db`.
- Work branch: `feat/customer-recently-viewed-main-20261113`.
- Added a profile-scoped, browser-local recently viewed history to the existing customer product-detail flow and My Aghbari account workspace. It records only public product ID/name/item code/safe image URL/timestamp, is limited to 12 unique entries, and exposes remove/clear controls.
- Recording is gated on Auth readiness, customer role, non-staff identity, profile ID and the currently resolved product/route ID. Staff, restricted and anonymous sessions do not record or see the panel.
- Historical browser data is not a price, stock or availability source; opening an entry returns through the existing product route. No SQL, RPC, RLS, Auth, dependency, hosted Supabase write or Vercel change was made.
- Target-owned tests cover profile isolation, eligibility, unsafe/signed image URLs, history bounds, account visibility, deep links, item removal and profile-scoped clearing.
- Execution record: [P1_CUSTOMER_RECENTLY_VIEWED_2026-11-13.md](../execution/P1_CUSTOMER_RECENTLY_VIEWED_2026-11-13.md).
- Reference and license notes updated in the existing CUSTOMER_STOREFRONT_EVOLUTION, GITHUB_REFERENCE_CATALOG, EXTRACTED_COMPONENTS_REGISTER, REFERENCE_UI_COMPARISON and THIRD_PARTY_LICENSE_REGISTER documents. No Hydrogen code was copied.
- Status: implementation authored on work branch; exact-head P1/P2 acceptance is pending. Do not mark completed until the relevant runs terminate successfully. Hosted external customer/tenant E2E remains distinct from local Supabase acceptance.


---

## FINAL ACCEPTANCE — MY AGHBARI RECENTLY VIEWED PRODUCTS — 2026-11-13

- PR #432 merged to `main` at `6a7290eb219d906fec7596d125569c5036e0ba9f`; tested feature head was `dc307541e99e151ef6580c519243eb646da77f13`.
- P1 run [#43358781222](https://github.com/Report-Engainall/Nasr1/actions/runs/43358781222): **SUCCESS** — 81 test files / 597 tests, strict TypeScript and production build.
- P2 run [#43358781112](https://github.com/Report-Engainall/Nasr1/actions/runs/43358781112): **SUCCESS** — public read-only Storefront Playwright, and dedicated isolated local Supabase/PostgreSQL 17 acceptance.
- The dedicated local acceptance passed tenant fixture setup, RPC guard checks, price-grid atomicity/audit/concurrency, cash-expense source posting and idempotency, purchase receipt accounting, authenticated order persistence and cross-tenant denial, stock/purchase XLSX, checkout replay, return/credit memo, Onyx export, finance/task print, customer-manager privacy/audit and central device-session immediate revocation.
- The separate hosted/external customer-order-tenant job was **SKIPPED**; do not infer hosted E2E acceptance or cross-device sync.
- Feature code is merged and accepted on the exact PR source SHA. No hosted Supabase write, production migration, deployment or Vercel use.
- Dedicated record: `docs/execution/P1_CUSTOMER_RECENTLY_VIEWED_2026-11-13.md`.



---

## ACTIVE P3 CHECKPOINT — REFERENCE-MODEL OBSERVABILITY — 2026-11-13 10:25 Asia/Aden

- Repository: `Report-Engainall/Nasr1`; canonical branch: `main`; current main at checkpoint creation: `f6c3ea016113e05b18cbc629afc483f8b56de59c`.
- P3 observability source/test changes were tested on exact application SHA `745989a0e4fe1bc5cc3724a62aa3f0384abfce0d`; the current main is a descendant and preserves those four P3 files.
- P1 [run #43385044639](https://github.com/Report-Engainall/Nasr1/actions/runs/43385044639): **SUCCESS** on exact SHA `745989a0e4fe1bc5cc3724a62aa3f0384abfce0d` — 102/102 test files, 737/737 tests, strict TypeScript PASS and production build PASS. P3 probe tests: 6; P3 panel tests: 4.
- P2 [run #43385044627](https://github.com/Report-Engainall/Nasr1/actions/runs/43385044627) on SHA `745989a...`: **CANCELLED** by a later main update; external customer/order/tenant E2E: **SKIPPED**.
- Current-main P2 [run #43385210670](https://github.com/Report-Engainall/Nasr1/actions/runs/43385210670) on `930b098ccbd072fc9b87d1952a6da7c6aa3e4586`: **IN_PROGRESS** at last verified read. The public read-only Playwright job built and launched the local app but had not completed browser assertions; separate external customer/order/tenant job: **SKIPPED**. Do not mark P2 PASS.
- P3 probe increment: existing admin-only `get_ai_gateway_budget` read now records local request start/completion and bounded monotonic browser round-trip duration. The UI states this is not DB execution latency. Denied/unavailable/invalid results preserve timing; malformed timestamps and invalid duration fail closed. Global system health and provider connectivity remain **UNKNOWN**.
- P1-owned mounting remains open: `SystemHealthPanel` and `SourceBoundaryStatusPanel` exist with tests but are not mounted in shared Settings/Admin navigation. `ArchitectureRegistryPanel` is already mounted in protected manager/admin Settings; do not duplicate it. P1 owns shared navigation and authenticated browser acceptance under Issue #422.
- Dashboard group cards and category hierarchy already exist on main; do not rebuild either.
- Still **BLOCKED** pending secure server contracts: tenant-scoped per-attempt AI audit read; append-only persistent prompt version/audit storage; durable error event store; trusted server-side repository read and human-approved developer patch pipeline.
- No hosted DB writes, migrations, RLS/Auth changes, secrets, Vercel, deployment, paid services or external AI calls.
- Next: P1 mounts the two existing observability panels with supported manager/admin gates and authenticated desktop/mobile browser acceptance. P2 must finish exact-current-main validation. Do not transfer PASS across SHAs.



---

## P3 STATUS REFRESH — CURRENT MAIN AND CI — 2026-11-13

- Main documentation checkpoint: `b90e2d1881861f7f4253ac1cfdc0361ebf377726`; application source is unchanged from code SHA `f6c3ea016113e05b18cbc629afc483f8b56de59c` (documentation-only descendant).
- Latest P1 revalidation [#43385519690](https://github.com/Report-Engainall/Nasr1/actions/runs/43385519690): **IN_PROGRESS** on exact main SHA `b90e2d1881861f7f4253ac1cfdc0361ebf377726`; no outcome claimed. Previous P1 [#43385044639](https://github.com/Report-Engainall/Nasr1/actions/runs/43385044639) remains **SUCCESS only** on exact code SHA `745989a0e4fe1bc5cc3724a62aa3f0384abfce0d`.
- Current P2 [#43385446766](https://github.com/Report-Engainall/Nasr1/actions/runs/43385446766): **IN_PROGRESS** on exact source SHA `f6c3ea016113e05b18cbc629afc483f8b56de59c`; local build and server startup completed, public read-only browser assertions remain pending. External customer/order/tenant E2E: **SKIPPED**.
- Previous P2 attempts on `745989a...` and `930b098...` were **CANCELLED** by later main updates; do not count them as acceptance.
- P1-owned mounting remains open: `AdminPages.tsx` imports/renders `ArchitectureRegistryPanel` only; it does not import/render `SystemHealthPanel` or `SourceBoundaryStatusPanel`. P1 owns mounting and authenticated desktop/mobile browser acceptance under Issue #422.
- Existing dashboard group cards and hierarchical category tree are already implemented; do not rebuild either.
- AI per-attempt audit, persistent prompt version/audit store, durable error log and developer tooling remain **BLOCKED** pending safe server-side contracts.
- Next actions: P1 mounts the two existing panels with supported manager/admin checks; P2 finishes exact-main validation. No prior SHA PASS transfers.

---

## P3 CHECKPOINT — REFERENCE-MODEL OBSERVABILITY / PR #442 — 14 NOVEMBER 2026

- Current main before this documentation update: `bb787194e856d1f747223d1c2f2279ed2560ecb6`; P3 application implementation already present on `62923d5215e268beeb5945d393b80cbbd85887a9`.
- Exact main application acceptance: P1 #43388092831 SUCCESS (104 test files / 752 tests, strict TypeScript and production build); P2 #43388092978 SUCCESS on the same SHA, including local PostgreSQL 17 and authenticated Chromium. Hosted external customer/order/tenant E2E remained SKIPPED.
- P1 mounting of existing `SystemHealthPanel` and `SourceBoundaryStatusPanel` is under PR #442, based on main `62923d5`; latest PR head `9e4a225754776559749ce3ddbec5366b16538388`. Main does not yet contain that mount.
- P1 #43518625135: SUCCESS on exact PR head `9e4a2257` — 105/105 test files, 755/755 tests, strict TypeScript PASS and production build PASS. The earlier head `96cd0876` failed 2 existing accessibility-name assertions; P1 restored `aria-label="معمارية النظام"` in `9e4a2257`.
- P2 #43518628811: IN_PROGRESS on the exact same PR head at checkpoint time. Public Storefront read-only Playwright was still running; authenticated external customer/order/tenant job was SKIPPED. A Storefront smoke does not prove the admin observability tab.
- PR #442 remains OPEN / NOT MERGED. Review #5898879606 requests changes: add isolated authenticated Playwright admin-settings acceptance for admin/manager allow and accountant/unauthorized denial at desktop and mobile widths; verify session change clears the previous health probe and retry invokes only the existing budget read. Current jsdom integration uses mocked panel components and is not browser proof.
- P3 source readiness stays honest: per-attempt AI audit read, persistent prompt version/maker-checker store, durable error event source and trusted Developer AI repository access remain BLOCKED. Global health and provider connectivity remain UNKNOWN.
- Next: P1 adds the missing isolated browser acceptance and reruns P1/P2 on one exact new head; P3 rechecks that head plus final workflow results and integrates only when all required browser/security proof is present. The 41 reference pages and release remain OPEN / NO-GO.
- No production database, migration, RLS/Auth, external provider, secret, Vercel or paid-service activity.

---

## P2 FOLLOW-UP — PR #442 PUBLIC SMOKE COMPLETE; LOCAL PG17 RUN ACTIVE — 14 NOVEMBER 2026

- PR #442 exact head `9e4a225754776559749ce3ddbec5366b16538388`: P1 #43518625135 **SUCCESS** (105/105 files, 755/755 tests, strict TypeScript and production build).
- P2 #43518628811: public read-only Storefront Playwright **SUCCESS**; authenticated infrastructure gate **SUCCESS**; external customer/order/tenant job **SKIPPED**; local Supabase/PostgreSQL 17 + Chromium job #132208434512 **IN_PROGRESS**. It had only started dependency installation at last inspection; local migrations, tenant fixtures, DB transaction proofs and Chromium acceptance remained pending.
- Do not mark the PR P2 overall successful until the local job terminates SUCCESS. Even then, it does not prove the mounted admin observability screen because that path is not covered by the public storefront smoke or local business-flow E2E specs.
- Admin-settings authenticated browser acceptance remains **NOT RUN / BLOCKED** pending P1's Playwright coverage for admin/manager allow, accountant/unauthorized deny, mobile/desktop layout, session-change clearing and retry behavior.
- PR remains open/unmerged; sync the PR branch with current main documentation commits, then rerun P1/P2 on one exact resulting head. Main app code is unchanged by checkpoint commits.
- No hosted/production database, production deployment, Vercel, paid service or external AI call.


---

## CURRENT MAIN P3 STATUS — AI AUDIT QUALITY / LEGACY TELEMETRY — 14 NOVEMBER 2026

- Source implementation main SHA: `3e45227d13d1c25fd1e1ded4aa0e48d21964302f` (parent `3e45227d13d1c25fd1e1ded4aa0e48d21964302f`).
- P3 added deterministic quality insights to the existing per-attempt AI audit view and repaired the SQL reader against malformed historical JSONB. The source carries a per-record integrity flag; corrupt attempt details are withheld, while the original source count remains visible.
- Added eight unit cases and a local PostgreSQL 17 scalar-JSONB acceptance fixture. The fixture is not production data.
- Exact-SHA P1 run [#43525085475](https://github.com/Report-Engainall/Nas1/actions/runs/43525085475) is **IN_PROGRESS**; exact-SHA P2 run [#43525085539](https://github.com/Report-Engainall/Nas1/actions/runs/43525085539) is **IN_PROGRESS**. Neither is PASS at this update.
- The preceding main migration blob was malformed (32 repeated COMMIT markers / 1,334 lines). It was replaced on this SHA by one 199-line SQL function and one COMMIT; final proof is pending P2 PostgreSQL 17 application.
- Prompt-version persistence and bounded AI audit now exist in source/migrations; acceptance of maker-checker, tenant isolation, scalar-history handling and UI remains dependent on the current exact P2 run. Provider/model verification, free-tier and privacy proof, deployed Edge Function, durable error log and trusted Developer AI repository access remain BLOCKED.
- No production DB, live provider, Vercel, paid service or deployment was used. Release remains **NO-GO** until exact-SHA acceptance and broader 41-screen/browser gates close.


---

## CURRENT P3 ACCEPTANCE — AI USAGE QUALITY / LEGACY JSONB — 14 NOVEMBER 2026

- Current code source SHA before this documentation update: `a09eb5def9f87a90f5edaf37b17b30d7c08403ff`.
- P3 feature commit: `3e45227d13d1c25fd1e1ded4aa0e48d21964302f`; rollback-only legacy test fix: `2bfcd37a1eb35bc6d95666fdfc4f73e02348d42b`.
- P1 [#43526165500](https://github.com/Report-Engainall/Nasr1/actions/runs/43526165500) **SUCCESS** on exact source SHA `a09eb5...`: Vitest, strict TypeScript and production build passed.
- P2 [#43526165559](https://github.com/Report-Engainall/Nasr1/actions/runs/43526165559) remains **IN_PROGRESS** on exact source SHA `a09eb5...`. Public UI Playwright is running; PostgreSQL 17 local acceptance starts only after it completes. External hosted E2E is SKIPPED and is not accepted as proof.
- The prior P2 DB migration application succeeded, but the scalar fixture was correctly rejected by existing production array CHECK constraints. The harness was fixed to exercise a legacy scalar using transactional DDL + forced ROLLBACK; the current retry must prove constraints restoration and no fixture persistence.
- Do not mark the AI audit compatibility/read path as DB-tested until the current exact P2 local PostgreSQL job completes. Product launch remains **NO-GO**.

---

## P3 CHECKPOINT — ZERO-BILLING AI ROUTING + AI AUDIT JSONB HARDENING — 14 NOVEMBER 2026

- Repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
- Application source SHA for this checkpoint: `e31ce132a8bedcb6e6c539ec02813f2259b3d78d`.
- P3 feature commit: `f687751ad4b12b25c4fd5482e54616179e664319` (`feat(ai): enforce zero-billing free-provider failover`), based on the concurrent P1 storefront work at `20a406bd65cfcc3065e130cb6c6600d85e2eb9de`.
- P3 test-scope commit: `cec16888ed254c115aeb76bddb1b91c784ed99af`; adds `src/lib/intelligence/free-ai-provider-failover.test.ts` to the Vitest-discovered `src/` tree, the P1 strict TypeScript include, and P1 workflow path filters.
- P3 PostgreSQL correction commits: `71e19885fe9fee09f57e2e60da25ac09fb8c8803` (safe JSONB normalization migration) and `e31ce132a8bedcb6e6c539ec02813f2259b3d78d` (single correct BEGIN/COMMIT wrapper). New migration: `supabase/migrations/20261114130000_ai_gateway_audit_scalar_jsonb_guard.sql`; the historical `20261114110000` migration remains unchanged.

### Implemented by P3

1. **No-billing eligibility gate:** the free-provider policy now requires explicit `billingSafety=NO_PAYMENT_METHOD` in both provider metadata and its matching fresh, complete, verified quota evidence. Unknown, card-required, or automatic-billing-possible provider accounts are rejected. Input and output rates must currently be exactly zero; positive or invalid rates are rejected before any provider transport.
2. **Ordered free failover:** `chooseFreeAiRoute` returns every eligible candidate in configured primary-to-fallback order; the Edge gateway passes that list into the existing sequential executor. If a candidate fails (including quota/rate-limit response), the executor tries the next eligible candidate in the same request. No paid candidate may enter the transport callback.
3. **Honest local availability state:** the Edge gateway now reports `MODEL_UNAVAILABLE` when no externally verified free provider is available or all candidates fail. It no longer labels a static safe message as a completed `RULE_BASED` result. The application already has a separate source-backed local assistant path through `planNaturalLanguageQuery` and `runNaturalLanguageAssistantQuery` in `src/lib/intelligence/`; that remains available without depending on an external model.
4. **Fail-closed default retained:** `FREE_PROVIDER_QUOTAS` and `FREE_QUOTA_EVIDENCE` remain empty. No provider is activated, no free balance is assumed, no account/key/card is configured, and no external request is sent. This is intentional until P2 provides an authoritative quota/billing evidence source.
5. **Legacy AI audit JSONB protection:** the new migration retains the original `provider_attempts_source` for integrity classification and adds a CASE-normalized `provider_attempts_array`. Every `jsonb_array_length` and `jsonb_array_elements` call uses the safe array, while a scalar source remains flagged `provider_attempts_integrity=false`, its details remain withheld, and the original `provider_attempt_count` remains visible. The migration has exactly one `BEGIN` and one `COMMIT`.

### Exact-SHA verification

- P1 run [#43529191659](https://github.com/Report-Engainall/Nasr1/actions/runs/43529191659): **SUCCESS** on exact SHA `e31ce132a8bedcb6e6c539ec02813f2259b3d78d` — Vitest regression suite, P1 strict TypeScript check, and production build all succeeded. The new four-case provider executor test is in `src/` and included in both Vitest and the P1 strict TypeScript configuration.
- Earlier P1 run [#43528763482](https://github.com/Report-Engainall/Nasr1/actions/runs/43528763482): **SUCCESS** on exact SHA `cec16888ed254c115aeb76bddb1b91c784ed99af`, including the relocated executor tests.
- Current P2 run [#43529191754](https://github.com/Report-Engainall/Nasr1/actions/runs/43529191754): **IN_PROGRESS** on exact SHA `e31ce132a8bedcb6e6c539ec02813f2259b3d78d`. At checkpoint time the authenticated E2E infrastructure gate is **SUCCESS**, the public read-only Storefront Playwright assertions are **IN_PROGRESS**, and the external customer/order/tenant job is **SKIPPED**. The dependent local Supabase/PostgreSQL 17 job has not yet started; therefore the new JSONB migration and rollback-only scalar fixture are **NOT YET ACCEPTED**.
- Earlier P2 run [#43526165559](https://github.com/Report-Engainall/Nasr1/actions/runs/43526165559) on `a09eb5def9f87a90f5edaf37b17b30d7c08403ff` **FAILED** at the local PostgreSQL 17 AI prompt-governance audit phase with SQLSTATE `22023` / `cannot get array length of a scalar`. This is the regression addressed by migration `20261114130000`; the new migration is not marked DB-tested until current P2 completes the same fixture successfully.

### Explicit blockers — do not activate AI providers yet

- The repository still has no trusted provider-account balance/remaining-quota reader or persisted cross-request exhaustion/cooldown state. The current routing supports exact-zero-rate, no-payment-method providers only; it does **not** yet support nominally priced API calls merely covered by a free promotional/prepaid credit balance. Such calls must remain disabled until a P2-owned atomic free-credit reservation contract proves the grant covers the maximum request cost and that no payment method/automatic billing can be used.
- P2 must provide a provider quota source with explicit units (requests/tokens/credit), period/reset time, authoritative balance and freshness, source evidence, privacy/retention proof, and an atomic reservation/decrement/cooldown RPC safe under concurrent requests. If account billing safety cannot be proven, the provider remains ineligible. Do not infer balances from provider marketing pages or assume free tiers remain unchanged.
- Same-request sequential fallback is implemented; persistent provider rotation across separate requests is still **BLOCKED** pending P2's durable quota/reservation source. The application-local assistant path exists and works independently, but no claim is made that the Edge function currently invokes it automatically.
- No production database/migration, hosted Supabase write, Edge deployment, live provider request, billing setup, API key, paid service, Vercel operation, or deployment was used.
- Product launch remains **NO-GO**. The P3 work above does not close the remaining 41-screen acceptance, authenticated admin browser acceptance, hosted tenant E2E, or production database readiness.

### P2 handoff — required next implementation

Implement the trusted free-provider balance and rotation contract only after inspecting existing `ai_usage_ledger`, prompt-governance and gateway RPCs. Do not create a second AI usage engine. Add the minimum migration/RPC for provider quota evidence and atomic free-only reservation: provider/model/account alias, quota unit, free balance or request/token allowance, reset/expiry, evidence timestamp/source, `NO_PAYMENT_METHOD` plus no-auto-billing proof, reserved amount, idempotency key, and cooldown/exhaustion state. Reject any debit that would exceed the verified free grant. Test concurrent reservations, replay, quota exhaustion, provider-1 failure to provider-2 selection, all-free-quota exhaustion to local-only, and card-required/unknown billing denial on isolated PostgreSQL 17. Never deploy or call a live provider during acceptance.


---

## CURRENT P3 STATUS — AI GOVERNANCE JSONB INSERT ACCEPTANCE — 14 NOVEMBER 2026

- Latest code-bearing SHA for the AI prompt acceptance harness: `e020947f76b2353615d44590fd268882ad734bb9`.
- P3 exact checkpoint commit: `ad91dee75c70e2ae031714c9baee65fd6493e64b` (documentation update after the code-bearing SHA; no application or migration code change).
- Issue #455: root-cause analysis is documented in the issue thread. The harness now uses explicit `db.json(value)` / `tx.json(value)` wrappers from locked `postgres@3.4.9`, with pre-insert assertions proving JSONB array and scalar shapes. This avoids passing pre-serialized JSON text through the driver's JSONB serializer a second time.
- The first local P2 failure occurred at `insert source-backed local AI audit fixture` with SQLSTATE `22023` / `cannot get array length of a scalar`. No database CHECK constraint was relaxed. The historical scalar fixture remains a separate rollback-only test.
- Exact P2 run [#43533714657](https://github.com/Report-Engainall/Nasr1/actions/runs/43533714657) is **QUEUED** for code SHA `e020947f76b2353615d44590fd268882ad734bb9`. There is no terminal PostgreSQL 17 result yet; do not mark PASS.
- Earlier P2 runs [#43533130281](https://github.com/Report-Engainall/Nasr1/actions/runs/43533130281) and [#43533589204](https://github.com/Report-Engainall/Nasr1/actions/runs/43533589204) target earlier code revisions and are not evidence for the final explicit JSONB binding.
- Public Storefront smoke success on the earlier `a8445923...` run does not replace the local PostgreSQL 17 / authenticated Chromium gate. External customer/order/tenant E2E remains a separate `SKIPPED` boundary, not PASS.
- No production/hosted DB change, migration apply, Edge deployment, live AI provider call, payment/billing setup, secret, Vercel operation or paid service.
- Next: collect terminal logs from run #43533714657, verify normal `provider_attempts` insert and subsequent prompt lifecycle/four-eyes/tenant/append-only audit, then verify rollback restores both CHECK constraints and leaves no legacy scalar row. Fix only confirmed defects and bind every retry to its exact SHA.
- Product-wide production readiness remains **NO-GO**. The 41-screen reference acceptance, admin browser acceptance, hosted tenant E2E, free-quota evidence source/rotation contract, durable error event source and trusted Developer AI source remain separate open items.


## P1/P2 EXACT-SHA STATUS REFRESH — 14 NOVEMBER 2026

- P1 [#43533795662](https://github.com/Report-Engainall/Nasr1/actions/runs/43533795662): **SUCCESS** on exact main/documentation SHA `1fdd2edaa09c223dde7ff95cd59919e04f32c315` — 116 test files / 818 tests passed; strict TypeScript and production Vite/Nitro build passed.
- The P1 run's source code equals the code-bearing SHA `e020947f76b2353615d44590fd268882ad734bb9`; later changes on `1fdd2ed...` and subsequent checkpoint updates are documentation-only.
- P2 [#43533714657](https://github.com/Report-Engainall/Nasr1/actions/runs/43533714657): **IN_PROGRESS** on exact code SHA `e020947f76b2353615d44590fd268882ad734bb9`. Infrastructure gate **SUCCESS**; public read-only Storefront Playwright **SUCCESS**; external customer/order/tenant E2E **SKIPPED**. Local Supabase/PostgreSQL 17 + authenticated Chromium job #132258262810 has successfully prepared the migration copy and local-only runtime, and is currently starting isolated Supabase services. Migration application, tenant fixtures, transaction checks and AI prompt governance acceptance have not yet run.
- This P2 run is the only current evidence for `db.json(value)` / `tx.json(value)` parameter binding in the AI usage ledger test. No SQLSTATE 22023 retest outcome is available yet.
- Current checkpoint doc commit: `deea63d3e02c8e7b56e38e779bb4a0f0d592a118`; code remains `e020947...`.
- Do not translate IN_PROGRESS or SKIPPED into PASS. Release remains **NO-GO** pending the local PG17 authenticated gate and the wider reference acceptance.

## P2 LOCAL PG17 MID-RUN PROOF — 14 NOVEMBER 2026

- Code-bearing SHA: `e020947f76b2353615d44590fd268882ad734bb9`; P2 run [#43533714657](https://github.com/Report-Engainall/Nasr1/actions/runs/43533714657).
- Local PostgreSQL 17 repository migration application: **SUCCESS**.
- Local SQL acceptance: endpoint guard allow/deny, atomic price-grid/rollback/audit/stale-writer race, cash-expense journal posting/idempotency/concurrency, source-linked purchase receipt restrictions, storefront product review lifecycle and product questions/moderation/tenant isolation: **SUCCESS**.
- Local exact-source build and launch against Supabase: **SUCCESS**.
- Chromium acceptance: authenticated order persistence/cross-tenant denial, warehouse XLSX, purchase-orders XLSX, checkout lost-response replay, customer-return/review/receipt/credit-memo, audited Onyx XLSX export: **SUCCESS**.
- Current active step at this update: **Run finance document and operational-task print acceptance in Chromium** (step 34). No failed step reported.
- Still pending after the active step: customer-manager financial privacy/authorization; conditional device-session fixture and immediate revocation; AI prompt lifecycle/four-eyes/tenant isolation/append-only audit (step 38); proof-boundary recording and cleanup.
- Public Storefront read-only smoke and authenticated infrastructure gate: **SUCCESS**. Separate external customer/order/tenant E2E: **SKIPPED**, not PASS.
- The exact JSONB test harness fix uses `db.json(value)` / `tx.json(value)`; the AI-specific step has **NOT RUN YET**, so SQLSTATE 22023 is **NOT YET RETESTED** on this exact code SHA.
- Overall P2 remains **IN_PROGRESS**; keep release **NO-GO** until all non-skipped required local steps finish successfully.


## P2 AI AUDIT LEGACY-ROW VISIBILITY RETEST — 14 NOVEMBER 2026

- Prior exact P2 run [#43533714657](https://github.com/Report-Engainall/Nasr1/actions/runs/43533714657) on code SHA `e020947f76b2353615d44590fd268882ad734bb9`: **FAILURE** at step 38, AI prompt lifecycle/audit acceptance. The previous 37 steps succeeded, and all cleanup/artifact-upload steps completed.
- The AI test log proves normal JSONB ledger fixture insertion succeeded, then the rollback-only scalar JSONB fixture insertion succeeded via `tx.json`, and the tenant-scoped audit RPC returned without SQLSTATE `22023`. The failing assertion was that the legacy request id was not found in the RPC's first 50 returned rows. The run therefore did not prove legacy sanitization, maker/checker, audit immutability or subsequent tenant checks.
- Corrective P3 test-only commit: `126727f4aaf8d487ded39bc9991b01ecdd2d28fc`; path `scripts/test-ai-prompt-governance.mjs`; blob `0e493fd4c9af49435ccb768df79d45faee36bb40`.
- The updated harness explicitly stamps normal and legacy rollback-only fixture rows with `pg_catalog.clock_timestamp()`, checks direct source-row presence inside the transaction, queries the audit RPC at the allowed maximum page size 100, and reports total + visible request IDs if the row is still absent.
- No SQL function/RPC, role/grant, tenant scope, CHECK constraint or migration changed. The legacy insert still occurs only after temporary transaction-scoped constraint removal and always rolls back; both constraints and absence of the row are asserted afterwards.
- New exact P2 run [#43534854634](https://github.com/Report-Engainall/Nasr1/actions/runs/43534854634) is **IN_PROGRESS** on code SHA `126727f4aaf8d487ded39bc9991b01ecdd2d28fc`; infrastructure gate is SUCCESS and public read-only Storefront Playwright is IN_PROGRESS. Local PostgreSQL 17 job has not started yet. No acceptance result exists yet.
- Previous non-AI evidence (orders/tenant denial, financial posting/idempotency, returns/credit memo, exports/prints, privacy, device-session revocation) belongs to SHA `e020947...` only. External customer/order/tenant E2E remained `SKIPPED`.
- Next: inspect terminal logs from run #43534854634; require the scalar fixture to be returned with `provider_attempts_integrity=false`, `provider_attempts=[]`, original attempt count retained, then complete Maker/Checker, tenant isolation, append-only audit, rollback and constraint restoration.
- Production readiness remains **NO-GO**. No production DB, live Edge Function, external provider, billing/payment, Vercel or paid service used.

# P3 AI GOVERNANCE IMPLEMENTATION CHECKPOINT — 14 NOVEMBER 2026

- Inspected canonical `main` source base: `43c01bd3408ffbb6579e4d6bdd3ca9a80101b877`.
- **IMPLEMENTED:** provider/model/quota tabs reuse the existing budget RPC only, separate stored provider/model configuration from free eligibility, and display free-plan proof, remaining quota/reset/cooldown and verification time as UNKNOWN if no verified registry exists. The UI states why candidates are ineligible and performs no provider test call.
- **IMPLEMENTED:** persistent prompt lifecycle remains on current RPCs; sensitive prompt bodies/comparison previews are redacted in the rendered UI, and creator/reviewer/audit actor UUIDs are masked. AI audit rows remain sourced from the existing bounded tenant-scoped RPC.
- **BLOCKED:** server provider evidence registry is empty and Edge returns `MODEL_UNAVAILABLE` before reservation/external provider calls. Existing deterministic in-app assistant routes are separate; automatic Edge-to-local fallback is unproven. No standalone ACTIVE prompt disable operation or DISABLED state exists.
- P2 [#43534854634](https://github.com/Report-Engainall/Nasr1/actions/runs/43534854634), code SHA `126727f4aaf8d487ded39bc9991b01ecdd2d28fc`: PG17/Chromium job `132262332533` FAILURE at post-rollback admin audit query. Scalar fixture passed the in-transaction audit RPC sanitization checks, then rolled back; the subsequent query incorrectly expected the deleted row. Public smoke and infrastructure gate succeeded; external hosted tenant E2E skipped.
- P3 did not modify P2 scripts, SQL/RPC/migrations, roles, finance logic or shared app routing. Focused P3 tests, exact-SHA P1 suite/type/build and post-P3 P2: **NOT RUN** at checkpoint creation. Release and 41-screen acceptance remain OPEN / NO-GO.

# P3/P4 EXACT-SHA ACCEPTANCE UPDATE — 14 NOVEMBER 2026

- Current main immediately before this documentation checkpoint: `a463f9958bb9b5724acc7070d907169832268194`. P3 implementation `becce7c64fe993eb0dcea9e4297aff3271356f14` is integrated on main.
- **TESTED_EXACT_SHA:** P1 run [#43537211429](https://github.com/Report-Engainall/Nasr1/actions/runs/43537211429) on exact P4 branch tree `bdf36a13588e605436ca3de1b3cd000a301787b0`, which includes P3 source: 117 Vitest files / 827 tests passed; Prompt Governance 6/6, AI Usage Audit 5/5, P4 admin screens 9/9; strict TypeScript passed; Vite/Nitro production build passed. This is not latest-main acceptance. The new P3 `AiGatewayOperationsPanel.test.tsx` is not listed in that run's test output and remains **NOT RUN**.
- P2 run [#43537211430](https://github.com/Report-Engainall/Nasr1/actions/runs/43537211430) on the same P4 tree: authenticated infrastructure PASS, public UI smoke PASS, hosted customer/order/tenant test SKIPPED; local PostgreSQL 17 persistence/tenant-isolation job `132269906927` remained IN_PROGRESS at last check. P4 PR #475 remains Draft and has not been wired to existing admin views/navigation/role access.
- P2 runs for PRs #471/#472/#473 failed at the local AI audit scalar JSONB fixture assertion with `ERR_ASSERTION`; public smoke/infra pass, hosted external tenant E2E skipped.
- PR #473 modifies `src/components/intelligence/ExecutiveLiquidityCommandCenter.tsx` within the P3-owned scope. Do not merge until owner and finance acceptance boundaries are explicitly reconciled.
- **NOT RUN:** full Vitest, strict TypeScript, production build and P2 local PG17 acceptance on latest main. No P1/P2/P4 PR merge, no 41-screen acceptance, no production writes/deployment. Release remains **NO-GO**.

# EXISTING DECISION / RECOMMENDATION / LIQUIDITY SOURCE CONTRACT — 14 NOVEMBER 2026

- **IMPLEMENTED (source inspection):** DecisionCyclePanel in `IntelligenceWorkspace.tsx` displays outcome, rule/version, owner label, currency/period, updated-at and measured result/as-of when available. Measurement requires exact matching currency+period evidence; missing proof stays blocked.
- **IMPLEMENTED (source inspection):** `NaturalLanguageAssistant.tsx` read-only recommendation/prediction responses display source RPC and as-of/query time, with coverage counts when returned; task-risk recommendations include reason, next step, due date and assignment presence.
- **IMPLEMENTED (source inspection):** `ExecutiveLiquidityCommandCenter.tsx` retains per-currency groupings for cash counts, cash/bank accounts, posted movements, supplier payables and receivables; status, source/evidence references, warnings, formula/version, calculatedAt and asOf appear where supplied. Cash account balance remains unavailable until opening balance and bank reconciliation are evidenced.
- Existing engines were retained without a duplicate or mixed-currency aggregate. Source inspection only; no live DB/runtime verification. PR #473's overlapping change to this P3-owned file remains unmerged pending owner/finance acceptance.

# P4 P2 EXACT-HEAD COMPLETION — 14 NOVEMBER 2026

- P2 run [#43537211430](https://github.com/Report-Engainall/Nasr1/actions/runs/43537211430) on exact P4 branch tree `bdf36a13588e605436ca3de1b3cd000a301787b0` completed **FAILURE** at job `132269906927`, `Test AI prompt lifecycle, four-eyes, tenant isolation and append-only audit`, phase `read AI audit as organization admin`, `ERR_ASSERTION`.
- All preceding local PG17/Chromium phases passed: migrations, pricing atomicity/rollback, cash expenses, receipt/product flows, application build/launch, order persistence and tenant isolation, stock-count and purchase-order XLSX, checkout replay, returns, Onyx audit export, printing, customer-manager privacy and session revocation. Auth infrastructure and public UI smoke passed. Hosted E2E skipped.
- Root acceptance blocker remains the P2-owned rollback-only scalar JSONB fixture assertion. Do not merge #475 until P2 corrects the test and reruns local PG17 on its updated exact head; also do not merge until P1 registers the P4 views/navigation/roles. P4 is Draft and has not been integrated.


## P3 PANEL ASSERTION CORRECTION — 14 NOVEMBER 2026

- P1 run [#43539360170](https://github.com/Report-Engainall/Nasr1/actions/runs/43539360170) tested exact main SHA `67153d567668bc176cb4f4d7c04acd3afccccacf`: **118/119 Vitest files and 826/827 tests passed**; it discovered `AiGatewayOperationsPanel.test.tsx` (2 tests, 1 failure). The single failure was a test query ambiguity: `getByText("gemini-example-model")` matched both the saved-provider summary and the active Models tab. This was a test assertion defect, not evidence of an application runtime failure.
- P3 correction prepared on a branch: scope the two model assertions to the active tab via Testing Library `within(modelPanel)`. No production component, provider policy, quota behavior, RPC, migration or P1/P2/P4-owned file is changed.
- Exact focused rerun, strict TypeScript, production build and post-fix PG17 acceptance: **NOT RUN** until a new exact SHA completes its workflows.


# P3 CATEGORY HIERARCHY — MERGED AND EXACT-MAIN ACCEPTANCE — 14 NOVEMBER 2026

## Integration
- Canonical repository: `Report-Engainall/Nasr1`; canonical branch: `main`.
- PR #470 (category-tree component and component tests) merged at `1bd720cd3a6d56e4a030df8fe25f1e65f9e1d7ff`.
- PR #474 (tenant-scoped server integrity, lock ordering and PostgreSQL 17 acceptance) merged at `e7028f576366c88d805e2dcb83fa7c1b190f046d`. Main HEAD is that merge commit. It carries tested category candidate `292d42d1911e58863d9698dac013552f10651608` and the current main-side P3 AI-gateway governance integration as its other parent.
- The category migration is `supabase/migrations/20261114140100_admin_catalog_category_hierarchy_integrity.sql`. The full main tree contains 294 SQL migrations and zero duplicated 14-digit migration versions.

## Exact-SHA acceptance
- **P1 TESTED_EXACT_SHA:** run [#43544675111](https://github.com/Report-Engainall/Nasr1/actions/runs/43544675111) completed SUCCESS on exact main SHA `e7028f576366c88d805e2dcb83fa7c1b190f046d`: 120/120 Vitest files, 841/841 tests, strict TypeScript and production build all passed. `AdminCategoryTree.test.tsx` passed 7/7; `IntelligenceWorkspace.test.tsx` passed 10/10; `AiGatewayOperationsPanel.test.tsx` passed 2/2.
- **P2 TESTED_EXACT_SHA:** run [#43544675327](https://github.com/Report-Engainall/Nasr1/actions/runs/43544675327) completed SUCCESS on the same exact main SHA. The authenticated local Supabase/PostgreSQL 17 + Chromium job passed all 43 steps, including fresh migration application, local fixture setup, tenant/role guards, atomic pricing, cash/receipt/product checks, application build/launch, authenticated order isolation, stock-count and purchase-order XLSX, checkout replay idempotency, customer returns/credit memo, audited Onyx export, financial printing, customer-manager privacy/audit, device-session immediate revocation, AI prompt lifecycle/four-eyes/tenant isolation/append-only audit, local teardown and evidence upload.
- PostgreSQL 17 category step 23 emitted: `PASS category hierarchy PostgreSQL 17 acceptance: direct-child denial; transitive-grandchild denial; descendant active-product denial; inactive-product preservation; tenant-scoped RPC denial; create/archive lock race; product-save/archive lock race; cycle-safe recursive traversal; ordinary-customer role denial`.
- P2 local authenticated artifact: `14093393395`; public read-only Storefront artifact: `14093631763`. Both were non-expired at verification.
- P2's separate hosted customer/order/tenant E2E job is **SKIPPED**, not PASS. No hosted database writes or production verification are claimed.

## Remaining acceptance boundary
- The tree is implemented and integrated. Its seven component tests and helper tests cover the component/helper behavior, but a dedicated authenticated browser UAT of the mounted Admin Categories route has **NOT RUN**. Do not label that route BROWSER_PROVEN yet.
- Keep `REF-CATEGORY-PRICE-STOCK-001` open for its separate category-detail prices/inventory browser UAT. Do not close or overwrite it with hierarchy evidence.
- Next UI acceptance, using only approved local/non-production fixtures: admin/manager versus staff/customer access; desktop and mobile RTL; expand/collapse; nested search context; URL deep link/back navigation; root and child creation proving persisted `parent_id`; details and path; archived-row visibility and restore under an active parent; archive denials with active grandchildren/products; product preservation; price/inventory role visibility and unavailable-value handling. Capture before/after authorization evidence; no hosted production writes.
- Independent financial blocker issue #477 remains OPEN (posted credit memo deduction from executive receivables). P4 observability PR #475 remains Draft/open. Overall release remains **NO-GO**; this category integration is not a product release declaration.
- No production migration application, hosted DB write, deployment, paid provider, or paid service was used.


## P3 AI GATEWAY OPERATIONS CONSOLE — MERGED / TESTED_EXACT_SHA — 14 NOVEMBER 2026

- PR #478 merged as `5cb381b66c8e2aa5351757ac4d0ce777a642a70d`; it mounts `AiGatewayOperationsPanel` in the existing intelligence governance section, alongside the bounded AI audit and admin-only prompt governance panels. It changes only `IntelligenceWorkspace.tsx`, its integration test and the P1 workflow test-path filter.
- The existing `IntelligenceWorkspace` guard remains admin/manager only and prevents data requests for unauthorized roles. The panel is read-only and reuses `get_ai_gateway_budget`; no provider, model or quota eligibility was fabricated and no role/backend boundary was weakened.
- PR #478 merge is included in code SHA `e7028f576366c88d805e2dcb83fa7c1b190f046d`; current main HEAD is `798eafa4a2c7505b5263fab678ade2b4ac974d50`, with only a later `vercel.json` change. Do not treat a Vercel configuration commit as a deployment.
- P1 run [#43544675111](https://github.com/Report-Engainall/Nasr1/actions/runs/43544675111): **SUCCESS** on exact code SHA `e7028f5...` — 120/120 files, 841/841 tests, strict TypeScript and production build; IntelligenceWorkspace 10/10 and AiGatewayOperationsPanel 2/2.
- P2 run [#43544675327](https://github.com/Report-Engainall/Nasr1/actions/runs/43544675327): **SUCCESS** on the same SHA — local PostgreSQL 17/Supabase + authenticated Chromium all 43 steps successful, including AI prompt-governance acceptance; artifact `14093393395`. Public read-only Storefront artifact `14093631763`.
- The external hosted customer/order/tenant E2E job is **SKIPPED**, not PASS. No hosted DB, production, deployment or external provider proof is claimed.
- P2 AI prompt acceptance emitted `AI_PROMPT_GOVERNANCE_ACCEPTANCE_PASS` for maker-checker, third-party activation, append-only audit, immutable content, tenant isolation, idempotency and runtime session guard. However the current runner `scripts/test-ai-prompt-governance.mjs` does not invoke the new `disable_ai_prompt_version` RPC. This specific PG17 behavior is **NOT YET PROVEN**; issue [#481](https://github.com/Report-Engainall/Nasr1/issues/481) captures the required RPC, replay, permission, tenant, no-side-effect, immutability and terminal-state assertions.
- The prompt-disable migration `20261114140000_ai_prompt_disable_lifecycle.sql` is integrated; P1 pure-engine/UI tests cover DISABLED and terminal-state behavior. Do not claim database acceptance until #481 passes.
- Provider/free-quota registry remains empty; no provider eligibility, quota, reset, cooldown, no-payment-method or privacy evidence is verified. Edge Function remains undeployed and external provider egress fail-closed. Existing in-app NaturalLanguageAssistant is a separate deterministic planner over authorized application RPCs; automatic Edge-to-local handoff remains BLOCKED. Keep `MODEL_UNAVAILABLE` where no verified free provider exists.
- P2 financial issue #477 (posted credit memo deduction from executive receivables) remains OPEN. Category route authenticated browser UAT and category-detail price/inventory UAT remain separate acceptance gaps. Product release remains **NO-GO**.
- No production DB writes, paid services, external AI requests, billing actions, Vercel deployment or hosted integration changes were performed by this P3 task.


# P3 CURRENT ACCEPTANCE CHECKPOINT — 2026-11-14 (POST #482)

- Canonical repository/branch: `Report-Engainall/Nasr1` / `main`.
- Latest verified application/code SHA: `0f883a80c1d5e566133938c11e1beabcb2e76828`. Subsequent `main` descendants in this checkpoint window changed only this execution-state document; no application source, migration, runtime, role, provider, or quota file changed after this tested code SHA.
- PR [#482](https://github.com/Report-Engainall/Nasr1/pull/482) was squash-merged. Merge commit: `0f883a80c1d5e566133938c11e1beabcb2e76828`. Its two changed paths are the P1 workflow path filters and `src/lib/intelligence/natural-language-assistant-client.test.ts`; no production runtime, database, role, provider, or quota changes.
- **P1 TESTED_EXACT_SHA:** run [#43548555268](https://github.com/Report-Engainall/Nasr1/actions/runs/43548555268) completed SUCCESS on exact main SHA `0f883a80c1d5e566133938c11e1beabcb2e76828`: 121/121 test files and 843/843 tests passed; strict TypeScript and production build succeeded.
- **P2 TESTED_EXACT_SHA — SUCCESS:** run [#43548555286](https://github.com/Report-Engainall/Nasr1/actions/runs/43548555286) completed SUCCESS on exact code SHA `0f883a80c1d5e566133938c11e1beabcb2e76828`. Authenticated E2E infrastructure gate and read-only public Storefront smoke succeeded; local PostgreSQL 17 + authenticated Chromium job `132306183538` completed SUCCESS with 48 successful steps, no failure or cancellation. The AI prompt lifecycle / four-eyes / tenant-isolation / append-only-audit step succeeded. Authenticated local E2E artifact `14095413277`; public read-only UI smoke artifact `14095206718`. The separate hosted customer/order/tenant E2E job is SKIPPED, not PASS.
- P2 run [#43547354167](https://github.com/Report-Engainall/Nasr1/actions/runs/43547354167) on exact SHA `fc711adffc387168f9e798dc1877f57a2883f1d4` and P2 run [#43548555286](https://github.com/Report-Engainall/Nasr1/actions/runs/43548555286) on exact code SHA `0f883a80c1d5e566133938c11e1beabcb2e76828` both completed SUCCESS. The latter log explicitly records `AI_PROMPT_GOVERNANCE_PHASE disable active prompt with reason, idempotency and immutable audit` and `AI_PROMPT_GOVERNANCE_ACCEPTANCE_PASS` from isolated local PostgreSQL 17: maker-checker, third-party activation, append-only audit, immutable content, tenant isolation, idempotency, runtime session guard; 5 prompt versions and 17 audit events. Issue [#481](https://github.com/Report-Engainall/Nasr1/issues/481) is CLOSED after this exact-SHA acceptance; its closing comment records the P1/P2 run IDs and evidence artifacts.
- **Local assistant acceptance:** PR #482 adds two regressions. A supported Arabic open-purchase-orders query routes to the tenant/role-protected `fetch_purchase_orders` RPC and returns a truthful empty result without invoking `ai-gateway`; SQL authorization denial `42501` returns `DENIED` and is not bypassed through an external provider. This proves the tested intent only; it does not prove a generic Edge-to-local handoff.
- **Architecture boundary:** `NaturalLanguageAssistant` invokes `runNaturalLanguageAssistantQuery` directly as a deterministic in-app path. The Edge `ai-gateway` remains separate and fail-closed: `FREE_PROVIDER_QUOTAS` and `FREE_QUOTA_EVIDENCE` are empty, and `ruleEngineAvailable` is false in that Edge path. Keep `MODEL_UNAVAILABLE`; do not claim a provider or automatic local fallback without a reviewed, tenant-scoped implementation and evidence.
- **Audit UI boundary corrected:** the current `AiUsageAuditPanel` and `list_ai_gateway_audit` contract already render bounded per-provider-attempt telemetry (provider/model/status/latency/observed tokens/error code/cost where available) and omit prompts, responses, credentials, and raw payloads. Do not rebuild an aggregate-only or per-attempt screen; verify against the existing source and tenant-scoped RPC.
- PR #475 remains Draft/open and P4-owned. No P4 navigation, access matrix, or screen files were changed. No branch was deleted.
- No paid provider calls, payment setup, hosted/production DB writes, Edge deployment, Vercel deployment, or production release were performed. Product release remains **NO-GO** while provider/free-quota evidence and separate hosted/browser acceptance boundaries remain unresolved.



# P3 FINAL ACCEPTANCE — SAME-SHA P1/P2 COMPLETION — 2026-11-14

- **CODE ACCEPTANCE SHA:** `0f883a80c1d5e566133938c11e1beabcb2e76828` (PR #482 squash merge).
- **P1 — SUCCESS on this exact SHA:** run [#43548555268](https://github.com/Report-Engainall/Nasr1/actions/runs/43548555268); 121/121 test files and 843/843 tests passed, strict TypeScript passed, and the production build succeeded.
- **P2 — SUCCESS on the same exact SHA:** run [#43548555286](https://github.com/Report-Engainall/Nasr1/actions/runs/43548555286). Infrastructure gate, public read-only UI smoke, and local Supabase/PostgreSQL 17 + authenticated Chromium job all completed successfully. The external hosted customer/order/tenant E2E job remains **SKIPPED**, not PASS.
- **P2 AI prompt-disable evidence:** local job `132306183538`, phase `disable active prompt with reason, idempotency and immutable audit`, emitted `AI_PROMPT_GOVERNANCE_ACCEPTANCE_PASS` on the exact code SHA. Output: maker/checker, append-only audit, immutable content, tenant isolation, idempotency, runtime session guard proved; 5 versions and 17 audit events.
- **Artifacts:** authenticated local E2E `14095413277`; public UI smoke `14095206718` (both unexpired at verification).
- **P1/P2 same-SHA acceptance is now complete for code SHA `0f883a80...`.** Issue #481 was updated with the run evidence and closed as completed for its local PostgreSQL 17 prompt-disable acceptance. Hosted/production acceptance remains a separate scope and is not closed by that issue.
- The post-acceptance execution-cursor documentation update is docs-only; it does not alter the tested application code. No new app, SQL, RLS, role, provider, or deployment change followed the accepted code SHA.
- P3 outcome: local assistant acceptance and Prompt DISABLED lifecycle are integrated and tested. Keep external providers fail-closed until server-verifiable free-quota, no-payment-method, reset/cooldown, and question-only privacy evidence exists. No generic Edge-to-local fallback is claimed.
- P4 PR #475 remains Draft/open and untouched. No branches were deleted. Production release remains **NO-GO** because hosted E2E and verified provider eligibility/deployment boundaries remain unresolved.

## P3 — AGHBARI INITIAL CATALOG / MARKET PRICE TIERS / OWNER-AUTHORIZED OPENING STOCK — 2026-11-14

- Detailed checkpoint: `docs/execution/P3_AGHBARI_CATALOG_OPENING_STOCK_CHECKPOINT_2026-11-14.md`.
- Database setup batch/audit ID: `98dbfb5e-cc46-457e-b532-7efde84a914a`; active project `tfdwtuwkdddnzgyhcoyy`; organization `a0000000-0000-0000-0000-000000000001`.
- Created 114 active products across the 19 active categories, 342 tier prices (VIP/wholesale/retail), 114 opening balances, and 114 matching opening movement records. Owner-authorized opening quantity is 3,235 sales units. Main branch and warehouse were created and storefront publication is enabled against that warehouse.
- The price set records Ministry of Economy/Sanaa wholesale references and package-size calculations; VIP is -3%, wholesale +5%, retail +15% relative to the recorded base benchmark. Unquoted formats are estimates, not supplier quotes. No acquisition cost or purchase invoice was invented.
- **DB/RPC VERIFIED:** public category RPC returns 19 categories; public catalog RPC returns 114 products in two pages (100 + 14); every item has a positive display price and available warehouse quantity.
- **NOT READY TO CLAIM FULL STOREFRONT / INVOICE ACCEPTANCE:** product images linked 0/114; authenticated same-tenant WebP upload is pending. Customers=0 and suppliers=0, so no real customer/order or supplier/PO/receipt source exists for a first invoice. Physical count is pending; opening stock is explicitly marked `OWNER_AUTHORIZED_OPENING_ESTIMATE_PENDING_PHYSICAL_COUNT`.
- No migration, RLS/role change, Edge deployment, application deployment, Vercel, paid service, invoice, payment, or accounting journal was created. Public RPC verification is not browser proof. Existing Supabase advisor findings remain open.
- Code-bearing SHA previously tested by P1/P2 remains `0f883a80c1d5e566133938c11e1beabcb2e76828`; the branch HEAD immediately before this P3 documentation checkpoint was `ba36f18d2ce80fc969ee43f6f8c7a6cda60da05c`. This task changes no application source or migration.
- Next: complete image linking through the existing authenticated uploader; register the real customer or supplier according to invoice type; then capture authenticated browser and source-linked invoice acceptance. Do not tell the owner to issue an invoice until the required customer/order or supplier/PO/receipt source is present.


---

## P3 — PERFORMANCE FRONT — POPULATED DASHBOARD SQL BASELINE — 2026-11-16

- **Main code snapshot at measurement:** `1663879740421c1f01d03ccf295a609c6f8e9566`; dashboard source blob `src/lib/api.ts` = `b165dc88926a7dcd90368d94422765dd0c7d46c0`.
- **P3-owned checkpoint:** `docs/performance/RESPONSE_TIME_OPTIMIZATION_CHECKPOINT_2026-11-12.md` (latest addendum dated 2026-11-16).
- **Live canonical DB, SELECT-only:** 114 active products; one active main warehouse; 114 warehouse balances; 3,235 available opening units still marked pending physical count; zero rows at/below reorder point; one pending customer; zero orders; zero unresolved AI alerts.
- **Measured PostgreSQL 17 execution:** inventory 114-row warehouse scan 0.208 ms (2 buffer hits); active-product count index-only 0.217 ms (5 hits, zero heap fetch); customer count 0.143 ms; unresolved-alert count 0.124 ms; empty tenant order projection 0.127 ms. These are single-run query timings, not browser percentiles.
- **No speculative schema tuning:** a warehouse-leading index is not justified at 114 balance rows. No index, RPC, SQL, migration, RLS, role, or configuration was changed.
- **Auth boundary:** `fetch_staff_orders()` requires a real staff session and derives the tenant from the active profile. Invocation from the database tooling context correctly failed with SQLSTATE `42501`; no bypass was attempted.
- **P1:** run `43770340762` SUCCESS on exact parent `e0a2dc20296b342994e9a8c8c75bdc27f3d3ea87` (Vitest, strict TypeScript, build). The next `1663879...` commit only adjusts a category E2E test expression, not dashboard source.
- **P2:** run `43770638799` remains IN_PROGRESS on exact code/test SHA `1663879740421c1f01d03ccf295a609c6f8e9566` at this checkpoint; public no-write UI smoke and auth infrastructure gate passed. Local PG17/Chromium has not reached terminal status. Hosted external E2E is SKIPPED.
- **Still open:** authenticated browser performance waterfalls, P50/P75/P95, populated-order RPC cost/materialization, multi-warehouse workload, and end-to-end dashboard data-ready time. No production-readiness implication is made.
- **No live side effects:** no database writes, no Auth changes, no deployment/Preview, no external AI/provider calls, no Vercel use, no expenditure.



---

## P2 EXACT-SHA CATEGORY TREE AND STORAGE ACCEPTANCE — 2026-11-16

- **Repository/branch:** `Report-Engainall/Nasr1` / `main`.
- **Accepted application/test SHA:** `1663879740421c1f01d03ccf295a609c6f8e9566`.
- **Main when recording:** `82358021d5a00666cfa7d6ad26156596b00edcae`; intervening commits after the tested SHA are documentation-only. No source changes were introduced by them.
- **P2 run:** [#43770638799](https://github.com/Report-Engainall/Nasr1/actions/runs/43770638799) — SUCCESS on the exact tested SHA.
- **Strict Playwright TypeScript:** PASS; `e2e/admin-category-tree.spec.ts` explicitly included in `tsconfig.p2-e2e-typecheck.json`. UUID suffix uses ES-compatible `replace(/-/g, "")`; no project lib widening.
- **PostgreSQL 17/Supabase local:** migrations applied to an isolated local stack. Storage upload handler, endpoint guard, receivable identity/tenant FK, atomic prices/rollback/audit/race, category subtree archive and create/product race locks, finance source posting/idempotency, purchase receipt restrictions, reviews and questions all PASS.
- **Authenticated Chromium:** order persistence/cross-tenant denial; stock-count and purchase-order XLSX; lost-response checkout replay; customer return/review/receipt/credit memo; audited Onyx export; financial/task printing; customer-manager privacy/audit; session immediate revocation; four-tier prices; admin access matrix; category manager route; AI prompt four-eyes/tenant isolation/audit all PASS.
- **Category route evidence:** manager creates root and child in `/admin/categories`; child `parent_id` equals root; detail path survives reload; scoped expand/collapse and child tab pass; no page overflow at 360px/1280px; zero browser errors. Exact-SHA verifier PASS.
- **Storage boundary:** handler-to-local-Storage integration PASS; authenticated end-user image gallery UI and hosted Storage receipt are not proven.
- **P1 run:** #43770340762 SUCCESS on preceding SHA `e0a2dc20296b342994e9a8c8c75bdc27f3d3ea87` (Vitest, strict TypeScript, production build). The only later source difference was the E2E UUID hyphen replacement; final test passed P2 strict TypeScript and Chromium on `166387...`.
- **Hosted authenticated customer/order/tenant E2E:** SKIPPED because external infrastructure is not configured; never mark PASS.
- **Production safety:** no production Supabase or Storage writes; no Bolt/Lovable usage and no Vercel deployment.
- **Artifacts:** public smoke `14183907377`; local authenticated P2 `14183604586`.
- **Remaining category acceptance:** admin/staff/customer roles, nested search, back/forward and deep links, archive/restore UI, linked product detail and role-specific price/inventory display.
- **Next:** continue those category-route gaps, then authenticated product media gallery receipt/role/tenant UAT. Keep updating only this cursor and the existing acceptance matrix; no parallel register.




## P1 CATEGORY DETAIL PRICE / STOCK COMPONENT ACCEPTANCE — 2026-11-16

- **Repository/branch:** `Report-Engainall/Nasr1` / `main`.
- **Final tested code SHA:** `d88589e146a56f29ee3d8661a753b2975e146653`.
- **Implementation scope:** added five component-integration tests to the existing `src/components/AdminCategoryTree.test.tsx` suite and added that test path to the existing P1 workflow push/PR path filters. No production component, API, RPC, SQL, migration, role, RLS, data, or deployment file was changed.
- **Covered UI behavior:** admin/manager sees the base-price column and real projected price/stock values; staff sees warehouse stock fields without a price column or price value in the table DOM; malformed/negative warehouse evidence remains unavailable and is not rendered as zero/low/adequate; catalog read failure can be retried; pagination uses the existing category-scoped product reader; opening a product uses the existing product workspace callback.
- **P1 exact-SHA evidence:** run [#43774365927](https://github.com/Report-Engainall/Nasr1/actions/runs/43774365927) — **SUCCESS on exact SHA `d88589e146a56f29ee3d8661a753b2975e146653`**. Vitest: 125/125 test files passed (including 12/12 tests in `AdminCategoryTree.test.tsx`); P1 strict TypeScript passed; production application build passed.
- **Correction history:** the first run #43774143690 on ancestor SHA `c0a1fb153d5b120e279a14a60c0986a8eb76df38` exposed a test-harness-only missing import (`within`). The import was corrected in `d88589e146a56f29ee3d8661a753b2975e146653`; the corrected exact-SHA P1 run above passed all gates. No application runtime defect was identified by that failure.
- **Explicit acceptance boundary:** these are React/jsdom component-integration proofs, not authenticated Chromium acceptance of the mounted category detail route. The dedicated category-detail browser check for authenticated admin/staff sessions, real isolated product fixtures, route transitions, and network receipts remains OPEN. The separate P2 run does not convert this component test into browser UAT.
- **Price privacy boundary:** the component hides its base-price column from `staff` in the rendered table. However, existing migration `20261015210000_product_price_column_boundary.sql` authorizes `fetch_staff_products(uuid)` to active `admin/manager/staff` identities and returns `SETOF public.products`. This task does not assert that base-price fields are omitted from a staff RPC response or network payload. If staff must not receive that field, a separately reviewed server projection/grant contract and PG17 tenant/role denial tests are still required; a UI-only gate is not API security.
- **Safety:** no production writes, migrations, Supabase configuration, Auth/RLS changes, live Storage, Vercel, Bolt, Lovable, paid service, or deployment actions occurred.
- **Next acceptance boundary:** dedicated authenticated local-PG17 Chromium coverage for the category detail price/stock tab and an explicit decision/test for whether staff may receive base-price fields from `fetch_staff_products`. Keep these as OPEN until their exact-SHA evidence exists.



## P1 ORGANIZATION APPEARANCE PRESET / THEME BRIDGE ACCEPTANCE — 2026-11-16

- **Repository/branch:** `Report-Engainall/Nasr1` / `main`.
- **Exact tested source SHA:** `387518a9e66e98bd1a9b4ac8e7cbe5ca699f077f`.
- **Source audit result:** the reference-model report's statement that appearance has only two editable colors is stale. Main already contains three organization presets (Aghbari, turquoise, ocean), validated custom color inputs, draft-only preview, save/apply, restore-default action, contrast-aware text colors, and a globally mounted organization theme bridge. Do not rebuild or duplicate that feature.
- **Integration tests added:** `src/components/AdminPages.appearance.test.tsx` (4 tests) and `src/lib/useAdminOrganizationTheme.test.ts` (3 tests); both added to the existing P1 workflow push and pull-request path filters. Existing `src/lib/admin-theme.test.ts` remains the owner of pure palette validation/contrast tests.
- **Behavior covered:** preset selection previews without persistence; save writes the canonical `theme_palette` with category `appearance`; application event fires only after successful write and refetch; restore writes `DEFAULT_ADMIN_THEME_PALETTE`; staff controls remain disabled/read-only; failed persistence does not broadcast; theme bridge applies saved CSS variables, reloads after the existing update event, ignores older responses that arrive after a newer request, does not read when disabled, and restores pre-existing root CSS variables on unmount.
- **Existing data source:** `fetchSettings()` and `updateSetting()` in `src/lib/api.ts` both derive `organizationId` from `getCurrentTenantScope()`. The existing writer upserts `admin_settings` using conflict key `organization_id,key`; public storefront settings use the separate `get_public_storefront_settings` RPC. This is source-level verification, not fresh PostgreSQL/RLS acceptance.
- **P1 exact-SHA proof:** run [#43775261565](https://github.com/Report-Engainall/Nasr1/actions/runs/43775261565) — **SUCCESS on exact SHA `387518a9e66e98bd1a9b4ac8e7cbe5ca699f077f`**. Vitest: 127/127 test files; appearance settings integration 4/4; organization theme bridge lifecycle 3/3; strict TypeScript passed; production build passed.
- **Explicit proof limits:** this task adds jsdom component/hook integration tests, not an authenticated Chromium appearance test. Existing organization settings RLS was not retested against PostgreSQL 17 during this front. No assertion is made about hosted/production persistence or a new cross-tenant browser proof.
- **Separate category browser status:** current P2 run [#43775261577](https://github.com/Report-Engainall/Nasr1/actions/runs/43775261577) is testing the same source SHA through isolated local Supabase/PostgreSQL 17. Local job `133000694761` was still starting the disposable Supabase services when this checkpoint was written; it has not yet produced category-browser PASS. Existing `e2e/admin-category-tree.spec.ts` already includes admin/manager, staff and customer price/stock, history, search and archive/restore checks. Keep the category browser result OPEN until the actual job and step finish SUCCESS.
- **Unchanged security boundary:** current `fetch_staff_products(uuid)` RPC returns `SETOF public.products` to active admin/manager/staff roles. The category UI omits the base-price column for staff, but no server response-field redaction proof is present. Do not describe UI hiding as API-level price privacy.
- **Safety:** no production writes, migrations, RLS/Auth changes, new roles, Vercel deployment, Bolt/Lovable usage, paid service, or external provider calls.


---

## AUTHORIZATION ARCHITECTURE DECISION — 2026-11-16

- **Decision record:** `docs/execution/AGHBARI_AUTHORIZATION_ARCHITECTURE_V2_2026-11-16.md`.
- **Repository:** `Report-Engainall/Nasr1`; branch: `main`.
- **Main immediately before decision record:** `d2b6e68cdbad66d68adc85f112741e7215dc2707`.
- **Architecture decision documentation commit:** `141e307c165d6fd5847cb2e30f2e197d52659af0`.
- **Current main at this checkpoint update:** to be confirmed by the resulting checkpoint commit.
- **Change class:** documentation-only. No application source, SQL, migration, RLS, Auth, role, grant, customer tier, live data, secret, deployment or production setting was changed.
- **Tests:** NOT RUN for this documentation-only decision. No application or database acceptance is claimed.

### Decision

Adopt the hybrid authorization target **RBAC + ABAC + ReBAC**, PostgreSQL/Supabase-first, default-deny, with server-side resource/action decisions, tenant/branch/warehouse/relationship scopes, workflow-state and separation-of-duties conditions, and field-level data projections. Do not introduce an external policy service or paid dependency at this stage.

### Current-main source observations

- Existing supported role contract remains six IDs: `admin`, `manager`, `staff`, `accountant`, `customer_manager`, `customer`. The extra specification role cards are explanatory, not assignable server roles.
- `manager` is broader than sales management; `staff` remains a generic operational role and must not be auto-mapped to sales or warehouse.
- The TypeScript page/operation matrix is explanatory and does not constitute a canonical server capability registry.
- Settings mounts both `OrganizationRoleManagement` and `CustomerManagerRoleAssignment`; the editors call the same organization-role RPC, while the generic editor omits `customer_manager`. Consolidate to one role editor and protect saves against stale role snapshots/revisions before expanding role assignment.
- Existing role RPC protections (tenant scope, self-change denial, last-admin protection, serialized mutation, audit) must be preserved.
- Current customer business tiers and price tiers include `retail`, `wholesale`, `vip`, `base`; do not equate `vip` with “جملة الجملة” without a separately approved mapping.
- Existing execution evidence identifies a staff price projection gap: `fetch_staff_products(uuid)` returns `SETOF public.products` to staff as well as admin/manager although the category UI hides the price column. Field-level API redaction is not proven; close this with a restricted server projection and response-key tests.
- The customer-manager directory's non-financial projection is an existing pattern to preserve and extend.

### Implementation boundaries

1. Preserve legacy role semantics until parity is documented and tested. No automatic reassignment to new roles.
2. Do not create new roles, policy tables, migrations, grants or RLS rules as part of this decision-only commit.
3. Reconcile logical entities with the actual schema before authoring additive migrations; avoid duplicate permission catalogs or membership models.
4. Keep the newest tail-most execution checkpoint and its current NEXT_ACTION_ID in force; this decision does not reorder the active queue. Re-resolve the live next action and tested code SHA before implementation.
5. The next architecture implementation slice, after the currently active security acceptance is resolved, is `AUTHZ-CAPABILITY-CATALOG-AND-LEGACY-PARITY-001`: capability dictionary, legacy-role mapping, parity tests and no-access-change baseline.
6. Require exact-SHA unit/type/build and PostgreSQL 17/RPC/RLS/Chromium evidence for each implementation slice. Denial acceptance must compare before/after business, audit, idempotency, finance and inventory snapshots.

### Delivery status

- Architecture: **DOCUMENTED**.
- Runtime RBAC/ABAC/ReBAC engine: **NOT IMPLEMENTED**.
- New sales/warehouse role grants: **NOT IMPLEMENTED**.
- Unified user/role editor: **NOT IMPLEMENTED**.
- Server field-level price redaction for staff: **OPEN / NOT PROVEN**.
- Production/hosted changes: **NONE**.


---

## P3 DELIVERY — ADMIN ACCESS MATRIX SEARCH AND FILTERS — 2026-11-16

- **Repository / branch:** `Report-Engainall/Nasr1` / `main`.
- **Code-bearing exact SHA:** `80a55e576f46d658853da9c5d6e9a8207483718f`. The main commits after that tested code SHA were documentation-only before this state update, apart from one unrelated P2-owned edit to `e2e/admin-category-tree.spec.ts`; no later application code change touched this delivery.
- **Implementation commits:** UI `efddbf039bb1afa7185b6d3a7f1e96b6a24b2733`; regression tests `80a55e576f46d658853da9c5d6e9a8207483718f`.
- **Changed source paths:** `src/components/AdminAccessMatrix.tsx` and `src/test/admin-access-matrix-ui.test.tsx` only. Search is multi-token Arabic/English with diacritic normalization; all-role filters derive from the existing page/operation evaluators; one-role mode filters allowed/denied pages and operations; empty state and live counts are provided. The permission rules, six server role IDs, RPC/RLS, database and other server contracts are unchanged.
- **P1 exact-SHA result:** run [#43776555769](https://github.com/Report-Engainall/Nasr1/actions/runs/43776555769) on `80a55e576f46d658853da9c5d6e9a8207483718f` completed SUCCESS: **127/127 Vitest files, 908/908 tests, strict TypeScript SUCCESS, production Vite/Nitro build SUCCESS**. Vitest emitted a post-summary hanging-process diagnostic, but the Vitest step and complete workflow ended SUCCESS.
- **P2 public Chromium result:** run [#43776555758](https://github.com/Report-Engainall/Nasr1/actions/runs/43776555758) on the same exact SHA completed FAILURE (**19 passed, 1 failed**). Only failure: `admin access matrix compares every role and keeps wide tables keyboard-scrollable` expected the page-table region after three Tab presses. The accessible search input and role filter are now placed before the tables, so the third Tab correctly targets the search input. This is an outdated browser-test tab-count expectation introduced by the new controls; it is not evidence of a permission-policy, data or server denial failure. It still blocks the complete P2 browser acceptance.
- **P2 handoff:** P2 owns `e2e/**`; update only the keyboard-order assertions in `e2e/public-storefront-smoke.spec.ts` to cover two mode buttons → search box → filter → page-table scroll region → operations scroll region. Add browser proof for Arabic search normalization, role filtering, clear/reset, visible focus and both 360px / 1280px layouts. Rerun the public smoke on the exact resulting SHA. Do not hide the new controls, remove keyboard access, weaken/skip the assertion, or modify the UI policy source to satisfy the old tab count.
- **Other P2 proof:** authenticated-E2E infrastructure gate SUCCESS is infrastructure readiness only; customer/order/tenant authenticated job SKIPPED. No local PostgreSQL 17 or authenticated admin-session acceptance was performed in this increment. Keep DLV-002 authenticated admin-browser acceptance pending.
- **Official acceptance state:** `DLV-002-ADMIN-ROLE-ACCESS-COMPARISON-001` is updated in the single authoritative acceptance CSV. P1 source/test acceptance is SUCCESS; P2 browser acceptance is FAILED/BLOCKED pending the P2-owned test update; authenticated admin proof remains PENDING. Do not roll up DLV-002 or the 41-screen acceptance.
- **No side effects:** no migrations, DB writes, RPC/RLS/grant/role changes, production writes, hosted integration calls, deployment, Vercel activity, paid service or secrets were used.
- **Next action / precedence:** this P3 UI delivery does not reorder the latest active P2 security queue or alter its current owner. P2's browser-fixture follow-up is independent and remains with P2; P3 continues from the current tail-most execution cursor after rechecking live `main`. Overall release remains **NO-GO**.

## P3 CHECKPOINT — Arabic natural-language query-window guardrails — 16 NOVEMBER 2026

- Base application HEAD before this increment: `0b3f610f5bd45f23fc597fc808850e8b59d498d8`.
- Exact code/test SHA: `61ab1b8bd5c5fc3c8b08635af8172f5199563877` (source commit `4f8eda48e1c3587e9680044ba98022931a0e5de4`; regression-test commit `61ab1b8bd5c5fc3c8b08635af8172f5199563877`).
- P3 checkpoint: `docs/execution/P3_NATURAL_LANGUAGE_QUERY_WINDOW_GUARDS_CHECKPOINT_2026-11-16.md`, committed at `a3cf0c8f377d2d7a441fe5d74c938e3b6393702f`.
- Corrected two allow-listed Arabic regex window guards in `src/lib/intelligence/natural-language-assistant.ts`: Growth Radar now captures supported 30/60/90/180/365-day requests instead of silently defaulting to 90; task-quality historical windows now return UNSUPPORTED instead of being misread as a current snapshot.
- Added regression cases in `src/lib/intelligence/natural-language-assistant-client.test.ts`: all supported Growth Radar windows and aliases, default-only-without-request, unsupported windows, historical task-quality refusal, zero RPC/provider egress on refusal, and current snapshot compatibility. Existing purchase-order local read and authorization-denial tests remain.
- Exact source blobs: planner `afd2a020b4580b9175066138b7662c8465ef2bd1`; tests `90e8bd1746fe27fe30e26f270fc28fca75326710`.
- **IMPLEMENTED_ON_MAIN:** yes. **P1 exact-SHA Vitest / strict TypeScript / production build:** NOT VERIFIED at checkpoint update; combined status returned no entries and the available workflow-run wrapper did not expose push-triggered runs. An empty status list is not a pass. Do not transfer prior SHA evidence.
- No RPC/migration/RLS/role/data or business calculations changed; no DB call/write, provider egress, deployment, Vercel use, paid service or secrets.
- Matrix rows `REF-NL-GROWTH-RADAR-READ-001` and `REF-TASK-QUALITY-METRICS-ASSISTANT-001` remain open for their existing independent data/runtime acceptance; this is a source/parser correction only. Overall release remains **NO-GO**.

## P3 CHECKPOINT SUPPLEMENT — Arabic and Persian numeral normalization — 16 NOVEMBER 2026

- This supplement supersedes the earlier P3 query-window checkpoint's code/test SHA; it does not reopen the completed source correction.
- Final exact source/test SHA: `f5b21f90fd16cb92c5afdf509327a37bcf4d953c`.
- Additional source commit: `78b17cf73c6d5b47eb22a7f0d8628b127f4b0984`; final regression-test commit: `f5b21f90fd16cb92c5afdf509327a37bcf4d953c`.
- Final planner blob: `674738a47b3f210af28ca448b21f2d1a0f9b7071`; final regression-test blob: `206c82cdfb23f76b88b1b74176f8b81ea868c980`.
- `normalizeArabic` now converts Arabic-Indic digits (`٠..٩`) and Persian digits (`۰..۹`) to Western digits before intent/window parsing. The Growth Radar tests now cover `٣٠` and `۶٠`; task-quality refusal also covers `٣٠`.
- Regression coverage is now 18 new cases plus 2 existing client tests (20 cases total). The earlier two escaped-whitespace defects remain fixed.
- Final P1 exact-SHA Vitest/strict-TypeScript/build evidence remains **NOT VERIFIED**: combined status has no entries, and the available workflow-run connector exposes pull-request runs only, not push runs. No PASS is claimed.
- No RPC, migration, RLS, role, database, provider, business calculation, deployment or production data changed. Both matrix acceptance rows remain open for exact-SHA CI and their pre-existing data/runtime acceptance.
- Updated P3 checkpoint: `docs/execution/P3_NATURAL_LANGUAGE_QUERY_WINDOW_GUARDS_CHECKPOINT_2026-11-16.md`, checkpoint update commit `07a5be7122d4c6b563afc791c661510e9b785d88`.


---

## LIVE AUTHORIZATION V2 CHECKPOINT — DLV-002 ACCESS MATRIX — 2026-11-16

- Canonical task: `DLV-002-ADMIN-ROLE-ACCESS-COMPARISON-001`.
- Main base observed before the browser-spec correction: `65f0b0aaed40d2d5c50e42ed1cb21752cfb9b479`.
- Exact browser-spec commit: `7ab02fca23a1c1b5261ac4c074f8ad90b68b4fc3`; changed path: `e2e/public-storefront-smoke.spec.ts` only.
- The test uses the existing public fixture under `public/e2e/fixtures/admin-access-matrix.html` and real `AdminAccessMatrix` component. It now asserts six role columns, finance/pricing denial reasons, Arabic diacritic keyboard search, all-role scope filter, no-result and clear, selected-role allowed/denied filter, both 360px/1280px table scrolling widths and keyboard focus order/visibility.
- P1 source/component evidence remains 127/127 test files and 908/908 tests plus strict TypeScript and production build PASS on exact source/test SHA `80a55e576f46d658853da9c5d6e9a8207483718f`. No evidence has been transferred to the E2E-only SHA.
- Exact-SHA P2 Chromium on `7ab02fca23a1c1b5261ac4c074f8ad90b68b4fc3`: **NOT RUN / NOT VERIFIED**. No run result was available through the connected status/run readers and no local checkout could be executed in this session. The prior run `43776555758` remains a failure on its older SHA and is not presented as a result for this update.
- The matrix row is updated with the exact source SHA, evidence boundary and next acceptance action. Detailed checkpoint: `docs/execution/AUTHZ_DLV002_ACCESS_MATRIX_CHROMIUM_CHECKPOINT_2026-11-16.md`.
- No role policy, user assignment, SQL/RPC/RLS/grant, migration, hosted or production resource, deployment, paid service or secret changed.
- **Active precedence:** complete public Chromium and authenticated local admin/denied-role acceptance for DLV-002 first. Only then start `AUTHZ-CAPABILITY-CATALOG-AND-LEGACY-PARITY-001`. Architecture V2 remains DOCUMENTED; capability registry, runtime RBAC/ABAC/ReBAC, new role grants and server-side staff price redaction remain NOT IMPLEMENTED / OPEN.


---

## P3 authorization V2 evidence checkpoint — 2026-11-16

- Recheck baseline: main HEAD `1727b5b0a8f5dac1487a76617f447480ff2c2c9f`. No application, migration, policy, assignment, production or live integration changes were made in this P3 recheck.
- DLV-002 remains the active prerequisite. P2 workflow run `43779939064` is executing on exact SHA `1727b5b0a8f5dac1487a76617f447480ff2c2c9f`. Its public Chromium smoke passed; the disposable local Supabase/PostgreSQL 17 stack and migration application passed; 36/54 local job steps were complete with no failed steps at this checkpoint. The finance/task print Chromium step was active. The authenticated admin/denied-role matrix step had not run yet. Do not close DLV-002 or advance the capability-catalog next action until that step passes.
- Confirmed field-level data exposure path to remediate after DLV-002: `fetch_staff_products(uuid)` returns `SETOF public.products` using `SELECT p.*` and authorizes the `staff` role; the storefront price resolver also includes `staff` in its base-price branch; `src/lib/api.ts` reads/spreads the RPC row. Relevant source blobs: migration `bbfb51654f12f663cf90a5cdfdd96754696a868e`, price RPC migration `4cf7a4bb83802653009200ed55f9149b8072a938`, API `b165dc88926a7dcd90368d94422765dd0c7d46c0`. This is a source-proven exposure; the actual network JSON key assertion is still NOT RUN.
- Required next remediation: separate server projections for manager/admin vs staff, deny staff-only base-price resolver access, preserve accountant/customer read contracts, and prove actual RPC JSON field absence using isolated PostgreSQL 17/Chromium; no front-end-only masking.
- Detailed P3 checkpoint: `docs/execution/P3_AUTHORIZATION_V2_EXECUTION_CHECKPOINT_2026-11-16.md`. Existing P2 checkpoint remains owned by P2 and was not edited. Acceptance matrix is unchanged pending exact-SHA browser results.


---

## P3 authorization V2 — DLV-002 matrix leaf accepted; capability registry unlocked — 2026-11-16

- Exact tested application SHA: `1727b5b0a8f5dac1487a76617f447480ff2c2c9f`; P2 workflow run: `43779939064`.
- Public UI Chromium job: `SUCCESS`; test step `Run read-only public Storefront browser assertions` (#13) succeeded.
- Authenticated local matrix step `Test admin access matrix responsive coverage and admin-only visibility` (#42): `SUCCESS`, started `2026-11-16T00:33:11Z`, completed `00:33:28Z`. The test source checks live local Supabase PostgreSQL 17 only, logs in as the local admin and local manager, proves the admin can open the matrix and manager cannot see either the access tab or matrix, asserts all six canonical roles and all registered page/operation decision cells, denial reasons, allowed-operation limits, single-role detail/return, keyboard focus/tab order and 360px/1280px viewport behavior. It writes/attaches a PASS proof with exact E2E_SOURCE_SHA and asserts no settings/permission writes and no production writes.
- The specific `DLV-002-ADMIN-ROLE-ACCESS-COMPARISON-001` browser acceptance leaf is now `BROWSER_PROVEN` on this exact SHA. This does **not** close the wider `DLV-002` route/authorization roll-up.
- The same local P2 job completed the following before the later failure: PostgreSQL 17 isolated migrations; Storage API integration; endpoint guard allow/deny; receivable identity/tenant/accountant/customer denial; price-grid rollback/audit/stale writer; category SQL archive/race locks; cash expenses/idempotency/concurrency; purchase receipt accounting; product reviews/questions; build/start; order/cross-tenant Chromium; warehouse and purchase XLSX; checkout replay; returns/credit memo; Onyx XLSX export; finance/task print; customer-manager privacy/audit; device-session/revocation; manager four-price edit/reload. These steps were successful on the same SHA.
- Overall local job and run conclusion: `FAILURE`, solely at step #43 `Test category roles, price and stock privacy, search, history and archive lifecycle in Chromium`. Log evidence: the mounted category-tree test read the own-column stock value as `105` while its new assertion hardcoded `100`; failure at `e2e/admin-category-tree.spec.ts:222`. All preceding completed steps, including step #42, are separately successful. AI prompt lifecycle and exact-SHA proof-verifier steps were skipped after this failure, so do not claim those gates.
- P2-owned follow-up: repair the test fixture/assertion to derive a deterministic expected stock baseline after preceding transaction tests, not to mutate balances merely to satisfy a constant. P3 did not edit P2-owned `e2e/**` files.
- The prior precedence prerequisite is satisfied for the matrix leaf. Next active P3 action is now `AUTHZ-CAPABILITY-CATALOG-AND-LEGACY-PARITY-001`. Preserve the six existing roles and all current assignments; no automatic user-role conversion; no broad grants. Wider DLV-002 stays OPEN.
- Confirmed server field-exposure source issue remains queued: `fetch_staff_products(uuid)` returns `SETOF public.products` via `SELECT p.*` to staff, and the staff base-price resolver branch returns `base_price`; actual network JSON key-absence tests remain NOT RUN.


---

## P3 CHECKPOINT — AUTHORIZATION CAPABILITY CATALOG / LEGACY PARITY — 2026-11-16

- Base main SHA: `3f9cc665002ae2c3eea8b3a2dd77d32abc5c399b`.
- Exact implementation and test SHA: `8d45dc7ae3b58445a2064540679d53d176e25929`.
- Added `src/lib/admin-capability-catalog.ts`: versioned `legacy-role-parity-v1` reference catalog. It maps every current `ADMIN_OPERATION_RULES` item to one typed resource/action/sensitivity descriptor while taking labels, limits and allowed roles directly from the existing policy source. It also exposes immutable page/operation snapshots for the six existing roles and explicit default-deny responses for unknown role/page/capability identifiers.
- Added `src/lib/admin-capability-catalog.test.ts`: six tests verify exact six-role identity, unique and exhaustive operation mapping, role allow-list parity, page snapshot parity, navigation group parity, unknown-input denial and explicit reference-only authority.
- Updated `.github/workflows/p1-admin-context-verification.yml` push/PR path filters and `tsconfig.p1-typecheck.json` so the catalog and its tests are in the P1 acceptance scope.
- Exact P1 workflow [43781738666](https://github.com/Report-Engainall/Nasr1/actions/runs/43781738666): **SUCCESS** on exact SHA `8d45dc7ae3b58445a2064540679d53d176e25929`. Vitest **128/128 test files; 932/932 tests** (including the six new catalog parity tests), strict TypeScript **SUCCESS**, production build **SUCCESS**.
- Scope boundary: this is a source-level legacy parity baseline only. It is deliberately marked `legacy-ui-reference-only`; it does not authorize requests or replace route guards, RPC checks, PostgreSQL permissions or RLS. No role IDs, user assignments, grants, SQL/RPC/RLS, migrations, Auth settings, customer data, finance, inventory, production resources or deployment were changed.
- Confirmed next security gap: the existing `fetch_staff_products(uuid)` source returns `SETOF public.products` via `SELECT p.*` to staff, while the browser only hides the base-price column. The actual network field projection remains unproven and must be corrected server-side; no frontend-only masking or null placeholder is acceptable.
- **NEXT_ACTION_ID:** `AUTHZ-STAFF-PRODUCT-PROJECTION-001` — implement a strict role-specific server projection and resolver denial, preserving current admin/manager behavior; then prove actual JSON key absence, same-tenant allow and unauthorized/foreign-scope deny on isolated PostgreSQL 17/Chromium. Keep all six legacy role grants unchanged until separate parity evidence authorizes a migration.


---

## P3 staff catalog-page price redaction — 2026-11-16

- Active action remains `AUTHZ-STAFF-PRODUCT-PROJECTION-001`.
- Added forward-only `20261116102000_staff_storefront_catalog_price_redaction.sql` to keep staff catalogue browsing functional while preventing the staff path from invoking the privileged price resolver.
- Staff catalog-page JSON now carries `display_price: null` (explicit hidden-price contract) and omits `base_price`; manager/admin retain their price path. This is implemented but not accepted until exact-SHA local PostgreSQL 17 + Chromium tests pass.
- Updated `e2e/admin-category-tree.spec.ts` to validate manager and staff raw `get_storefront_catalog_page` RPC JSON. Staff tests verify price resolver denial and raw key absence, not DOM-only hiding.
- Prior P1 workflow run `43783321699` succeeded on SHA `9e52a4f55e639db5ce16ded2dbaedc34dc025627`; current P2 run `43783469993` is on parent SHA `a31b08a89159447453ca6290721064a496b85389` and will be superseded by the new exact-SHA run. Do not reuse its evidence for this migration.
- No production DB/Auth/Storage/Edge or live integration was touched.


---

## ADMIN CONTROL PANEL — finance navigation and shared frame checkpoint — 2026-11-17

- Implementation base SHA: `05d59d00b59a84775014afc19103b88c05f7213b`.
- Exact implementation SHA: `23a395cca9b61d1d7225f736b1fe1d1112f6c464` (direct fast-forward on `main`; no branch or PR).
- Updated the canonical `ADMIN_NAV_GROUPS` registry: `finance` is now a dedicated `المالية والذمم` group; system administration is now `إدارة النظام والحوكمة`. The page IDs, all 28 paths, role grants, route guards, backend contracts and RLS boundaries remain unchanged.
- Updated administrator and accountant navigation tests so the dashboard cards, grouped sidebar and group landing pages are verified against the new canonical grouping; accountant remains restricted to the finance and tasks destinations already granted by `ROLE_PAGE_ACCESS`.
- Added an accessible `عرض المتجر` action to the common administration top bar. It delegates to the existing `setMode('storefront')` guard, so an unapproved order draft still blocks navigation; at mobile widths the action becomes icon-only with its accessible label retained.
- Exact-SHA checks were started automatically:
  - P1 Admin Context Verification: run `43966256219`, checked out exact SHA `23a395cca9b61d1d7225f736b1fe1d1112f6c464`; dependency installation succeeded; Vitest was in progress at checkpoint capture; TypeScript and production bundle steps were pending.
  - P2 Playwright Critical Paths: run `43966256168`, checked out exact SHA `23a395cca9b61d1d7225f736b1fe1d1112f6c464`; dependency installation, Chromium environment check, exact-SHA production build and local no-write server startup succeeded; read-only storefront browser assertions were in progress.
  - The authenticated customer-order/tenant-isolation job was `SKIPPED` because the workflow's isolated non-production Supabase/test-account confirmation gate was not configured. This remains `BLOCKED_EXTERNAL`, not a pass.
- No database migration, production database write, financial posting, inventory movement, live integration, Vercel build or deployment was performed.
- Do not reuse historical test results for this change. The P1 and P2 results above must be resolved against this exact implementation SHA before marking the code `TESTED_EXACT_SHA`.
- NEXT_ACTION_ID: `ADMIN-PANEL-FRAME-EXACT-SHA-VERIFICATION-001` — close P1 and read-only P2 results for SHA `23a395cca9b61d1d7225f736b1fe1d1112f6c464`; retain the authenticated E2E gate as `BLOCKED_EXTERNAL` unless dedicated non-production credentials and explicit write confirmation are available.


---

## ADMIN-PANEL EXACT-SHA VERIFICATION RESULT — 2026-11-17

- Exact implementation SHA verified: `23a395cca9b61d1d7225f736b1fe1d1112f6c464`.
- P1 Admin Context Verification run `43966256219`: **SUCCESS** on that exact SHA.
  - Vitest: **140/140 files, 1,006/1,006 tests passed**.
  - Strict P1 TypeScript check: **SUCCESS**.
  - Production application build: **SUCCESS**.
  - Vitest emitted a post-test Vite shutdown-timeout warning after the suite had passed; the step closed successfully and did not fail.
- P2 Playwright Critical Paths run `43966256168`: the exact-SHA build and both local server-start steps succeeded. The read-only public storefront Chromium assertions remained **IN_PROGRESS** at checkpoint capture; not yet counted as a completed browser acceptance.
- P2 authenticated order/tenant-isolation job: **SKIPPED / BLOCKED_EXTERNAL** because the isolated non-production Supabase endpoint, separate accounts and explicit test-write confirmation were not configured. This is not an authorization, customer-order, or cross-tenant acceptance pass.
- No production database, live customer, financial posting, inventory balance, Auth/Storage, integration endpoint or deployment was written.
- The implementation can be marked `TESTED_EXACT_SHA` for Vitest, strict TypeScript and production build only. It is **not** `BROWSER_PROVEN` for the admin frame, and no production-readiness claim is made.
- Main now contains the implementation commit, then the checkpoint commits `e308dcacea9fc676146eeeca90e939c13ddb8d0f` and this result update; all code checks above remain explicitly tied to implementation SHA `23a395cca9b61d1d7225f736b1fe1d1112f6c464`.
- NEXT_ACTION_ID: `ADMIN-PANEL-P2-PUBLIC-SMOKE-AND-AUTH-GATE-001` — record the terminal P2 read-only smoke result when available; keep order and tenant-isolation proof open until a dedicated non-production E2E environment is explicitly approved and configured.


---

## P3 ADMIN ORDERS BOARD + PRICE/INVENTORY GRID — 2026-11-17

- Code SHA: `276e9612cb509c0979cf458faa225705f148548c`.
- Orders list now uses responsive lifecycle cards with server-filtered order-number search, server status filtering, stable server sorting, existing review/detail route, and truthful handling of returned/stopped/unknown states.
- Price grid now supports search by item name/code, product active-state and stock-state filters, stable price/stock sorting, result count and real refresh. Save/import/export/preview remain bound to the full loaded grid, not only visible filtered rows.
- Inventory quantities remain read-only in the price grid. Actual quantity changes stay inside source-backed inventory adjustment, transfer and stock-count flows; no direct balance mutation was added.
- Added `admin-order-progress` and `price-grid-filters` pure modules with regression tests. Added `20261117113000_stock_count_line_authorization_precedes_payload.sql` so an actor must pass tenant identity, base count-entry capability and exact session-warehouse scope before product/quantity validation and line update.
- P1 run [43975356771](https://github.com/Report-Engainall/Nasr1/actions/runs/43975356771): **SUCCESS on exact code SHA**; 145/145 Vitest files, 1,042/1,042 tests, strict TypeScript and production build all passed.
- P2 run [43975356738](https://github.com/Report-Engainall/Nasr1/actions/runs/43975356738): public Chromium smoke **IN_PROGRESS** at checkpoint time; authenticated customer-order/tenant job **SKIPPED** by the non-production credential/write-confirmation gate. Local Supabase order/tenant job had not yet started because it depends on public smoke. Separate Storefront feedback PostgreSQL 17 run [43975356833](https://github.com/Report-Engainall/Nasr1/actions/runs/43975356833) succeeded; it is not order/tenant proof.
- Earlier failed candidate SHAs are superseded and not counted. No production DB write, financial posting, inventory movement, live provider integration, Vercel usage or deployment occurred.
- Remaining acceptance: P2 public browser result and local PostgreSQL 17 run on this exact SHA; hosted customer/order/tenant E2E remains external/blocked. Current price-grid source RPC does not return category name, so category is not fabricated into the price grid.
- Release remains **NO-GO** pending independent finance, inventory, authenticated tenant, category-route and full-screen acceptance gates.


---

## P3 CHECKPOINT — IMMUTABLE DECISION SNAPSHOT REQUIRED — 2026-11-17

- Implementation commit: `0038476178ea15274f0b7cfce73cd177f5fad313`; follow-up test fix and tested source SHA: `b5b9a313eb020d65e867acd4f70b0a7f035bfe47`.
- Current main later advanced through four unrelated inventory/barcode commits; compare confirms no changed decision snapshot files. Exact acceptance remains attached to `b5b9a313...`, not the newer head.
- All new DecisionOutcome proposals now require a valid immutable P0-P3/evidence candidate snapshot and route only through `create_decision_outcome_proposal_with_snapshot`. The authenticated legacy no-snapshot RPC is revoked. Manual cashflow follow-up persists exact evidence IDs/formula/metric and WITHHELD numeric impact; no causal claim is fabricated.
- Added `20261117140000_decision_outcome_snapshot_required.sql`, client/component regression tests and a PostgreSQL 17/Auth-local rollback-only acceptance script in the P2 local job. It tests snapshot, append-only CREATE/audit, idempotency, conflicting payload, legacy RPC denial, snapshot immutability and zero persistent fixture rows.
- P1 run `43983285125` and P2 run `43983285142`: both QUEUED at retrieval on exact SHA `b5b9a313...`; **no PASS yet**. No production/hosted migration, data write, live integration or deployment.
- Historical outcomes with NULL snapshots remain unchanged/unverified; no backfill. The entire decision lifecycle still requires role/tenant/state/side-effect acceptance.
- Remaining finance gap: no separate approved future operating-expense commitments feed in 7/30/90 cash forecast. Posted/void actual expenses are not future commitments and must not be counted twice.
- Next: resolve the exact-SHA P1/P2 runs, then build/test the operating-expense commitment lifecycle and cashflow link. Keep opening estimate 3,235 excluded from confirmed ATP until physical count; original product imagery still required for 114 real product links (0/114 currently).


---

## P3 — BUSINESS HEALTH SOURCE COMPLETENESS / SUPPLIER PAYABLE ACCEPTANCE — 2026-11-17

- Exact source SHA covered by latest P1/P2 submissions: `5fbfff6822d8c2215523829b880d9a4e94ee7576`; main at checkpoint update: `b132db8e5fed2b41317f83823729e3f2716ebf82` (later commits are P3 checkpoint documentation only).
- Partial cashflow and incomplete customer retention are not READY; deterministic Arabic business-health execution preserves DENIED and unsupported historical queries. Supplier concentration trend fails closed on malformed population/financial contracts and withholds non-comparable currency samples.
- P2 local PostgreSQL 17 now posts a source-linked receipt through a separate admin reviewer, proves its inclusion in supplier payable aggregate, and asserts no read-side journal/audit/source writes.
- P1 run `43998504100` and P2 run `43998503343` are QUEUED, not PASS. No production writes, hosted migration, deployment, Vercel use or paid AI.


- P3 exact-SHA acceptance refresh 2026-11-17: latest source/test SHA `d80631544a0dcf55e6200cf07d8d45a14e9f54f8`; P1 run `43998807622` and P2 run `43998807525` are QUEUED on that same SHA. Added baseline-side trend population/financial contract negative tests. Prior P1/P2 run IDs on `5fbfff68...` are superseded for this P3 acceptance; no PASS yet.
