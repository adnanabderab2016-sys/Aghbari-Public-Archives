# Project memory

## Product intent & audience

- Full business/e-commerce platform (Vite + React) serving store customers plus back-office staff.
- Modules: storefront, admin dashboard, finance/accounting, inventory, business intelligence, customer service, granular role permissions (6 roles).
- Test suite now 299 files / 2795 passing tests as safety net.
- User drives delivery in large batches ("دفعات كبيرة"); assistant reports per-batch completion truthfully.
- Phase 2 (full wiring to production DB) complete; Phase 3 = comprehensive acceptance tests, role journey tests, hosted-tenant acceptance, then lifting NO-GO. Completed: customer product-discovery service, Onyx Pro + WhatsApp settings panels, mobile/desktop navigation polish, BI test fixes.

## Brand personality & voice

- Communication in Arabic (Yemeni-influenced colloquial); replies match the user's Arabic tone (e.g. "يا باشا").
- User values honesty about completeness — report status truthfully, never overclaim or fabricate data/integrations/images/credentials.

## Visual design & UX direction

- Registration: phone-based signup → pending admin approval → first admin self-activates as manager.
- Role-based access governs visible modules; storefront and admin coexist.
- Admin settings: tabbed system over `settings` table; integrations (Onyx Pro, WhatsApp) in "التكاملات" tab. Reusable `SettingsPanel`/`SettingInput`/`SettingToggle` exported from `AdminPages.tsx`.
- Navigation: collapsible right sidebar (desktop) and bottom nav bar with 5 tabs + cart badge (mobile); "back in stock" cards; official WhatsApp link (+967773636735) in storefront bar.
- Data-loading failures surface friendly Arabic error banners; name/item-code search as fallback when backend unavailable.
- Missing/out-of-stock items hidden from customers rather than shown as errors.

## Decisions, constraints & rationale

- Canonical backend: Supabase project `tfdwtuwkdddnzgyhcoyy` ("Nasr1", PostgreSQL 17.12); app enforces `VITE_SUPABASE_URL` matches exactly, otherwise sends no DB requests.
- Env contains URL + publishable key only (`sb_publishable_…`); `sb_secret_` never in app files or Git. Env files in `.gitignore`.
- Production data read-only by default (10 products, 6 categories, 5 customers, 3 suppliers, 5 orders, 2 inventory records); 60 tables with RLS, 99 RPC functions (mostly SECURITY DEFINER) the UI targets. No new migrations needed.
- No production writes without explicit approval; no mock orders/financial vouchers in tests.
- No Git repo in workspace — versioning via Bolt release history; no conventional commit records. User was re-informed how to restore versions from release history.
- Integrations default to safe states until credentials provided: Onyx Pro = Safe Read-Only / Mock Mode; WhatsApp = stored Meta fields with templates but no real sending. External AI stays on local deterministic path.
- Product images: 0/114 originals matched — system ready, none invented.
- Verification gate before declaring batch complete: type check (zero errors), full test suite, production build.
- Recent fixes: storefront crash from unimported icon on homepage; restored settings file that environment wipes periodically; fixed 2 BI tests by mocking the unmocked opening-balance module.
- Environment quirk: "Vite environment nitro unavailable" terminal error occurs when running multiple dev commands concurrently — user instructed to restart preview via refresh button only, no manual build commands.

## Open questions & assumptions

- Has the user run real-world acceptance tests (signup/purchase) against production DB via preview? Still pending.
- Remaining Phase 3 checklist per "وثيقة التسليم النشطة" unconfirmed.
- Next batches planned: customer-side completion (homepage, cart, financial center, service center) using existing components — priority order not explicitly confirmed.
- Awaiting from user: real Onyx Pro/WhatsApp credentials; original product images (0/114).
- Environment resets recur (settings file gets wiped); assumption stored Supabase keys remain valid.
- Whether Edge Functions will eventually require the `sb_secret_` key is undecided.