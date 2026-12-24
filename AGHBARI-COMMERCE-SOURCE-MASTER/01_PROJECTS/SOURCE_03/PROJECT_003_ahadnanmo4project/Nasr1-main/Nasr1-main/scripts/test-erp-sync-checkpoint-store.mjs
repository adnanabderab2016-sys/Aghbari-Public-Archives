import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import postgres from "postgres";

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " is required for ERP checkpoint PostgreSQL 17 acceptance.");
  return value.replace(/^"(.*)"$/s, "$1");
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function stableJson(value) {
  if (Array.isArray(value)) return "[" + value.map(stableJson).join(",") + "]";
  if (value !== null && typeof value === "object") {
    return "{" + Object.keys(value).sort().map((key) =>
      JSON.stringify(key) + ":" + stableJson(value[key])
    ).join(",") + "}";
  }
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new Error("ERP test scope is not serializable.");
  return encoded;
}
function asJson(value) {
  return typeof value === "string" ? JSON.parse(value) : value;
}

const connectionString = requiredEnv("TEST_DATABASE_URL");
const db = postgres(connectionString, {
  max: 1,
  prepare: false,
  idle_timeout: 5,
  connect_timeout: 10,
});
const concurrentDb = postgres(connectionString, {
  max: 1,
  prepare: false,
  idle_timeout: 5,
  connect_timeout: 10,
});
let organizationA;
let organizationB;
let baseScope;
const provider = "onyx_pro";
const objectType = "products";
const scopeKey = (scope) => {
  assert.ok(scope && typeof scope.organizationId === "string" && scope.organizationId.trim(),
    "ERP checkpoint scope must be built only after the active tenant fixture is resolved");
  return sha256(stableJson({
  provider: scope.provider,
  organizationId: scope.organizationId.toLowerCase(),
  companyExternalId: scope.companyExternalId,
  branchExternalId: scope.branchExternalId,
  warehouseExternalId: scope.warehouseExternalId,
  currencyCode: scope.currencyCode,
  objectType: scope.objectType,
  }));
};
const cursorCiphertext = (value) => "v1:acceptance-" + value;
const timestamp1 = "2026-11-28T00:00:01.000000Z";
const timestamp2 = "2026-11-28T00:00:02.000000Z";
const timestamp3 = "2026-11-28T00:00:03.000000Z";

async function setRoleOn(client, role) {
  await client.unsafe("reset role").catch(() => {});
  await client.unsafe("select set_config('request.jwt.claim.sub',$1,false)", [
    role === "service_role" ? "" : randomUUID(),
  ]);
  await client.unsafe("select set_config('request.jwt.claim.role',$1,false)", [role]);
  await client.unsafe("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify(role === "service_role" ? { role } : { sub: randomUUID(), role }),
  ]);
  await client.unsafe("set role " + role);
}
async function setRole(role) {
  await setRoleOn(db, role);
}

async function expectSql(label, action, expectedCode) {
  let error;
  try {
    await action();
  } catch (caught) {
    error = caught;
  }
  assert.ok(error, label + " must be rejected");
  assert.equal(String(error.code), expectedCode, label + " SQLSTATE");
  return error;
}

async function loadCheckpoint(scope, client = db) {
  const rows = await client.unsafe(
    "select public.load_erp_sync_checkpoint(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text) as result",
    [
      scope.organizationId, scopeKey(scope), scope.provider, scope.companyExternalId,
      scope.branchExternalId, scope.warehouseExternalId, scope.currencyCode, scope.objectType,
    ],
  );
  assert.equal(rows.length, 1);
  return asJson(rows[0].result);
}

async function previewStagedRecords(scope, client = db) {
  const rows = await client.unsafe(
    "select public.list_erp_sync_staged_records(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::integer) as result",
    [
      scope.organizationId, scopeKey(scope), scope.provider, scope.companyExternalId,
      scope.branchExternalId, scope.warehouseExternalId, scope.currencyCode,
      scope.objectType, 20, 0,
    ],
  );
  assert.equal(rows.length, 1);
  return asJson(rows[0].result);
}

async function previewPageReceipts(scope, limit = 10, offset = 0, client = db, scopeKeyOverride = scopeKey(scope)) {
  const rows = await client.unsafe(
    "select public.list_erp_sync_page_receipts(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::integer) as result",
    [
      scope.organizationId, scopeKeyOverride, scope.provider, scope.companyExternalId,
      scope.branchExternalId, scope.warehouseExternalId, scope.currencyCode,
      scope.objectType, limit, offset,
    ],
  );
  assert.equal(rows.length, 1);
  return asJson(rows[0].result);
}

async function getSyncStatus(scope, limit = 10, offset = 0, client = db, scopeKeyOverride = scopeKey(scope)) {
  const rows = await client.unsafe(
    "select public.get_erp_sync_scope_status(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::integer) as result",
    [
      scope.organizationId, scopeKeyOverride, scope.provider, scope.companyExternalId,
      scope.branchExternalId, scope.warehouseExternalId, scope.currencyCode,
      scope.objectType, limit, offset,
    ],
  );
  assert.equal(rows.length, 1);
  return asJson(rows[0].result);
}

async function recordSyncFailure(scope, errorCode, httpStatus, retryable, client = db, scopeKeyOverride = scopeKey(scope)) {
  const rows = await client.unsafe(
    "select public.record_erp_sync_failure(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::text,$10::integer,$11::boolean) as result",
    [
      scope.organizationId, scopeKeyOverride, scope.provider, scope.companyExternalId,
      scope.branchExternalId, scope.warehouseExternalId, scope.currencyCode,
      scope.objectType, errorCode, httpStatus, retryable,
    ],
  );
  assert.equal(rows.length, 1);
  return rows[0].result;
}

async function persistPage(input, client = db) {
  const nextCursor = input.nextCursor ?? null;
  const diagnosticLabel = input.testLabel ?? input.externalRequestId ?? input.pageFingerprint;
  const scope = input.scope ?? {};
  const isBoundedText = (value, min, max) =>
    typeof value === "string" && value.trim() === value && value.length >= min && value.length <= max;
  const isOptionalBoundedText = (value, min, max) =>
    value == null || isBoundedText(value, min, max);
  const scopeKeyValue = (() => {
    try { return scopeKey(scope); } catch { return null; }
  })();
  const validation = {
    organization_uuid: typeof scope.organizationId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(scope.organizationId),
    scope_key_sha256: typeof scopeKeyValue === "string" && /^[0-9a-f]{64}$/.test(scopeKeyValue),
    provider: scope.provider === "onyx_pro" || scope.provider === "al_mutakamel",
    company_id: isBoundedText(scope.companyExternalId, 1, 256),
    branch_id: isBoundedText(scope.branchExternalId, 1, 256),
    warehouse_id: isOptionalBoundedText(scope.warehouseExternalId, 1, 256),
    currency_code: isOptionalBoundedText(scope.currencyCode, 3, 3) &&
      (scope.currencyCode == null || /^[A-Z]{3}$/.test(scope.currencyCode)),
    object_type: ["products","customers","warehouses","stock_balances","product_units","product_prices",
      "customer_financial_documents","customer_payment_receipts","customer_statement_entries"].includes(scope.objectType),
    financial_currency_required: !["customer_financial_documents","customer_payment_receipts","customer_statement_entries"]
      .includes(scope.objectType) || Boolean(scope.currencyCode),
    expected_version: Number.isSafeInteger(input.expectedVersion) && input.expectedVersion >= 0,
    http_status: 200 >= 200 && 200 <= 299,
    page_fingerprint: typeof input.pageFingerprint === "string" && /^[0-9a-f]{64}$/.test(input.pageFingerprint),
    external_request_id: isOptionalBoundedText(input.externalRequestId, 1, 128) &&
      (input.externalRequestId == null || !/[\x00-\x1f\x7f]/.test(input.externalRequestId)),
    response_sha256: typeof input.responseSha256 === "string" && /^[0-9a-f]{64}$/.test(input.responseSha256),
    records_array: Array.isArray(input.records),
    next_cursor: nextCursor == null ||
      (typeof nextCursor === "string" && nextCursor.length >= 20 && nextCursor.length <= 8192 && nextCursor.startsWith("v1:")),
    completed_boolean: typeof input.completed === "boolean",
    completed_has_no_cursor_or_pending: input.completed !== true ||
      (nextCursor == null && (input.pendingWatermark ?? null) == null),
    incomplete_has_cursor: input.completed !== false || nextCursor != null,
  };
  try {
    const rows = await client.unsafe(
    "select public.persist_erp_sync_page_atomically(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text," +
      "$9::bigint,$10::text,$11::integer,$12::text,$13::text,$14::jsonb,$15::text," +
      "$16::timestamptz,$17::timestamptz,$18::boolean) as result",
    [
      input.scope.organizationId,
      scopeKey(input.scope),
      input.scope.provider,
      input.scope.companyExternalId,
      input.scope.branchExternalId,
      input.scope.warehouseExternalId,
      input.scope.currencyCode,
      input.scope.objectType,
      input.expectedVersion,
      input.pageFingerprint,
      200,
      input.externalRequestId ?? null,
      input.responseSha256,
      client.json(input.records),
      nextCursor,
      input.pendingWatermark ?? null,
      input.completedWatermark ?? null,
      input.completed,
    ],
  );
    assert.equal(rows.length, 1);
    return asJson(rows[0].result);
  } catch (error) {
    const detail = error && typeof error === "object" && "message" in error
      ? String(error.message)
      : String(error);
    const wrapped = new Error(
      `ERP checkpoint acceptance page "${String(diagnosticLabel)}" failed: ${detail}; envelope=${JSON.stringify(validation)}`,
      { cause: error },
    );
    if (error && typeof error === "object" && "code" in error) {
      wrapped.code = error.code;
    }
    throw wrapped;
  }
}

function stagedRecord(name, sourceUpdatedAt, overrides = {}, externalId = "ONYX-ITEM-000001") {
  const fields = { item_code: "000001", name, is_active: true, ...overrides };
  return {
    external_id: externalId,
    source_updated_at: sourceUpdatedAt,
    idempotency_key: sha256(stableJson({ externalId, fields, sourceUpdatedAt })),
    fields,
  };
}

function page(input) {
  return {
    testLabel: input.label,
    scope: baseScope,
    expectedVersion: input.expectedVersion,
    pageFingerprint: sha256("page:" + input.label),
    responseSha256: sha256("response:" + input.label),
    records: input.records ?? [],
    nextCursor: input.nextCursor === undefined ? cursorCiphertext(input.label) : input.nextCursor,
    pendingWatermark: input.pendingWatermark ?? null,
    completedWatermark: input.completedWatermark ?? null,
    completed: input.completed ?? false,
    externalRequestId: "local-erp-" + input.label,
  };
}
function financialRecord(externalId, sourceUpdatedAt, fields) {
  return {
    external_id: externalId,
    source_updated_at: sourceUpdatedAt,
    idempotency_key: sha256(stableJson({ externalId, sourceUpdatedAt, fields })),
    fields,
  };
}

async function main() {
  const organizations = await db.unsafe(
    "select id::text as id from public.organizations where is_active=true order by id limit 2",
  );
  assert.equal(organizations.length, 2, "ERP PostgreSQL 17 acceptance requires two real active tenant organizations");
  organizationA = organizations[0].id;
  organizationB = organizations[1].id;
  assert.notEqual(organizationA, organizationB,
    "ERP acceptance requires two distinct active tenant organizations");
  const statementScopeTrigger = await db.unsafe(
    "select " +
      "(pg_catalog.to_regprocedure('public.capture_customer_financial_source_statement_scope_from_checkpoint()') is not null) as resolver_exists," +
      "exists (select 1 from pg_catalog.pg_trigger where tgname='customer_financial_source_statement_scope_from_checkpoint' " +
      "and tgrelid='public.erp_sync_checkpoints'::regclass and not tgisinternal) as trigger_attached",
  );
  assert.equal(statementScopeTrigger[0].trigger_attached, statementScopeTrigger[0].resolver_exists,
    "P4 migration attaches the P2 currency-scope trigger only when P2 has been installed first");
  baseScope = {
    organizationId: organizationA,
    provider,
    companyExternalId: "acceptance-company",
    branchExternalId: "branch-main",
    warehouseExternalId: "warehouse-1",
    currencyCode: "YER",
    objectType,
  };
  assert.equal(baseScope.organizationId, organizationA,
    "base scope must use the resolved tenant before any scope fingerprint is generated");
  await setRole("authenticated");
  await expectSql(
    "authenticated user cannot initialize ERP checkpoint",
    () => loadCheckpoint(baseScope),
    "42501",
  );
  await expectSql(
    "authenticated user cannot read ERP checkpoint tables directly",
    () => db.unsafe("select count(*) from public.erp_sync_checkpoints"),
    "42501",
  );

  await setRole("service_role");
  await expectSql(
    "service_role cannot read ERP checkpoint tables directly",
    () => db.unsafe("select count(*) from public.erp_sync_checkpoints"),
    "42501",
  );
  // SQL EXECUTE ACL is necessary but not sufficient for this SECURITY DEFINER RPC:
  // a service-role database session with a downgraded JWT role must still fail closed.
  await db.unsafe(
    "select set_config('request.jwt.claim.role','authenticated',false), " +
      "set_config('request.jwt.claims',$1,false)",
    [JSON.stringify({ role: "authenticated", sub: randomUUID() })],
  );
  await expectSql(
    "service-role SQL session with authenticated JWT cannot invoke ERP persistence",
    () => persistPage(page({ label: "service-role-jwt-guard-denial", expectedVersion: 0 })),
    "42501",
  );
  await setRole("service_role");
  const receiptHistoryIndex = await db.unsafe(
    "select indexdef from pg_catalog.pg_indexes " +
      "where schemaname='public' and indexname='erp_sync_page_receipts_recent_idx'",
  );
  assert.equal(receiptHistoryIndex.length, 1, "ERP receipt history must have a dedicated scope index");
  assert.match(
    receiptHistoryIndex[0].indexdef,
    /organization_id,\s*scope_key,\s*recorded_at DESC,\s*committed_version DESC/i,
    "ERP receipt history index must match its stable newest-first pagination order",
  );

  const rpcPrivileges = await db.unsafe(
    "select " +
      "has_function_privilege('anon','public.load_erp_sync_checkpoint(uuid,text,text,text,text,text,text,text)','EXECUTE') as anon_load," +
      "has_function_privilege('authenticated','public.load_erp_sync_checkpoint(uuid,text,text,text,text,text,text,text)','EXECUTE') as auth_load," +
      "has_function_privilege('service_role','public.load_erp_sync_checkpoint(uuid,text,text,text,text,text,text,text)','EXECUTE') as service_load," +
      "has_function_privilege('anon','public.persist_erp_sync_page_atomically(uuid,text,text,text,text,text,text,text,bigint,text,integer,text,text,jsonb,text,timestamptz,timestamptz,boolean)','EXECUTE') as anon_persist," +
      "has_function_privilege('authenticated','public.persist_erp_sync_page_atomically(uuid,text,text,text,text,text,text,text,bigint,text,integer,text,text,jsonb,text,timestamptz,timestamptz,boolean)','EXECUTE') as auth_persist," +
      "has_function_privilege('service_role','public.persist_erp_sync_page_atomically(uuid,text,text,text,text,text,text,text,bigint,text,integer,text,text,jsonb,text,timestamptz,timestamptz,boolean)','EXECUTE') as service_persist," +
      "has_function_privilege('anon','public.reset_erp_sync_expired_cursor(uuid,text,bigint)','EXECUTE') as anon_reset," +
      "has_function_privilege('authenticated','public.reset_erp_sync_expired_cursor(uuid,text,bigint)','EXECUTE') as auth_reset," +
      "has_function_privilege('service_role','public.reset_erp_sync_expired_cursor(uuid,text,bigint)','EXECUTE') as service_reset," +
      "has_function_privilege('anon','public.list_erp_sync_staged_records(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as anon_preview," +
      "has_function_privilege('authenticated','public.list_erp_sync_staged_records(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as auth_preview," +
      "has_function_privilege('service_role','public.list_erp_sync_staged_records(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as service_preview," +
      "has_function_privilege('anon','public.list_erp_sync_page_receipts(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as anon_receipts," +
      "has_function_privilege('authenticated','public.list_erp_sync_page_receipts(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as auth_receipts," +
      "has_function_privilege('service_role','public.list_erp_sync_page_receipts(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as service_receipts," +
      "has_table_privilege('anon','public.erp_sync_page_record_outcomes','SELECT') as anon_outcomes_read," +
      "has_table_privilege('authenticated','public.erp_sync_page_record_outcomes','SELECT') as auth_outcomes_read," +
      "has_table_privilege('service_role','public.erp_sync_page_record_outcomes','SELECT') as service_outcomes_read",
  );
  assert.deepEqual(
    Object.values(rpcPrivileges[0]),
    [false,false,true,false,false,true,false,false,true,false,false,true,false,false,true,false,false,false],
    "ERP checkpoint RPC ACLs must grant EXECUTE only to service_role",
  );
  const statusAuditPrivileges = await db.unsafe(
    "select " +
      "has_function_privilege('anon','public.record_erp_sync_failure(uuid,text,text,text,text,text,text,text,text,integer,boolean)','EXECUTE') as anon_record_failure," +
      "has_function_privilege('authenticated','public.record_erp_sync_failure(uuid,text,text,text,text,text,text,text,text,integer,boolean)','EXECUTE') as auth_record_failure," +
      "has_function_privilege('service_role','public.record_erp_sync_failure(uuid,text,text,text,text,text,text,text,text,integer,boolean)','EXECUTE') as service_record_failure," +
      "has_function_privilege('anon','public.get_erp_sync_scope_status(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as anon_read_status," +
      "has_function_privilege('authenticated','public.get_erp_sync_scope_status(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as auth_read_status," +
      "has_function_privilege('service_role','public.get_erp_sync_scope_status(uuid,text,text,text,text,text,text,text,integer,integer)','EXECUTE') as service_read_status," +
      "has_table_privilege('anon','public.erp_sync_failures','SELECT') as anon_failure_read," +
      "has_table_privilege('authenticated','public.erp_sync_failures','SELECT') as auth_failure_read," +
      "has_table_privilege('service_role','public.erp_sync_failures','SELECT') as service_failure_read," +
      "has_table_privilege('service_role','public.erp_sync_failures','UPDATE') as service_failure_update," +
      "has_table_privilege('service_role','public.erp_sync_failures','DELETE') as service_failure_delete",
  );
  assert.deepEqual(
    Object.values(statusAuditPrivileges[0]),
    [false,false,true,false,false,true,false,false,false,false,false],
    "ERP failure audit and status RPCs must be service-role-only and the failure ledger must have no direct service-role table access",
  );
  const failureTableSecurity = await db.unsafe(
    "select relrowsecurity,relforcerowsecurity from pg_catalog.pg_class where oid='public.erp_sync_failures'::regclass",
  );
  assert.deepEqual(Object.values(failureTableSecurity[0]), [true,true]);
  const statusAuditDefinitions = await db.unsafe(
    "select " +
      "pg_catalog.pg_get_functiondef('public.get_erp_sync_scope_status(uuid,text,text,text,text,text,text,text,integer,integer)'::regprocedure) as status_definition," +
      "pg_catalog.pg_get_functiondef('public.record_erp_sync_failure(uuid,text,text,text,text,text,text,text,text,integer,boolean)'::regprocedure) as failure_definition",
  );
  assert.ok(statusAuditDefinitions[0].status_definition.includes("coalesce(auth.role(),'')<>'service_role'"));
  assert.ok(statusAuditDefinitions[0].failure_definition.includes("coalesce(auth.role(),'')<>'service_role'"));
  assert.doesNotMatch(statusAuditDefinitions[0].failure_definition, /p_payload|p_message|p_cursor/i,
    "failure audit RPC must not accept raw payloads, messages or cursors");

  const stagedPreviewDefinition = await db.unsafe(
    "select pg_catalog.pg_get_functiondef(" +
      "'public.list_erp_sync_staged_records(uuid,text,text,text,text,text,text,text,integer,integer)'::regprocedure) as definition",
  );
  assert.equal(stagedPreviewDefinition.length, 1);
  const committedVersionOrderMatches = stagedPreviewDefinition[0].definition.match(/receipt\.committed_version\s+DESC/gi) ?? [];
  assert.equal(committedVersionOrderMatches.length, 2,
    "both ERP preview count and page selectors order latest dispositions by committed page receipt version");
  assert.equal((stagedPreviewDefinition[0].definition.match(/JOIN public\.erp_sync_page_receipts receipt/gi) ?? []).length, 2,
    "both ERP preview selectors join the exact page receipt for committed-version ordering");
  const initialized = await loadCheckpoint(baseScope);
  assert.equal(initialized.version, 0);
  assert.equal(initialized.cursor_ciphertext, null);
  assert.equal(initialized.completed_watermark, null);

  const futureTimeRows = await db.unsafe(
    "select statement_timestamp()+interval '1 hour' as future_value," +
      "statement_timestamp()-interval '1 second' as current_value",
  );
  const futureSourceTime = new Date(futureTimeRows[0].future_value).toISOString();
  const currentWatermark = new Date(futureTimeRows[0].current_value).toISOString();
  await expectSql(
    "future-dated ERP source records are rejected before checkpoint or staging mutation",
    () => persistPage(page({
      expectedVersion: 0,
      label: "future-source-record-rejected",
      records: [stagedRecord("Future source record", futureSourceTime, {}, "ONYX-FUTURE-SOURCE-0001")],
      pendingWatermark: currentWatermark,
    })),
    "22023",
  );
  const afterFutureRecord = await loadCheckpoint(baseScope);
  const futureRecordPreview = await previewStagedRecords(baseScope);
  const futureRecordReceipts = await previewPageReceipts(baseScope);
  assert.equal(afterFutureRecord.version, 0,
    "future-dated record must not advance the checkpoint");
  assert.equal(futureRecordPreview.total, 0,
    "future-dated record must not be staged");
  assert.equal(futureRecordReceipts.total, 0,
    "future-dated record must not create a page receipt");

  await expectSql(
    "future ERP pending watermarks are rejected before cursor or checkpoint mutation",
    () => persistPage(page({
      expectedVersion: 0,
      label: "future-pending-watermark-rejected",
      records: [],
      nextCursor: cursorCiphertext("future-pending-must-not-advance"),
      pendingWatermark: futureSourceTime,
      completedWatermark: null,
      completed: false,
    })),
    "22023",
  );
  const afterFuturePending = await loadCheckpoint(baseScope);
  const futurePendingReceipts = await previewPageReceipts(baseScope);
  assert.equal(afterFuturePending.version, 0,
    "future pending watermark must not advance the checkpoint");
  assert.equal(afterFuturePending.pending_watermark, null,
    "future pending watermark must not be stored");
  assert.equal(afterFuturePending.cursor_ciphertext, null,
    "future pending watermark must not persist its continuation cursor");
  assert.equal(futurePendingReceipts.total, 0,
    "future pending watermark must not create a page receipt");

  await expectSql(
    "future ERP completed watermarks are rejected before checkpoint mutation",
    () => persistPage(page({
      expectedVersion: 0,
      label: "future-completed-watermark-rejected",
      records: [],
      nextCursor: null,
      pendingWatermark: null,
      completedWatermark: futureSourceTime,
      completed: true,
    })),
    "22023",
  );
  const afterFutureWatermark = await loadCheckpoint(baseScope);
  const futureWatermarkReceipts = await previewPageReceipts(baseScope);
  assert.equal(afterFutureWatermark.version, 0,
    "future completed watermark must not advance the checkpoint");
  assert.equal(afterFutureWatermark.completed_watermark, null,
    "future completed watermark must not be stored");
  assert.equal(futureWatermarkReceipts.total, 0,
    "future completed watermark must not create a page receipt");

  const missingStatementCurrencyScope = {
    ...baseScope,
    warehouseExternalId: null,
    currencyCode: null,
    objectType: "customer_statement_entries",
    branchExternalId: "branch-statement-currency-required",
  };
  await expectSql(
    "ERP financial statement checkpoints require an explicit currency scope",
    () => loadCheckpoint(missingStatementCurrencyScope),
    "22023",
  );
  // Direct table inspection is administrative-only. service_role deliberately has
  // RPC EXECUTE but no table SELECT grant, so reset to the database owner only for
  // this test-fixture assertion, then restore the service-role session before RPC use.
  await db.unsafe("reset role");
  const missingCurrencyCheckpoint = await db.unsafe(
    "select count(*)::integer as count from public.erp_sync_checkpoints where organization_id=$1::uuid and scope_key=$2::text",
    [missingStatementCurrencyScope.organizationId, scopeKey(missingStatementCurrencyScope)],
  );
  assert.equal(missingCurrencyCheckpoint[0].count, 0,
    "a financial checkpoint with no currency scope must not be initialized");
  await setRole("service_role");

  const statementScope = {
    ...baseScope,
    warehouseExternalId: null,
    currencyCode: "YER",
    objectType: "customer_statement_entries",
    branchExternalId: "branch-statement-currency-exact",
  };
  const statementCheckpoint = await loadCheckpoint(statementScope);
  assert.equal(statementCheckpoint.version, 0);
  const currencyMismatchPage = {
    ...page({
      expectedVersion: 0,
      label: "statement-currency-mismatch",
      records: [financialRecord(
        "ONYX-STATEMENT-CURRENCY-0001",
        timestamp1,
        {
          external_customer_id: "ONYX-CUSTOMER-0001",
          entry_reference: "JV-CURRENCY-0001",
          entry_date: "2026-11-27",
          currency_code: "USD",
          entry_type: "invoice",
          debit_amount: "10.00",
          credit_amount: "0",
        },
      )],
      nextCursor: cursorCiphertext("currency-mismatch-must-not-advance"),
      pendingWatermark: timestamp1,
    }),
    scope: statementScope,
  };
  await expectSql(
    "ERP statement staging rejects a record whose currency differs from its exact checkpoint scope",
    () => persistPage(currencyMismatchPage),
    "22023",
  );
  const afterCurrencyMismatch = await loadCheckpoint(statementScope);
  const currencyMismatchRows = await previewStagedRecords(statementScope);
  const currencyMismatchReceipts = await previewPageReceipts(statementScope);
  assert.equal(afterCurrencyMismatch.version, 0,
    "currency mismatch must not advance the financial checkpoint");
  assert.equal(afterCurrencyMismatch.cursor_ciphertext, null,
    "currency mismatch must not persist a continuation cursor");
  assert.equal(currencyMismatchRows.total, 0,
    "currency mismatch must not stage an external financial row");
  assert.equal(currencyMismatchReceipts.total, 0,
    "currency mismatch must not create a page receipt");

  const invalidSensitivePage = page({
    expectedVersion: 0,
    label: "sensitive-field-rejected",
    records: [stagedRecord("Should not be stored", timestamp1, { supplier_cost: 900, gross_margin: 100 })],
    nextCursor: cursorCiphertext("must-not-advance"),
    pendingWatermark: timestamp1,
  });
  await expectSql(
    "ERP projection rejects supplier cost and gross margin before commit",
    () => persistPage(invalidSensitivePage),
    "22023",
  );
  const afterRejected = await loadCheckpoint(baseScope);
  assert.equal(afterRejected.version, 0, "rejected projection must not advance its checkpoint");

  const first = page({
    expectedVersion: 0,
    label: "initial-page",
    records: [stagedRecord("Product version one", timestamp1)],
    pendingWatermark: timestamp1,
  });
  const committed1 = await persistPage(first);
  assert.equal(committed1.checkpoint.version, 1);
  assert.equal(committed1.counts.created, 1);
  assert.equal(committed1.duplicate_page, false);
  const createdPreview = await previewStagedRecords(baseScope);
  assert.equal(createdPreview.records[0].last_disposition, "created");
  assert.ok(committed1.checkpoint.cursor_ciphertext.includes("initial-page"));
  assert.ok(!committed1.checkpoint.cursor_ciphertext.includes("private-provider-cursor"));

  const replay = await persistPage({
    ...first,
    externalRequestId: "local-erp-retry-with-new-request-id",
    nextCursor: cursorCiphertext("initial-page-reencrypted-with-fresh-aes-gcm-iv"),
  });
  assert.equal(replay.duplicate_page, true, "the same page must replay despite fresh randomized cursor ciphertext");
  assert.equal(replay.checkpoint.version, 1);
  assert.deepEqual(replay.counts, { created: 0, updated: 0, unchanged: 0, rejected: 0, conflicted: 0 });

  await expectSql(
    "reusing a page fingerprint with changed pending watermark is rejected",
    () => persistPage({ ...first, pendingWatermark: timestamp2 }),
    "23505",
  );

  await expectSql(
    "reusing a page fingerprint with changed response evidence is rejected",
    () => persistPage({ ...first, responseSha256: sha256("tampered-response") }),
    "23505",
  );
  const stillAtOne = await loadCheckpoint(baseScope);
  assert.equal(stillAtOne.version, 1);

  await expectSql(
    "a new page cannot commit from a stale checkpoint version",
    () => persistPage(page({
      expectedVersion: 0,
      label: "stale-writer",
      records: [],
      pendingWatermark: timestamp1,
    })),
    "40001",
  );

  // Two independent database sessions race the exact same page after the first
  // caller may have committed while its acknowledgement was lost.
  const concurrentScope = { ...baseScope, branchExternalId: "branch-same-page-concurrency" };
  assert.equal((await loadCheckpoint(concurrentScope)).version, 0);
  await setRoleOn(concurrentDb, "service_role");
  const concurrentPage = {
    ...page({
      expectedVersion: 0,
      label: "same-page-concurrent-replay",
      records: [stagedRecord("Concurrent replay product", timestamp1, {}, "ONYX-CONCURRENT-REPLAY")],
      pendingWatermark: timestamp1,
    }),
    scope: concurrentScope,
  };
  const samePageRace = await Promise.all([
    persistPage(concurrentPage, db),
    persistPage(concurrentPage, concurrentDb),
  ]);
  assert.deepEqual(
    samePageRace.map(result => result.duplicate_page).sort(),
    [false,true],
    "concurrent duplicate page requests must commit once and replay once",
  );
  assert.ok(samePageRace.every(result => result.checkpoint.version === 1));

  // Two different pages cannot both win the same expectedVersion. The loser
  // receives 40001 and its staged record/receipt/checkpoint write is rolled back.
  const versionRaceScope = { ...baseScope, branchExternalId: "branch-version-cas-race" };
  assert.equal((await loadCheckpoint(versionRaceScope)).version, 0);
  const racePageA = {
    ...page({
      expectedVersion: 0,
      label: "version-race-a",
      records: [stagedRecord("Version race A", timestamp1, {}, "ONYX-RACE-A")],
      pendingWatermark: timestamp1,
    }),
    scope: versionRaceScope,
  };
  const racePageB = {
    ...page({
      expectedVersion: 0,
      label: "version-race-b",
      records: [stagedRecord("Version race B", timestamp1, {}, "ONYX-RACE-B")],
      pendingWatermark: timestamp1,
    }),
    scope: versionRaceScope,
  };
  const versionRace = await Promise.allSettled([
    persistPage(racePageA, db),
    persistPage(racePageB, concurrentDb),
  ]);
  assert.equal(versionRace.filter(result => result.status === "fulfilled").length, 1);
  const versionRaceFailure = versionRace.find(result => result.status === "rejected");
  assert.ok(versionRaceFailure && versionRaceFailure.status === "rejected");
  assert.equal(String(versionRaceFailure.reason?.code), "40001",
    "only one different page may advance a checkpoint version");

  // A forced receipt-ledger failure occurs after staging and checkpoint UPDATE
  // inside the RPC. The statement must roll back all of those earlier writes.
  const rollbackScope = { ...baseScope, branchExternalId: "branch-atomic-receipt-rollback" };
  assert.equal((await loadCheckpoint(rollbackScope)).version, 0);
  const rollbackFingerprint = sha256("erp-checkpoint-force-receipt-failure");
  await db.unsafe("reset role");
  await db.unsafe("drop trigger if exists erp_sync_test_fail_receipt_insert on public.erp_sync_page_receipts");
  await db.unsafe("drop function if exists public.erp_sync_test_fail_receipt_insert()");
  await db.unsafe(
    "create function public.erp_sync_test_fail_receipt_insert() returns trigger " +
    "language plpgsql as $test$ begin " +
    "if new.page_fingerprint = '" + rollbackFingerprint + "' then " +
    "raise exception using errcode='P0001', message='test-only forced receipt failure'; " +
    "end if; return new; end; $test$",
  );
  await db.unsafe(
    "create trigger erp_sync_test_fail_receipt_insert before insert on public.erp_sync_page_receipts " +
    "for each row execute function public.erp_sync_test_fail_receipt_insert()",
  );
  await setRole("service_role");
  try {
    await expectSql(
      "receipt insert failure rolls back staging rows and checkpoint advancement",
      () => persistPage({
        ...page({
          expectedVersion: 0,
          label: "forced-atomic-rollback",
          records: [stagedRecord("Must not survive rollback", timestamp1, {}, "ONYX-ROLLBACK-ITEM")],
          pendingWatermark: timestamp1,
        }),
        scope: rollbackScope,
        pageFingerprint: rollbackFingerprint,
      }),
      "P0001",
    );
    const afterForcedRollback = await loadCheckpoint(rollbackScope);
    assert.equal(afterForcedRollback.version, 0);
    await db.unsafe("reset role");
    const [rollbackRows, rollbackReceipts] = await Promise.all([
      db.unsafe(
        "select count(*)::integer as count from public.erp_sync_staged_records where organization_id=$1::uuid and scope_key=$2",
        [organizationA, scopeKey(rollbackScope)],
      ),
      db.unsafe(
        "select count(*)::integer as count from public.erp_sync_page_receipts where organization_id=$1::uuid and scope_key=$2",
        [organizationA, scopeKey(rollbackScope)],
      ),
    ]);
    assert.equal(rollbackRows[0].count, 0, "no partial staging rows survive a receipt write failure");
    assert.equal(rollbackReceipts[0].count, 0, "no source receipt survives a failed page transaction");
  } finally {
    await db.unsafe("reset role").catch(() => {});
    await db.unsafe("drop trigger if exists erp_sync_test_fail_receipt_insert on public.erp_sync_page_receipts").catch(() => {});
    await db.unsafe("drop function if exists public.erp_sync_test_fail_receipt_insert()").catch(() => {});
    await setRole("service_role");
  }


  const update = page({
    expectedVersion: 1,
    label: "newer-source-version",
    records: [stagedRecord("Product version two", timestamp2)],
    pendingWatermark: timestamp2,
  });
  const committed2 = await persistPage(update);
  assert.equal(committed2.checkpoint.version, 2);
  assert.equal(committed2.counts.updated, 1);
  const updatedPreview = await previewStagedRecords(baseScope);
  assert.equal(updatedPreview.records[0].last_disposition, "updated");

  const staleRecord = page({
    expectedVersion: 2,
    label: "stale-source-row",
    records: [stagedRecord("Older source projection", timestamp1)],
    pendingWatermark: timestamp2,
  });
  const committed3 = await persistPage(staleRecord);
  assert.equal(committed3.checkpoint.version, 3);
  assert.equal(committed3.counts.rejected, 1);
  const rejectedPreview = await previewStagedRecords(baseScope);
  assert.equal(rejectedPreview.records[0].last_disposition, "rejected");
  assert.equal(rejectedPreview.records[0].last_disposition_reason, "source_timestamp_older");
  assert.equal(rejectedPreview.records[0].fields.name, "Older source projection",
    "preview must show the exact rejected source projection rather than the older accepted snapshot");

  const sameTimeConflict = page({
    expectedVersion: 3,
    label: "same-time-source-conflict",
    records: [stagedRecord("Conflicting same-time projection", timestamp2)],
    pendingWatermark: timestamp2,
  });
  const committed4 = await persistPage(sameTimeConflict);
  assert.equal(committed4.checkpoint.version, 4);
  assert.equal(committed4.counts.conflicted, 1);
  const conflictedPreview = await previewStagedRecords(baseScope);
  assert.equal(conflictedPreview.records[0].last_disposition, "conflicted");
  assert.equal(conflictedPreview.records[0].last_disposition_reason, "same_timestamp_payload_mismatch");
  assert.equal(conflictedPreview.records[0].fields.name, "Conflicting same-time projection");

  const completed = page({
    expectedVersion: 4,
    label: "complete-source-snapshot",
    records: [],
    nextCursor: null,
    pendingWatermark: null,
    completedWatermark: timestamp2,
    completed: true,
  });
  const committed5 = await persistPage(completed);
  assert.equal(committed5.checkpoint.version, 5);
  assert.equal(committed5.checkpoint.cursor_ciphertext, null);
  assert.equal(Date.parse(committed5.checkpoint.completed_watermark), Date.parse(timestamp2));

  const delta = page({
    expectedVersion: 5,
    label: "new-delta-window",
    records: [],
    pendingWatermark: timestamp3,
    completedWatermark: timestamp2,
    completed: false,
  });
  const committed6 = await persistPage(delta);
  assert.equal(committed6.checkpoint.version, 6);
  assert.ok(committed6.checkpoint.cursor_ciphertext);
  assert.equal(Date.parse(committed6.checkpoint.completed_watermark), Date.parse(timestamp2));

  const resetRows = await db.unsafe(
    "select public.reset_erp_sync_expired_cursor($1::uuid,$2::text,$3::bigint) as result",
    [organizationA, scopeKey(baseScope), 6],
  );
  const reset = asJson(resetRows[0].result);
  assert.equal(reset.version, 7);
  assert.equal(reset.cursor_ciphertext, null);
  assert.equal(reset.pending_watermark, null);
  assert.equal(Date.parse(reset.completed_watermark), Date.parse(timestamp2), "cursor reset must preserve the last completed watermark");

  const tenantScope = { ...baseScope, organizationId: organizationB };
  const tenantInit = await loadCheckpoint(tenantScope);
  assert.equal(tenantInit.version, 0, "a different tenant must have an independent checkpoint");
  const tenantWrite = await persistPage({
    scope: tenantScope,
    expectedVersion: 0,
    pageFingerprint: sha256("tenant-b-page"),
    responseSha256: sha256("tenant-b-response"),
    records: [stagedRecord("Organization B product", timestamp2)],
    nextCursor: null,
    pendingWatermark: null,
    completedWatermark: timestamp2,
    completed: true,
  });
  assert.equal(tenantWrite.counts.created, 1);
  assert.equal(tenantWrite.checkpoint.version, 1);

  // The same organization may have independent company, branch, warehouse,
  // currency and object scopes. A repeated ERP external ID in a second warehouse
  // must never overwrite the first warehouse's staged projection.
  const isolatedScopes = [
    { ...baseScope, companyExternalId: "acceptance-company-two" },
    { ...baseScope, branchExternalId: "branch-secondary" },
    { ...baseScope, warehouseExternalId: "warehouse-2" },
    { ...baseScope, currencyCode: "USD" },
  ];
  const isolatedResults = [];
  for (let index = 0; index < isolatedScopes.length; index += 1) {
    const isolatedScope = isolatedScopes[index];
    const empty = await loadCheckpoint(isolatedScope);
    assert.equal(empty.version, 0, "different scope dimensions must start with independent checkpoints");
    const saved = await persistPage({
      ...page({
        expectedVersion: 0,
        label: "isolated-scope-" + index,
        records: [stagedRecord("Isolated projection " + index, timestamp1, {}, "ONYX-ITEM-000001")],
        pendingWatermark: timestamp1,
      }),
      scope: isolatedScope,
    });
    assert.equal(saved.counts.created, 1);
    assert.equal(saved.checkpoint.version, 1);
    isolatedResults.push({ scope: isolatedScope, scope_key: scopeKey(isolatedScope) });
  }
  assert.equal(new Set(isolatedResults.map(item => item.scope_key)).size, isolatedScopes.length,
    "company, branch, warehouse and currency each contribute to the canonical scope key");

  // Empty pages are still durable source receipts and must retain the full scope identity.
  const emptyPageScopeA = { ...baseScope, warehouseExternalId: "warehouse-empty-a", currencyCode: "USD" };
  const emptyPageScopeB = { ...baseScope, warehouseExternalId: "warehouse-empty-b", currencyCode: "YER" };
  const sharedEmptyPageFingerprint = sha256("same-empty-page-fingerprint-across-scopes");
  const sharedEmptyPageResponse = sha256("same-empty-page-response-across-scopes");
  assert.notEqual(scopeKey(emptyPageScopeA), scopeKey(emptyPageScopeB));
  assert.equal((await loadCheckpoint(emptyPageScopeA)).version, 0);
  assert.equal((await loadCheckpoint(emptyPageScopeB)).version, 0);
  const emptyPageEnvelope = {
    expectedVersion: 0,
    pageFingerprint: sharedEmptyPageFingerprint,
    responseSha256: sharedEmptyPageResponse,
    records: [],
    nextCursor: null,
    pendingWatermark: null,
    completedWatermark: timestamp3,
    completed: true,
    externalRequestId: "local-erp-empty-page",
  };
  const emptyPageCommitA = await persistPage({ ...emptyPageEnvelope, scope: emptyPageScopeA });
  const emptyPageCommitB = await persistPage({ ...emptyPageEnvelope, scope: emptyPageScopeB });
  assert.equal(emptyPageCommitA.duplicate_page, false);
  assert.equal(emptyPageCommitB.duplicate_page, false,
    "same empty page fingerprint is not a replay across warehouse/currency scopes");
  assert.equal(emptyPageCommitA.checkpoint.version, 1);
  assert.equal(emptyPageCommitB.checkpoint.version, 1);
  assert.deepEqual(emptyPageCommitA.counts, { created: 0, updated: 0, unchanged: 0, rejected: 0, conflicted: 0 });
  assert.deepEqual(emptyPageCommitB.counts, { created: 0, updated: 0, unchanged: 0, rejected: 0, conflicted: 0 });
  const emptyPreviewA = await previewStagedRecords(emptyPageScopeA);
  const emptyPreviewB = await previewStagedRecords(emptyPageScopeB);
  assert.equal(emptyPreviewA.total, 0, "empty page must not synthesize staging rows");
  assert.equal(emptyPreviewB.total, 0, "second empty scope must not synthesize staging rows");
  const emptyReceiptsA = await previewPageReceipts(emptyPageScopeA);
  const emptyReceiptsB = await previewPageReceipts(emptyPageScopeB);
  assert.equal(emptyReceiptsA.total, 1);
  assert.equal(emptyReceiptsB.total, 1);
  assert.equal(emptyReceiptsA.records[0].records_received, 0);
  assert.equal(emptyReceiptsB.records[0].records_received, 0);
  assert.equal(emptyReceiptsA.records[0].completed, true);
  assert.equal(emptyReceiptsB.records[0].completed, true);

  const objectScope = { ...baseScope, objectType: "customers" };
  const objectCheckpoint = await loadCheckpoint(objectScope);
  assert.equal(objectCheckpoint.version, 0, "object type is an independent checkpoint dimension");
  const providerScope = { ...baseScope, provider: "al_mutakamel" };
  const providerCheckpoint = await loadCheckpoint(providerScope);
  assert.equal(providerCheckpoint.version, 0, "ERP provider is an independent checkpoint dimension");

  await db.unsafe("reset role");
  const [records, receipts, checkpoints] = await Promise.all([
    db.unsafe(
      "select organization_id::text,scope_key,external_id,fields from public.erp_sync_staged_records " +
      "where organization_id in ($1::uuid,$2::uuid) order by organization_id",
      [organizationA, organizationB],
    ),
    db.unsafe(
      "select organization_id::text,scope_key,count(*)::integer as pages from public.erp_sync_page_receipts " +
      "where organization_id in ($1::uuid,$2::uuid) group by organization_id,scope_key",
      [organizationA, organizationB],
    ),
    db.unsafe(
      "select organization_id::text,scope_key,version,cursor_ciphertext,completed_watermark from public.erp_sync_checkpoints " +
      "where organization_id in ($1::uuid,$2::uuid) order by organization_id,scope_key",
      [organizationA, organizationB],
    ),
  ]);
  const baseRecord = records.find(row => row.organization_id === organizationA &&
    row.scope_key === scopeKey(baseScope) && row.external_id === "ONYX-ITEM-000001");
  const tenantRecord = records.find(row => row.organization_id === organizationB &&
    row.scope_key === scopeKey(tenantScope));
  assert.ok(baseRecord, "the main scope contains its own accepted product projection");
  assert.ok(tenantRecord, "the second tenant contains a distinct projection");
  assert.equal(asJson(baseRecord.fields).name, "Product version two",
    "stale and same-time-conflicting projections must not overwrite the latest accepted record");
  assert.notEqual(baseRecord.organization_id, tenantRecord.organization_id);
  assert.equal(records.filter(row => row.organization_id === organizationA).length, 7,
    "one base record, one concurrent replay winner, one version-race winner and four isolated scope records stage exactly seven rows");

  const receiptFor = (scope) => receipts.find(row =>
    row.organization_id === scope.organizationId && row.scope_key === scopeKey(scope)
  )?.pages ?? 0;
  assert.equal(receiptFor(baseScope), 6,
    "replay, rejected input, stale writer and source conflicts must not create duplicate base receipts");
  assert.equal(receiptFor(concurrentScope), 1,
    "two concurrent identical page requests create one receipt");
  assert.equal(receiptFor(versionRaceScope), 1,
    "two different writers with the same expected version create one receipt");
  for (const isolated of isolatedScopes) {
    assert.equal(receiptFor(isolated), 1, "each ERP scope dimension persists its own receipt");
  }
  assert.equal(receiptFor(emptyPageScopeA), 1);
  assert.equal(receiptFor(emptyPageScopeB), 1);
  assert.equal(receiptFor(tenantScope), 1);

  const checkpointFor = (scope) => checkpoints.find(row =>
    row.organization_id === scope.organizationId && row.scope_key === scopeKey(scope)
  );
  assert.equal(Number(checkpointFor(baseScope)?.version), 7);
  assert.equal(new Date(checkpointFor(baseScope)?.completed_watermark).getTime(), new Date(timestamp2).getTime());
  assert.equal(checkpointFor(baseScope)?.cursor_ciphertext, null);
  assert.equal(Number(checkpointFor(concurrentScope)?.version), 1);
  assert.equal(Number(checkpointFor(versionRaceScope)?.version), 1);
  for (const isolated of isolatedScopes) {
    assert.equal(Number(checkpointFor(isolated)?.version), 1);
  }
  assert.equal(Number(checkpointFor(tenantScope)?.version), 1);
  assert.equal(Number(checkpointFor(objectScope)?.version), 0);
  assert.equal(Number(checkpointFor(providerScope)?.version), 0);

  await setRole("service_role");
  // Financial ERP projections are staged in their own object scopes. Amounts are
  // decimal strings, currencies stay attached to each row, and no app ledger is posted.
  const financeOrganization = organizationA;
  const invoiceScope = { ...baseScope, organizationId: financeOrganization, objectType: "customer_financial_documents" };
  assert.equal((await loadCheckpoint(invoiceScope)).version, 0);
  const invoice = financialRecord("ONYX-INVOICE-1001", timestamp3, {
    external_customer_id: "ONYX-CUSTOMER-001",
    document_number: "INV-1001",
    document_type: "invoice",
    document_status: "posted",
    issue_date: "2026-11-27",
    due_date: "2026-12-10",
    currency_code: "YER",
    total_amount: "1250.7500",
    paid_amount: "250.7500",
    outstanding_amount: "1000.0000",
  });
  const invoiceSaved = await persistPage({
    ...page({
      expectedVersion: 0,
      label: "finance-invoice-valid",
      records: [invoice],
      nextCursor: null,
      pendingWatermark: null,
      completedWatermark: timestamp3,
      completed: true,
    }),
    scope: invoiceScope,
  });
  assert.equal(invoiceSaved.counts.created, 1);
  assert.equal(invoiceSaved.checkpoint.version, 1);

  const badInvoice = financialRecord("ONYX-INVOICE-BAD-AMOUNT", timestamp3, {
    ...invoice.fields,
    document_number: "INV-BAD-AMOUNT",
    total_amount: 1250.75,
  });
  await expectSql(
    "financial invoice amount rejects JSON numbers and requires exact decimal strings",
    () => persistPage({
      ...page({
        expectedVersion: 1,
        label: "finance-invoice-invalid-number",
        records: [badInvoice],
        nextCursor: null,
        pendingWatermark: null,
        completedWatermark: timestamp3,
        completed: true,
      }),
      scope: invoiceScope,
    }),
    "22023",
  );
  await expectSql(
    "financial invoice rejects null document status",
    () => persistPage({
      ...page({
        expectedVersion: 1,
        label: "finance-invoice-null-status",
        records: [financialRecord("ONYX-INVOICE-NULL-STATUS", timestamp3, {
          ...invoice.fields,
          document_number: "INV-NULL-STATUS",
          document_status: null,
        })],
        nextCursor: null,
        pendingWatermark: null,
        completedWatermark: timestamp3,
        completed: true,
      }),
      scope: invoiceScope,
    }),
    "22023",
  );
  await expectSql(
    "financial invoice rejects impossible calendar dates",
    () => persistPage({
      ...page({
        expectedVersion: 1,
        label: "finance-invoice-invalid-date",
        records: [financialRecord("ONYX-INVOICE-INVALID-DATE", timestamp3, {
          ...invoice.fields,
          document_number: "INV-INVALID-DATE",
          issue_date: "2026-02-31",
        })],
        nextCursor: null,
        pendingWatermark: null,
        completedWatermark: timestamp3,
        completed: true,
      }),
      scope: invoiceScope,
    }),
    "22023",
  );
  assert.equal((await loadCheckpoint(invoiceScope)).version, 1,
    "invalid amount, status and date metadata must not advance the invoice checkpoint");

  const receiptScope = { ...baseScope, organizationId: financeOrganization, objectType: "customer_payment_receipts" };
  assert.equal((await loadCheckpoint(receiptScope)).version, 0,
    "payment receipts use an independent object-type checkpoint");
  const receipt = financialRecord("ONYX-RECEIPT-1001", timestamp3, {
    external_customer_id: "ONYX-CUSTOMER-001",
    receipt_number: "RCPT-1001",
    receipt_date: "2026-11-28",
    currency_code: "YER",
    amount: "250.7500",
    payment_status: "confirmed",
    payment_method: "bank_transfer",
    applied_document_number: "INV-1001",
  });
  const receiptSaved = await persistPage({
    ...page({
      expectedVersion: 0,
      label: "finance-receipt-valid",
      records: [receipt],
      nextCursor: null,
      pendingWatermark: null,
      completedWatermark: timestamp3,
      completed: true,
    }),
    scope: receiptScope,
  });
  assert.equal(receiptSaved.counts.created, 1);
  assert.equal(receiptSaved.checkpoint.version, 1,
    "the first accepted receipt page advances its own checkpoint from version zero");

  const financeStatementScope = { ...baseScope, organizationId: financeOrganization, objectType: "customer_statement_entries" };
  assert.equal((await loadCheckpoint(financeStatementScope)).version, 0,
    "customer statements use an independent object-type checkpoint");
  const statementEntry = financialRecord("ONYX-ENTRY-1001", timestamp3, {
    external_customer_id: "ONYX-CUSTOMER-001",
    entry_reference: "ENTRY-1001",
    entry_date: "2026-11-28",
    currency_code: "YER",
    entry_type: "invoice",
    debit_amount: "1250.7500",
    credit_amount: "0.0000",
    source_document_number: "INV-1001",
  });
  const statementSaved = await persistPage({
    ...page({
      expectedVersion: 0,
      label: "finance-statement-valid",
      records: [statementEntry],
      nextCursor: null,
      pendingWatermark: null,
      completedWatermark: timestamp3,
      completed: true,
    }),
    scope: financeStatementScope,
  });
  assert.equal(statementSaved.counts.created, 1);
  assert.equal(statementSaved.checkpoint.version, 1,
    "the first accepted statement page advances its own checkpoint from version zero");
  const statementReceiptHistory = await previewPageReceipts(financeStatementScope);
  assert.equal(statementReceiptHistory.total, 1);
  assert.equal(statementReceiptHistory.records.length, 1);
  assert.equal(statementReceiptHistory.records[0].http_status, 200);
  assert.equal(statementReceiptHistory.records[0].records_received, 1);
  assert.equal(statementReceiptHistory.records[0].counts.created, 1);
  assert.equal(statementReceiptHistory.records[0].completed, true);
  assert.equal(statementReceiptHistory.records[0].has_next_cursor, false);
  assert.equal(statementReceiptHistory.records[0].committed_version, 1);
  assert.equal(statementReceiptHistory.has_cursor, false);
  assert.equal(Object.prototype.hasOwnProperty.call(statementReceiptHistory.records[0], "page_fingerprint"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(statementReceiptHistory.records[0], "response_sha256"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(statementReceiptHistory.records[0], "external_request_id"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(statementReceiptHistory.records[0], "cursor_ciphertext"), false);

  // Prove multi-page history ordering and absolute page numbers across bounded offsets.
  const receiptHistoryScope = { ...baseScope, branchExternalId: "branch-page-receipt-history" };
  assert.equal((await loadCheckpoint(receiptHistoryScope)).version, 0);
  await persistPage({
    ...page({
      expectedVersion: 0,
      label: "receipt-history-page-one",
      records: [stagedRecord("Receipt history one", timestamp1, {}, "ONYX-HISTORY-001")],
      nextCursor: cursorCiphertext("receipt-history-page-one"),
      pendingWatermark: timestamp1,
      completedWatermark: null,
      completed: false,
    }),
    scope: receiptHistoryScope,
  });
  await persistPage({
    ...page({
      expectedVersion: 1,
      label: "receipt-history-page-two",
      records: [stagedRecord("Receipt history two", timestamp2, {}, "ONYX-HISTORY-002")],
      nextCursor: null,
      pendingWatermark: null,
      completedWatermark: timestamp2,
      completed: true,
    }),
    scope: receiptHistoryScope,
  });
  const receiptHistoryPageOne = await previewPageReceipts(receiptHistoryScope, 1, 0);
  const receiptHistoryPageTwo = await previewPageReceipts(receiptHistoryScope, 1, 1);
  const neverReadStatusScope = { ...baseScope, branchExternalId: "branch-status-never-read" };
  const neverReadStatus = await getSyncStatus(neverReadStatusScope);
  assert.equal(neverReadStatus.state, "never_read");
  assert.equal(neverReadStatus.checkpoint_version, 0);
  assert.equal(neverReadStatus.has_cursor, false);
  assert.equal(neverReadStatus.last_successful_read_at, null);
  assert.equal(neverReadStatus.receipts.total, 0);
  assert.equal(neverReadStatus.failures.total, 0);

  const firstFailureId = await recordSyncFailure(receiptHistoryScope, "ERP_PROVIDER_NOT_CONFIGURED", 503, false);
  const secondFailureId = await recordSyncFailure(receiptHistoryScope, "ERP_STORE_TIMEOUT", 503, true);
  assert.match(String(firstFailureId), /^[0-9a-f-]{36}$/i);
  assert.match(String(secondFailureId), /^[0-9a-f-]{36}$/i);
  assert.notEqual(firstFailureId, secondFailureId);

  const statusWithHistory = await getSyncStatus(receiptHistoryScope, 10, 0);
  assert.equal(statusWithHistory.state, "complete");
  assert.equal(Number(statusWithHistory.checkpoint_version), 2);
  assert.equal(statusWithHistory.has_cursor, false);
  assert.equal(statusWithHistory.receipts.total, 2);
  assert.equal(statusWithHistory.receipts.records.length, 2);
  assert.equal(statusWithHistory.receipts.records[0].page_number, 1,
    "the newest page receipt is first in the status history");
  assert.equal(Date.parse(statusWithHistory.completed_watermark), Date.parse(timestamp2));
  assert.equal(Date.parse(statusWithHistory.last_successful_read_at), Date.parse(statusWithHistory.receipts.records[0].recorded_at));
  assert.equal(statusWithHistory.failures.total, 2);
  assert.deepEqual(statusWithHistory.failures.records.map((item) => item.error_code), [
    "ERP_STORE_TIMEOUT", "ERP_PROVIDER_NOT_CONFIGURED",
  ]);
  assert.deepEqual(statusWithHistory.failures.records.map((item) => item.retryable), [true, false]);
  assert.equal(Object.prototype.hasOwnProperty.call(statusWithHistory.failures.records[0], "message"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(statusWithHistory.failures.records[0], "raw_payload"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(statusWithHistory.receipts.records[0], "response_sha256"), false);

  const anotherTenantStatus = await getSyncStatus({ ...receiptHistoryScope, organizationId: organizationB });
  assert.equal(anotherTenantStatus.state, "never_read");
  assert.equal(anotherTenantStatus.receipts.total, 0);
  assert.equal(anotherTenantStatus.failures.total, 0);
  const anotherBranchStatus = await getSyncStatus({ ...receiptHistoryScope, branchExternalId: "branch-other-status" });
  assert.equal(anotherBranchStatus.state, "never_read");
  assert.equal(anotherBranchStatus.failures.total, 0);

  await expectSql(
    "ERP failure audit rejects a scope hash rebound to another existing branch",
    () => recordSyncFailure(
      { ...receiptHistoryScope, branchExternalId: "branch-substituted" },
      "ERP_SYNC_FAILED", 502, false, db, scopeKey(receiptHistoryScope),
    ),
    "23505",
  );
  await expectSql(
    "ERP failure audit rejects malformed error identifiers",
    () => recordSyncFailure(receiptHistoryScope, "raw provider failure message", 502, false, db),
    "22023",
  );

  assert.equal(receiptHistoryPageOne.total, 2);
  assert.equal(receiptHistoryPageOne.records.length, 1);
  assert.equal(receiptHistoryPageOne.records[0].page_number, 1);
  assert.equal(receiptHistoryPageOne.records[0].committed_version, 2,
    "the newest receipt must be listed first");
  assert.equal(receiptHistoryPageTwo.records.length, 1);
  assert.equal(receiptHistoryPageTwo.records[0].page_number, 2,
    "offset pagination must preserve absolute page numbering");
  assert.equal(receiptHistoryPageTwo.records[0].committed_version, 1);

  const alteredReceiptScope = { ...financeStatementScope, companyExternalId: "other-company" };
  await expectSql(
    "ERP receipt history rejects an uninitialized substituted scope key",
    () => previewPageReceipts(alteredReceiptScope),
    "P0002",
  );
  await expectSql(
    "ERP receipt history rejects altered metadata against an existing checkpoint hash",
    () => previewPageReceipts(alteredReceiptScope, 10, 0, db, scopeKey(financeStatementScope)),
    "23505",
  );
  await expectSql(
    "ERP receipt history rejects unbounded page limits",
    () => previewPageReceipts(financeStatementScope, 51, 0),
    "22023",
  );
  await expectSql(
    "financial statement entry rejects an impossible calendar date",
    () => persistPage({
      ...page({
        expectedVersion: 1,
        label: "finance-statement-invalid-date",
        records: [financialRecord("ONYX-ENTRY-INVALID-DATE", timestamp3, {
          ...statementEntry.fields,
          entry_reference: "ENTRY-INVALID-DATE",
          entry_date: "2026-13-40",
        })],
        nextCursor: null,
        pendingWatermark: null,
        completedWatermark: timestamp3,
        completed: true,
      }),
      scope: financeStatementScope,
    }),
    "22023",
  );

  const dualSidedEntry = financialRecord("ONYX-ENTRY-DUAL-SIDED", timestamp3, {
    ...statementEntry.fields,
    entry_reference: "ENTRY-DUAL-SIDED",
    debit_amount: "10.00",
    credit_amount: "10.00",
  });
  await expectSql(
    "financial statement entry rejects simultaneous debit and credit amounts",
    () => persistPage({
      ...page({
        expectedVersion: 1,
        label: "finance-statement-dual-sided",
        records: [dualSidedEntry],
        nextCursor: null,
        pendingWatermark: null,
        completedWatermark: timestamp3,
        completed: true,
      }),
      scope: financeStatementScope,
    }),
    "22023",
  );
  assert.equal((await loadCheckpoint(financeStatementScope)).version, 1,
    "invalid dual-sided statement entry must not advance its checkpoint");

  const unchangedPage = page({
    expectedVersion: 7,
    label: "same-time-unchanged",
    records: [stagedRecord("Product version two", timestamp2)],
    nextCursor: cursorCiphertext("same-time-unchanged"),
    pendingWatermark: timestamp3,
    completedWatermark: timestamp2,
    completed: false,
  });
  const unchangedSaved = await persistPage(unchangedPage);
  assert.equal(unchangedSaved.checkpoint.version, 8);
  assert.equal(unchangedSaved.counts.unchanged, 1);

  const unchangedPreview = await previewStagedRecords(baseScope);
  assert.equal(unchangedPreview.records[0].last_disposition, "unchanged");
  assert.equal(unchangedPreview.records[0].fields.name, "Product version two",
    "after the same-time unchanged replay the accepted projection remains unchanged");

  const invoicePreviewRows = await db.unsafe(
    "select public.list_erp_sync_staged_records(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::integer) as result",
    [
      invoiceScope.organizationId,
      scopeKey(invoiceScope),
      invoiceScope.provider,
      invoiceScope.companyExternalId,
      invoiceScope.branchExternalId,
      invoiceScope.warehouseExternalId,
      invoiceScope.currencyCode,
      invoiceScope.objectType,
      20,
      0,
    ],
  );
  const invoicePreview = asJson(invoicePreviewRows[0].result);
  assert.equal(invoicePreview.total, 1);
  assert.equal(invoicePreview.records.length, 1);
  assert.equal(invoicePreview.records[0].external_id, "ONYX-INVOICE-1001");
  assert.equal(invoicePreview.records[0].last_disposition, "created");
  assert.equal(invoicePreview.records[0].last_disposition_reason, null);
  assert.equal(asJson(invoicePreview.records[0].fields).total_amount, "1250.7500");
  assert.equal(asJson(invoicePreview.records[0].fields).currency_code, "YER");
  assert.equal(Object.prototype.hasOwnProperty.call(invoicePreview.records[0], "idempotency_key"), false,
    "preview must not expose internal idempotency keys");

  await expectSql(
    "ERP staged preview cannot be rebound to another company metadata",
    () => db.unsafe(
      "select public.list_erp_sync_staged_records(" +
        "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::integer)",
      [
        invoiceScope.organizationId, scopeKey(invoiceScope), invoiceScope.provider,
        "another-company", invoiceScope.branchExternalId, invoiceScope.warehouseExternalId,
        invoiceScope.currencyCode, invoiceScope.objectType, 20, 0,
      ],
    ),
    "23505",
  );

  await setRole("authenticated");
  await expectSql(
    "authenticated users cannot invoke the service-role ERP staged preview RPC",
    () => db.unsafe(
      "select public.list_erp_sync_staged_records(" +
        "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::integer)",
      [
        invoiceScope.organizationId, scopeKey(invoiceScope), invoiceScope.provider,
        invoiceScope.companyExternalId, invoiceScope.branchExternalId,
        invoiceScope.warehouseExternalId, invoiceScope.currencyCode,
        invoiceScope.objectType, 20, 0,
      ],
    ),
    "42501",
  );
  await expectSql(
    "authenticated users cannot read the service-role ERP checkpoint status RPC",
    () => getSyncStatus(receiptHistoryScope),
    "42501",
  );
  await expectSql(
    "authenticated users cannot write the service-role ERP failure audit RPC",
    () => recordSyncFailure(receiptHistoryScope, "ERP_SYNC_FAILED", 502, false),
    "42501",
  );
  await setRole("anon");
  await expectSql(
    "anon users cannot read the service-role ERP checkpoint status RPC",
    () => getSyncStatus(receiptHistoryScope),
    "42501",
  );
  await expectSql(
    "anon users cannot write the service-role ERP failure audit RPC",
    () => recordSyncFailure(receiptHistoryScope, "ERP_SYNC_FAILED", 502, false),
    "42501",
  );
  await setRole("authenticated");
  await expectSql(
    "authenticated users cannot invoke the service-role ERP page receipt history RPC",
    () => db.unsafe(
      "select public.list_erp_sync_page_receipts(" +
        "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::integer)",
      [
        financeStatementScope.organizationId, scopeKey(financeStatementScope), financeStatementScope.provider,
        financeStatementScope.companyExternalId, financeStatementScope.branchExternalId,
        financeStatementScope.warehouseExternalId, financeStatementScope.currencyCode,
        financeStatementScope.objectType, 10, 0,
      ],
    ),
    "42501",
  );
  await setRole("service_role");

  await db.unsafe("reset role");

  // Direct SQL access is intentionally absent even for service_role; writes are RPC-only.
  await db.unsafe("set role service_role");
  await expectSql(
    "service_role cannot bypass the audited ERP staging RPC for direct table writes",
    () => db.unsafe("update public.erp_sync_staged_records set fields='{}'::jsonb"),
    "42501",
  );

  await db.unsafe("reset role");
  await db.unsafe(
    "delete from public.erp_sync_failures where organization_id in ($1::uuid,$2::uuid)",
    [organizationA, organizationB],
  );
  await db.unsafe(
    "delete from public.erp_sync_page_record_outcomes where organization_id in ($1::uuid,$2::uuid)",
    [organizationA, organizationB],
  );
  await db.unsafe(
    "delete from public.erp_sync_page_receipts where organization_id in ($1::uuid,$2::uuid)",
    [organizationA, organizationB],
  );
  await db.unsafe(
    "delete from public.erp_sync_staged_records where organization_id in ($1::uuid,$2::uuid)",
    [organizationA, organizationB],
  );
  await db.unsafe(
    "delete from public.erp_sync_checkpoints where organization_id in ($1::uuid,$2::uuid)",
    [organizationA, organizationB],
  );
  console.log("ERP_SYNC_CHECKPOINT_POSTGRES17_PASS: service-role-only checkpoint/staged-preview/page-receipt/status/failure RPC ACLs, RLS, tenant/company/branch/warehouse/currency/object/provider isolation, encrypted cursor storage, immutable and paged receipt history, redacted failure audit, never-read and completed status watermarks, concurrent duplicate replay, competing-version CAS, injected post-staging receipt failure with full rollback, row idempotency, stale/conflict ordering, completed watermark preservation, all five per-record dispositions, invoice/receipt/statement staging, exact decimal-string validation and financial debit-credit exclusivity.");
}

try {
  await main();
} finally {
  await Promise.all([
    db.end({ timeout: 5 }).catch(() => {}),
    concurrentDb.end({ timeout: 5 }).catch(() => {}),
  ]);
}
