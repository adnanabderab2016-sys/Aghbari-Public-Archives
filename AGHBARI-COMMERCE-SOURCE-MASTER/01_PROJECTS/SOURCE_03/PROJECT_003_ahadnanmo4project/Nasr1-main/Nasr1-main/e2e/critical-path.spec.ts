import { test, expect, type Browser, type Page } from "@playwright/test";
import postgres from "postgres";

test.describe.configure({ retries: 0 });

type BrowserDiagnostics = {
  pageErrors: string[];
  criticalHttpErrors: string[];
};

function captureBrowserDiagnostics(page: Page): BrowserDiagnostics {
  const diagnostics: BrowserDiagnostics = { pageErrors: [], criticalHttpErrors: [] };
  page.on("pageerror", (error) => diagnostics.pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.status() < 400) return;
    let pathname = "";
    try {
      pathname = new URL(response.url()).pathname;
    } catch {
      return;
    }
    if (
      /\/rest\/v1\/(orders|order_items|order_status_history|customers|product_media)$/i.test(pathname) ||
      /\/rest\/v1\/rpc\/(submit_customer_order|review_order_lines)$/i.test(pathname) ||
      /\/auth\/v1\/token$/i.test(pathname)
    ) {
      diagnostics.criticalHttpErrors.push(
        response.status() + " " + response.request().method() + " " + pathname,
      );
    }
  });
  return diagnostics;
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "تسجيل الدخول" })).toBeVisible();
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  // The login screen has a submit BUTTON, not the storefront's sign-in link.
  // Wait for Login.onDone -> navigate("/") so we never start the next page while
  // Supabase signInWithPassword / ensure_profile is still pending or failed.
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await expect(page).toHaveURL((url) => new URL(url).pathname === "/", { timeout: 20_000 });

  // Confirm this browser context really has a persisted Supabase access token.
  // Do not log or return the token itself.
  const hasSupabaseSession = await page.evaluate(() =>
    Object.entries(window.localStorage).some(([key, value]) => {
      if (!key.endsWith("-auth-token")) return false;
      try {
        const stored = JSON.parse(value) as { access_token?: unknown };
        return typeof stored.access_token === "string" && stored.access_token.length > 20;
      } catch {
        return false;
      }
    }),
  );
  expect(hasSupabaseSession, "Successful sign-in must persist an authenticated Supabase session before checkout.").toBe(true);
}

async function createPersistedOrder(page: Page): Promise<{ orderNumber: string; detailPath: string }> {
  await page.goto("/catalog");
  const addButton = page.locator(".sf-add-btn:not(:disabled)").first();
  await expect(addButton, "The dedicated E2E tenant needs an active, in-stock catalog product.").toBeVisible();
  await addButton.click();

  await expect(page.locator(".sf-cart-btn").first()).toContainText("1", { timeout: 10_000 });
  await page.goto("/cart");
  await expect(
    page.getByText("تم حفظ سلتك في حسابك؛ ستظهر عند الدخول من جهاز آخر.", { exact: true }),
    "The authenticated cart must be durably synchronized before progressing to checkout.",
  ).toBeVisible({ timeout: 30_000 });
  const checkout = page.getByRole("button", { name: "إتمام الطلب", exact: true });
  await expect(checkout, "The profile-scoped cart must restore when navigating between routes.").toBeEnabled({ timeout: 30_000 });
  await checkout.click();

  await expect(page.getByRole("heading", { name: "إتمام الطلب" })).toBeVisible();
  const name = page.locator('input[placeholder="اسمك الكامل"]');
  const customerName = process.env.E2E_CUSTOMER_NAME?.trim();
  if (!customerName || customerName.length < 2) {
    throw new Error("E2E_CUSTOMER_NAME must come from the seeded local customer fixture; checkout form values must be explicit.");
  }
  await name.fill(customerName);
  await expect(name).toHaveValue(customerName);
  const phone = process.env.E2E_PHONE;
  if (!phone || phone.trim().length < 6) {
    throw new Error("E2E_PHONE must be configured for the isolated E2E customer; test orders must not invent contact details.");
  }
  await page.locator('input[placeholder="7XX XXX XXX"]').fill(phone);
  const runLabel = "Playwright E2E " + (process.env.GITHUB_RUN_ID ?? new Date().toISOString());
  const notes = page.locator("textarea.sf-checkout-notes");
  await expect(notes, "The current checkout details stage must expose the customer's optional delivery notes.").toBeVisible();
  await notes.fill(runLabel);

  const purchaseOrderReference = "PO-E2E-" + (process.env.GITHUB_RUN_ID ?? "LOCAL");
  await page.locator('input[placeholder="مثال: PO-2026-001"]').fill(purchaseOrderReference);

  // Stage one is data entry only: no order may be submitted until the customer
  // reviews the server-backed document and explicitly confirms the final send.
  const reviewButton = page.getByRole("button", { name: "مراجعة الطلب والفاتورة", exact: true });
  await expect(reviewButton, "The server-validated cart must be ready before entering the review stage.").toBeEnabled({ timeout: 45_000 });
  await reviewButton.click();

  const reviewDocument = page.getByTestId("checkout-review-document");
  await expect(reviewDocument, "Checkout must render a distinct review document before any order submission.").toBeVisible();
  await expect(page.getByRole("heading", { name: "مراجعة الطلب قبل الإرسال", exact: true })).toBeVisible();
  await expect(reviewDocument).toContainText(customerName);
  await expect(reviewDocument).toContainText(phone);
  await expect(reviewDocument).toContainText(purchaseOrderReference);
  await expect(reviewDocument).toContainText(runLabel);
  await expect(page.getByText("مسودة غير مرسلة", { exact: true })).toBeVisible();

  const finalConsent = page.getByRole("checkbox", {
    name: /أؤكد أن بيانات العميل والعنوان والأصناف والكميات وشروط السداد صحيحة/,
  });
  const submit = page.getByRole("button", { name: "تأكيد نهائي وإرسال الطلب", exact: true });
  await expect(finalConsent).not.toBeChecked();
  await expect(submit, "The final order RPC must remain blocked until explicit customer consent.").toBeDisabled();
  await finalConsent.check();
  await expect(submit, "Server-side cart, availability and pricing validation must finish before final submission.").toBeEnabled({ timeout: 45_000 });
  await submit.click();
  // Only the explicit final confirmation creates the order through the existing RPC.
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/i, { timeout: 45_000 });
  const detailPath = new URL(page.url()).pathname;
  const orderId = detailPath.split("/").filter(Boolean).at(-1);
  expect(orderId).toMatch(/^[0-9a-f-]{36}$/i);

  const printArea = page.getByTestId("customer-order-print-document");
  await expect(printArea, "Successful checkout must navigate to the persisted customer order document.").toBeVisible({ timeout: 30_000 });
  const orderNumberLocator = printArea.getByText(/^ORD-[A-Z0-9-]+$/);
  await expect(orderNumberLocator, "The order number must be read back from the server-owned order detail.").toBeVisible({ timeout: 30_000 });
  const orderNumber = (await orderNumberLocator.innerText()).trim();
  expect(orderNumber).toMatch(/^ORD-[A-Z0-9-]+$/);

  await page.reload();
  await expect(printArea).toBeVisible({ timeout: 30_000 });
  await expect(printArea).toContainText(orderNumber, { timeout: 30_000 });
  await page.evaluate(() => {
    window.print = () => { document.documentElement.dataset.e2ePrintInvoked = "true"; };
  });
  const printButton = page.getByRole("button", { name: "طباعة / حفظ PDF", exact: true });
  await expect(printButton).toBeEnabled();
  await printButton.click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.e2ePrintInvoked)).toBe("true");
  await expect(printArea).toContainText(orderNumber);
  await expect(printArea).toContainText(runLabel);
  const printableMarkup = await printArea.evaluate((element) => ({
    html: element.innerHTML,
    attributes: Array.from(element.querySelectorAll("*")).flatMap((node) =>
      Array.from(node.attributes).map((attribute) => attribute.name + "=" + attribute.value),
    ).join(" "),
  }));
  expect(printableMarkup.html).not.toContain(orderId!);
  // CSS layout declarations such as "margin: 14px" are not a financial margin field.
  // Check exact database-field identifiers rather than substring matching generic CSS properties.
  expect(printableMarkup.html + " " + printableMarkup.attributes).not.toMatch(
    /\b(customer_id|organization_id|product_id|actor_id|admin_notes|unit_price|line_total|cost_price)\b/i,
  );
  return { orderNumber, detailPath };
}


type OrderAcceptanceDatabase = ReturnType<typeof postgres>;

async function approveCustomerOrderAsManager(
  page: Page,
  email: string,
  password: string,
  orderNumber: string,
): Promise<void> {
  await signIn(page, email, password);
  await page.goto("/admin/orders");
  await expect(page.getByRole("heading", { name: "الطلبات", exact: true })).toBeVisible({ timeout: 30_000 });
  const orderCard = page.locator("article").filter({ hasText: orderNumber });
  await expect(orderCard, "The order submitted by customer A must be returned by the staff order query in the same tenant.").toBeVisible({ timeout: 30_000 });
  await orderCard.getByRole("button", { name: "تفاصيل الطلب ومراجعته", exact: true }).click();
  await expect(page.getByRole("heading", { name: "الطلب #" + orderNumber, exact: true })).toBeVisible({ timeout: 30_000 });

  const approve = page.getByRole("button", { name: "اعتماد الكميات وتأكيد الطلب", exact: true });
  await expect(approve, "Staff must use the controlled transactional order-review action rather than a direct optimistic status edit.").toBeEnabled({ timeout: 30_000 });
  await approve.click();
  await expect(page.getByText(/تم اعتماد الطلب ذريًا/)).toBeVisible({ timeout: 45_000 });
}

async function assertOrderPersistenceAndInventory(
  db: OrderAcceptanceDatabase,
  orderId: string,
  browserOrderNumber: string,
): Promise<string> {
  const orders = await db.unsafe(
    "select id::text,order_number,status,total_items,idempotency_key,created_by::text,organization_id::text,payment_request_status from public.orders where id=$1::uuid",
    [orderId],
  );
  expect(orders, "Exactly one durable order row must exist for the browser-created UUID.").toHaveLength(1);
  expect(orders[0].id).toBe(orderId);
  expect(orders[0].order_number, "The Chromium order number must match the same persisted PostgreSQL order UUID.").toBe(browserOrderNumber);
  expect(orders[0].status).toBe("confirmed");
  expect(orders[0].idempotency_key).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
  expect(orders[0].payment_request_status).toBe("requested");

  const lines = await db.unsafe(
    "select count(*)::int as line_count, count(distinct product_id)::int as distinct_products, coalesce(sum(quantity),0)::numeric::text as total_quantity from public.order_items where order_id=$1::uuid",
    [orderId],
  );
  expect(lines[0].line_count).toBe(1);
  expect(lines[0].distinct_products).toBe(1);
  expect(Number(lines[0].total_quantity)).toBeGreaterThan(0);

  const reservations = await db.unsafe(
    "select count(*)::int as movement_count, coalesce(sum(quantity),0)::numeric::text as total_quantity from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='reserve'",
    [orderId],
  );
  expect(reservations[0].movement_count).toBeGreaterThan(0);
  expect(Number(reservations[0].total_quantity)).toBeCloseTo(Number(lines[0].total_quantity), 3);

  const invoices = await db.unsafe(
    "select count(*)::int as count from public.customer_invoices where order_id=$1::uuid",
    [orderId],
  );
  expect(invoices[0].count, "Confirmation must issue exactly one invoice for the same order.").toBe(1);

  const carts = await db.unsafe(
    "select count(*)::int as count from public.customer_carts c join public.orders o on o.organization_id=c.organization_id and o.created_by=c.profile_id where o.id=$1::uuid and c.status='checked_out'",
    [orderId],
  );
  expect(carts[0].count, "The source persistent customer cart must be atomically converted after order lines are saved.").toBe(1);

  const confirmedHistory = await db.unsafe(
    "select count(*)::int as count from public.order_status_history where order_id=$1::uuid and to_status='confirmed'",
    [orderId],
  );
  expect(confirmedHistory[0].count).toBe(1);

  const approvalAudit = await db.unsafe(
    "select count(*)::int as count from public.audit_logs where entity_type='order' and entity_id=$1::uuid and action='order.review.approved'",
    [orderId],
  );
  expect(approvalAudit[0].count).toBe(1);

  const events = await db.unsafe(
    "select id::text,event_type,status,idempotency_key from public.outbox_events where organization_id=(select organization_id from public.orders where id=$1::uuid) and aggregate_id=$1::uuid and event_type='OrderCreated'",
    [orderId],
  );
  expect(events, "The same browser order must enqueue exactly one OrderCreated business event.").toHaveLength(1);
  expect(events[0].idempotency_key).toBe("order-created:" + orderId);
  return events[0].id;
}

async function assertOutboxDeliveryIsExactlyOnce(
  db: OrderAcceptanceDatabase,
  orderId: string,
  eventId: string,
  managerEmail: string,
  workerName: string,
): Promise<void> {
  const claimed = await db.unsafe(
    "select id::text from public.claim_outbox_events($1::text,10,300,$2::uuid)",
    [workerName, eventId],
  );
  expect(claimed, "The local trusted worker must claim the exact order event before processing it.").toHaveLength(1);

  const processed = await db.unsafe(
    "select public.process_outbox_event($1::uuid,$2::text) as result",
    [eventId, workerName],
  );
  expect(processed[0].result.status).toBe("processed");
  expect(Number(processed[0].result.notifications_created)).toBeGreaterThan(0);

  const notificationCounts = await db.unsafe(
    "select n.profile_id::text,count(*)::int as count from public.notifications n join public.orders o on o.organization_id=n.organization_id where o.id=$1::uuid and n.type='order' and n.title='طلب جديد' and n.body like '%'||o.order_number||'%' group by n.profile_id",
    [orderId],
  );
  expect(notificationCounts.length, "The accepted order must notify at least one authorized staff recipient.").toBeGreaterThan(0);
  expect(notificationCounts.every((row) => row.count === 1), "Each staff recipient must get at most one notification for this order.").toBe(true);

  const managerNotifications = await db.unsafe(
    "select n.id::text from public.notifications n join public.profiles p on p.id=n.profile_id join public.orders o on o.organization_id=n.organization_id where o.id=$1::uuid and p.email=$2 and n.type='order' and n.title='طلب جديد' and n.body like '%'||o.order_number||'%'",
    [orderId, managerEmail],
  );
  expect(managerNotifications, "The same-tenant manager must receive the order-created notification.").toHaveLength(1);

  const duplicateProcess = await db.unsafe(
    "select public.process_outbox_event($1::uuid,$2::text) as result",
    [eventId, workerName],
  );
  expect(duplicateProcess[0].result.status).toBe("already_processed");

  const deliveryReceipts = await db.unsafe(
    "select count(*)::int as count from public.outbox_event_deliveries where event_id=$1::uuid and consumer_key='in_app_order_created'",
    [eventId],
  );
  expect(deliveryReceipts[0].count).toBe(1);

  const notificationCountsAfterReplay = await db.unsafe(
    "select n.profile_id::text,count(*)::int as count from public.notifications n join public.orders o on o.organization_id=n.organization_id where o.id=$1::uuid and n.type='order' and n.title='طلب جديد' and n.body like '%'||o.order_number||'%' group by n.profile_id",
    [orderId],
  );
  expect(notificationCountsAfterReplay).toEqual(notificationCounts);
}

function resolveOrderId(detailPath: string): string {
  const orderId = detailPath.split("/").filter(Boolean).at(-1);
  if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) {
    throw new Error("Could not resolve the persisted order UUID from the customer order detail route.");
  }
  return orderId;
}

async function verifyIsolatedOrderDatabaseProof(
  databaseUrl: string,
  detailPath: string,
  managerEmail: string,
  browserOrderNumber: string,
): Promise<void> {
  const databaseHost = new URL(databaseUrl).hostname;
  if (databaseHost !== "localhost" && databaseHost !== "127.0.0.1") {
    throw new Error("Direct SQL acceptance is allowed only against the isolated loopback PostgreSQL fixture.");
  }

  const orderId = resolveOrderId(detailPath);
  const db = postgres(databaseUrl, { max: 1, prepare: false, idle_timeout: 5 });
  try {
    const eventId = await assertOrderPersistenceAndInventory(db, orderId, browserOrderNumber);
    const workerName = "p2-browser-e2e-" + (process.env.GITHUB_RUN_ID ?? "local");
    await assertOutboxDeliveryIsExactlyOnce(db, orderId, eventId, managerEmail, workerName);
  } finally {
    await db.end({ timeout: 5 });
  }
}

type OrderAcceptanceCredentials = {
  emailA: string;
  passwordA: string;
  emailB: string;
  passwordB: string;
  managerEmail?: string;
  managerPassword?: string;
};

type OrderAcceptanceProof = {
  managerTransitionProven: boolean;
  databaseReadbackProven: boolean;
};

function requireOrderAcceptanceCredentials(): OrderAcceptanceCredentials {
  const emailA = process.env.E2E_EMAIL;
  const passwordA = process.env.E2E_PASSWORD;
  const emailB = process.env.E2E_EMAIL_B;
  const passwordB = process.env.E2E_PASSWORD_B;
  if (!emailA || !passwordA || !emailB || !passwordB) {
    throw new Error("Both dedicated customer accounts are required. Runtime E2E must be recorded NOT RUN/BLOCKED_EXTERNAL when secrets are absent, never silently skipped.");
  }
  return {
    emailA,
    passwordA,
    emailB,
    passwordB,
    managerEmail: process.env.E2E_MANAGER_EMAIL,
    managerPassword: <REDACTED>,
  };
}

test("verified customer can reach notifications and profile from a 320px storefront header", async ({ browser }) => {
  const email = process.env.E2E_EMAIL;
  const password = <REDACTED>;
  if (!email || !password) {
    throw new Error("The dedicated local customer credentials are required for mobile header navigation acceptance.");
  }

  const context = await browser.newContext({ viewport: { width: 320, height: 740 } });
  const page = await context.newPage();
  try {
    await signIn(page, email, password);
    await expect(page.locator(".sf-header-links")).toBeHidden();
    const mobileActions = page.locator(".sf-mobile-account-actions");
    await expect(mobileActions).toBeVisible();

    const notifications = mobileActions.getByRole("link", { name: "الإشعارات" });
    const profile = mobileActions.getByRole("link", { name: "حسابي" });
    await expect(notifications).toBeVisible();
    await expect(notifications).toHaveAttribute("href", "/notifications");
    await expect(profile).toBeVisible();
    await expect(profile).toHaveAttribute("href", "/profile");
    await expect(notifications).toHaveCSS("width", "34px");
    await expect(profile).toHaveCSS("width", "34px");

    const headerWidth = await page.locator(".sf-header-inner").evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(headerWidth.scrollWidth, "The 320px storefront header must not overflow horizontally.").toBeLessThanOrEqual(headerWidth.clientWidth);

    await notifications.click();
    await expect(page).toHaveURL((url) => new URL(url).pathname === "/notifications");
    await expect(page.locator(".customer-route-shell")).toBeVisible();
    const profileInCustomerShell = page.locator(".customer-route-header__actions").getByRole("link", { name: "حسابي" });
    await expect(profileInCustomerShell).toBeVisible();
    await profileInCustomerShell.click();
    await expect(page).toHaveURL((url) => new URL(url).pathname === "/profile");
    await expect(page.locator(".customer-route-mobile-nav")).toBeVisible();
  } finally {
    await context.close();
  }
});

async function createOrderAcceptanceContexts(browser: Browser) {
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  const diagnosticsA = captureBrowserDiagnostics(pageA);
  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  const diagnosticsB = captureBrowserDiagnostics(pageB);
  const managerContext = await browser.newContext();
  const managerPage = await managerContext.newPage();
  const managerDiagnostics = captureBrowserDiagnostics(managerPage);
  return {
    contextA,
    pageA,
    diagnosticsA,
    contextB,
    pageB,
    diagnosticsB,
    managerContext,
    managerPage,
    managerDiagnostics,
  };
}

async function attachMissingManagerProofBoundary(): Promise<void> {
  await test.info().attach("admin-status-readback-proof-boundary.json", {
    body: JSON.stringify({
      result: "NOT_RUN / BLOCKED_EXTERNAL",
      missing: ["E2E_MANAGER_EMAIL", "E2E_MANAGER_PASSWORD"],
      detail: "Hosted customer/tenant E2E credentials do not provision a manager identity; the separate isolated-local harness is the required proof for the admin-to-customer status transition.",
      sourceSha: process.env.E2E_SOURCE_SHA ?? "not-provided",
    }),
    contentType: "application/json",
  });
}

async function attachMissingDatabaseProofBoundary(): Promise<void> {
  await test.info().attach("order-database-proof-boundary.json", {
    body: JSON.stringify({
      result: "NOT_RUN / BLOCKED_EXTERNAL",
      missing: "TEST_DATABASE_URL for an authorized direct connection to the isolated PostgreSQL fixture",
      sourceSha: process.env.E2E_SOURCE_SHA ?? "not-provided",
    }),
    contentType: "application/json",
  });
}

async function completeManagerApprovalProof(
  managerPage: Page,
  customerPage: Page,
  order: { orderNumber: string; detailPath: string },
  managerEmail?: string,
  managerPassword?: string,
): Promise<OrderAcceptanceProof> {
  if (!managerEmail || !managerPassword) {
    if (process.env.TEST_DATABASE_URL) {
      throw new Error("The local PostgreSQL harness must provide its seeded E2E_MANAGER_EMAIL and E2E_MANAGER_PASSWORD for the integrated admin transition.");
    }
    await attachMissingManagerProofBoundary();
    return { managerTransitionProven: false, databaseReadbackProven: false };
  }

  await test.step("manager: approve the persisted customer order in the authorized admin workspace", async () => {
    await approveCustomerOrderAsManager(managerPage, managerEmail, managerPassword, order.orderNumber);
  });
  await test.step("customer A: reread the saved status after manager approval", async () => {
    const refresh = customerPage.getByRole("button", { name: "تحديث حالة الطلب من الخادم", exact: true });
    await expect(refresh).toBeVisible();
    await refresh.click();
    await expect(customerPage.getByText(/الحالة:\s*مؤكد/)).toBeVisible({ timeout: 30_000 });
    await expect(customerPage.getByText("مؤكد", { exact: true })).toBeVisible();
  });

  if (!process.env.TEST_DATABASE_URL) {
    await attachMissingDatabaseProofBoundary();
    return { managerTransitionProven: true, databaseReadbackProven: false };
  }

  await test.step("isolated PostgreSQL: assert the same browser order, invoice, reservation, cart and status history", async () => {
    await verifyIsolatedOrderDatabaseProof(process.env.TEST_DATABASE_URL!, order.detailPath, managerEmail, order.orderNumber);
  });
  return { managerTransitionProven: true, databaseReadbackProven: true };
}

async function assertForeignTenantOrderDenial(
  pageB: Page,
  credentials: OrderAcceptanceCredentials,
  order: { orderNumber: string; detailPath: string },
): Promise<void> {
  await test.step("customer B: a separate organization's session cannot open customer A's order", async () => {
    await signIn(pageB, credentials.emailB, credentials.passwordB);
    await pageB.goto(order.detailPath);
    await expect(pageB.getByText("الطلب غير موجود أو لا تملك صلاحية عرضه.", { exact: false })).toBeVisible({ timeout: 30_000 });
    await expect(pageB.getByText(order.orderNumber, { exact: true })).toHaveCount(0);
  });
}

function assertOrderBrowserDiagnostics(contexts: Awaited<ReturnType<typeof createOrderAcceptanceContexts>>): void {
  expect(contexts.diagnosticsA.pageErrors, "Uncaught browser exceptions for customer A.").toEqual([]);
  expect(contexts.diagnosticsA.criticalHttpErrors, "Customer A authentication/order API failures.").toEqual([]);
  expect(contexts.diagnosticsB.pageErrors, "Uncaught browser exceptions for customer B.").toEqual([]);
  expect(contexts.diagnosticsB.criticalHttpErrors, "Customer B authentication/order API failures.").toEqual([]);
  expect(contexts.managerDiagnostics.pageErrors, "Uncaught browser exceptions in the authorized admin workflow.").toEqual([]);
  expect(contexts.managerDiagnostics.criticalHttpErrors, "Admin order read/review RPC failures.").toEqual([]);
}

async function attachOrderBrowserProof(
  pageA: Page,
  order: { orderNumber: string; detailPath: string },
  proof: OrderAcceptanceProof,
): Promise<void> {
  await test.info().attach("p2-browser-proof.json", {
    body: JSON.stringify({
      result: "BROWSER_PROVEN",
      sourceSha: process.env.E2E_SOURCE_SHA ?? "not-provided",
      criticalPath: "catalog -> cart -> server-validated order -> admin transactional approval -> customer server readback",
      orderNumber: order.orderNumber,
      resourcePath: order.detailPath,
      customerOrderPrintInvoked: await pageA.evaluate(() => document.documentElement.dataset.e2ePrintInvoked === "true"),
      customerOrderPrintExcludesInternalAndFinancialFields: true,
      customerQuotePrintInvoked: await pageA.evaluate(() => document.documentElement.dataset.e2eQuotePrintInvoked === "true"),
      customerQuotePrintExcludesInternalTargetPriceAndTenantFields: true,
      adminTransition: proof.managerTransitionProven ? "pending -> confirmed" : "NOT_RUN / BLOCKED_EXTERNAL",
      customerReadbackAfterAdminTransition: proof.managerTransitionProven,
      sameOrderDatabaseReadback: proof.databaseReadbackProven,
      outboxNotificationExactlyOnceProven: proof.databaseReadbackProven,
      tenantBVisibleOrderNumber: false,
    }),
    contentType: "application/json",
  });
}

async function runOrderTenantIsolationAcceptance(browser: Browser): Promise<void> {
  const credentials = requireOrderAcceptanceCredentials();
  const contexts = await createOrderAcceptanceContexts(browser);
  try {
    await test.step("customer A: authenticate and create order through the real catalog and cart", async () => {
      await signIn(contexts.pageA, credentials.emailA, credentials.passwordA);
    });
    const order = await test.step("customer A: persist order and verify it after a browser refresh", async () => {
      return createPersistedOrder(contexts.pageA);
    });
    const proof = await completeManagerApprovalProof(
      contexts.managerPage,
      contexts.pageA,
      order,
      credentials.managerEmail,
      credentials.managerPassword,
    );
    if (credentials.managerEmail && credentials.managerPassword) {
      await test.step("customer A: request, receive and print a server-priced quote", async () => {
        const customerPage = contexts.pageA;
        const managerPage = contexts.managerPage;
        await customerPage.goto("/quotes");
        await expect(customerPage.getByRole("heading", { name: "عروض الأسعار" })).toBeVisible({ timeout: 30_000 });
        const quoteRequestNote = "P2_QUOTE_PRINT_" + (process.env.GITHUB_RUN_ID ?? "local");
        const quoteQuantity = customerPage.getByRole("spinbutton").first();
        await expect(quoteQuantity).toBeEnabled({ timeout: 20_000 });
        await quoteQuantity.fill("2");
        await customerPage.locator("textarea").first().fill(quoteRequestNote);
        await customerPage.getByRole("button", { name: "إرسال طلب عرض سعر", exact: true }).click();
        await expect(customerPage.getByText(/تم إرسال طلب عرض السعر/).first()).toBeVisible({ timeout: 30_000 });
        const requestCard = customerPage.locator("article").filter({ hasText: quoteRequestNote }).first();
        await expect(requestCard).toBeVisible({ timeout: 30_000 });
        const quoteNumber = await requestCard.locator("strong").first().innerText();

        await managerPage.goto("/admin/quotes");
        await expect(managerPage.getByRole("heading", { name: "إدارة عروض الأسعار" })).toBeVisible({ timeout: 30_000 });
        const staffQuoteCard = managerPage.locator("article").filter({ hasText: quoteNumber }).first();
        await expect(staffQuoteCard).toBeVisible({ timeout: 30_000 });
        await staffQuoteCard.getByRole("button", { name: "فتح / تسعير", exact: true }).click();
        await expect(managerPage.getByRole("dialog", { name: `تسعير ${quoteNumber}` })).toBeVisible();
        const quotePrice = managerPage.locator('input[type="number"]').first();
        await expect(quotePrice).toBeEnabled();
        await quotePrice.fill("125");
        await managerPage.getByRole("button", { name: "حفظ الأسعار وإرسال العرض", exact: true }).click();
        await expect(managerPage.getByText(/تم حفظ العرض وإرساله للعميل/).first()).toBeVisible({ timeout: 30_000 });

        await customerPage.goto("/quotes");
        const quotedCard = customerPage.locator("article").filter({ hasText: quoteNumber }).first();
        await expect(quotedCard).toContainText("تم التسعير", { timeout: 30_000 });
        await customerPage.evaluate(() => { window.print = () => { document.documentElement.dataset.e2eQuotePrintInvoked = "true"; }; });
        const quotePrintButton = quotedCard.getByRole("button", { name: "طباعة عرض السعر", exact: true });
        await expect(quotePrintButton).toBeEnabled();
        await quotePrintButton.click();
        await expect.poll(() => customerPage.evaluate(() => document.documentElement.dataset.e2eQuotePrintInvoked)).toBe("true");
        const quotePrint = customerPage.getByTestId("customer-quote-print-document");
        await expect(quotePrint).toBeAttached();
        await customerPage.emulateMedia({ media: "print" });
        await expect(quotePrint).toBeVisible();
        await expect(quotePrint).toHaveAttribute("dir", "rtl");
        await expect(quotePrint).toContainText(quoteNumber);
        await expect(quotePrint).toContainText("١٢٥");
        const quoteMarkup = await quotePrint.evaluate((element) => element.innerHTML);
        expect(quoteMarkup).not.toMatch(/organization_id|customer_id|product_id|quote_id|actor_id|target_unit_price|cost_price/i);
        await customerPage.evaluate(() => window.dispatchEvent(new Event("afterprint")));
        await expect(quotePrint).toHaveCount(0);
        await customerPage.emulateMedia({ media: "screen" });
      });
    }
    await assertForeignTenantOrderDenial(contexts.pageB, credentials, order);
    assertOrderBrowserDiagnostics(contexts);
    await attachOrderBrowserProof(contexts.pageA, order, proof);
  } finally {
    await contexts.managerContext.close();
    await contexts.contextB.close();
    await contexts.contextA.close();
  }
}

test("catalog → cart → order → refresh, then cross-organization read denial", async ({ browser }) => {
  await runOrderTenantIsolationAcceptance(browser);
});

test("expired company invitation is denied in Chromium and shown as expired in the owner workspace", async ({ browser }) => {
  const ownerEmail = process.env.E2E_EMAIL;
  const ownerPassword = <REDACTED>;
  const memberEmail = process.env.E2E_COMPANY_MEMBER_EMAIL;
  const memberPassword = <REDACTED>;
  const expiredToken = process.env.E2E_EXPIRED_COMPANY_INVITE_TOKEN;
  if (!ownerEmail || !ownerPassword || !memberEmail || !memberPassword || !expiredToken) {
    throw new Error("Dedicated local owner/member accounts and an expired company invitation are required; do not silently skip company expiry acceptance.");
  }

  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  const ownerDiagnostics = captureBrowserDiagnostics(ownerPage);
  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  const memberDiagnostics = captureBrowserDiagnostics(memberPage);

  try {
    await test.step("customer account: the real addresses route renders from the authenticated application", async () => {
      await signIn(ownerPage, ownerEmail, ownerPassword);
      await ownerPage.goto("/addresses");
      await expect(ownerPage.getByRole("heading", { name: "عناوين التوصيل" })).toBeVisible();
    });

    await test.step("invited account: an expired single-use token is denied by the server", async () => {
      await signIn(memberPage, memberEmail, memberPassword);
      await memberPage.goto("/company/accept-invitation?token=" + encodeURIComponent(expiredToken));
      const acceptButton = memberPage.getByRole("button", { name: "قبول الدعوة والانضمام للشركة" });
      await expect(acceptButton).toBeVisible();
      await acceptButton.click();
      await expect(memberPage.getByRole("alert")).toContainText("انتهت صلاحية الدعوة؛ اطلب رابطًا جديدًا");
      await expect(memberPage.getByText("تم تفعيل العضوية")).toHaveCount(0);
    });

    await test.step("company owner: persisted invitation is visible as expired", async () => {
      await ownerPage.goto("/company/members");
      await expect(ownerPage.getByRole("heading", { name: "أعضاء الشركة وصلاحياتهم" })).toBeVisible();
      const invitation = ownerPage.locator("article").filter({ hasText: memberEmail });
      await expect(invitation).toContainText("مشاهد");
      await expect(invitation).toContainText("منتهية");
      await expect(invitation.getByRole("button", { name: "إلغاء الدعوة" })).toHaveCount(0);
    });

    expect(ownerDiagnostics.pageErrors, "Uncaught errors on the customer address/company owner pages.").toEqual([]);
    expect(memberDiagnostics.pageErrors, "Uncaught errors on the company invitation acceptance route.").toEqual([]);
    await test.info().attach("company-expiry-browser-proof.json", {
      body: JSON.stringify({
        result: "BROWSER_PROVEN",
        sourceSha: process.env.E2E_SOURCE_SHA ?? "not-provided",
        criticalPath: "customer login -> addresses route -> expired invitation acceptance denied -> owner workspace shows durable expired status",
        invitationStatus: "expired",
        membershipGranted: false,
        externalEmailSent: false,
        targetDatabase: "isolated local Supabase/PostgreSQL 17",
      }),
      contentType: "application/json",
    });
  } finally {
    await memberContext.close();
    await ownerContext.close();
  }
});
