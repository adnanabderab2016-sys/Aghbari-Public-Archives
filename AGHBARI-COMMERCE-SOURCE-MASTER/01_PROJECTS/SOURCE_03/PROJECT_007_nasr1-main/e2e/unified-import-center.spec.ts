import { Buffer } from "node:buffer";
import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ retries: 0 });

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " is required for unified import-center browser acceptance.");
  return value;
}

function assertDisposableLocalBackend(): void {
  const sourceSha = requiredEnv("E2E_SOURCE_SHA");
  if (!/^[0-9a-f]{40}$/i.test(sourceSha)) {
    throw new Error("The import browser acceptance must be tied to the exact checked-out source SHA.");
  }

  const api = new URL(requiredEnv("SUPABASE_URL"));
  if (
    api.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "::1"].includes(api.hostname) ||
    api.port !== "54321"
  ) {
    throw new Error("Unified import browser acceptance is restricted to disposable local Supabase at port 54321.");
  }
}

async function signInAsLocalAdministrator(page: Page): Promise<void> {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "تسجيل الدخول" })).toBeVisible();
  await page.getByLabel("البريد الإلكتروني").fill(requiredEnv("E2E_DEVICE_ADMIN_EMAIL"));
  await page.locator('input[autocomplete="current-password"]').fill(requiredEnv("E2E_DEVICE_ADMIN_PASSWORD"));
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await expect(page).toHaveURL((url) => new URL(url).pathname === "/", { timeout: 20_000 });

  await expect.poll(() => page.evaluate(() => Object.entries(window.localStorage).some(([key, value]) => {
    if (!key.endsWith("-auth-token")) return false;
    try {
      const token = (JSON.parse(value) as { access_token?: unknown }).access_token;
      return typeof token === "string" && token.length > 20;
    } catch {
      return false;
    }
  }))).toBe(true);

  await page.goto("/admin/data");
  await expect(page.getByRole("heading", { name: "مركز البيانات الموحد", exact: true }))
    .toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", {
    name: "فتح محرك الاستيراد الموحد",
    exact: true,
  }).click();
  await expect(page.getByRole("heading", { name: "محرك الاستيراد الموحد", exact: true }))
    .toBeVisible({ timeout: 30_000 });
}

function observeImportWrites(page: Page): string[] {
  const writes: string[] = [];
  page.on("request", (request) => {
    const method = request.method().toUpperCase();
    if (["GET", "HEAD", "OPTIONS"].includes(method)) return;
    let pathname = "";
    try {
      pathname = new URL(request.url()).pathname;
    } catch {
      return;
    }
    if (
      (/^\/rest\/v1\//i.test(pathname) && /(import_|onyx_)/i.test(pathname)) ||
      /^\/rest\/v1\/rpc\/(?:create_import|insert_import|record_import|finalize_import|apply_admin_import_snapshot|apply_onyx_product_unit_snapshot)/i.test(pathname)
    ) {
      writes.push(method + " " + pathname);
    }
  });
  return writes;
}

function crc32(bytes: Buffer): number {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) !== 0 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
    }
  }
  return (value ^ 0xffffffff) >>> 0;
}

/** Build a tiny standards-compliant stored ZIP so the test needs no external XLSX generator. */
function createStoredZip(entries: Array<[string, string]>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let localOffset = 0;
  let centralSize = 0;

  for (const [name, value] of entries) {
    const nameBytes = Buffer.from(name, "utf8");
    const data = Buffer.from(value, "utf8");
    const checksum = crc32(data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBytes.length, 26);
    localParts.push(localHeader, nameBytes, data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBytes.length, 28);
    centralHeader.writeUInt32LE(localOffset, 42);
    centralParts.push(centralHeader, nameBytes);

    localOffset += localHeader.length + nameBytes.length + data.length;
    centralSize += centralHeader.length + nameBytes.length;
  }

  const centralOffset = localOffset;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(centralOffset, 16);
  return Buffer.concat([...localParts, ...centralParts, end]);
}

function createWorkbookWithOneBrokenSheet(): Buffer {
  const workbook = "<?xml version='1.0'?>" +
    "<workbook xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'><sheets>" +
    "<sheet name='Broken' sheetId='1' r:id='rId1'/>" +
    "<sheet name='Products' sheetId='2' r:id='rId2'/>" +
    "</sheets></workbook>";
  const relationships = "<Relationships>" +
    "<Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet' Target='worksheets/sheet1.xml'/>" +
    "<Relationship Id='rId2' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet' Target='worksheets/sheet2.xml'/>" +
    "</Relationships>";
  const header =
    "<row r='1'>" +
    "<c r='A1' t='inlineStr'><is><t>item_code</t></is></c>" +
    "<c r='B1' t='inlineStr'><is><t>product_name</t></is></c>" +
    "<c r='C1' t='inlineStr'><is><t>unit</t></is></c>" +
    "</row>";
  // Header sniffing succeeds, but the full preview must fail closed on this malformed row.
  const brokenWorksheet = "<worksheet><sheetData>" + header +
    "<row r='2'><c r='A2'><v>000111</v></c><c r='B2'><v>دقيق فاخر</v></row>" +
    "</sheetData></worksheet>";
  const validWorksheet = "<worksheet><sheetData>" + header +
    "<row r='2'>" +
    "<c r='A2' t='inlineStr'><is><t>000222</t></is></c>" +
    "<c r='B2' t='inlineStr'><is><t>أرز فاخر</t></is></c>" +
    "<c r='C2' t='inlineStr'><is><t>كيس</t></is></c>" +
    "</row></sheetData></worksheet>";

  return createStoredZip([
    ["xl/workbook.xml", workbook],
    ["xl/_rels/workbook.xml.rels", relationships],
    ["xl/worksheets/sheet1.xml", brokenWorksheet],
    ["xl/worksheets/sheet2.xml", validWorksheet],
  ]);
}

test("routes a one-sheet combined product and stock file through the explicit StockBalances review path", async ({ page }) => {
  test.setTimeout(120_000);
  assertDisposableLocalBackend();
  await signInAsLocalAdministrator(page);
  const importWrites = observeImportWrites(page);

  await page.getByLabel("نوع البيانات في الملف").selectOption("inventory");
  await page.locator('input[type="file"][multiple]').setInputFiles({
    name: "combined-products-stock.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "item_code,product_name,unit,warehouse_code,quantity,as_of_date,price_wholesale_of_wholesale,price_wholesale,price_retail\n000123,دقيق فاخر,كيس,WH-01,40,2026-12-01,210,220,250",
      "utf8",
    ),
  });

  await expect(page.getByRole("heading", {
    name: "المرحلة 1 — تعيين أعمدة الملف",
    exact: true,
  })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("تعيين العمود 1 item_code")).toHaveValue("item_code");
  await expect(page.getByLabel("تعيين العمود 4 warehouse_code")).toHaveValue("warehouse_code");
  await expect(page.getByLabel("تعيين العمود 5 quantity")).toHaveValue("quantity");
  await expect(page.getByLabel("تعيين العمود 6 as_of_date")).toHaveValue("as_of_date");
  await expect(page.getByLabel("تعيين العمود 7 price_wholesale_of_wholesale")).toHaveValue("");
  await expect(page.getByLabel("تعيين العمود 8 price_wholesale")).toHaveValue("");
  await expect(page.getByLabel("تعيين العمود 9 price_retail")).toHaveValue("");

  await page.getByRole("button", { name: "التالي — مراجعة التعيين", exact: true }).click();
  await expect(page.getByRole("heading", {
    name: "المرحلة 2 — مراجعة التعيين قبل الاستيراد",
    exact: true,
  })).toBeVisible();
  await expect(page.getByLabel(/نوع السجلات المراد استيرادها/)).toHaveValue("inventory");
  expect(importWrites, "Selecting StockBalances and reviewing a combined source must not create an import job or mutate inventory.")
    .toEqual([]);
});

test("auto-detects supplier CSV and maps supplier identity and contact fields before staging", async ({ page }) => {
  test.setTimeout(60_000);
  assertDisposableLocalBackend();
  await signInAsLocalAdministrator(page);
  const importWrites = observeImportWrites(page);

  await page.locator('input[type="file"][multiple]').setInputFiles({
    name: "suppliers-auto-detect.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "supplier_code,supplier_name,contact_name,phone,email,address,supplier_status\nSUP-001,مورد تجريبي,مسؤول المبيعات,703882069,archive-2de7f9ac751f@example.invalid,صنعاء,active",
      "utf8",
    ),
  });

  await expect(page.getByRole("heading", {
    name: "المرحلة 1 — تعيين أعمدة الملف",
    exact: true,
  })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("نوع البيانات في الملف")).toHaveValue("auto");
  await expect(page.getByLabel("نوع السجلات المراد استيرادها")).toHaveValue("suppliers");
  await expect(page.getByLabel("تعيين العمود 1 supplier_code")).toHaveValue("supplier_code");
  await expect(page.getByLabel("تعيين العمود 2 supplier_name")).toHaveValue("supplier_name");
  await expect(page.getByLabel("تعيين العمود 3 contact_name")).toHaveValue("contact_name");
  await expect(page.getByLabel("تعيين العمود 7 supplier_status")).toHaveValue("supplier_status");
  expect(importWrites, "Supplier detection and manual mapping review must not create an import job or mutate supplier records.")
    .toEqual([]);
});

test("skips an unreadable file and resumes the next selected CSV without creating an import job", async ({ page }) => {
  test.setTimeout(120_000);
  assertDisposableLocalBackend();
  await signInAsLocalAdministrator(page);
  const importWrites = observeImportWrites(page);

  const input = page.locator('input[type="file"][multiple]');
  await input.setInputFiles([
    {
      name: "broken-source.xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: Buffer.from("not a ZIP based XLSX workbook", "utf8"),
    },
    {
      name: "products-after-recovery.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "item_code,product_name,unit,price_retail\n000123,دقيق فاخر,كيس,250",
        "utf8",
      ),
    },
  ]);

  await expect(page.getByRole("button", {
    name: "تجاوز الملف المتعذر ومتابعة القائمة",
    exact: true,
  })).toBeVisible();
  await expect(page.locator(".form-error").filter({ hasText: /توقيعه الداخلي|توقيع الملف/ })).toBeVisible();

  await page.getByRole("button", {
    name: "تجاوز الملف المتعذر ومتابعة القائمة",
    exact: true,
  }).click();

  await expect(page.getByRole("heading", {
    name: "المرحلة 1 — تعيين أعمدة الملف",
    exact: true,
  })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("products-after-recovery.csv", { exact: false })).toBeVisible();
  await expect(page.getByText(/بقرارك: تم تجاوز الملف broken-source\.xlsx/)).toBeVisible();
  expect(importWrites, "Skipping a corrupt source and previewing the next file must not create or mutate import records.")
    .toEqual([]);
});

test("skips only a worksheet with a malformed data row and continues to the next valid worksheet", async ({ page }) => {
  test.setTimeout(120_000);
  assertDisposableLocalBackend();
  await signInAsLocalAdministrator(page);
  const importWrites = observeImportWrites(page);

  const input = page.locator('input[type="file"][multiple]');
  await input.setInputFiles({
    name: "worksheet-recovery.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: createWorkbookWithOneBrokenSheet(),
  });

  await expect(page.getByRole("heading", { name: "قائمة أوراق المصنف", exact: true }))
    .toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", {
    name: "تجاوز الورقة المتعذرة ومتابعة المصنف",
    exact: true,
  })).toBeVisible();

  const queue = page.locator('section[aria-labelledby="import-workbook-queue-title"]');
  const brokenRow = queue.locator("tbody tr").filter({ hasText: "Broken" });
  const productsRow = queue.locator("tbody tr").filter({ hasText: "Products" });
  await expect(brokenRow).toContainText("معلقة");
  await expect(productsRow).toContainText("معلقة");

  await page.getByRole("button", {
    name: "تجاوز الورقة المتعذرة ومتابعة المصنف",
    exact: true,
  }).click();

  await expect(brokenRow).toContainText("تم التجاوز بقرار المستخدم");
  await expect(page.getByText(/بقرارك: تم تجاوز الورقة المتعذرة Broken/)).toBeVisible();

  await page.getByRole("button", { name: "قراءة الورقة التالية", exact: true }).click();
  await expect(page.getByRole("heading", {
    name: "المرحلة 1 — تعيين أعمدة الملف",
    exact: true,
  })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("ورقة Excel الحالية")).toHaveValue("Products");
  await expect(brokenRow).toContainText("تم التجاوز بقرار المستخدم");
  await expect(productsRow).toContainText("معلقة");

  const restoredQueue = await page.evaluate(() => {
    const key = Object.keys(window.sessionStorage).find((candidate) =>
      candidate.startsWith("nasr1:unified-import-workbook-queue:v1:"),
    );
    if (!key) return null;
    const value = window.sessionStorage.getItem(key);
    return value ? JSON.parse(value) as { sheets: Array<{ worksheetName: string; status: string }> } : null;
  });
  expect(restoredQueue?.sheets.map((sheet) => [sheet.worksheetName, sheet.status])).toEqual([
    ["Broken", "skipped"],
    ["Products", "pending"],
  ]);
  expect(importWrites, "Skipping one worksheet and previewing the next must not create or mutate import records.")
    .toEqual([]);
});

test("shows the four import-center sections and downloads only supported templates", async ({ page }) => {
  test.setTimeout(60_000);
  assertDisposableLocalBackend();
  await signInAsLocalAdministrator(page);
  await page.getByRole("heading", { name: "محرك الاستيراد الموحد", exact: true }).waitFor();
  await expect(page.getByRole("tab", { name: "الاستيراد الموحد", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "مركز القوالب", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "السياسات والأمن", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "السجل والجودة", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "مركز القوالب", exact: true }).click();
  await expect(page.getByText("مدعوم", { exact: true }).first()).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /تنزيل القالب CSV/ }).first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.csv$/i);
  await expect(page.getByText("قالب حسابات العملاء", { exact: true })).toBeVisible();
  await expect(page.getByText(/ترحيل الأرصدة والذمم غير متاح/)).toBeVisible();

  await page.getByRole("tab", { name: "السياسات والأمن", exact: true }).click();
  await expect(page.getByText("CSV UTF-8 / نص مفصول بالفواصل، وExcel XLSX", { exact: true })).toBeVisible();
  await expect(page.getByText(/XLS القديم، XLSM/)).toBeVisible();
  await expect(page.getByText("اعتماد الموردين مفعّل بكود المورد", { exact: true })).toBeVisible();
  await expect(page.getByText(/يحافظ على حقول الاتصال التي لم يرسلها المصدر/)).toBeVisible();
  await expect(page.getByText(/تطبيق قاعدة الموردين غير مفعّل/)).toHaveCount(0);
  await page.getByRole("tab", { name: "الاستيراد الموحد", exact: true }).click();
  await expect(page.getByRole("heading", { name: "اعتماد البيانات إلى الكتالوج والعملاء والموردين ووحدات الأصناف", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "السجل والجودة", exact: true }).click();
  await expect(page.getByRole("heading", { name: "السجل والجودة", exact: true })).toBeVisible();
});
