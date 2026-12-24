import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " is required for isolated customer-asset service acceptance.");
  return value;
}

const CUSTOMER_EMAIL = requiredEnv("E2E_EMAIL");
const CUSTOMER_PASSWORD = requiredEnv("E2E_PASSWORD");
const ASSET_ID_A = requiredEnv("E2E_CUSTOMER_ASSET_ID_A");
const ASSET_ID_B = requiredEnv("E2E_CUSTOMER_ASSET_ID_B");
const ASSET_NAME_A = requiredEnv("E2E_CUSTOMER_ASSET_NAME_A");
const ASSET_SERIAL_A = requiredEnv("E2E_CUSTOMER_ASSET_SERIAL_A");
const ASSET_WARRANTY_REFERENCE_A = requiredEnv("E2E_CUSTOMER_ASSET_WARRANTY_REF_A");
const SUPABASE_URL = requiredEnv("E2E_SUPABASE_URL");
const PUBLISHABLE_KEY = requiredEnv("E2E_SUPABASE_PUBLISHABLE_KEY");
const DATABASE_URL = requiredEnv("TEST_DATABASE_URL");

function assertLoopbackOnly(): void {
  const api = new URL(SUPABASE_URL);
  const database = new URL(DATABASE_URL);
  if (api.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(api.hostname) || api.port !== "54321") {
    throw new Error("Customer asset service acceptance may use only the isolated local Supabase API on loopback:54321.");
  }
  const validPort = /^[1-9][0-9]{0,4}$/.test(database.port) && Number(database.port) <= 65535;
  if (!["127.0.0.1", "localhost"].includes(database.hostname) || !validPort) {
    throw new Error("Customer asset service DB assertions may use only isolated local PostgreSQL on loopback.");
  }
}

async function signIn(page: Page): Promise<string> {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "تسجيل الدخول" })).toBeVisible();
  await page.getByLabel("البريد الإلكتروني").fill(CUSTOMER_EMAIL);
  await page.locator('input[autocomplete="current-password"]').fill(CUSTOMER_PASSWORD);
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await expect(page).toHaveURL((url) => new URL(url).pathname === "/", { timeout: 20_000 });

  const accessToken = await page.evaluate(() => {
    for (const [key, value] of Object.entries(window.localStorage)) {
      if (!key.endsWith("-auth-token")) continue;
      try {
        const parsed = JSON.parse(value) as { access_token?: unknown };
        if (typeof parsed.access_token === "string" && parsed.access_token.length > 20) return parsed.access_token;
      } catch {
        // Ignore unrelated entries; never print or attach the access token.
      }
    }
    return null;
  });
  expect(accessToken, "A verified local customer session is required.").toBeTruthy();
  return accessToken!;
}

async function currentCustomerAssetRead(token: string, assetId: string): Promise<unknown[]> {
  const url = new URL("/rest/v1/customer_assets", SUPABASE_URL);
  url.searchParams.set("select", "id");
  url.searchParams.set("id", "eq." + assetId);
  const response = await fetch(url, {
    headers: {
      apikey: PUBLISHABLE_KEY,
      Authorization: "Bearer " + token,
      Accept: "application/json",
    },
  });
  expect(response.status, "The RLS read should return a normal PostgREST response.").toBe(200);
  const value = await response.json() as unknown;
  expect(Array.isArray(value)).toBe(true);
  return value as unknown[];
}

test("customer opens an asset service case, recovers a lost acknowledgement idempotently and cannot read another tenant asset", async ({ browser }) => {
  test.setTimeout(90_000);
  assertLoopbackOnly();
  const db = postgres(DATABASE_URL, { max: 1, prepare: false, idle_timeout: 5 });
  const context = await browser.newContext();
  const page = await context.newPage();
  let firstRequest: Record<string, unknown> | null = null;
  let secondRequest: Record<string, unknown> | null = null;
  let firstResult: Record<string, unknown> | null = null;
  try {
    const accessToken = await signIn(page);

    await test.step("customer sees only its own persisted asset and opens the existing service portal", async () => {
      await page.goto("/my-devices");
      await expect(page.getByRole("heading", { name: "أجهزتي وأصولي" })).toBeVisible();
      await expect(page.getByRole("heading", { name: ASSET_NAME_A })).toBeVisible();
      await expect(page.getByText("الرقم التسلسلي: " + ASSET_SERIAL_A)).toBeVisible();
      await expect(page.getByText("المرجع: " + ASSET_WARRANTY_REFERENCE_A)).toBeVisible();
      const assetCard = page.locator("article").filter({
        has: page.getByRole("heading", { name: ASSET_NAME_A, exact: true }),
      });
      const link = assetCard.getByRole("link", { name: "فتح طلب خدمة لهذا الجهاز" });
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute("href", "/service-cases?request=asset_service&asset_id=" + ASSET_ID_A);
      await link.click();
      await expect(page).toHaveURL((url) =>
        new URL(url).pathname === "/service-cases" &&
        new URL(url).searchParams.get("asset_id") === ASSET_ID_A
      );
      await expect(page.getByText("تم التحقق من «" + ASSET_NAME_A + "» عبر سجل أصول حسابك.")).toBeVisible();
    });

    const subject = "طلب خدمة للجهاز " + ASSET_NAME_A;
    const editedDescription = "بلاغ اختبار قبول محلي: الجهاز لا يعمل بصورة مستقرة. أرجو فحصه وإبلاغي بالنتيجة قبل أي إجراء إصلاح.";
    const descriptionField = page.getByLabel("التفاصيل");
    await expect(page.getByLabel("موضوع الحالة")).toHaveValue(subject);
    await expect(descriptionField).toHaveValue(new RegExp(ASSET_SERIAL_A));
    await expect(descriptionField).toHaveValue(new RegExp(ASSET_WARRANTY_REFERENCE_A));
    await descriptionField.fill(editedDescription);

    await page.route("**/rest/v1/rpc/create_my_customer_service_case", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      const body = JSON.parse(route.request().postData() ?? "{}") as Record<string, unknown>;
      if (!firstRequest) {
        firstRequest = body;
        // Send the real RPC to local PostgreSQL, allow its transaction to commit,
        // then discard the acknowledgement exactly as a lost network response.
        const committed = await route.fetch();
        expect(committed.ok(), "The first service-case RPC must commit before its response is discarded.").toBe(true);
        firstResult = await committed.json() as Record<string, unknown>;
        await route.abort("failed");
        return;
      }
      secondRequest = body;
      await route.continue();
    });

    await test.step("a committed case whose acknowledgement is lost is safely replayed with the same key", async () => {
      const submit = page.getByRole("button", { name: "إرسال طلب خدمة الجهاز" });
      await expect(submit).toBeEnabled();
      await submit.click();
      await expect(page.locator(".customer-service-portal-error[role='alert']").last()).toBeVisible();
      await expect(page.getByLabel("موضوع الحالة")).toHaveValue(subject);
      await expect(descriptionField).toHaveValue(editedDescription);
      await expect(submit).toBeEnabled();

      const responsePromise = page.waitForResponse((response) =>
        response.url().includes("/rest/v1/rpc/create_my_customer_service_case") &&
        response.request().method() === "POST"
      );
      await submit.click();
      const replayResponse = await responsePromise;
      expect(replayResponse.ok()).toBe(true);
      const replayResult = await replayResponse.json() as Record<string, unknown>;
      expect(firstRequest).not.toBeNull();
      expect(secondRequest).not.toBeNull();
      expect(firstResult).not.toBeNull();
      expect(firstResult?.replayed).toBe(false);
      expect(replayResult.replayed).toBe(true);
      expect(replayResult.id).toBe(firstResult?.id);
      expect(replayResult.case_code).toBe(firstResult?.case_code);
      expect(secondRequest?.p_idempotency_key).toBe(firstRequest?.p_idempotency_key);
      expect(secondRequest?.p_subject).toBe(firstRequest?.p_subject);
      expect(secondRequest?.p_description).toBe(firstRequest?.p_description);
      expect(secondRequest?.p_idempotency_key).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
      await expect(page.locator(".customer-service-portal-notice[role='status']").filter({ hasText: "تم فتح طلب الخدمة" })).toBeVisible();
      await expect(
        page.locator(".customer-service-portal-case").filter({ hasText: String(replayResult.case_code) }),
      ).toBeVisible();
    });

    await test.step("database confirms one service case, one opening event, one audit row and an unchanged asset", async () => {
      const assetRows = await db`
        select id::text as id, organization_id::text as organization_id,
               customer_id::text as customer_id, asset_name, serial_number,
               warranty_reference, status
        from public.customer_assets
        where id = ${ASSET_ID_A}::uuid
      `;
      expect(assetRows).toHaveLength(1);
      expect(assetRows[0].asset_name).toBe(ASSET_NAME_A);
      expect(assetRows[0].serial_number).toBe(ASSET_SERIAL_A);
      expect(assetRows[0].warranty_reference).toBe(ASSET_WARRANTY_REFERENCE_A);
      expect(assetRows[0].status).toBe("active");

      const cases = await db`
        select id::text as id, case_code, organization_id::text as organization_id,
               customer_id::text as customer_id, case_type, subject, description,
               priority, idempotency_key
        from public.customer_service_cases
        where id = ${String(firstResult?.id)}::uuid
      `;
      expect(cases).toHaveLength(1);
      expect(cases[0].organization_id).toBe(assetRows[0].organization_id);
      expect(cases[0].customer_id).toBe(assetRows[0].customer_id);
      expect(cases[0].case_type).toBe("service_request");
      expect(cases[0].subject).toBe(subject);
      expect(cases[0].description).toBe(editedDescription);
      expect(cases[0].priority).toBe("medium");
      expect(cases[0].idempotency_key).toBe(firstRequest?.p_idempotency_key);

      const sameKeyCases = await db`
        select count(*)::int as count
        from public.customer_service_cases
        where organization_id = ${assetRows[0].organization_id}::uuid
          and idempotency_key = ${String(firstRequest?.p_idempotency_key)}
      `;
      expect(sameKeyCases[0].count).toBe(1);
      const events = await db`
        select count(*)::int as count
        from public.customer_service_case_events
        where case_id = ${String(firstResult?.id)}::uuid and event_type = 'opened'
      `;
      expect(events[0].count).toBe(1);
      const audits = await db`
        select count(*)::int as count
        from public.audit_logs
        where organization_id = ${assetRows[0].organization_id}::uuid
          and entity_type = 'customer_service_case'
          and entity_id = ${String(firstResult?.id)}::uuid
          and action = 'customer_service_case.opened'
      `;
      expect(audits[0].count).toBe(1);
    });

    await test.step("foreign tenant asset is hidden by the actual customer JWT RLS query and the deep link fails closed", async () => {
      expect(await currentCustomerAssetRead(accessToken, ASSET_ID_B)).toEqual([]);
      await page.goto("/service-cases?request=asset_service&asset_id=" + ASSET_ID_B);
      await expect(page.getByText(/لم يُعثر على جهاز مطابق ضمن الأصول المسموح بها لحسابك/)).toBeVisible();
      await expect(page.getByText(/لم نفتح بلاغًا ولم نعرض بيانات جهاز غير مصرح بها/)).toBeVisible();
      expect(await page.getByText("P2 Local E2E Foreign Service Asset").count()).toBe(0);
      await expect(page.getByRole("button", { name: "إرسال طلب خدمة الجهاز" })).toBeDisabled();
      const caseCount = await db`
        select count(*)::int as count
        from public.customer_service_cases
        where organization_id = (
          select organization_id from public.customer_assets where id = ${ASSET_ID_A}::uuid
        )
          and idempotency_key = ${String(firstRequest?.p_idempotency_key)}
      `;
      expect(caseCount[0].count).toBe(1);
    });
  } finally {
    await context.close();
    await db.end({ timeout: 5 }).catch(() => {});
  }
});
