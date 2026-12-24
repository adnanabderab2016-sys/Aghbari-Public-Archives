# P2 Checkpoint — Customer Service Case History Export

- **Base main SHA:** `9e67440ca9cc89818290773d74e47108e5537f68`
- **Branch / PR:** `p2/customer-service-cases-export-20261211` / #801
- **Role boundary:** P2 data/export projection and safety; P1 owns interface review; P3 owns integration/merge to `main`.

## Delivered in this PR

- `src/lib/customer-service-portal.ts` exposes `fetchAllMyCustomerServiceCasesForExport`; it requires the server-resolved customer context to grant read access, reuses the existing cursor-paginated `get_my_customer_service_cases_page` RPC, and rechecks the same customer identity and read permission after every page has been collected.
- `src/lib/customer-service-portal-export-pagination.ts` isolates complete-page collection and rejects count drift, duplicate case IDs, missing/non-advancing cursors, incomplete totals, more than 5,000 cases or more than 100 pages. It never returns partial rows.
- `src/lib/customer-service-portal-export.ts` emits a UTF-8 BOM/CRLF Arabic CSV using an explicit customer-visible field allowlist. Internal IDs, organization/customer/profile IDs, staff-only notes and finance internals are not accepted by the projection. Spreadsheet formulas are neutralized at cell starts and within each public conversation line.
- `src/components/CustomerServicePortal.tsx` exposes the export action using the current customer search/status/type filters and reports export errors without creating a partial download.
- Tests: `src/lib/customer-service-portal-export-paging.test.ts` covers 51-row multi-page pagination, tenant/context mismatch, count drift, duplicate rows, missing cursor and the size cap. `src/lib/customer-service-portal-export.test.ts` covers public projection, internal identifier exclusion and formula injection, including message lines. `src/components/CustomerServicePortal.test.tsx` covers the real download action and no-download-on-failure.
- No migration, direct financial operation, production write, ERP transport, external message send, paid dependency or secret change.

## Acceptance state

- Previous exact-head Vitest attempts failed on test assertion/setup defects; those test defects were corrected on later commits. Those earlier failures are not represented as PASS.
- Latest executable changes before this checkpoint: `a12634be708e3c6692561d9e063f89de1218aed1`. P1 / P2 checks for the most recent executable revision must be verified against the final PR head after this documentation commit; do not transfer an earlier PASS.
- PR #801 remains open for P1 review and P3 integration. Full acceptance is **IN_PROGRESS** until exact-head Vitest, strict TypeScript, build and required local Chromium/Supabase acceptance are successful.
