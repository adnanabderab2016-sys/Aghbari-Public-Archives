# Reusable commerce candidates from the excluded Report-Advisor application

The containing BI / Report-Advisor application is excluded from the commerce project set because its routes identify it as a standalone business-intelligence and report-advisor product. This package preserves only selected source modules that may be useful to the commerce store; it is not a second application and is not ready to merge wholesale.

## Candidate groups
1. Product and customer forms: ProductCreateDialog validates SKU, name, unit, price and stock inputs; it resolves the current tenant, calls import_upsert_product with a bounded timeout and verifies persistence with a company-scoped readback. CustomerCreateDialog validates name, credit limit and payment term bounds and inserts under the active company. Customer dialog has no readback or explicit idempotency/duplicate guard.
2. Canonical import and Onyx/accounting pipeline: selected source modules include import preview/commit, header normalization/mapping, entity resolution, folder job/watch orchestration, file lifecycle, import idempotency, incremental row diff/ledger, reconciliation guards, Onyx Pro adapter/header catalog, and import UI/server entry points.
3. Inventory and replenishment: selected modules include inventory command-center/dynamics/velocity/liquidity, reorder engine/policy, stockout loss and supplier purchase-decision helpers.
4. Product/customer decision modules: selected modules include product/customer demand, demand capacity/risk/seasonality, product identity/family, substitution, purchase and supplier intelligence.
5. Tenant and persistence support: selected tenant resolver, Supabase client/types/preview storage, and local source dependencies are retained. Selected Drizzle migration files and SQL function excerpts are references only.

## Source and dependency scope
- Original source project: free-dev-lab inside github-nsadnan20-ship-it-complete.zip. It remains listed as excluded from the full commerce project set; only selected files and their local import dependencies are preserved here.
- Local TypeScript/React import dependencies are followed recursively where resolvable and kept at the original relative paths below this candidate folder.
- docs/reusable-commerce-functions.sql contains only selected definitions: current_company_id, normalize_import_key, import_upsert_product and import_upsert_customer. It is a reference excerpt, NOT a migration and MUST NOT be applied directly.
- drizzle/migrations/0001 and 0003 are kept as reference candidates, not an approved migration sequence.
- These functions and migrations assume the source schema's companies, company_memberships, products, customers, auth.uid(), grants and RLS policies. Reconcile every dependency with the target Aghbari schema before any reuse.
- Dialogs and pages use Tailwind utilities and source theme classes; adapt presentation tokens intentionally. No full BI design system or BI route shell is included.

## Verification boundaries and risks
- Candidate status means source files and code symbols were inspected, not that runtime behavior was exercised.
- The import pipeline may contain report-ingestion-specific contracts that need adaptation before accounting-system import.
- Inventory and reorder algorithms must be checked against the store's authoritative stock ledger, units, reservations, source-of-truth, idempotency and audit rules.
- Demand/intelligence helpers are not an ERP source of truth. Verify data provenance, tenant isolation, freshness and decision semantics.
- Validate RLS, grants, migration order, tenant isolation and persistence readback in a disposable test environment before merge. No production database was modified.
