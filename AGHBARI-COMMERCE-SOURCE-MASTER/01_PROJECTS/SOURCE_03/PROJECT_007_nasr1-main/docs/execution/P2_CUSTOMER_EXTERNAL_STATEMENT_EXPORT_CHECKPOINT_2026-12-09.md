# P2 Checkpoint — Customer External Statement Per-Currency CSV

- **Base main SHA:** `4725a09fadb6ff6ae49be86292c954b2e8197b44`
- **Branch:** `p2/customer-external-statement-csv-20261209`
- **Scope:** client-safe export projection and automated tests only. No migrations, direct database calls, financial mutations, production writes, or live ERP requests.
- **Helper:** `src/lib/customer-external-statement-export.ts` — `buildCustomerExternalStatementCurrencyCsv(statement, currencyCode)`.
- **Data boundary:** accepts one exact ISO currency code and exports only its matching server-validated currency snapshot. Includes source provider, overall and per-currency snapshot timestamps, currency totals (debit/credit/closing balance), entry count, reference/date/due date/type/document/description/debit/credit/running balance. It does not export internal IDs or another currency.
- **Partial details:** when `details_partial=true`, the CSV states that only the latest 500 movements are included while totals and closing balance cover the full currency scope; it never labels partial details as a full ledger.
- **CSV safety:** UTF-8 BOM, CRLF, quote escaping, spreadsheet formula prefix neutralization for whitespace/BOM/zero-width/tab/CR and common formula prefixes.
- **Tests:** `src/lib/customer-external-statement-export.test.ts` covers currency isolation, source snapshot and totals, partial 500-row disclosure, injection protection, unknown/malformed currency rejection, and truthful empty currency output.
- **UI:** P2 has now wired a per-currency `تصدير كشف {currency} CSV` button directly into each currency panel in `src/components/CustomerExternalAccountStatement.tsx`. The download filename includes provider, currency and source snapshot date; Blob URL cleanup is deferred until after click. The existing partial-detail disclosure remains visible.
- **Component acceptance:** `src/components/CustomerExternalAccountStatement.test.tsx` now clicks the YER and USD buttons separately, reads each actual Blob and proves no row/amount from the other currency is present; the partial 500-row view also confirms its export action remains available alongside the partial-scope warning.
- **Exact-head CI PASS:** P1 Admin Context Verification run `48192241724` **SUCCESS** and P2 Playwright Critical Paths run `48192241719` **SUCCESS** on SHA `6ebb781e4b64561088c6fc6f5fdd08a81ee666bd`. P2 public Chromium and local Supabase order/tenant tests passed; hosted authenticated customer-order/tenant-isolation job `147922908526` was **SKIPPED**, not PASS.
- **Status:** helper, per-currency UI action, and Blob content tests are green on the recorded SHA. No database/RPC/financial mutation or production write.
