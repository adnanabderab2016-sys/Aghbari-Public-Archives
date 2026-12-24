import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const statementReaderMigration = await readFile(new URL("../supabase/migrations/20261128043000_customer_erp_statement_staging_reader.sql", import.meta.url), "utf8");
const readerMigrationLines = statementReaderMigration.split("\n");
const readerMigrationCommitIndexes = readerMigrationLines
  .map((line, index) => line.trim() === "COMMIT;" ? index : -1)
  .filter((index) => index >= 0);
assert.equal(readerMigrationCommitIndexes.length, 1, "ERP statement reader migration must contain exactly one terminal COMMIT");
assert.equal(
  readerMigrationLines.slice(readerMigrationCommitIndexes[0] + 1).join("\n").trim(),
  "",
  "ERP statement reader migration must not contain SQL after its transaction COMMIT",
);

const connectionString = requiredEnv("TEST_DATABASE_URL");
const customerEmail = requiredEnv("E2E_EMAIL").toLowerCase();
const foreignCustomerEmail = requiredEnv("E2E_EMAIL_B").toLowerCase();
const managerEmail = requiredEnv("E2E_MANAGER_EMAIL").toLowerCase();
const accountantEmail = requiredEnv("E2E_ACCOUNTANT_EMAIL").toLowerCase();
const returnReceivableAccountId = requiredEnv("E2E_RETURN_RECEIVABLE_ACCOUNT_ID");

const db = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const customerDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const foreignCustomerDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const managerDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const managerRetryDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const accountantDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const serviceDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
// A separate PostgreSQL session is required to prove NOWAIT contention while the
// owner transaction holds a customer-binding row lock. Reusing db (max: 1) here
// deadlocks the test harness waiting for a second connection from its own pool.
const bindingLockProbeDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });

// When PostgreSQL rejects a statement, include the originating connection and
// normalized SQL text. postgres-js does not always retain a useful caller stack
// for server-side permission errors; this diagnostic avoids exposing bound values.
function writeSqlFailure(label, error, query) {
  process.stderr.write(
    "[P2_SQL_FAILURE] client=" + label +
    " sqlstate=" + String(error?.code ?? "unknown") +
    " relation=" + String(error?.table ?? "") +
    " query=" + String(query).replace(/\\s+/g, " ").slice(0, 420) + "\\n",
  );
}

function instrumentSqlErrors(client, label) {
  const unsafe = client.unsafe.bind(client);
  client.unsafe = (query, ...args) => {
    const pending = unsafe(query, ...args);
    // postgres-js returns a lazy PendingQuery here. Keep that object intact:
    // sql.begin() calls .execute() on its BEGIN query, and .execute() returns
    // the PendingQuery itself. Replacing it with .catch() would return a plain
    // Promise and break transaction startup before PostgreSQL is reached.
    const then = pending.then.bind(pending);
    pending.then = (onFulfilled, onRejected) => then(
      onFulfilled,
      error => {
        writeSqlFailure(label, error, query);
        if (typeof onRejected === "function") return onRejected(error);
        throw error;
      },
    );
    return pending;
  };

  const begin = client.begin.bind(client);
  client.begin = (callback, ...args) => begin(async tx => {
    // Do not instrument tx.unsafe: postgres-js owns this scoped sql object and
    // depends on the native PendingQuery.execute() contract inside transactions.
    try {
      return await callback(tx);
    } catch (error) {
      writeSqlFailure(label + ":transaction", error, "<transaction callback>");
      throw error;
    }
  }, ...args);
}
for (const [label, client] of [
  ["admin", db],
  ["customer", customerDb],
  ["foreign-customer", foreignCustomerDb],
  ["manager", managerDb],
  ["manager-retry", managerRetryDb],
  ["accountant", accountantDb],
  ["service-role", serviceDb],
  ["binding-lock-probe", bindingLockProbeDb],
]) instrumentSqlErrors(client, label);

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " is required for financial-source acceptance.");
  return value.replace(/^"(.*)"$/s, "$1");
}
function asJson(value) {
  if (typeof value !== "string") return value;
  // PostgreSQL scalar UUID/text RPCs are returned as strings too. Parse only
  // serialized JSON values; preserve ordinary scalar identifiers unchanged.
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
function hash(label) {
  return createHash("sha256").update(label + ":" + randomUUID()).digest("hex");
}
async function setIdentity(client, authUserId, email) {
  await client.unsafe("reset role").catch(() => {});
  await client.unsafe(
    "insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) " +
      "values($1::uuid,$1::uuid,now(),now(),now(),null,'P2 financial-source acceptance','127.0.0.1'::inet) " +
      "on conflict(id) do update set user_id=excluded.user_id,updated_at=now(),refreshed_at=now(),not_after=null",
    [authUserId],
  );
  await client.unsafe("select set_config('request.jwt.claim.sub',$1,false)", [authUserId]);
  await client.unsafe("select set_config('request.jwt.claim.role','authenticated',false)");
  await client.unsafe(
    "select set_config('request.jwt.claims',$1,false)",
    [JSON.stringify({ sub: authUserId, email, email_confirmed_at: new Date().toISOString(), role: "authenticated", session_id: authUserId })],
  );
  await client.unsafe("set role authenticated");
}
async function setServiceRole(client) {
  await client.unsafe("reset role").catch(() => {});
  await client.unsafe("select set_config('request.jwt.claim.sub','',false)");
  await client.unsafe("select set_config('request.jwt.claim.role','service_role',false)");
  await client.unsafe("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ role: "service_role" })]);
  await client.unsafe("set role service_role");
}
async function expectFailure(label, promise, code, messagePart) {
  let error = null;
  try {
    await promise;
  } catch (caught) {
    error = caught;
  }
  assert.ok(error, label + " must be rejected");
  assert.equal(String(error.code), code, label + " SQLSTATE");
  if (messagePart) {
    const actualMessage = String(error.message ?? "");
    assert.ok(
      actualMessage.includes(messagePart),
      label + " must explain the rejected condition; expected message containing " +
        JSON.stringify(messagePart) + ", received " + JSON.stringify(actualMessage),
    );
  }
  return error;
}
async function rpc(client, sql, params = []) {
  const rows = await client.unsafe(sql, params);
  assert.equal(rows.length, 1, "RPC must return exactly one row");
  return asJson(rows[0].result);
}
const matchingCurrencyBalances = {
  YER: { current_source_balance: "100.00", target_source_balance: "100.0000" },
  USD: { current_source_balance: "25.50", target_source_balance: "25.50" },
};
const mismatchingCurrencyBalances = {
  YER: { current_source_balance: "100.00", target_source_balance: "99.99" },
  USD: { current_source_balance: "25.50", target_source_balance: "25.50" },
};

// unsafe() sends JSON.stringify values as text; cast through text before jsonb to avoid double-encoding JSON scalars.
async function recordReconciliation(requestId, result, asOf, evidenceHash, reference, balancesByCurrency, recordCounts = { invoices: 2, payments: 1, credits: 0 }) {
  return rpc(
    serviceDb,
    "select public.record_customer_financial_source_reconciliation_evidence(" +
      "$1::uuid,$2::timestamptz,$3::text,$4::text,$5::text[],$6::text::jsonb,$7::text::jsonb,$8::text) as result",
    [requestId, asOf, evidenceHash, result, ["YER", "USD"],
      JSON.stringify(recordCounts),
      JSON.stringify(balancesByCurrency), reference],
  );
}
async function requestSource(client, customerId, mode, externalRef, reason, key, revision, companyRef = null, branchRef = null) {
  return rpc(
    client,
    "select public.request_customer_financial_source_change(" +
      "$1::uuid,$2::text,$3::text,$4::text,$5::text,$6::integer,$7::text,$8::text) as result",
    [customerId, mode, externalRef, reason, key, revision, companyRef, branchRef],
  );
}
async function reviewSource(client, requestId, decision, reason) {
  return rpc(client, "select public.review_customer_financial_source_change($1::uuid,$2::text,$3::text) as result", [requestId, decision, reason]);
}
async function main() {
  const [customerProfiles, foreignProfiles, managers, accountants] = await Promise.all([
    db.unsafe("select id::text,auth_user_id::text,email,organization_id::text from public.profiles where lower(email)=lower($1) and is_active=true", [customerEmail]),
    db.unsafe("select id::text,auth_user_id::text,email,organization_id::text from public.profiles where lower(email)=lower($1) and is_active=true", [foreignCustomerEmail]),
    db.unsafe("select p.id::text,p.auth_user_id::text,p.email,p.organization_id::text from public.profiles p join public.user_roles r on r.profile_id=p.id and r.role='manager' where lower(p.email)=lower($1) and p.is_active=true", [managerEmail]),
    db.unsafe("select p.id::text,p.auth_user_id::text,p.email,p.organization_id::text from public.profiles p join public.user_roles r on r.profile_id=p.id and r.role='accountant' where lower(p.email)=lower($1) and p.is_active=true", [accountantEmail]),
  ]);
  assert.equal(customerProfiles.length, 1, "primary customer fixture must resolve to one active profile");
  assert.equal(foreignProfiles.length, 1, "foreign customer fixture must resolve to one active profile");
  assert.equal(managers.length, 1, "manager fixture must resolve to one active profile");
  assert.equal(accountants.length, 1, "accountant fixture must resolve to one active profile");
  const customerProfile = customerProfiles[0];
  const foreignProfile = foreignProfiles[0];
  const manager = managers[0];
  const accountant = accountants[0];
  assert.equal(manager.organization_id, accountant.organization_id, "manager and accountant must share the target tenant");
  assert.notEqual(customerProfile.organization_id, foreignProfile.organization_id, "foreign fixture must belong to another tenant");
  assert.equal(manager.organization_id, customerProfile.organization_id, "customer and finance operators must share the target tenant");

  const [customers, foreignCustomers] = await Promise.all([
    db.unsafe("select id::text,organization_id::text,customer_code from public.customers where profile_id=$1::uuid and status='approved'", [customerProfile.id]),
    db.unsafe("select id::text,organization_id::text,customer_code from public.customers where profile_id=$1::uuid and status='approved'", [foreignProfile.id]),
  ]);
  assert.equal(customers.length, 1, "primary E2E profile must own exactly one approved customer account");
  assert.equal(foreignCustomers.length, 1, "foreign E2E profile must own exactly one approved customer account");
  const customerId = customers[0].id;
  const foreignCustomerId = foreignCustomers[0].id;
  const orgId = customerProfile.organization_id;

  // New customers must receive exactly one server-created APP_ONLY binding in the
  // same transaction as the customer row. Keep this fixture in a rollback so the
  // acceptance run leaves no customer or finance-source residue.
  const newCustomerFixtureCode = "FSN-" + randomUUID().slice(0, 12).toUpperCase();
  const newCustomerFixtureIdempotencyMarker = "ROLLBACK_FINANCIAL_SOURCE_NEW_CUSTOMER_FIXTURE";
  let newCustomerFixtureRolledBack = false;
  try {
    await db.begin(async tx => {
      const insertedCustomer = await tx.unsafe(
        "insert into public.customers(" +
          "organization_id,profile_id,customer_code,business_name,contact_name,phone,email," +
          "tier,credit_limit,current_balance,status,approved_at" +
        ") values($1::uuid,NULL,$2::text,$3::text,$4::text,$5::text,$6::text," +
          "'retail',0,0,'approved',statement_timestamp()) returning id::text",
        [
          orgId,
          newCustomerFixtureCode,
          "Financial Source Trigger Acceptance",
          "Financial Source Trigger Acceptance",
          "77" + randomUUID().replace(/-/g, "").slice(0, 7),
          "financial-source-trigger-" + randomUUID() + "@example.invalid",
        ],
      );
      assert.equal(insertedCustomer.length, 1,
        "a newly inserted approved customer fixture must persist inside the transaction");
      const insertedId = insertedCustomer[0].id;
      const bindings = await tx.unsafe(
        "select source_mode,source_status,revision,external_account_ref,source_as_of," +
          "last_synced_at,source_evidence_sha256,verified_at " +
        "from public.customer_financial_source_bindings " +
        "where organization_id=$1::uuid and customer_id=$2::uuid",
        [orgId, insertedId],
      );
      assert.equal(bindings.length, 1,
        "customer AFTER INSERT trigger must create exactly one financial-source binding");
      assert.equal(bindings[0].source_mode, "APP_ONLY");
      assert.equal(bindings[0].source_status, "active");
      assert.equal(bindings[0].revision, 1);
      assert.equal(bindings[0].external_account_ref, null);
      assert.equal(bindings[0].source_as_of, null);
      assert.equal(bindings[0].last_synced_at, null);
      assert.equal(bindings[0].source_evidence_sha256, null);
      assert.equal(bindings[0].verified_at, null);
      const invoiceCount = await tx.unsafe(
        "select count(*)::integer as count from public.customer_invoices " +
        "where organization_id=$1::uuid and customer_id=$2::uuid",
        [orgId, insertedId],
      );
      const receiptCount = await tx.unsafe(
        "select count(*)::integer as count from public.customer_payment_receipts " +
        "where organization_id=$1::uuid and customer_id=$2::uuid",
        [orgId, insertedId],
      );
      assert.equal(invoiceCount[0].count, 0,
        "new-customer source trigger must not synthesize an opening invoice");
      assert.equal(receiptCount[0].count, 0,
        "new-customer source trigger must not synthesize a payment receipt");
      throw new Error(newCustomerFixtureIdempotencyMarker);
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== newCustomerFixtureIdempotencyMarker) throw error;
    newCustomerFixtureRolledBack = true;
  }
  assert.equal(newCustomerFixtureRolledBack, true,
    "new-customer financial-source trigger fixture must roll back after assertions");
  const [rolledBackCustomer, rolledBackBinding] = await Promise.all([
    db.unsafe(
      "select count(*)::integer as count from public.customers " +
      "where organization_id=$1::uuid and customer_code=$2::text",
      [orgId, newCustomerFixtureCode],
    ),
    db.unsafe(
      "select count(*)::integer as count from public.customer_financial_source_bindings b " +
      "join public.customers c on c.id=b.customer_id and c.organization_id=b.organization_id " +
      "where c.organization_id=$1::uuid and c.customer_code=$2::text",
      [orgId, newCustomerFixtureCode],
    ),
  ]);
  assert.equal(rolledBackCustomer[0].count, 0,
    "rolled-back new customer must leave no customer row");
  assert.equal(rolledBackBinding[0].count, 0,
    "rolled-back new customer must leave no source binding");

  await Promise.all([
    setIdentity(customerDb, customerProfile.auth_user_id, customerProfile.email),
    setIdentity(foreignCustomerDb, foreignProfile.auth_user_id, foreignProfile.email),
    setIdentity(managerDb, manager.auth_user_id, manager.email),
    setIdentity(managerRetryDb, manager.auth_user_id, manager.email),
    setIdentity(accountantDb, accountant.auth_user_id, accountant.email),
    setServiceRole(serviceDb),
  ]);

  const initialBinding = await db.unsafe(
    "select source_mode,source_status,revision,external_account_ref,company_external_ref,branch_external_ref from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  assert.equal(initialBinding.length, 1, "all existing customers must be backfilled to one source binding");
  assert.equal(initialBinding[0].source_mode, "APP_ONLY", "legacy customers stay APP_ONLY until approved cutover");
  assert.equal(initialBinding[0].source_status, "active");
  assert.equal(initialBinding[0].external_account_ref, null);
  assert.equal(initialBinding[0].company_external_ref, null);
  assert.equal(initialBinding[0].branch_external_ref, null);

  // A provider-backed binding cannot be represented as valid until the source
  // reconciliation has a recorded sync timestamp. A failed cutover-shaped write
  // must leave the existing APP_ONLY binding byte-for-byte unchanged.
  let missingExternalSyncTimeRejected = false;
  try {
    await db.unsafe(
      "update public.customer_financial_source_bindings " +
        "set source_mode='ONYX',source_status='active',external_account_ref='ONYX-UNVERIFIED-ACCOUNT'," +
        "source_as_of=statement_timestamp(),last_synced_at=null," +
        "source_evidence_sha256=$3::text,verified_at=statement_timestamp() " +
      "where organization_id=$1::uuid and customer_id=$2::uuid",
      [orgId, customerId, "a".repeat(64)],
    );
  } catch (error) {
    assert.equal(String(error.code), "23514",
      "external source activation without last_synced_at must fail its database CHECK");
    missingExternalSyncTimeRejected = true;
  }
  assert.equal(missingExternalSyncTimeRejected, true,
    "the database must reject an ERP binding with a missing last-sync timestamp");
  const bindingAfterRejectedExternalWrite = await db.unsafe(
    "select source_mode,source_status,revision,external_account_ref,source_as_of,last_synced_at," +
      "source_evidence_sha256,verified_at " +
    "from public.customer_financial_source_bindings " +
    "where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  assert.equal(bindingAfterRejectedExternalWrite.length, 1);
  assert.equal(bindingAfterRejectedExternalWrite[0].source_mode, "APP_ONLY");
  assert.equal(bindingAfterRejectedExternalWrite[0].source_status, "active");
  assert.equal(bindingAfterRejectedExternalWrite[0].revision, 1);
  assert.equal(bindingAfterRejectedExternalWrite[0].external_account_ref, null);
  assert.equal(bindingAfterRejectedExternalWrite[0].source_as_of, null);
  assert.equal(bindingAfterRejectedExternalWrite[0].last_synced_at, null);
  assert.equal(bindingAfterRejectedExternalWrite[0].source_evidence_sha256, null);
  assert.equal(bindingAfterRejectedExternalWrite[0].verified_at, null);

  const foreignBinding = await db.unsafe(
    "select source_mode from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid",
    [foreignProfile.organization_id, foreignCustomerId],
  );
  assert.equal(foreignBinding[0]?.source_mode, "APP_ONLY");

  const resolverBefore = await rpc(customerDb, "select public.get_my_customer_financial_source() as result");
  assert.equal(resolverBefore.source_mode, "APP_ONLY");
  assert.equal(resolverBefore.can_read_app_ledger, true);
  const appOnlyInvoiceRead = await rpc(customerDb,
    "select public.customer_app_only_invoice_read_allowed($1::uuid,$2::uuid) as result",
    [customerId, orgId],
  );
  assert.equal(appOnlyInvoiceRead, true, "APP_ONLY customer may read their own invoice metadata");
  const initialStatement = await rpc(customerDb, "select public.get_customer_account_statement() as result");
  assert.ok(Array.isArray(initialStatement.summary), "APP_ONLY statement retains the existing ledger contract");
  let initialSummary = JSON.stringify(initialStatement.summary);


  // Seed staff-created order/invoice fixtures for the customer finance-source RLS checks.
  // Customer-created orders are bound by the deferred persistent-cart equality guard;
  // these fixtures isolate invoice/source routing, so the manager is the recorded creator
  // and no checkout/cart contract is bypassed or falsely represented as tested.
  const sourceTestOrderId = randomUUID();
  const sourceTestInvoiceId = randomUUID();
  const sourceTestInvoiceItemId = randomUUID();
  const sourceTestSecondOrderId = randomUUID();
  const sourceTestSecondInvoiceId = randomUUID();
  const sourceTestSecondInvoiceNumber = "FIN-SOURCE-SECOND-" + randomUUID().slice(0, 8).toUpperCase();
  const sourceTestInvoiceNumber = "FIN-SOURCE-" + randomUUID().slice(0, 8).toUpperCase();
  await db.unsafe(
    "insert into public.orders (id,organization_id,customer_id,order_number,status,notes,created_by,idempotency_key,idempotency_payload_hash) " +
      "values ($1::uuid,$2::uuid,$3::uuid,$4::text,'pending','financial source RLS test fixture',$5::uuid,$6::text,$7::text)",
    [sourceTestOrderId, orgId, customerId, "ORD-" + sourceTestInvoiceNumber, manager.id, randomUUID(), "0".repeat(64)],
  );
  await db.unsafe(
    "insert into public.customer_invoices (id,organization_id,customer_id,order_id,invoice_number,status,currency,subtotal,tax_amount,total_amount) " +
      "values ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text,'issued','YER',125,0,125)",
    [sourceTestInvoiceId, orgId, customerId, sourceTestOrderId, sourceTestInvoiceNumber],
  );
  await db.unsafe(
    "insert into public.customer_invoice_items (id,organization_id,invoice_id,item_code,description,unit,quantity,unit_price,line_total) " +
      "values ($1::uuid,$2::uuid,$3::uuid,'FIN-SOURCE-ITEM','Financial source isolation fixture','box',1,125,125)",
    [sourceTestInvoiceItemId, orgId, sourceTestInvoiceId],
  );


  await db.unsafe(
    "insert into public.orders (id,organization_id,customer_id,order_number,status,notes,created_by,idempotency_key,idempotency_payload_hash) " +
      "values ($1::uuid,$2::uuid,$3::uuid,$4::text,'pending','financial source receipt fixture',$5::uuid,$6::text,$7::text)",
    [sourceTestSecondOrderId, orgId, customerId, "ORD-" + sourceTestSecondInvoiceNumber, manager.id, randomUUID(), "0".repeat(64)],
  );
  await db.unsafe(
    "insert into public.customer_invoices (id,organization_id,customer_id,order_id,invoice_number,status,currency,subtotal,tax_amount,total_amount) " +
      "values ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text,'issued','YER',85,0,85)",
    [sourceTestSecondInvoiceId, orgId, customerId, sourceTestSecondOrderId, sourceTestSecondInvoiceNumber],
  );

  // The return-credit source fixture must be a complete order -> invoice chain.
  // The manager return queue validates each request line and rejects malformed
  // empty-item rows rather than hiding the entire queue or accepting them.
  const sourceTestProducts = await db.unsafe(
    "select id::text as id from public.products " +
      "where organization_id=$1::uuid and item_code='P2-LOCAL-E2E-001' and status='active'",
    [orgId],
  );
  assert.equal(sourceTestProducts.length, 1, "financial-source return fixture must resolve its tenant-owned product");
  const sourceTestReturnProductId = sourceTestProducts[0].id;
  const sourceTestSecondOrderItems = await db.unsafe(
    "insert into public.order_items(" +
      "order_id,product_id,item_code,product_name_snapshot,unit_snapshot,quantity,requested_quantity," +
      "approved_quantity,unit_price_snapshot,discount_snapshot,line_total" +
    ") values($1::uuid,$2::uuid,'FIN-SOURCE-RETURN-001','Financial source return fixture','piece',85,85,85,1,0,85) " +
      "returning id::text as id",
    [sourceTestSecondOrderId, sourceTestReturnProductId],
  );
  assert.equal(sourceTestSecondOrderItems.length, 1, "financial-source return fixture must persist its source order line");
  const sourceTestSecondOrderItemId = sourceTestSecondOrderItems[0].id;
  const sourceTestSecondInvoiceItems = await db.unsafe(
    "insert into public.customer_invoice_items(" +
      "organization_id,invoice_id,order_item_id,product_id,item_code,description,unit,quantity,unit_price," +
      "discount_snapshot,promotion_discount_per_unit_snapshot,promotion_id_snapshot,promotion_title_snapshot," +
      "promotion_discount_type_snapshot,promotion_discount_value_snapshot,line_total" +
    ") select $1::uuid,$2::uuid,oi.id,oi.product_id,oi.item_code,oi.product_name_snapshot,oi.unit_snapshot," +
      "oi.quantity,oi.unit_price_snapshot,oi.discount_snapshot,oi.promotion_discount_per_unit_snapshot," +
      "oi.promotion_id_snapshot,oi.promotion_title_snapshot,oi.promotion_discount_type_snapshot," +
      "oi.promotion_discount_value_snapshot,oi.line_total " +
      "from public.order_items oi where oi.id=$3::uuid returning id::text as id",
    [orgId, sourceTestSecondInvoiceId, sourceTestSecondOrderItemId],
  );
  assert.equal(sourceTestSecondInvoiceItems.length, 1, "financial-source return invoice must contain its matching source order line");
  const sourceTestSecondInvoiceItemId = sourceTestSecondInvoiceItems[0].id;

  const sourceTestReceiptIdempotencyKey = randomUUID();
  const seededReceipt = await rpc(accountantDb,
    "select public.record_customer_payment_allocation(" +
      "jsonb_build_array(" +
        "jsonb_build_object('invoice_id',$1::uuid,'amount','5.00')," +
        "jsonb_build_object('invoice_id',$2::uuid,'amount','7.00')" +
      "),'cash',$3::uuid,'FIN-SOURCE-RECEIPT','source routing acceptance fixture') as result",
    [sourceTestInvoiceId, sourceTestSecondInvoiceId, sourceTestReceiptIdempotencyKey],
  );
  const sourceTestReceiptId = seededReceipt.receipt_id;
  assert.ok(sourceTestReceiptId, "a real two-invoice customer receipt is atomically saved");

  const sourceTestSinglePaymentIdempotencyKey = randomUUID();
  const sourceTestSinglePaymentId = await rpc(accountantDb,
    "select public.record_customer_payment($1::uuid,1.00::numeric,'cash',$2::uuid," +
      "'FIN-SOURCE-SINGLE','source routing single-payment acceptance fixture') as result",
    [sourceTestInvoiceId, sourceTestSinglePaymentIdempotencyKey],
  );
  assert.ok(sourceTestSinglePaymentId,
    "APP_ONLY finance accepts a real idempotent single-invoice payment");

  // Existing invoice/payment journal writers use generic source_type values and
  // can outlive their source records. Prove those journal headers/lines are bound
  // to the same customer source even when a writer is bypassed or a draft is replayed.
  const sourceTestInvoiceJournalId = randomUUID();
  const sourceTestPaymentJournalId = randomUUID();
  const invoicePaymentJournalFixtures = [
    { id: sourceTestInvoiceJournalId, sourceType: "invoice", sourceId: sourceTestInvoiceId, description: "Financial-source customer invoice journal fixture" },
    { id: sourceTestPaymentJournalId, sourceType: "payment", sourceId: sourceTestSinglePaymentId, description: "Financial-source customer payment journal fixture" },
  ];
  for (const fixture of invoicePaymentJournalFixtures) {
    await db.unsafe(
      "insert into public.accounting_journal_entries(" +
        "id,organization_id,entry_date,description,source_type,source_reference,status," +
        "idempotency_key,payload_fingerprint,created_by_profile_id" +
      ") values($1::uuid,$2::uuid,(statement_timestamp() at time zone 'UTC')::date,$3::text," +
        "$4::text,$5::text,'draft',$6::uuid,$7::text,$8::uuid)",
      [fixture.id,orgId,fixture.description,fixture.sourceType,fixture.sourceId,randomUUID(),"6".repeat(32),manager.id],
    );
    await db.unsafe(
      "insert into public.accounting_journal_lines(" +
        "organization_id,journal_entry_id,line_number,account_id,debit,credit,memo" +
      ") values($1::uuid,$2::uuid,1,$3::uuid,1.00,0.00,'Financial-source invoice/payment journal line fixture')",
      [orgId,fixture.id,returnReceivableAccountId],
    );
  }

  // Mirror the real customer accounting source-posting links for these two
  // source-bound journals. The relation itself is protected and append-only.
  const customerSourcePostingFixtures = [
    { sourceType:"customer_invoice",sourceId:sourceTestInvoiceId,journalId:sourceTestInvoiceJournalId,amount:"125.00",revenueAccountId:returnReceivableAccountId,settlementAccountId:null },
    { sourceType:"customer_payment",sourceId:sourceTestSinglePaymentId,journalId:sourceTestPaymentJournalId,amount:"1.00",revenueAccountId:null,settlementAccountId:returnReceivableAccountId },
  ];
  for (const fixture of customerSourcePostingFixtures) {
    await db.unsafe(
      "insert into public.accounting_customer_source_postings(" +
        "organization_id,source_type,source_id,posting_kind,journal_entry_id,source_amount,source_currency," +
        "receivable_account_id,revenue_account_id,settlement_account_id,idempotency_key,payload_fingerprint,created_by_profile_id" +
      ") values($1::uuid,$2::text,$3::uuid,'original',$4::uuid,$5::numeric,'YER',$6::uuid,$7::uuid,$8::uuid,$9::uuid,$10::text,$11::uuid)",
      [orgId,fixture.sourceType,fixture.sourceId,fixture.journalId,fixture.amount,returnReceivableAccountId,
        fixture.revenueAccountId,fixture.settlementAccountId,randomUUID(),"8".repeat(32),manager.id],
    );
  }
  async function assertInvoicePaymentJournalsDenied(sourceLabel) {
    for (const fixture of invoicePaymentJournalFixtures) {
      const headerBefore = await db.unsafe(
        "select organization_id::text as organization_id,source_type,source_reference,status,description " +
        "from public.accounting_journal_entries where id=$1::uuid and organization_id=$2::uuid",
        [fixture.id,orgId],
      );
      assert.equal(headerBefore.length,1,sourceLabel+" "+fixture.sourceType+" journal fixture exists");
      await expectFailure(
        sourceLabel+" cannot mutate APP_ONLY "+fixture.sourceType+" journal header",
        db.unsafe(
          "update public.accounting_journal_entries set description=description " +
          "where id=$1::uuid and organization_id=$2::uuid",
          [fixture.id,orgId],
        ),
        "55000",
        "active APP_ONLY financial source",
      );
      const headerAfter = await db.unsafe(
        "select organization_id::text as organization_id,source_type,source_reference,status,description " +
        "from public.accounting_journal_entries where id=$1::uuid and organization_id=$2::uuid",
        [fixture.id,orgId],
      );
      assert.deepEqual(headerAfter,headerBefore,
        sourceLabel+" denied "+fixture.sourceType+" header update leaves the stored journal unchanged");

      const lineBefore = await db.unsafe(
        "select organization_id::text as organization_id,journal_entry_id::text as journal_entry_id," +
          "line_number,account_id::text as account_id,debit::text as debit,credit::text as credit,memo " +
        "from public.accounting_journal_lines where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
        [orgId,fixture.id],
      );
      assert.equal(lineBefore.length,1,sourceLabel+" "+fixture.sourceType+" journal line fixture exists");
      await expectFailure(
        sourceLabel+" cannot mutate APP_ONLY "+fixture.sourceType+" journal line",
        db.unsafe(
          "update public.accounting_journal_lines set memo=memo " +
          "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
          [orgId,fixture.id],
        ),
        "55000",
        "active APP_ONLY financial source",
      );
      const lineAfter = await db.unsafe(
        "select organization_id::text as organization_id,journal_entry_id::text as journal_entry_id," +
          "line_number,account_id::text as account_id,debit::text as debit,credit::text as credit,memo " +
        "from public.accounting_journal_lines where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
        [orgId,fixture.id],
      );
      assert.deepEqual(lineAfter,lineBefore,
        sourceLabel+" denied "+fixture.sourceType+" line update preserves debit, credit and account");

      await expectFailure(
        sourceLabel+" cannot insert a second APP_ONLY "+fixture.sourceType+" journal header",
        db.unsafe(
          "insert into public.accounting_journal_entries(" +
            "id,organization_id,entry_date,description,source_type,source_reference,status," +
            "idempotency_key,payload_fingerprint,created_by_profile_id" +
          ") values($1::uuid,$2::uuid,(statement_timestamp() at time zone 'UTC')::date,$3::text," +
            "$4::text,$5::text,'draft',$6::uuid,$7::text,$8::uuid)",
          [randomUUID(),orgId,"Blocked duplicate "+fixture.sourceType+" journal",fixture.sourceType,fixture.sourceId,randomUUID(),"7".repeat(32),manager.id],
        ),
        "55000",
        "active APP_ONLY financial source",
      );
      await expectFailure(
        sourceLabel+" cannot insert an additional APP_ONLY "+fixture.sourceType+" journal line",
        db.unsafe(
          "insert into public.accounting_journal_lines(" +
            "organization_id,journal_entry_id,line_number,account_id,debit,credit,memo" +
          ") values($1::uuid,$2::uuid,2,$3::uuid,1.00,0.00,'Blocked external-source journal line')",
          [orgId,fixture.id,returnReceivableAccountId],
        ),
        "55000",
        "active APP_ONLY financial source",
      );
      await expectFailure(
        sourceLabel+" cannot delete APP_ONLY "+fixture.sourceType+" journal line",
        db.unsafe(
          "delete from public.accounting_journal_lines " +
          "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
          [orgId,fixture.id],
        ),
        "55000",
        "active APP_ONLY financial source",
      );
      await expectFailure(
        sourceLabel+" cannot delete APP_ONLY "+fixture.sourceType+" journal header",
        db.unsafe(
          "delete from public.accounting_journal_entries where id=$1::uuid and organization_id=$2::uuid",
          [fixture.id,orgId],
        ),
        "55000",
        "active APP_ONLY financial source",
      );

      const postingFixture = customerSourcePostingFixtures.find(row => row.journalId===fixture.id);
      assert.ok(postingFixture,sourceLabel+" source posting fixture maps to "+fixture.sourceType+" journal");
      const postingBefore = await db.unsafe(
        "select id::text as id,organization_id::text as organization_id,source_type,source_id::text as source_id," +
          "posting_kind,journal_entry_id::text as journal_entry_id,source_amount::text as source_amount,source_currency," +
          "receivable_account_id::text as receivable_account_id,revenue_account_id::text as revenue_account_id," +
          "tax_account_id::text as tax_account_id,settlement_account_id::text as settlement_account_id," +
          "idempotency_key::text as idempotency_key,payload_fingerprint,reversal_reason,created_by_profile_id::text as created_by_profile_id " +
        "from public.accounting_customer_source_postings where organization_id=$1::uuid and journal_entry_id=$2::uuid",
        [orgId,fixture.id],
      );
      assert.equal(postingBefore.length,1,sourceLabel+" "+fixture.sourceType+" posting evidence exists");
      await expectFailure(
        sourceLabel+" cannot mutate APP_ONLY "+fixture.sourceType+" accounting source-posting evidence",
        db.unsafe(
          "update public.accounting_customer_source_postings set payload_fingerprint=payload_fingerprint " +
          "where organization_id=$1::uuid and journal_entry_id=$2::uuid",
          [orgId,fixture.id],
        ),
        "55000",
        "active APP_ONLY financial source",
      );
      await expectFailure(
        sourceLabel+" cannot delete APP_ONLY "+fixture.sourceType+" accounting source-posting evidence",
        db.unsafe(
          "delete from public.accounting_customer_source_postings " +
          "where organization_id=$1::uuid and journal_entry_id=$2::uuid",
          [orgId,fixture.id],
        ),
        "55000",
        "active APP_ONLY financial source",
      );
      const postingAfter = await db.unsafe(
        "select id::text as id,organization_id::text as organization_id,source_type,source_id::text as source_id," +
          "posting_kind,journal_entry_id::text as journal_entry_id,source_amount::text as source_amount,source_currency," +
          "receivable_account_id::text as receivable_account_id,revenue_account_id::text as revenue_account_id," +
          "tax_account_id::text as tax_account_id,settlement_account_id::text as settlement_account_id," +
          "idempotency_key::text as idempotency_key,payload_fingerprint,reversal_reason,created_by_profile_id::text as created_by_profile_id " +
        "from public.accounting_customer_source_postings where organization_id=$1::uuid and journal_entry_id=$2::uuid",
        [orgId,fixture.id],
      );
      assert.deepEqual(postingAfter,postingBefore,
        sourceLabel+" denied source-posting CRUD preserves the exact evidence row");
    }
  }

  const appOnlyCustomer360 = await rpc(managerDb,
    "select public.get_staff_customer_360($1::uuid) as result",
    [customerId]);
  assert.equal(appOnlyCustomer360.customer.id, customerId,
    "APP_ONLY Customer 360 returns the scoped customer");
  assert.ok(Array.isArray(appOnlyCustomer360.finance_by_currency),
    "APP_ONLY Customer 360 returns its currency-separated finance projection");

  const appOnlyStaffInvoiceRows = await managerDb.unsafe(
    "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
    [sourceTestInvoiceId, orgId, customerId],
  );
  const appOnlyStaffInvoiceItemRows = await managerDb.unsafe(
    "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
    [sourceTestInvoiceItemId, sourceTestInvoiceId],
  );
  assert.equal(appOnlyStaffInvoiceRows.length, 1,
    "finance staff can read APP_ONLY invoice metadata inside their active tenant");
  assert.equal(appOnlyStaffInvoiceItemRows.length, 1,
    "finance staff can read APP_ONLY invoice line metadata inside their active tenant");

  const appOnlyReceiptOptions = await rpc(accountantDb,
    "select public.get_customer_payment_receipt_print_options(100,0) as result");
  assert.ok(appOnlyReceiptOptions.receipts.some(row => row.id === sourceTestReceiptId),
    "APP_ONLY receipt selector includes the saved receipt");

  // The SECURITY DEFINER staff receipt-page RPC bypasses RLS, so it must lock
  // every eligible source binding itself before composing the cross-customer page.
  await accountantDb.begin(async tx => {
    await setIdentity(tx, accountant.auth_user_id, accountant.email);
    const lockedReceiptPage = await rpc(tx,
      "select public.get_customer_payment_receipt_print_options(100,0) as result");
    assert.ok(lockedReceiptPage.receipts.some(row => row.id === sourceTestReceiptId),
      "staff receipt page returns APP_ONLY receipt while holding eligible source bindings");
    await expectFailure(
      "staff receipt page source snapshot blocks concurrent cutover",
      db.unsafe(
        "select 1 from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId, customerId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });

  // Direct finance staff receipt-history reads must hold the source binding just
  // like invoice RLS, receipt print and statement RPCs do.
  await accountantDb.begin(async tx => {
    await setIdentity(tx, accountant.auth_user_id, accountant.email);
    const lockedReceipts = await tx.unsafe(
      "select id from public.customer_payment_receipts " +
      "where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
      [sourceTestReceiptId, orgId, customerId],
    );
    assert.equal(lockedReceipts.length, 1,
      "finance staff RLS receipt read returns the APP_ONLY receipt");
    await expectFailure(
      "direct finance receipt RLS read blocks an exclusive source cutover until its transaction ends",
      db.unsafe(
        "select 1 from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId, customerId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });
  const appOnlyReceiptPrint = await rpc(accountantDb,
    "select public.get_staff_customer_payment_receipt_print_data($1::uuid) as result",
    [sourceTestReceiptId],
  );
  assert.equal(appOnlyReceiptPrint.receipt.id, sourceTestReceiptId,
    "APP_ONLY receipt print returns the saved receipt");
  assert.equal(appOnlyReceiptPrint.allocations.length, 2,
    "APP_ONLY receipt print reconciles both saved invoice allocations");
  const staffPrintedAllocationTotal = appOnlyReceiptPrint.allocations.reduce(
    (sum, allocation) => sum + Number(allocation.amount), 0,
  );
  assert.equal(staffPrintedAllocationTotal, Number(appOnlyReceiptPrint.receipt.total_amount),
    "staff print DTO amounts must reconcile exactly to the saved receipt header");

  const customerReceiptOptions = await rpc(customerDb,
    "select public.get_my_customer_payment_receipt_print_options(50,0) as result");
  assert.equal(customerReceiptOptions.limit, 50);
  assert.equal(customerReceiptOptions.offset, 0);
  assert.ok(customerReceiptOptions.receipts.some(row => row.id === sourceTestReceiptId),
    "APP_ONLY customer can list the saved receipt belonging to its own account");
  assert.ok(customerReceiptOptions.receipts.every(row => row.customer_code === customers[0].customer_code),
    "customer receipt selector is scoped to the authenticated customer");
  const customerReceiptPrint = await rpc(customerDb,
    "select public.get_my_customer_payment_receipt_print_data($1::uuid) as result",
    [sourceTestReceiptId]);
  assert.equal(customerReceiptPrint.receipt.id, sourceTestReceiptId);
  assert.equal(customerReceiptPrint.receipt.allocation_count, 2);
  assert.equal(customerReceiptPrint.customer.id, customerId);
  assert.equal(customerReceiptPrint.customer.customer_code, customers[0].customer_code,
    "customer print DTO is bound to the resolved customer account code");

  assert.equal(customerReceiptPrint.allocations.length, 2,
    "customer print returns both verified saved invoice allocations");
  const printedAllocationTotal = customerReceiptPrint.allocations.reduce(
    (sum, allocation) => sum + Number(allocation.amount), 0,
  );
  assert.equal(printedAllocationTotal, Number(customerReceiptPrint.receipt.total_amount),
    "the exact printed allocation DTO must sum to the saved receipt total");
  assert.deepEqual(Object.keys(customerReceiptPrint.customer).sort(),
    ["business_name","contact_name","customer_code","id"].sort(),
    "customer print DTO excludes profile, tenant and internal identity fields");
  assert.equal(customerReceiptPrint.receipt.reference, "FIN-SOURCE-RECEIPT");

  const customerReceiptRpcPrivileges = await db.unsafe(
    "select " +
      "has_function_privilege('authenticated','public.get_my_customer_payment_receipt_print_options(integer,integer)','EXECUTE') as auth_options," +
      "has_function_privilege('anon','public.get_my_customer_payment_receipt_print_options(integer,integer)','EXECUTE') as anon_options," +
      "has_function_privilege('authenticated','public.get_my_customer_payment_receipt_print_data(uuid)','EXECUTE') as auth_print," +
      "has_function_privilege('anon','public.get_my_customer_payment_receipt_print_data(uuid)','EXECUTE') as anon_print," +
      "(select prosecdef from pg_catalog.pg_proc where oid='public.get_my_customer_payment_receipt_print_options(integer,integer)'::regprocedure) as options_security_definer," +
      "(select prosecdef from pg_catalog.pg_proc where oid='public.get_my_customer_payment_receipt_print_data(uuid)'::regprocedure) as print_security_definer",
  );
  assert.equal(customerReceiptRpcPrivileges[0].auth_options, true);
  assert.equal(customerReceiptRpcPrivileges[0].auth_print, true);
  assert.equal(customerReceiptRpcPrivileges[0].anon_options, false);
  assert.equal(customerReceiptRpcPrivileges[0].anon_print, false);
  assert.equal(customerReceiptRpcPrivileges[0].options_security_definer, true);
  assert.equal(customerReceiptRpcPrivileges[0].print_security_definer, true);

  const receiptPrintFunctionDefinitions = await db.unsafe(
    "select " +
      "pg_catalog.pg_get_functiondef('public.get_my_customer_payment_receipt_print_data(uuid)'::regprocedure) as customer_print," +
      "pg_catalog.pg_get_functiondef('public.get_staff_customer_payment_receipt_print_data(uuid)'::regprocedure) as staff_print," +
      "pg_catalog.pg_get_functiondef('public.get_customer_payment_receipt_print_options(integer,integer)'::regprocedure) as staff_options",
  );
  const customerPrintDefinition = receiptPrintFunctionDefinitions[0].customer_print.toLowerCase();
  const staffPrintDefinition = receiptPrintFunctionDefinitions[0].staff_print.toLowerCase();
  assert.ok(customerPrintDefinition.includes("for update"),
    "customer receipt print must take the parent receipt row lock");
  assert.ok(customerPrintDefinition.includes("receipt_allocations as materialized"),
    "customer print must validate and render one materialized allocation snapshot");
  assert.ok(staffPrintDefinition.includes("for update"),
    "staff receipt print must take the parent receipt row lock");
  assert.ok(staffPrintDefinition.includes("staff_receipt_allocations as materialized"),
    "staff print must validate and render one materialized allocation snapshot");
  const staffOptionsDefinition = receiptPrintFunctionDefinitions[0].staff_options.toLowerCase();
  assert.ok(staffOptionsDefinition.includes("scoped_receipts as materialized"),
    "staff receipt pagination must compute total and rows from one materialized snapshot");
  assert.ok(staffOptionsDefinition.includes("page_receipts as materialized"),
    "staff receipt pagination must materialize a stable ordered page from the scoped snapshot");

  await expectFailure(
    "customer receipt history rejects an out-of-range page limit",
    rpc(customerDb, "select public.get_my_customer_payment_receipt_print_options(101,0) as result"),
    "22023",
    "limit of 1..100",
  );
  assert.ok(!(await rpc(foreignCustomerDb,
    "select public.get_my_customer_payment_receipt_print_options(50,0) as result"))
    .receipts.some(row => row.id === sourceTestReceiptId),
    "another tenant's customer receipt never appears in the foreign customer's selector");
  await expectFailure(
    "another tenant's customer cannot print this customer's receipt",
    rpc(foreignCustomerDb,
      "select public.get_my_customer_payment_receipt_print_data($1::uuid) as result",
      [sourceTestReceiptId]),
    "P0002",
    "not found for this account",
  );

  // Prove the print RPC keeps the APP_ONLY binding locked until its transaction ends.
  await customerDb.begin(async tx => {
    await setIdentity(tx, customerProfile.auth_user_id, customerProfile.email);
    const lockedPrint = await rpc(tx,
      "select public.get_my_customer_payment_receipt_print_data($1::uuid) as result",
      [sourceTestReceiptId]);
    assert.equal(lockedPrint.receipt.id, sourceTestReceiptId);
    await expectFailure(
      "source cutover cannot take an exclusive binding lock during customer receipt printing",
      db.unsafe(
        "select 1 from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId, customerId],
      ),
      "55P03",
    );
    await expectFailure(
      "customer receipt print holds the saved receipt header against concurrent mutation",
      db.unsafe(
        "select id from public.customer_payment_receipts where id=$1::uuid for update nowait",
        [sourceTestReceiptId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
    // A new customer_payments row must validate its receipt foreign key using KEY SHARE.
    // The print transaction's FOR UPDATE receipt lock must reject that reference,
    // or a phantom allocation could appear after the reconciled DTO was assembled.
    await expectFailure(
      "customer receipt print rejects a concurrent FK KEY SHARE reference that could append a phantom allocation",
      db.unsafe(
        "select id from public.customer_payment_receipts where id=$1::uuid for key share nowait",
        [sourceTestReceiptId],
      ),
      "55P03",
      "could not obtain lock on row",
    );

    await expectFailure(
      "customer receipt print holds all existing allocation rows against concurrent mutation",
      db.unsafe(
        "select id from public.customer_payments where receipt_id=$1::uuid for update nowait",
        [sourceTestReceiptId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });

  // Staff print uses the same binding -> receipt -> allocations lock order.
  await managerDb.begin(async tx => {
    await setIdentity(tx, manager.auth_user_id, manager.email);
    const staffLockedPrint = await rpc(tx,
      "select public.get_staff_customer_payment_receipt_print_data($1::uuid) as result",
      [sourceTestReceiptId]);
    assert.equal(staffLockedPrint.receipt.id, sourceTestReceiptId);
    await expectFailure(
      "staff receipt printer blocks a concurrent FK KEY SHARE reference that could append a phantom allocation",
      db.unsafe(
        "select id from public.customer_payment_receipts where id=$1::uuid for key share nowait",
        [sourceTestReceiptId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
    await expectFailure(
      "staff receipt printer blocks concurrent allocation-row mutation",
      db.unsafe(
        "select id from public.customer_payments where receipt_id=$1::uuid for update nowait",
        [sourceTestReceiptId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });

  // A corrupt/missing allocation must not print. The fixture deletion rolls back.
  const rollbackMarker = "ROLLBACK_CUSTOMER_RECEIPT_ALLOCATION_FIXTURE";
  let allocationFixtureRolledBack = false;
  try {
    await db.begin(async tx => {
      const removed = await tx.unsafe(
        "delete from public.customer_payments where receipt_id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid and invoice_id=$4::uuid returning id",
        [sourceTestReceiptId, orgId, customerId, sourceTestSecondInvoiceId],
      );
      assert.equal(removed.length, 1, "one disposable receipt allocation is removed for the corruption test");
      await setIdentity(tx, customerProfile.auth_user_id, customerProfile.email);
      await expectFailure(
        "customer receipt printer rejects a missing invoice allocation",
        rpc(tx, "select public.get_my_customer_payment_receipt_print_data($1::uuid) as result", [sourceTestReceiptId]),
        "22023",
        "receipt allocations do not reconcile",
      );
      throw new Error(rollbackMarker);
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== rollbackMarker) throw error;
    allocationFixtureRolledBack = true;
  }
  assert.equal(allocationFixtureRolledBack, true, "receipt allocation corruption fixture is rolled back");
  const restoredReceiptAllocations = await db.unsafe(
    "select count(*)::integer as count from public.customer_payments where receipt_id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
    [sourceTestReceiptId, orgId, customerId],
  );
  assert.equal(restoredReceiptAllocations[0].count, 2, "the persisted receipt remains unchanged after the rejected print fixture");


  const appPaymentSourceDecision = await rpc(managerDb,
    "select public.staff_customer_app_only_financial_rows_read_allowed($1::uuid,$2::uuid) as result",
    [customerId, orgId]);
  assert.equal(appPaymentSourceDecision, true,
    "manager source guard permits APP_ONLY allocations inside the active organization");
  const paymentSourcePolicy = await db.unsafe(
    "select c.relrowsecurity,p.polpermissive,pg_catalog.pg_get_expr(p.polqual,p.polrelid) as predicate " +
      "from pg_catalog.pg_policy p join pg_catalog.pg_class c on c.oid=p.polrelid " +
      "join pg_catalog.pg_namespace n on n.oid=c.relnamespace " +
      "where n.nspname='public' and c.relname='customer_payments' and p.polname='customer_payment_financial_source_read_guard'",
  );
  assert.equal(paymentSourcePolicy.length, 1, "payment source restrictive policy must be installed");
  assert.equal(paymentSourcePolicy[0].relrowsecurity, true, "customer_payments RLS must be enabled");
  assert.equal(paymentSourcePolicy[0].polpermissive, false, "payment source policy must be restrictive");
  assert.ok(paymentSourcePolicy[0].predicate.includes("staff_customer_app_only_financial_rows_read_allowed"),
    "payment source policy must invoke the server-owned boolean guard");
  const statementAfterReceipt = await rpc(customerDb,
    "select public.get_customer_account_statement() as result");
  initialSummary = JSON.stringify(statementAfterReceipt.summary);

  const appOnlyInvoiceRows = await customerDb.unsafe(
    "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
    [sourceTestInvoiceId, orgId, customerId],
  );
  const appOnlyInvoiceItemRows = await customerDb.unsafe(
    // organization_id is intentionally not granted as a selectable invoice-line column;
    // own-invoice RLS scopes this lookup using the granted line and parent ids.
    "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
    [sourceTestInvoiceItemId, sourceTestInvoiceId],
  );
  assert.equal(appOnlyInvoiceRows.length, 1, "APP_ONLY customer can read a real own invoice row");
  assert.equal(appOnlyInvoiceItemRows.length, 1, "APP_ONLY customer can read a real own invoice line");

  const foreignInvoiceItemRows = await foreignCustomerDb.unsafe(
    "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
    [sourceTestInvoiceItemId, sourceTestInvoiceId],
  );
  assert.equal(foreignInvoiceItemRows.length, 0,
    "a customer from another organization cannot read the same invoice line despite authenticated SELECT grant");

  // Direct invoice and invoice-line RLS reads must hold the active source binding
  // FOR SHARE until the transaction ends. This serializes them with the exclusive
  // binding lock taken by Maker/Checker source cutover.
  await customerDb.begin(async tx => {
    await setIdentity(tx, customerProfile.auth_user_id, customerProfile.email);
    const lockedCustomerInvoices = await tx.unsafe(
      "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
      [sourceTestInvoiceId, orgId, customerId],
    );
    assert.equal(lockedCustomerInvoices.length, 1,
      "customer RLS invoice read returns the APP_ONLY invoice while holding its source binding");
    const lockedCustomerInvoiceItems = await tx.unsafe(
      "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
      [sourceTestInvoiceItemId, sourceTestInvoiceId],
    );
    assert.equal(lockedCustomerInvoiceItems.length, 1,
      "customer RLS invoice-line read returns the APP_ONLY line while holding its source binding");
    await expectFailure(
      "customer direct invoice RLS read blocks an exclusive source cutover until its transaction ends",
      db.unsafe(
        "select 1 from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId, customerId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });

  await managerDb.begin(async tx => {
    await setIdentity(tx, manager.auth_user_id, manager.email);
    const lockedStaffInvoices = await tx.unsafe(
      "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
      [sourceTestInvoiceId, orgId, customerId],
    );
    assert.equal(lockedStaffInvoices.length, 1,
      "finance staff RLS invoice read returns the APP_ONLY invoice");
    const lockedStaffInvoiceItems = await tx.unsafe(
      "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
      [sourceTestInvoiceItemId, sourceTestInvoiceId],
    );
    assert.equal(lockedStaffInvoiceItems.length, 1,
      "finance staff RLS invoice-line read returns the APP_ONLY line");
    await expectFailure(
      "staff direct invoice RLS read blocks an exclusive source cutover until its transaction ends",
      db.unsafe(
        "select 1 from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId, customerId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });

  const appOnlyInvoicePdf = await rpc(customerDb,
    "select public.get_customer_invoice_pdf($1::uuid) as result",
    [sourceTestInvoiceId],
  );
  assert.equal(appOnlyInvoicePdf.invoice.id, sourceTestInvoiceId, "APP_ONLY customer can print the own invoice document");
  const foreignResolver = await rpc(foreignCustomerDb, "select public.get_my_customer_financial_source() as result");
  assert.equal(foreignResolver.source_mode, "APP_ONLY");
  await rpc(foreignCustomerDb, "select public.get_customer_account_statement() as result");

  const directPrivileges = await managerDb.unsafe(
    "select pg_catalog.has_table_privilege('authenticated'::name,'public.customer_invoice_items'::text,'SELECT'::text) as invoice_item_select," +
      "pg_catalog.has_table_privilege('anon'::name,'public.customer_invoice_items'::text,'SELECT'::text) as anon_invoice_item_select," +
      "pg_catalog.has_table_privilege('authenticated'::name,'public.customer_financial_source_bindings'::text,'SELECT'::text) as binding_read," +
      "pg_catalog.has_table_privilege('authenticated'::name,'public.customer_financial_source_change_requests'::text,'SELECT'::text) as request_read," +
      "pg_catalog.has_table_privilege('authenticated'::name,'public.customer_financial_source_sync_evidence'::text,'SELECT'::text) as sync_read," +
      "pg_catalog.has_table_privilege('service_role'::name,'public.customer_financial_source_bindings'::text,'UPDATE'::text) as service_binding_update," +
      "pg_catalog.has_table_privilege('service_role'::name,'public.customer_financial_source_change_requests'::text,'UPDATE'::text) as service_request_update," +
      "pg_catalog.has_table_privilege('service_role'::name,'public.customer_financial_source_reconciliation_evidence'::text,'INSERT'::text) as service_evidence_insert," +
      "pg_catalog.has_table_privilege('service_role'::name,'public.customer_financial_source_sync_evidence'::text,'INSERT'::text) as service_sync_insert," +
      "pg_catalog.has_function_privilege('authenticated'::name,'public.record_customer_financial_source_sync(uuid,uuid,text,text,timestamp with time zone,text,integer,text[],text,text,text)'::text,'EXECUTE'::text) as sync_execute," +
      "pg_catalog.has_function_privilege('authenticated'::name,'public.record_customer_financial_source_reconciliation_evidence(uuid,timestamp with time zone,text,text,text[],jsonb,jsonb,text)'::text,'EXECUTE'::text) as evidence_execute," +
      "pg_catalog.has_function_privilege('service_role'::name,'public.record_customer_financial_source_sync(uuid,uuid,text,text,timestamp with time zone,text,integer,text[],text,text,text)'::text,'EXECUTE'::text) as service_sync_execute",
  );
  assert.equal(directPrivileges[0].invoice_item_select, true,
    "authenticated invoice-line reads are granted only behind the restrictive RLS policy");
  assert.equal(directPrivileges[0].anon_invoice_item_select, false,
    "anonymous callers cannot read invoice lines at the table privilege boundary");
  assert.equal(directPrivileges[0].binding_read, false, "authenticated roles cannot read source bindings directly");
  assert.equal(directPrivileges[0].request_read, false, "authenticated roles cannot read source requests directly");
  assert.equal(directPrivileges[0].sync_read, false, "authenticated roles cannot read provider sync evidence directly");
  assert.equal(directPrivileges[0].service_binding_update, false, "service role cannot directly mutate customer source bindings");
  assert.equal(directPrivileges[0].service_request_update, false, "service role cannot directly mutate source change requests");
  assert.equal(directPrivileges[0].service_evidence_insert, false, "service role cannot directly insert reconciliation evidence");
  assert.equal(directPrivileges[0].service_sync_insert, false, "service role cannot directly insert sync evidence");
  assert.equal(directPrivileges[0].sync_execute, false, "authenticated roles cannot call provider sync writer"); // PostgreSQL rejects at EXECUTE ACL before entering the RPC body.
  assert.equal(directPrivileges[0].evidence_execute, false, "authenticated roles cannot call provider evidence writer");
  assert.equal(directPrivileges[0].service_sync_execute, true, "service role can use the scoped sync RPC");
  const oldSyncSignature = await managerDb.unsafe("select to_regprocedure('public.record_customer_financial_source_sync(uuid,uuid,text,text,timestamp with time zone,text,integer,text[],text)') is null as absent");
  assert.equal(oldSyncSignature[0].absent, true, "legacy unscoped sync signature is absent");
  const invoiceGuardPrivileges = await managerDb.unsafe(
    "select has_function_privilege('authenticated','public.customer_app_only_invoice_read_allowed(uuid,uuid)','EXECUTE') as helper_execute",
  );
  assert.equal(invoiceGuardPrivileges[0].helper_execute, true, "authenticated users can only call the boolean-only invoice source guard");


  const invoiceSourcePolicies = await db.unsafe(
    "select p.polname,p.polpermissive,pg_catalog.pg_get_expr(p.polqual,p.polrelid) as predicate " +
      "from pg_catalog.pg_policy p join pg_catalog.pg_class c on c.oid=p.polrelid " +
      "join pg_catalog.pg_namespace n on n.oid=c.relnamespace " +
      "where n.nspname='public' and p.polname in ('customer_invoice_financial_source_read_guard','customer_invoice_item_financial_source_read_guard')",
  );
  assert.equal(invoiceSourcePolicies.length, 2, "both direct invoice and line reads require source guards");
  assert.ok(invoiceSourcePolicies.every(policy => policy.polpermissive === false), "invoice source guards must be RESTRICTIVE");
  assert.ok(invoiceSourcePolicies.every(policy => policy.predicate.includes("customer_app_only_invoice_read_allowed")), "invoice source policies must use the scoped source predicate");
  assert.ok(invoiceSourcePolicies.every(policy => policy.predicate.includes("staff_customer_app_only_financial_rows_read_allowed")), "invoice source policies must restrict staff reads to the active APP_ONLY source");
  assert.ok(invoiceSourcePolicies.every(policy => policy.predicate.includes("current_organization_id()")), "staff invoice read exception must remain scoped to the active organization");


  // Persist one real APP_ONLY return-credit memo and its general-ledger journal
  // before source cutover. The journal header and lines are separate mutation
  // surfaces and must be guarded independently from the memo/posting link.
  const sourceTestCreditMemoRequestId = randomUUID();
  const sourceTestCreditMemoRequestItemId = randomUUID();
  const sourceTestCreditMemoId = randomUUID();
  const sourceTestCreditMemoIdempotencyKey = randomUUID();
  const sourceTestCreditMemoJournalId = randomUUID();
  const sourceTestCreditMemoReversalJournalId = randomUUID();
  await db.unsafe(
    "insert into public.customer_return_requests(" +
      "id,organization_id,customer_id,order_id,request_number,status,reason,requested_by,idempotency_key,payload_fingerprint" +
    ") values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text,'submitted','other',$6::uuid,$7::text,$8::text)",
    [
      sourceTestCreditMemoRequestId,orgId,customerId,sourceTestSecondOrderId,
      "FIN-SOURCE-RETURN-"+randomUUID().slice(0,8).toUpperCase(),
      customerProfile.id,randomUUID(),"1".repeat(32),
    ],
  );
  await db.unsafe(
    "insert into public.customer_return_request_items(" +
      "id,organization_id,return_request_id,order_item_id,product_id,item_code_snapshot," +
      "product_name_snapshot,unit_snapshot,requested_quantity" +
    ") values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,'FIN-SOURCE-RETURN-001'," +
      "'Financial source return fixture','piece',1.000)",
    [
      sourceTestCreditMemoRequestItemId,orgId,sourceTestCreditMemoRequestId,
      sourceTestSecondOrderItemId,sourceTestReturnProductId,
    ],
  );
  await db.unsafe(
    "insert into public.customer_return_credit_memos(" +
      "id,organization_id,return_request_id,invoice_id,customer_id,memo_number,status,currency," +
      "subtotal_amount,tax_amount,total_amount,idempotency_key,payload_fingerprint,created_by_profile_id" +
    ") values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::text,'draft','YER',1.00,0,1.00,$7::uuid,$8::text,$9::uuid)",
    [
      sourceTestCreditMemoId,orgId,sourceTestCreditMemoRequestId,sourceTestSecondInvoiceId,customerId,
      "FIN-SOURCE-CM-"+randomUUID().slice(0,8).toUpperCase(),
      sourceTestCreditMemoIdempotencyKey,"2".repeat(32),accountant.id,
    ],
  );
  const sourceTestCreditMemoItems = await db.unsafe(
    "insert into public.customer_return_credit_memo_items(" +
      "id,organization_id,credit_memo_id,return_request_item_id,invoice_item_id,order_item_id," +
      "product_id,item_code_snapshot,description_snapshot,unit_snapshot,returned_quantity,credited_subtotal" +
    ") values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::uuid,$7::uuid," +
      "'FIN-SOURCE-RETURN-001','Financial source return fixture','piece',1.000,1.00) returning id",
    [
      randomUUID(),orgId,sourceTestCreditMemoId,sourceTestCreditMemoRequestItemId,
      sourceTestSecondInvoiceItemId,sourceTestSecondOrderItemId,sourceTestReturnProductId,
    ],
  );
  assert.equal(sourceTestCreditMemoItems.length, 1, "financial-source credit memo must have one source-linked item line");
  await db.unsafe(
    "insert into public.accounting_journal_entries(" +
      "id,organization_id,entry_date,description,source_type,source_reference,status," +
      "idempotency_key,payload_fingerprint,created_by_profile_id" +
    ") values($1::uuid,$2::uuid,(statement_timestamp() at time zone 'UTC')::date,$3::text," +
      "'customer_return_credit_memo',$4::text,'draft',$5::uuid,$6::text,$7::uuid)",
    [
      sourceTestCreditMemoJournalId,orgId,"Financial-source journal acceptance fixture",
      sourceTestCreditMemoId,randomUUID(),"3".repeat(32),manager.id,
    ],
  );
  await db.unsafe(
    "insert into public.accounting_journal_lines(" +
      "organization_id,journal_entry_id,line_number,account_id,debit,credit,memo" +
    ") values($1::uuid,$2::uuid,1,$3::uuid,1.00,0.00,'Financial-source source-bound journal line fixture')",
    [orgId,sourceTestCreditMemoJournalId,returnReceivableAccountId],
  );

  await db.unsafe(
    "insert into public.accounting_journal_entries(" +
      "id,organization_id,entry_date,description,source_type,source_reference,status," +
      "idempotency_key,payload_fingerprint,created_by_profile_id" +
    ") values($1::uuid,$2::uuid,(statement_timestamp() at time zone 'UTC')::date,$3::text," +
      "'adjustment',$4::text,'draft',$5::uuid,$6::text,$7::uuid)",
    [
      sourceTestCreditMemoReversalJournalId,orgId,"Financial-source credit memo reversal journal fixture",
      "customer-return-credit-memo-reversal:"+sourceTestCreditMemoId,
      randomUUID(),"5".repeat(32),manager.id,
    ],
  );
  await db.unsafe(
    "insert into public.accounting_journal_lines(" +
      "organization_id,journal_entry_id,line_number,account_id,debit,credit,memo" +
    ") values($1::uuid,$2::uuid,1,$3::uuid,1.00,0.00,'Financial-source source-bound reversal line fixture')",
    [orgId,sourceTestCreditMemoReversalJournalId,returnReceivableAccountId],
  );

  const sourceBoundCustomerJournalIds = [
    sourceTestInvoiceJournalId,
    sourceTestPaymentJournalId,
    sourceTestCreditMemoJournalId,
    sourceTestCreditMemoReversalJournalId,
  ];
  const appOnlyJournalHeaders = await managerDb.unsafe(
    "select id::text as id from public.accounting_journal_entries " +
    "where organization_id=$1::uuid and id=any($2::uuid[]) order by id",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.deepEqual(appOnlyJournalHeaders.map(row=>row.id).sort(),[...sourceBoundCustomerJournalIds].sort(),
    "finance staff can read all four APP_ONLY customer journal source types");
  const appOnlyJournalLines = await managerDb.unsafe(
    "select journal_entry_id::text as journal_entry_id from public.accounting_journal_lines " +
    "where organization_id=$1::uuid and journal_entry_id=any($2::uuid[]) order by journal_entry_id",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.equal(appOnlyJournalLines.length,4,
    "finance staff can read source-bound journal lines while APP_ONLY");
  const appOnlyCustomerPostingRows = await managerDb.unsafe(
    "select id::text as id,source_type from public.accounting_customer_source_postings " +
    "where organization_id=$1::uuid and source_id=any($2::uuid[]) order by source_type",
    [orgId,[sourceTestInvoiceId,sourceTestSinglePaymentId]],
  );
  assert.equal(appOnlyCustomerPostingRows.length,2,
    "finance staff can read both APP_ONLY customer invoice/payment posting-evidence rows");
  const appOnlyReturnCreditRows = await managerDb.unsafe(
    "select id::text as id from public.customer_return_credit_memos " +
    "where organization_id=$1::uuid and id=$2::uuid",
    [orgId,sourceTestCreditMemoId],
  );
  assert.equal(appOnlyReturnCreditRows.length,1,
    "finance staff can read the APP_ONLY return-credit memo header");

  const sourceReadPolicies = await db.unsafe(
    "select p.polname,p.polpermissive from pg_catalog.pg_policy p " +
    "join pg_catalog.pg_class c on c.oid=p.polrelid " +
    "join pg_catalog.pg_namespace n on n.oid=c.relnamespace " +
    "where n.nspname='public' and p.polname in (" +
      "'accounting_journal_entries_customer_source_read_guard'," +
      "'accounting_journal_lines_customer_source_read_guard'," +
      "'accounting_customer_source_postings_customer_source_read_guard'," +
      "'customer_return_credit_memos_customer_source_read_guard'," +
      "'customer_return_credit_memo_items_customer_source_read_guard'," +
      "'accounting_return_credit_memo_postings_customer_source_read_guard'," +
      "'accounting_return_credit_memo_reversals_customer_source_read_guard')",
  );
  assert.equal(sourceReadPolicies.length,7,
    "all seven customer-ledger journal, posting and credit-memo tables have source read guards");
  assert.ok(sourceReadPolicies.every(policy=>policy.polpermissive===false),
    "all customer source read guards are RESTRICTIVE and cannot be ORed away by existing permissive finance policies");
  async function assertCreditMemoJournalWritesDenied(sourceLabel) {
    const headerBefore = await db.unsafe(
      "select organization_id::text as organization_id,source_type,source_reference,status,description " +
      "from public.accounting_journal_entries where id=$1::uuid and organization_id=$2::uuid",
      [sourceTestCreditMemoJournalId,orgId],
    );
    assert.equal(headerBefore.length,1,sourceLabel+" source-bound journal header fixture exists");
    await expectFailure(
      sourceLabel+" source cannot mutate an APP_ONLY return-credit journal header",
      db.unsafe(
        "update public.accounting_journal_entries set description=description " +
        "where id=$1::uuid and organization_id=$2::uuid",
        [sourceTestCreditMemoJournalId,orgId],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    const headerAfter = await db.unsafe(
      "select organization_id::text as organization_id,source_type,source_reference,status,description " +
      "from public.accounting_journal_entries where id=$1::uuid and organization_id=$2::uuid",
      [sourceTestCreditMemoJournalId,orgId],
    );
    assert.deepEqual(headerAfter,headerBefore,
      sourceLabel+" rejected journal-header mutation leaves source, status and description unchanged");

    const lineBefore = await db.unsafe(
      "select organization_id::text as organization_id,journal_entry_id::text as journal_entry_id," +
        "line_number,account_id::text as account_id,debit::text as debit,credit::text as credit,memo " +
      "from public.accounting_journal_lines where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
      [orgId,sourceTestCreditMemoJournalId],
    );
    assert.equal(lineBefore.length,1,sourceLabel+" source-bound journal line fixture exists");
    await expectFailure(
      sourceLabel+" source cannot mutate an APP_ONLY return-credit journal line",
      db.unsafe(
        "update public.accounting_journal_lines set memo=memo " +
        "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
        [orgId,sourceTestCreditMemoJournalId],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    const lineAfter = await db.unsafe(
      "select organization_id::text as organization_id,journal_entry_id::text as journal_entry_id," +
        "line_number,account_id::text as account_id,debit::text as debit,credit::text as credit,memo " +
      "from public.accounting_journal_lines where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
      [orgId,sourceTestCreditMemoJournalId],
    );

    await expectFailure(
      sourceLabel+" source cannot insert a second APP_ONLY return-credit journal header",
      db.unsafe(
        "insert into public.accounting_journal_entries(" +
          "id,organization_id,entry_date,description,source_type,source_reference,status," +
          "idempotency_key,payload_fingerprint,created_by_profile_id" +
        ") values($1::uuid,$2::uuid,(statement_timestamp() at time zone 'UTC')::date,$3::text," +
          "'customer_return_credit_memo',$4::text,'draft',$5::uuid,$6::text,$7::uuid)",
        [randomUUID(),orgId,"Blocked external-source duplicate journal header",sourceTestCreditMemoId,randomUUID(),"4".repeat(32),manager.id],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    await expectFailure(
      sourceLabel+" source cannot insert another APP_ONLY return-credit journal line",
      db.unsafe(
        "insert into public.accounting_journal_lines(" +
          "organization_id,journal_entry_id,line_number,account_id,debit,credit,memo" +
        ") values($1::uuid,$2::uuid,2,$3::uuid,1.00,0.00,'Blocked external-source journal line')",
        [orgId,sourceTestCreditMemoJournalId,returnReceivableAccountId],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    await expectFailure(
      sourceLabel+" source cannot delete an APP_ONLY return-credit journal line",
      db.unsafe(
        "delete from public.accounting_journal_lines " +
        "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
        [orgId,sourceTestCreditMemoJournalId],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    await expectFailure(
      sourceLabel+" source cannot delete an APP_ONLY return-credit journal header",
      db.unsafe(
        "delete from public.accounting_journal_entries " +
        "where id=$1::uuid and organization_id=$2::uuid",
        [sourceTestCreditMemoJournalId,orgId],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    const journalCountsAfterDeniedCrud = await db.unsafe(
      "select (select count(*)::integer from public.accounting_journal_entries " +
        "where id=$1::uuid and organization_id=$2::uuid) as header_count," +
      "(select count(*)::integer from public.accounting_journal_lines " +
        "where organization_id=$2::uuid and journal_entry_id=$1::uuid) as line_count",
      [sourceTestCreditMemoJournalId,orgId],
    );
    assert.equal(journalCountsAfterDeniedCrud[0].header_count,1,
      sourceLabel+" denied CRUD leaves exactly one source-bound journal header");
    assert.equal(journalCountsAfterDeniedCrud[0].line_count,1,
      sourceLabel+" denied CRUD leaves exactly one source-bound journal line");
    assert.deepEqual(lineAfter,lineBefore,
      sourceLabel+" rejected journal-line mutation preserves account and debit/credit values");

    const reversalHeaderBefore = await db.unsafe(
      "select organization_id::text as organization_id,source_type,source_reference,status,description " +
      "from public.accounting_journal_entries where id=$1::uuid and organization_id=$2::uuid",
      [sourceTestCreditMemoReversalJournalId,orgId],
    );
    assert.equal(reversalHeaderBefore.length,1,
      sourceLabel+" source-bound reversal journal header fixture exists");
    await expectFailure(
      sourceLabel+" source cannot mutate an APP_ONLY return-credit reversal journal header",
      db.unsafe(
        "update public.accounting_journal_entries set description=description " +
        "where id=$1::uuid and organization_id=$2::uuid",
        [sourceTestCreditMemoReversalJournalId,orgId],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    const reversalHeaderAfter = await db.unsafe(
      "select organization_id::text as organization_id,source_type,source_reference,status,description " +
      "from public.accounting_journal_entries where id=$1::uuid and organization_id=$2::uuid",
      [sourceTestCreditMemoReversalJournalId,orgId],
    );
    assert.deepEqual(reversalHeaderAfter,reversalHeaderBefore,
      sourceLabel+" denied reversal-header mutation preserves source identity and status");

    const reversalLineBefore = await db.unsafe(
      "select organization_id::text as organization_id,journal_entry_id::text as journal_entry_id," +
        "line_number,account_id::text as account_id,debit::text as debit,credit::text as credit,memo " +
      "from public.accounting_journal_lines where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
      [orgId,sourceTestCreditMemoReversalJournalId],
    );
    assert.equal(reversalLineBefore.length,1,sourceLabel+" source-bound reversal line fixture exists");
    await expectFailure(
      sourceLabel+" source cannot mutate an APP_ONLY return-credit reversal journal line",
      db.unsafe(
        "update public.accounting_journal_lines set memo=memo " +
        "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
        [orgId,sourceTestCreditMemoReversalJournalId],
      ),
      "55000",
      "active APP_ONLY financial source",
    );
    const reversalLineAfter = await db.unsafe(
      "select organization_id::text as organization_id,journal_entry_id::text as journal_entry_id," +
        "line_number,account_id::text as account_id,debit::text as debit,credit::text as credit,memo " +
      "from public.accounting_journal_lines where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
      [orgId,sourceTestCreditMemoReversalJournalId],
    );
    assert.deepEqual(reversalLineAfter,reversalLineBefore,
      sourceLabel+" denied reversal-line mutation preserves account and debit/credit values");
  }



  await db.begin(async tx => {
    await tx.unsafe(
      "update public.accounting_journal_lines set memo=memo " +
      "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
      [orgId,sourceTestInvoiceJournalId],
    );
    await expectFailure(
      "invoice journal-line mutation holds the customer binding against concurrent cutover",
      bindingLockProbeDb.unsafe(
        "select 1 from public.customer_financial_source_bindings " +
        "where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId,customerId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });
  await db.begin(async tx => {
    await tx.unsafe(
      "update public.accounting_journal_lines set memo=memo " +
      "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
      [orgId,sourceTestPaymentJournalId],
    );
    await expectFailure(
      "payment journal-line mutation holds the customer binding against concurrent cutover",
      bindingLockProbeDb.unsafe(
        "select 1 from public.customer_financial_source_bindings " +
        "where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId,customerId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });

  await db.begin(async tx => {
    await tx.unsafe(
      "update public.accounting_journal_lines set memo=memo " +
      "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1",
      [orgId,sourceTestCreditMemoJournalId],
    );
    await expectFailure(
      "source-bound credit-memo journal-line write holds the customer binding against concurrent cutover",
      bindingLockProbeDb.unsafe(
        "select 1 from public.customer_financial_source_bindings " +
        "where organization_id=$1::uuid and customer_id=$2::uuid for update nowait",
        [orgId,customerId],
      ),
      "55P03",
      "could not obtain lock on row",
    );
  });

  const idempotencyKey = randomUUID() + randomUUID();
  const requestArgs = [customerId, "ONYX", "ONYX-CUST-0001", "Verified migration to Onyx customer ledger", idempotencyKey, 1, "ONYX-COMPANY-01", "ONYX-BRANCH-01"];
  const concurrentRequests = await Promise.all([
    requestSource(managerDb, ...requestArgs),
    requestSource(managerRetryDb, ...requestArgs),
  ]);
  const requestIds = [...new Set(concurrentRequests.map(item => item.request_id))];
  assert.equal(requestIds.length, 1, "concurrent exact retries must resolve to one source-change request");
  assert.ok(concurrentRequests.some(item => item.replayed === true), "one concurrent duplicate must replay the request");
  const requestId = requestIds[0];
  assert.ok(concurrentRequests.every(item => item.status === "pending_reconciliation"));
  const pendingRequestHistory = await rpc(managerDb,
    "select public.get_customer_financial_source_change_history($1::uuid,10) as result",
    [customerId]);
  assert.ok(Array.isArray(pendingRequestHistory.records));
  const pendingRequestRecord = pendingRequestHistory.records.find(item => item.request_id === requestId);
  assert.ok(pendingRequestRecord, "maker can retrieve the newly created source-change request after refresh");
  assert.equal(pendingRequestRecord.status, "pending_reconciliation");
  assert.equal(pendingRequestRecord.target_source_mode, "ONYX");
  assert.equal(pendingRequestRecord.reason, "Verified migration to Onyx customer ledger");
  assert.equal(pendingRequestRecord.reconciliation_result, null);
  assert.equal(pendingRequestRecord.can_review, false,
    "maker cannot review their own source-change request even when the actor has finance request capability");
  const requestIdentityBefore = await db.unsafe(
    "select id::text,organization_id::text,customer_id::text,current_source_mode,target_source_mode," +
    "target_external_account_ref,target_company_external_ref,target_branch_external_ref," +
    "expected_binding_revision,idempotency_key,request_fingerprint,reason,requested_by::text," +
    "requested_at,status,latest_evidence_id::text from public.customer_financial_source_change_requests " +
    "where id=$1::uuid",
    [requestId],
  );
  assert.equal(requestIdentityBefore.length,1,
    "one source-change request audit identity exists after creation");
  await expectFailure(
    "source-change request target and reason cannot be rewritten",
    db.unsafe(
      "update public.customer_financial_source_change_requests " +
      "set target_source_mode='MUTAKAMEL',reason=reason || ' TAMPERED' where id=$1::uuid",
      [requestId],
    ),
    "55000",
    "identity and intent are immutable",
  );
  await expectFailure(
    "source-change request audit row cannot be deleted",
    db.unsafe(
      "delete from public.customer_financial_source_change_requests where id=$1::uuid",
      [requestId],
    ),
    "55000",
    "cannot be deleted",
  );
  const requestIdentityAfter = await db.unsafe(
    "select id::text,organization_id::text,customer_id::text,current_source_mode,target_source_mode," +
    "target_external_account_ref,target_company_external_ref,target_branch_external_ref," +
    "expected_binding_revision,idempotency_key,request_fingerprint,reason,requested_by::text," +
    "requested_at,status,latest_evidence_id::text from public.customer_financial_source_change_requests " +
    "where id=$1::uuid",
    [requestId],
  );
  assert.deepEqual(requestIdentityAfter,requestIdentityBefore,
    "rejected request rewrite/delete leaves immutable request identity and workflow state unchanged");
  await expectFailure(
    "finance source history cannot cross tenant boundaries",
    rpc(managerDb,
      "select public.get_customer_financial_source_change_history($1::uuid,10) as result",
      [foreignCustomerId]),
    "42501",
    "outside the active finance organization",
  );
  await expectFailure(
    "cursor source history cannot cross tenant boundaries",
    rpc(managerDb,
      "select public.get_customer_financial_source_change_history_page(" +
        "$1::uuid,10,NULL::timestamptz,NULL::uuid) as result",
      [foreignCustomerId]),
    "42501",
    "outside the active finance organization",
  );
  await expectFailure(
    "customer cannot read internal source-change approval history",
    rpc(customerDb,
      "select public.get_customer_financial_source_change_history($1::uuid,10) as result",
      [customerId]),
    "42501",
    "finance capability required",
  );
  await expectFailure(
    "customer cannot read the cursor source-history RPC",
    rpc(customerDb,
      "select public.get_customer_financial_source_change_history_page(" +
        "$1::uuid,10,NULL::timestamptz,NULL::uuid) as result",
      [customerId]),
    "42501",
    "finance capability required",
  );
  await expectFailure(
    "source-change history limit must remain bounded",
    rpc(managerDb,
      "select public.get_customer_financial_source_change_history($1::uuid,100) as result",
      [customerId]),
    "22023",
    "between 1 and 20",
  );

  await expectFailure(
    "same idempotency key with a different request payload",
    requestSource(managerDb, customerId, "ONYX", "ONYX-CUST-0001", "Different reason must not reuse key", idempotencyKey, 1, "ONYX-COMPANY-01", "ONYX-BRANCH-01"),
    "22023",
    "idempotency key",
  );
  await expectFailure(
    "finance request against a foreign-tenant customer",
    requestSource(managerDb, foreignCustomerId, "ONYX", "FOREIGN-CUST-0001", "cross tenant attempt", randomUUID() + randomUUID(), 1, "ONYX-COMPANY-01", "ONYX-BRANCH-01"),
    "42501",
    "outside the active finance organization",
  );
  await expectFailure(
    "customer attempting to change the source",
    requestSource(customerDb, customerId, "MUTAKAMEL", "MUT-CUST-0001", "customer cannot control ledger source", randomUUID() + randomUUID(), 1, "MUT-COMPANY-01", "MUT-BRANCH-01"),
    "42501",
    "capability required",
  );
  await expectFailure(
    "maker cannot approve their own change",
    reviewSource(managerDb, requestId, "approve", "self approval must be rejected"),
    "42501",
    "different from the requester",
  );
  const authenticatedEvidenceSql =
    "select public.record_customer_financial_source_reconciliation_evidence(" +
      "$1::uuid,now()-interval '1 minute',$2::text,'matched',ARRAY['YER'],'{}'::jsonb,$3::text::jsonb,'ERP-REF') as result";
  const authenticatedEvidenceArgs = [
    requestId,
    hash("authenticated-evidence"),
    JSON.stringify({ YER: { current_source_balance: "1.00", target_source_balance: "1.00" } }),
  ];
  await expectFailure(
    "authenticated finance user cannot execute the service-only provider evidence RPC",
    rpc(accountantDb, authenticatedEvidenceSql, authenticatedEvidenceArgs),
    "42501",
    "permission denied for function",
  );

  // Prove the function-level guard separately from its EXECUTE ACL: even a
  // service_role SQL session must not write evidence while carrying an
  // authenticated user's JWT context (auth.uid() remains non-null).
  await serviceDb.unsafe("select set_config('request.jwt.claim.sub',$1,false)", [accountant.auth_user_id]);
  await serviceDb.unsafe("select set_config('request.jwt.claim.role','authenticated',false)");
  await serviceDb.unsafe(
    "select set_config('request.jwt.claims',$1,false)",
    [JSON.stringify({
      sub: accountant.auth_user_id,
      email: accountant.email,
      email_confirmed_at: new Date().toISOString(),
      role: "authenticated",
      session_id: accountant.auth_user_id,
    })],
  );
  await expectFailure(
    "service-role SQL session cannot record provider evidence with an authenticated JWT",
    rpc(serviceDb, authenticatedEvidenceSql, authenticatedEvidenceArgs),
    "42501",
    "service-role ERP reconciliation evidence writer required",
  );
  await setServiceRole(serviceDb);

  const mismatchTime = await serviceDb.unsafe("select (statement_timestamp()-interval '2 minutes')::text as as_of");
  const mismatchAsOf = mismatchTime[0]?.as_of;
  assert.equal(typeof mismatchAsOf, "string", "reconciliation as-of fixture must be returned as a timestamp string");
  const mismatchEvidenceHash = hash("false-match");
  const mismatchRecordCounts = { invoices: 2, payments: 1, credits: 0 };
  const mismatchBalances = mismatchingCurrencyBalances;
  process.stderr.write(
    "P2_RECONCILIATION_FIXTURE_INPUTS=" + JSON.stringify({
      requestIdType: typeof requestId,
      requestIdLooksUuid: typeof requestId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId),
      hasTimeRow: Boolean(mismatchTime[0]),
      timeRowKeys: mismatchTime[0] ? Object.keys(mismatchTime[0]) : [],
      hasAsOf: mismatchAsOf !== undefined && mismatchAsOf !== null,
      asOfType: typeof mismatchAsOf,
      asOfValidDate: mismatchAsOf instanceof Date ? Number.isFinite(mismatchAsOf.getTime()) : null,
      recordCountsPlainObject: mismatchRecordCounts !== null && typeof mismatchRecordCounts === "object" && !Array.isArray(mismatchRecordCounts),
      balancesPlainObject: mismatchBalances !== null && typeof mismatchBalances === "object" && !Array.isArray(mismatchBalances),
    }) + "\\n",
  );
  const mismatchEnvelope = await serviceDb.unsafe(
    "select " +
      "$1::timestamptz is not null as as_of_present, " +
      "$1::timestamptz <= statement_timestamp() as as_of_not_future, " +
      "$9::uuid is not null as request_id_present, " +
      "length($2::text)=64 as hash_length_ok, " +
      "$2::text ~ $8::text as hash_pattern_ok, " +
      "$3::text in ('matched','mismatch') as result_ok, " +
      "cardinality($4::text[]) between 1 and 10 as currencies_ok, " +
      "jsonb_typeof($5::text::jsonb)='object' as record_counts_object, " +
      "jsonb_typeof($6::text::jsonb)='object' as balances_object, " +
      "length(btrim($7::text)) between 1 and 200 as source_reference_length_ok, " +
      "strpos($7::text,'://')=0 as source_reference_no_scheme, " +
      "strpos($7::text,'@')=0 as source_reference_no_at",
    [
      mismatchAsOf,
      mismatchEvidenceHash,
      "matched",
      ["YER", "USD"],
      JSON.stringify(mismatchRecordCounts),
      JSON.stringify(mismatchBalances),
      "ONYX-REF-001",
      "^[0-9a-f]{64}$",
      requestId,
    ],
  );
  const mismatchEnvelopeFlags = Object.entries(mismatchEnvelope[0])
    .filter(([, valid]) => valid !== true)
    .map(([field]) => field);
  process.stderr.write("P2_RECONCILIATION_ENVELOPE_INVALID=" +
    JSON.stringify(mismatchEnvelopeFlags) + "\\n");
  assert.deepEqual(mismatchEnvelopeFlags, [],
    "false-match fixture must satisfy every scalar metadata envelope");
  await expectFailure(
    "reconciliation source reference rejects whitespace-only metadata",
    recordReconciliation(requestId, "matched", mismatchAsOf, hash("blank-source-reference"), "   ", matchingCurrencyBalances),
    "22023",
    "valid provider reconciliation evidence metadata",
  );
  await expectFailure(
    "matched evidence cannot omit per-currency balance totals",
    recordReconciliation(requestId, "matched", mismatchAsOf, hash("missing-balances"), "ONYX-REF-001", null),
    "22023",
    "valid provider reconciliation evidence metadata",
  );
  await expectFailure(
    "matched evidence cannot claim equality when any currency balance differs",
    recordReconciliation(requestId, "matched", mismatchAsOf, mismatchEvidenceHash, "ONYX-REF-001", mismatchingCurrencyBalances),
    "22023",
    "matched reconciliation requires equal source and target balances",
  );
  await expectFailure(
    "matched evidence must cover every declared currency",
    recordReconciliation(requestId, "matched", mismatchAsOf, hash("missing-usd"), "ONYX-REF-001", {
      YER: matchingCurrencyBalances.YER,
    }),
    "22023",
    "reconciliation balances must cover every declared currency exactly once",
  );
  await expectFailure(
    "matched evidence rejects non-canonical currency decimal strings",
    recordReconciliation(requestId, "matched", mismatchAsOf, hash("invalid-decimal"), "ONYX-REF-001", {
      YER: { current_source_balance: "01.00", target_source_balance: "1.00" },
      USD: matchingCurrencyBalances.USD,
    }),
    "22023",
    "currency balances must be canonical decimal strings",
  );
  await expectFailure(
    "matched evidence rejects additional balance fields",
    recordReconciliation(requestId, "matched", mismatchAsOf, hash("extra-balance-field"), "ONYX-REF-001", {
      YER: { ...matchingCurrencyBalances.YER, note: "must not be ignored" },
      USD: matchingCurrencyBalances.USD,
    }),
    "22023",
    "each currency balance must contain exactly the source and target amounts",
  );
  await expectFailure(
    "reconciliation record counts reject negative and non-integer values",
    recordReconciliation(requestId, "matched", mismatchAsOf, hash("invalid-record-count"), "ONYX-REF-001", matchingCurrencyBalances, {
      invoices: -1,
      payments: 1.5,
    }),
    "22023",
    "reconciliation record counts must be non-negative integers",
  );
  const mismatch = await recordReconciliation(
    requestId, "mismatch", mismatchAsOf, hash("mismatch"), "ONYX-REF-001", mismatchingCurrencyBalances,
  );
  assert.equal(mismatch.status, "pending_reconciliation");
  await expectFailure(
    "mismatch reconciliation cannot be approved",
    reviewSource(accountantDb, requestId, "approve", "provider balances do not match"),
    "55000",
    "a matched provider reconciliation is required before source activation",
  );

  const matchedTime = await serviceDb.unsafe("select (statement_timestamp()-interval '2 minutes')::text as as_of");
  assert.equal(typeof matchedTime[0]?.as_of, "string", "matched reconciliation as-of fixture must be a timestamp string");
  const matchedHash = hash("matched-onyx");
  const matchedEvidence = await recordReconciliation(
    requestId, "matched", matchedTime[0].as_of, matchedHash, "ONYX-REF-001", matchingCurrencyBalances,
  );
  assert.equal(matchedEvidence.status, "pending_approval");
  const matchedEvidencePaddedReferenceReplay = await recordReconciliation(
    requestId, "matched", matchedTime[0].as_of, matchedHash, " ONYX-REF-001 ", matchingCurrencyBalances,
  );
  assert.equal(matchedEvidencePaddedReferenceReplay.replayed, true,
    "reconciliation evidence replay canonicalizes harmless surrounding source-reference whitespace");
  const reconciliationEvidenceBefore = await db.unsafe(
    "select id::text,evidence_sha256,reconciliation_result,source_reference,recorded_at " +
    "from public.customer_financial_source_reconciliation_evidence " +
    "where request_id=$1::uuid and evidence_sha256=$2::text",
    [requestId, matchedHash],
  );
  assert.equal(reconciliationEvidenceBefore.length,1,
    "one immutable reconciliation evidence row is recorded for the accepted hash");
  assert.equal(reconciliationEvidenceBefore[0].source_reference,"ONYX-REF-001",
    "reconciliation source reference is stored in its canonical trimmed form");
  await expectFailure(
    "reconciliation evidence cannot be updated after recording",
    db.unsafe(
      "update public.customer_financial_source_reconciliation_evidence " +
      "set recorded_at=recorded_at where id=$1::uuid",
      [reconciliationEvidenceBefore[0].id],
    ),
    "55000",
    "append-only",
  );
  await expectFailure(
    "reconciliation evidence cannot be deleted after recording",
    db.unsafe(
      "delete from public.customer_financial_source_reconciliation_evidence where id=$1::uuid",
      [reconciliationEvidenceBefore[0].id],
    ),
    "55000",
    "append-only",
  );
  const reconciliationEvidenceAfter = await db.unsafe(
    "select id::text,evidence_sha256,reconciliation_result,source_reference,recorded_at " +
    "from public.customer_financial_source_reconciliation_evidence " +
    "where request_id=$1::uuid and evidence_sha256=$2::text",
    [requestId, matchedHash],
  );
  assert.deepEqual(reconciliationEvidenceAfter,reconciliationEvidenceBefore,
    "rejected reconciliation evidence mutations leave the original evidence byte-for-byte unchanged");
  const reviewerPendingHistory = await rpc(accountantDb,
    "select public.get_customer_financial_source_change_history($1::uuid,10) as result",
    [customerId]);
  const reviewerPendingRecord = reviewerPendingHistory.records.find(item => item.request_id === requestId);
  assert.ok(reviewerPendingRecord, "authorized checker can see the matched request awaiting approval");
  assert.equal(reviewerPendingRecord.can_review, true,
    "a different accountant with approval capability can review matched requests");
  const makerPendingHistory = await rpc(managerDb,
    "select public.get_customer_financial_source_change_history($1::uuid,10) as result",
    [customerId]);
  assert.equal(makerPendingHistory.records.find(item => item.request_id === requestId).can_review, false,
    "maker cannot activate their own matched request");
  await expectFailure(
    "same reconciliation hash cannot be replayed with changed currency balances",
    recordReconciliation(requestId, "matched", matchedTime[0].as_of, matchedHash, "ONYX-REF-001", {
      YER: { current_source_balance: "100.01", target_source_balance: "100.01" },
      USD: matchingCurrencyBalances.USD,
    }),
    "22023",
    "replayed with different metadata",
  );
  const approved = await reviewSource(accountantDb, requestId, "approve", "verified opening ledger and currency totals match");
  assert.equal(approved.status, "approved");
  assert.equal(approved.source_mode, "ONYX");
  const completedRequestHistory = await rpc(accountantDb,
    "select public.get_customer_financial_source_change_history($1::uuid,10) as result",
    [customerId]);
  const completedRequestRecord = completedRequestHistory.records.find(item => item.request_id === requestId);
  assert.ok(completedRequestRecord, "approver can retrieve the completed source-change audit row");
  assert.equal(completedRequestRecord.status, "approved");
  assert.equal(completedRequestRecord.can_review, false,
    "completed source-change requests are no longer reviewable");
  assert.equal(completedRequestRecord.reconciliation_result, "matched");
  assert.deepEqual(completedRequestRecord.reconciliation_currency_codes, ["YER", "USD"]);
  assert.equal(completedRequestRecord.review_reason, "verified opening ledger and currency totals match");
  assert.equal(Object.hasOwn(completedRequestRecord, "target_external_account_ref"), false,
    "request history must not duplicate raw external identifiers in its staff-safe DTO");

  const paymentLedgerBeforeOnyxDenial = await db.unsafe(
    "select count(*)::integer as count,coalesce(sum(amount),0)::numeric(15,2)::text as total " +
    "from public.customer_payments where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  const receiptLedgerBeforeOnyxDenial = await db.unsafe(
    "select count(*)::integer as count,coalesce(sum(total_amount),0)::numeric(15,2)::text as total " +
    "from public.customer_payment_receipts where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  await expectFailure(
    "ONYX source rejects new legacy/idempotent single-invoice payment entry",
    rpc(accountantDb,
      "select public.record_customer_payment($1::uuid,1.00::numeric,'cash',$2::uuid,'FIN-SOURCE-SINGLE-NEW','external-source write denial') as result",
      [sourceTestInvoiceId, randomUUID()]),
    "55000",
    "active APP_ONLY financial source",
  );
  await expectFailure(
    "ONYX source rejects replay of an old APP_ONLY single-payment idempotency key",
    rpc(accountantDb,
      "select public.record_customer_payment($1::uuid,1.00::numeric,'cash',$2::uuid,'FIN-SOURCE-SINGLE','source routing single-payment acceptance fixture') as result",
      [sourceTestInvoiceId, sourceTestSinglePaymentIdempotencyKey]),
    "55000",
    "active APP_ONLY financial source",
  );
  await expectFailure(
    "ONYX source rejects replay of an old APP_ONLY multi-invoice receipt",
    rpc(accountantDb,
      "select public.record_customer_payment_allocation(" +
        "jsonb_build_array(" +
          "jsonb_build_object('invoice_id',$1::uuid,'amount','5.00')," +
          "jsonb_build_object('invoice_id',$2::uuid,'amount','7.00')" +
        "),'cash',$3::uuid,'FIN-SOURCE-RECEIPT','source routing acceptance fixture') as result",
      [sourceTestInvoiceId, sourceTestSecondInvoiceId, sourceTestReceiptIdempotencyKey]),
    "55000",
    "active APP_ONLY financial source",
  );
  await expectFailure(
    "direct owner INSERT cannot bypass APP_ONLY payment ledger source guard",
    db.unsafe(
      "insert into public.customer_payments(" +
        "organization_id,customer_id,invoice_id,amount,payment_method,reference,notes,created_by," +
        "idempotency_key,request_fingerprint" +
      ") values($1::uuid,$2::uuid,$3::uuid,1.00,'cash','DIRECT-EXTERNAL-SOURCE',NULL,$4::uuid,$5::uuid,$6::text)",
      [orgId, customerId, sourceTestInvoiceId, accountant.id, randomUUID(), "c".repeat(64)],
    ),
    "55000",
    "active APP_ONLY financial source",
  );
  await expectFailure(
    "direct owner INSERT cannot bypass APP_ONLY receipt header source guard",
    db.unsafe(
      "insert into public.customer_payment_receipts(" +
        "organization_id,customer_id,currency,total_amount,allocation_count,payment_method,created_by," +
        "idempotency_key,request_fingerprint" +
      ") values($1::uuid,$2::uuid,'YER',1.00,2,'cash',$3::uuid,$4::uuid,$5::text)",
      [orgId, customerId, accountant.id, randomUUID(), "d".repeat(64)],
    ),
    "55000",
    "active APP_ONLY financial source",
  );

  await expectFailure(
    "ONYX source cannot issue a new internal customer invoice",
    db.unsafe(
      "insert into public.customer_invoices(" +
        "organization_id,customer_id,order_id,invoice_number,status,currency,subtotal,tax_amount,total_amount" +
      ") values($1::uuid,$2::uuid,$3::uuid,$4::text,'issued','YER',1.00,0,1.00)",
      [orgId, customerId, sourceTestSecondOrderId, "FIN-SOURCE-EXTERNAL-" + randomUUID().slice(0,8)],
    ),
    "55000",
    "active APP_ONLY financial source",
  );
  await expectFailure(
    "ONYX source cannot mutate an existing APP_ONLY invoice",
    db.unsafe(
      "update public.customer_invoices set status=status " +
      "where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
      [sourceTestInvoiceId,orgId,customerId],
    ),
    "55000",
    "active APP_ONLY financial source",
  );
  const invoiceLineBeforeExternalMutation = await db.unsafe(
    "select description,quantity::text as quantity,unit_price::text as unit_price,line_total::text as line_total " +
    "from public.customer_invoice_items where id=$1::uuid and organization_id=$2::uuid",
    [sourceTestInvoiceItemId,orgId],
  );
  await expectFailure(
    "ONYX source cannot mutate an APP_ONLY invoice line",
    db.unsafe(
      "update public.customer_invoice_items set description=description " +
      "where id=$1::uuid and organization_id=$2::uuid and invoice_id=$3::uuid",
      [sourceTestInvoiceItemId,orgId,sourceTestInvoiceId],
    ),
    "55000",
    "active APP_ONLY financial source",
  );
  const invoiceLineAfterExternalMutation = await db.unsafe(
    "select description,quantity::text as quantity,unit_price::text as unit_price,line_total::text as line_total " +
    "from public.customer_invoice_items where id=$1::uuid and organization_id=$2::uuid",
    [sourceTestInvoiceItemId,orgId],
  );
  assert.deepEqual(invoiceLineAfterExternalMutation,invoiceLineBeforeExternalMutation,
    "rejected external-source invoice-line mutation must not alter the existing APP_ONLY line");
  await expectFailure(
    "ONYX source cannot create an internal return credit memo",
    db.unsafe(
      "insert into public.customer_return_credit_memos(" +
        "organization_id,return_request_id,invoice_id,customer_id,memo_number,status,currency," +
        "subtotal_amount,tax_amount,total_amount,idempotency_key,payload_fingerprint,created_by_profile_id" +
      ") values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text,'draft','YER',1.00,0,1.00,$6::uuid,$7::text,$8::uuid)",
      [orgId,randomUUID(),sourceTestInvoiceId,customerId,"FIN-SOURCE-EXT-CM-"+randomUUID().slice(0,8),randomUUID(),"e".repeat(32),accountant.id],
    ),
    "55000",
    "active APP_ONLY financial source",
  );

  await assertCreditMemoJournalWritesDenied("ONYX");
  await assertInvoicePaymentJournalsDenied("ONYX");

  const onyxJournalHeadersHidden = await managerDb.unsafe(
    "select id from public.accounting_journal_entries " +
    "where organization_id=$1::uuid and id=any($2::uuid[])",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.equal(onyxJournalHeadersHidden.length,0,
    "staff journal-header RLS hides invoice/payment/credit-memo APP_ONLY rows after ONYX cutover");
  const onyxJournalLinesHidden = await managerDb.unsafe(
    "select journal_entry_id from public.accounting_journal_lines " +
    "where organization_id=$1::uuid and journal_entry_id=any($2::uuid[])",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.equal(onyxJournalLinesHidden.length,0,
    "staff journal-line RLS hides all APP_ONLY customer source lines after ONYX cutover");
  const onyxPostingRowsHidden = await managerDb.unsafe(
    "select id from public.accounting_customer_source_postings " +
    "where organization_id=$1::uuid and source_id=any($2::uuid[])",
    [orgId,[sourceTestInvoiceId,sourceTestSinglePaymentId]],
  );
  assert.equal(onyxPostingRowsHidden.length,0,
    "staff RLS hides customer invoice/payment posting evidence after ONYX cutover");
  const onyxCreditMemoHidden = await managerDb.unsafe(
    "select id from public.customer_return_credit_memos " +
    "where organization_id=$1::uuid and id=$2::uuid",
    [orgId,sourceTestCreditMemoId],
  );
  assert.equal(onyxCreditMemoHidden.length,0,
    "staff RLS hides APP_ONLY return-credit memo data after ONYX cutover");
  const [paymentLedgerAfterOnyxDenial,receiptLedgerAfterOnyxDenial] = await Promise.all([
    db.unsafe(
      "select count(*)::integer as count,coalesce(sum(amount),0)::numeric(15,2)::text as total " +
      "from public.customer_payments where organization_id=$1::uuid and customer_id=$2::uuid",
      [orgId, customerId],
    ),
    db.unsafe(
      "select count(*)::integer as count,coalesce(sum(total_amount),0)::numeric(15,2)::text as total " +
      "from public.customer_payment_receipts where organization_id=$1::uuid and customer_id=$2::uuid",
      [orgId, customerId],
    ),
  ]);
  assert.deepEqual(paymentLedgerAfterOnyxDenial,paymentLedgerBeforeOnyxDenial,
    "rejected external-source payment attempts must not change payment rows or amounts");
  assert.deepEqual(receiptLedgerAfterOnyxDenial,receiptLedgerBeforeOnyxDenial,
    "rejected external-source receipt attempts must not change receipt rows or totals");

  await expectFailure(
    "ONYX customer cannot list APP_ONLY receipts through the customer RPC",
    rpc(customerDb, "select public.get_my_customer_payment_receipt_print_options(50,0) as result"),
    "55000",
    "APP_ONLY customer receipt history",
  );
  await expectFailure(
    "ONYX customer cannot print an APP_ONLY receipt through the customer RPC",
    rpc(customerDb, "select public.get_my_customer_payment_receipt_print_data($1::uuid) as result", [sourceTestReceiptId]),
    "55000",
    "APP_ONLY customer receipt print",
  );

  assert.equal(approved.revision, 2);
  const approvalReplay = await reviewSource(accountantDb, requestId, "approve", "verified opening ledger and currency totals match");
  assert.equal(approvalReplay.replayed, true);
  const reconciliationIdentity = await db.unsafe("select company_external_ref,branch_external_ref from public.customer_financial_source_reconciliation_evidence where request_id=$1::uuid and reconciliation_result='matched'", [requestId]);
  assert.ok(reconciliationIdentity.length > 0);
  assert.equal(reconciliationIdentity[0].company_external_ref, "ONYX-COMPANY-01");
  assert.equal(reconciliationIdentity[0].branch_external_ref, "ONYX-BRANCH-01");

  const resolverOnyx = await rpc(customerDb, "select public.get_my_customer_financial_source() as result");
  assert.equal(resolverOnyx.source_mode, "ONYX");
  assert.equal(resolverOnyx.can_read_app_ledger, false, "external source disables app ledger reads");
  assert.equal(resolverOnyx.is_stale, false, "fresh reconciliation is not stale");
  const externalInvoiceRead = await rpc(customerDb,
    "select public.customer_app_only_invoice_read_allowed($1::uuid,$2::uuid) as result",
    [customerId, orgId],
  );
  assert.equal(externalInvoiceRead, false, "ONYX customer cannot read app-ledger invoice rows");
  assert.equal(Object.hasOwn(resolverOnyx, "external_account_ref"), false, "customer resolver does not expose ERP account references");
  assert.equal(Object.hasOwn(resolverOnyx, "company_external_ref"), false, "customer resolver does not disclose ERP company identity");
  assert.equal(Object.hasOwn(resolverOnyx, "branch_external_ref"), false, "customer resolver does not disclose ERP branch identity");
  const staffSource = await rpc(accountantDb, "select public.get_customer_financial_source_for_staff($1::uuid) as result", [customerId]);
  assert.equal(staffSource.source_mode, "ONYX");
  assert.equal(staffSource.external_account_ref, "ONYX-CUST-0001");
  assert.equal(staffSource.company_external_ref, "ONYX-COMPANY-01");
  assert.equal(staffSource.branch_external_ref, "ONYX-BRANCH-01");
  await expectFailure(
    "external statement must fail closed instead of using APP_ONLY ledger",
    rpc(customerDb, "select public.get_customer_account_statement() as result"),
    "55000",
    "app ledger fallback is prohibited",
  );

  await expectFailure(
    "staff Customer 360 cannot return an APP_ONLY finance snapshot after ONYX cutover",
    rpc(managerDb, "select public.get_staff_customer_360($1::uuid) as result", [customerId]),
    "55000",
    "APP_ONLY Customer 360 finance snapshot",
  );

  const mutakamelStaffInvoiceRows = await managerDb.unsafe(
    "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
    [sourceTestInvoiceId, orgId, customerId],
  );
  const mutakamelStaffInvoiceItemRows = await managerDb.unsafe(
    "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
    [sourceTestInvoiceItemId, sourceTestInvoiceId],
  );
  assert.equal(mutakamelStaffInvoiceRows.length, 0,
    "staff invoice metadata reads remain denied after MUTAKAMEL cutover");
  assert.equal(mutakamelStaffInvoiceItemRows.length, 0,
    "staff invoice line reads remain denied after MUTAKAMEL cutover");

  const externalInvoiceRows = await customerDb.unsafe(
    "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
    [sourceTestInvoiceId, orgId, customerId],
  );
  // Use only the explicitly granted non-financial line columns so this probe
  // reaches the restrictive source RLS policy instead of failing column ACL first.
  const externalInvoiceItemRows = await customerDb.unsafe(
    "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
    [sourceTestInvoiceItemId, sourceTestInvoiceId],
  );
  assert.equal(externalInvoiceRows.length, 0, "direct invoice metadata reads are denied for a real APP_ONLY invoice after ONYX cutover");
  assert.equal(externalInvoiceItemRows.length, 0,
    "direct customer invoice-line RLS must hide APP_ONLY rows after ONYX cutover");

  const externalStaffInvoiceRows = await managerDb.unsafe(
    "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
    [sourceTestInvoiceId, orgId, customerId],
  );
  const externalStaffInvoiceItemRows = await managerDb.unsafe(
    "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
    [sourceTestInvoiceItemId, sourceTestInvoiceId],
  );
  assert.equal(externalStaffInvoiceRows.length, 0,
    "staff invoice metadata reads are denied after ONYX cutover");
  assert.equal(externalStaffInvoiceItemRows.length, 0,
    "staff invoice line reads are denied after ONYX cutover");
  await expectFailure(
    "external customer cannot read a real APP_ONLY invoice PDF",
    rpc(customerDb, "select public.get_customer_invoice_pdf($1::uuid) as result", [sourceTestInvoiceId]),
    "55000",
    "APP_ONLY invoice PDF",
  );

  const externalReceiptRows = await accountantDb.unsafe(
    "select id from public.customer_payment_receipts where id=$1::uuid and organization_id=$2::uuid",
    [sourceTestReceiptId, orgId],
  );
  assert.equal(externalReceiptRows.length, 0,
    "direct finance receipt reads are denied after ONYX cutover");

  const onyxPaymentSourceDecision = await rpc(managerDb,
    "select public.staff_customer_app_only_financial_rows_read_allowed($1::uuid,$2::uuid) as result",
    [customerId, orgId]);
  assert.equal(onyxPaymentSourceDecision, false,
    "manager APP_ONLY payment-read guard denies app allocations after ONYX cutover");
  const externalReceiptOptions = await rpc(accountantDb,
    "select public.get_customer_payment_receipt_print_options(100,0) as result");
  assert.equal(externalReceiptOptions.receipts.some(row => row.id === sourceTestReceiptId), false,
    "APP_ONLY receipts are excluded from the active-source print selector after ONYX cutover");
  await expectFailure(
    "ONYX source cannot print an APP_ONLY receipt",
    rpc(accountantDb,
      "select public.get_staff_customer_payment_receipt_print_data($1::uuid) as result",
      [sourceTestReceiptId]),
    "55000",
    "APP_ONLY receipt print",
  );

  const deniedHash = hash("auth-denied");
  await expectFailure(
    "authenticated customer cannot execute the service-role sync writer",
    rpc(customerDb,
      "select public.record_customer_financial_source_sync($1::uuid,$2::uuid,'ONYX','ONYX-CUST-0001',now(),$3::text,1,ARRAY['YER'],'ONYX-COMPANY-01','ONYX-BRANCH-01','AUTH-REF') as result",
      [orgId, customerId, deniedHash]),
    "42501",
    "permission denied for function record_customer_financial_source_sync",
  );
  const syncTime = await serviceDb.unsafe("select statement_timestamp()-interval '1 minute' as as_of");
  const syncHash = hash("sync-onyx");
  const syncArgs = [orgId, customerId, "ONYX", "ONYX-CUST-0001", syncTime[0].as_of, syncHash, 3, ["YER", "USD"], "ONYX-COMPANY-01", "ONYX-BRANCH-01", "ONYX-SNAPSHOT-0001"];
  const syncSql = "select public.record_customer_financial_source_sync($1::uuid,$2::uuid,$3::text,$4::text,$5::timestamptz,$6::text,$7::integer,$8::text[],$9::text,$10::text,$11::text) as result";
  const blankSyncReferenceArgs = [...syncArgs];
  blankSyncReferenceArgs[10] = "   ";
  await expectFailure(
    "provider sync source reference rejects whitespace-only metadata",
    rpc(serviceDb, syncSql, blankSyncReferenceArgs),
    "22023",
    "valid ERP source sync evidence metadata",
  );
  const syncResult = await rpc(serviceDb, syncSql, syncArgs);
  assert.equal(syncResult.replayed, false);
  const syncReplay = await rpc(serviceDb, syncSql, syncArgs);
  assert.equal(syncReplay.replayed, true, "same evidence hash replays without duplicate sync row");
  const syncPaddedReferenceArgs = [...syncArgs];
  syncPaddedReferenceArgs[10] = " ONYX-SNAPSHOT-0001 ";
  const syncReplayWithPaddedReference = await rpc(serviceDb, syncSql, syncPaddedReferenceArgs);
  assert.equal(syncReplayWithPaddedReference.replayed, true,
    "provider sync replay canonicalizes harmless surrounding source-reference whitespace");
  const syncIdentity = await db.unsafe("select company_external_ref,branch_external_ref,source_reference from public.customer_financial_source_sync_evidence where organization_id=$1::uuid and customer_id=$2::uuid and evidence_sha256=$3::text", [orgId, customerId, syncHash]);
  assert.equal(syncIdentity.length, 1);
  assert.equal(syncIdentity[0].company_external_ref, "ONYX-COMPANY-01");
  assert.equal(syncIdentity[0].branch_external_ref, "ONYX-BRANCH-01");
  assert.equal(syncIdentity[0].source_reference, "ONYX-SNAPSHOT-0001",
    "provider sync source reference is stored in its canonical trimmed form");
  const syncEvidenceBefore = await db.unsafe(
    "select id::text,evidence_sha256,source_as_of,record_count,recorded_at " +
    "from public.customer_financial_source_sync_evidence " +
    "where organization_id=$1::uuid and customer_id=$2::uuid and evidence_sha256=$3::text",
    [orgId, customerId, syncHash],
  );
  assert.equal(syncEvidenceBefore.length,1,
    "one immutable sync evidence row is recorded for the accepted provider hash");
  await expectFailure(
    "provider sync evidence cannot be updated after recording",
    db.unsafe(
      "update public.customer_financial_source_sync_evidence " +
      "set record_count=record_count where id=$1::uuid",
      [syncEvidenceBefore[0].id],
    ),
    "55000",
    "append-only",
  );
  await expectFailure(
    "provider sync evidence cannot be deleted after recording",
    db.unsafe(
      "delete from public.customer_financial_source_sync_evidence where id=$1::uuid",
      [syncEvidenceBefore[0].id],
    ),
    "55000",
    "append-only",
  );
  const syncEvidenceAfter = await db.unsafe(
    "select id::text,evidence_sha256,source_as_of,record_count,recorded_at " +
    "from public.customer_financial_source_sync_evidence " +
    "where organization_id=$1::uuid and customer_id=$2::uuid and evidence_sha256=$3::text",
    [orgId, customerId, syncHash],
  );
  assert.deepEqual(syncEvidenceAfter,syncEvidenceBefore,
    "rejected provider evidence mutations leave the original sync evidence byte-for-byte unchanged");

  const p4StatementTables = await db.unsafe(
    "select " +
      "to_regclass('public.erp_sync_checkpoints') is not null as checkpoints," +
      "to_regclass('public.erp_sync_page_receipts') is not null as receipts," +
      "to_regclass('public.erp_sync_page_record_outcomes') is not null as outcomes",
  );
  const externalStatementReaderDefinition = await db.unsafe(
    "select pg_get_functiondef('public.get_customer_account_statement()'::regprocedure) as definition",
  );
  assert.ok(
    externalStatementReaderDefinition[0].definition.includes("latest.fields->>'currency_code' IS DISTINCT FROM $4"),
    "P2 refuses customer ERP entries whose currency does not match the checkpoint scope",
  );
  assert.ok(
    externalStatementReaderDefinition[0].definition.includes("nullif(btrim(latest.fields->>'external_customer_id'),'') IS NULL"),
    "P2 blocks a statement scope when a rejected outcome cannot be attributed to a customer",
  );
  const statementReaderPrivileges = await db.unsafe(
    "select " +
      "has_function_privilege('authenticated','public.get_customer_account_statement()','EXECUTE') as authenticated_execute," +
      "has_function_privilege('anon','public.get_customer_account_statement()','EXECUTE') as anon_execute," +
      "(select proc.prosecdef from pg_catalog.pg_proc proc where proc.oid='public.get_customer_account_statement()'::regprocedure) as security_definer," +
      "(select coalesce(array_to_string(proc.proconfig,','),'') from pg_catalog.pg_proc proc where proc.oid='public.get_customer_account_statement()'::regprocedure) as function_config",
  );
  assert.equal(statementReaderPrivileges.length, 1);
  assert.equal(statementReaderPrivileges[0].authenticated_execute, true,
    "authenticated customer RPC execution remains explicitly granted");
  assert.equal(statementReaderPrivileges[0].anon_execute, false,
    "anonymous callers cannot read a customer financial statement");
  assert.equal(statementReaderPrivileges[0].security_definer, true,
    "customer statement RPC uses its reviewed SECURITY DEFINER boundary");
  assert.match(statementReaderPrivileges[0].function_config,
    /search_path=""(?:,|$)/,
    "customer statement SECURITY DEFINER uses an empty search_path");

  const statementReaderDefinition = await db.unsafe(
    "select pg_catalog.pg_get_functiondef(" +
      "'public.get_customer_account_statement()'::regprocedure) as definition",
  );
  assert.equal(statementReaderDefinition.length, 1,
    "the source-routed customer statement reader must be installed");
  assert.ok(statementReaderDefinition[0].definition.includes("current_customer_can('statement.read')"),
    "customer statement reader derives authorization from the current customer capability");
  assert.match(statementReaderDefinition[0].definition,
    /receipt\.committed_version\s+DESC/i,
    "external statement reader selects latest outcomes by committed page version");
  assert.match(statementReaderDefinition[0].definition,
    /v_checkpoint\.version\s+IS\s+DISTINCT\s+FROM\s+v_scope\.checkpoint_version/i,
    "external statement reader must reject a checkpoint version that differs from its registered customer/currency scope");
  assert.match(statementReaderDefinition[0].definition,
    /v_checkpoint\.completed_watermark\s+IS\s+DISTINCT\s+FROM\s+v_scope\.completed_watermark/i,
    "external statement reader must reject a completion watermark that differs from its registered currency snapshot");

  const bindingScopeTrigger = await db.unsafe(
    "select exists (select 1 from pg_catalog.pg_trigger where " +
      "tgname='customer_financial_source_statement_scope_from_binding' " +
      "and tgrelid='public.customer_financial_source_bindings'::regclass and not tgisinternal) as attached",
  );
  assert.equal(bindingScopeTrigger[0].attached,true,
    "P2 binding watermark updates must re-evaluate completed P4 currency scopes after sync evidence writes");
  if (!p4StatementTables[0].checkpoints || !p4StatementTables[0].receipts || !p4StatementTables[0].outcomes) {
    await expectFailure(
      "fresh ONYX sync evidence cannot make an uninstalled ERP statement adapter fall back to APP_ONLY",
      rpc(customerDb, "select public.get_customer_account_statement() as result"),
      "55000",
      "ERP statement staging is not installed; app ledger fallback is prohibited",
    );
  } else {
    await expectFailure(
      "fresh ONYX sync evidence still requires complete currency scopes before customer statement read",
      rpc(customerDb, "select public.get_customer_account_statement() as result"),
      "55000",
      "one or more ERP customer statement currency scopes are incomplete",
    );
  }


  // Positive P4 -> P2 -> authenticated customer statement acceptance.
  // P2's branch does not require P4's migration to be merged. When all P4 statement
  // tables are absent, create a minimal isolated test surface, exercise the real
  // P2 statement RPC, then remove that temporary surface.
  const p4HarnessInstalled = Boolean(
    p4StatementTables[0].checkpoints && p4StatementTables[0].receipts && p4StatementTables[0].outcomes
  );
  const p4HarnessAbsent = Boolean(
    !p4StatementTables[0].checkpoints && !p4StatementTables[0].receipts && !p4StatementTables[0].outcomes
  );
  if (!p4HarnessInstalled && !p4HarnessAbsent) {
    throw new Error("ERP statement acceptance found a partial P4 schema; refusing a mixed staging surface.");
  }
  if (p4HarnessAbsent) {
    await db.unsafe(
      "CREATE TABLE public.erp_sync_checkpoints (" +
      "organization_id uuid NOT NULL,scope_key text NOT NULL,provider text NOT NULL," +
      "company_external_id text NOT NULL,branch_external_id text NOT NULL,warehouse_external_id text," +
      "currency_code text,object_type text NOT NULL,version bigint NOT NULL DEFAULT 0," +
      "cursor_ciphertext text,pending_watermark timestamptz,completed_watermark timestamptz," +
      "created_at timestamptz NOT NULL DEFAULT statement_timestamp()," +
      "updated_at timestamptz NOT NULL DEFAULT statement_timestamp()," +
      "PRIMARY KEY (organization_id,scope_key))",
    );
    await db.unsafe(
      "CREATE TABLE public.erp_sync_page_receipts (" +
      "organization_id uuid NOT NULL,scope_key text NOT NULL,page_fingerprint text NOT NULL," +
      "response_sha256 text NOT NULL,next_cursor_present boolean NOT NULL,http_status integer NOT NULL," +
      "external_request_id text,pending_watermark timestamptz,completed_watermark timestamptz," +
      "records_received integer NOT NULL,created_count integer NOT NULL,updated_count integer NOT NULL," +
      "unchanged_count integer NOT NULL,rejected_count integer NOT NULL,conflicted_count integer NOT NULL," +
      "completed boolean NOT NULL,committed_version bigint NOT NULL," +
      "recorded_at timestamptz NOT NULL DEFAULT statement_timestamp()," +
      "PRIMARY KEY (organization_id,scope_key,page_fingerprint))",
    );
    await db.unsafe(
      "CREATE TABLE public.erp_sync_page_record_outcomes (" +
      "organization_id uuid NOT NULL,scope_key text NOT NULL,page_fingerprint text NOT NULL," +
      "external_id text NOT NULL,source_updated_at timestamptz NOT NULL,fields jsonb NOT NULL," +
      "disposition text NOT NULL,disposition_reason text," +
      "recorded_at timestamptz NOT NULL DEFAULT statement_timestamp()," +
      "PRIMARY KEY (organization_id,scope_key,page_fingerprint,external_id))",
    );
  }

  const statementBindingRows = await db.unsafe(
    "select source_mode,source_status,revision,source_as_of,external_account_ref," +
      "company_external_ref,branch_external_ref " +
    "from public.customer_financial_source_bindings " +
    "where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId,customerId],
  );
  assert.equal(statementBindingRows.length,1);
  const statementBinding = statementBindingRows[0];
  assert.equal(statementBinding.source_mode,"ONYX");
  assert.equal(statementBinding.source_status,"active");
  assert.equal(statementBinding.external_account_ref,"ONYX-CUST-0001");
  assert.equal(statementBinding.company_external_ref,"ONYX-COMPANY-01");
  assert.equal(statementBinding.branch_external_ref,"ONYX-BRANCH-01");
  const statementWatermark = statementBinding.source_as_of;
  const statementScopeKeys = {
    YER: hash("P2-positive-customer-statement-YER"),
    USD: hash("P2-positive-customer-statement-USD"),
  };

  for (const currencyCode of ["YER","USD"]) {
    await db.unsafe(
      "insert into public.erp_sync_checkpoints(" +
        "organization_id,scope_key,provider,company_external_id,branch_external_id," +
        "warehouse_external_id,currency_code,object_type,version,cursor_ciphertext," +
        "pending_watermark,completed_watermark" +
      ") values($1::uuid,$2::text,'onyx_pro','ONYX-COMPANY-01','ONYX-BRANCH-01'," +
        "null,$3::text,'customer_statement_entries',0,null,null,null)",
      [orgId,statementScopeKeys[currencyCode],currencyCode],
    );
  }

  async function stageCustomerStatementPage(currencyCode, version, rows) {
    const scopeKey = statementScopeKeys[currencyCode];
    // Force the stale v2 fingerprint to sort after v3; commit version must win.
    const fingerprint = version === 2 ? "f".repeat(64) : version === 3 ? "0".repeat(64) : hash("P2-statement-" + currencyCode + "-page-" + version);
    const createdCount = rows.filter(row => row.disposition === "created").length;
    const updatedCount = rows.filter(row => row.disposition === "updated").length;
    const unchangedCount = rows.filter(row => row.disposition === "unchanged").length;
    const rejectedCount = rows.filter(row => row.disposition === "rejected").length;
    const conflictedCount = rows.filter(row => row.disposition === "conflicted").length;
    await db.unsafe(
      "insert into public.erp_sync_page_receipts(" +
        "organization_id,scope_key,page_fingerprint,response_sha256,next_cursor_present," +
        "http_status,external_request_id,pending_watermark,completed_watermark," +
        "records_received,created_count,updated_count,unchanged_count,rejected_count," +
        "conflicted_count,completed,committed_version,recorded_at" +
      ") values($1::uuid,$2::text,$3::text,$4::text,false,200,null,null,$5::timestamptz," +
        "$6::integer,$7::integer,$8::integer,$9::integer,$10::integer,$11::integer,true,$12::bigint,$13::timestamptz)",
      [orgId,scopeKey,fingerprint,hash("P2-statement-response-" + currencyCode + "-" + version),
        statementWatermark,rows.length,createdCount,updatedCount,unchangedCount,rejectedCount,conflictedCount,version,statementWatermark],
    );
    for (const row of rows) {
      await db.unsafe(
        "insert into public.erp_sync_page_record_outcomes(" +
          "organization_id,scope_key,page_fingerprint,external_id,source_updated_at," +
          "fields,disposition,disposition_reason,recorded_at" +
        ") values($1::uuid,$2::text,$3::text,$4::text,$5::timestamptz,$6::text::jsonb,$7::text,$8::text,$9::timestamptz)",
        [orgId,scopeKey,fingerprint,row.externalId,statementWatermark,
          JSON.stringify(row.fields),row.disposition,row.dispositionReason ?? null,statementWatermark],
      );
    }
    await db.unsafe(
      "update public.erp_sync_checkpoints set version=$3::bigint," +
        "cursor_ciphertext=null,pending_watermark=null,completed_watermark=$4::timestamptz," +
        "updated_at=statement_timestamp() " +
      "where organization_id=$1::uuid and scope_key=$2::text",
      [orgId,scopeKey,version,statementWatermark],
    );
    await db.unsafe(
      "select public.refresh_customer_financial_source_statement_scopes($1::uuid,$2::uuid)",
      [orgId,customerId],
    );
  }

  const statementToday = new Date().toISOString().slice(0,10);
  const statementYesterday = new Date(Date.now()-24*60*60*1000).toISOString().slice(0,10);
  const statementEntryFields = (overrides) => ({
    external_customer_id:"ONYX-CUST-0001",
    currency_code:"YER",
    entry_reference:"ENTRY-DEFAULT",
    entry_date:statementToday,
    due_date:null,
    entry_type:"adjustment",
    debit_amount:"0.01",
    credit_amount:"0",
    source_document_number:null,
    description:"P2 isolated customer statement acceptance",
    ...overrides,
  });
  await stageCustomerStatementPage("YER",1,[
    {
      externalId:"ONYX-YER-INVOICE-001",
      fields:statementEntryFields({
        entry_reference:"JV-YER-001",entry_date:statementYesterday,entry_type:"invoice",
        debit_amount:"100.00",source_document_number:"INV-ERP-YER-001",description:"فاتورة YER",
      }),
      disposition:"created",
    },
    {
      externalId:"ONYX-YER-PAYMENT-001",
      fields:statementEntryFields({
        entry_reference:"RC-YER-001",entry_date:statementToday,entry_type:"payment",
        debit_amount:"0",credit_amount:"20.00",source_document_number:"RC-ERP-YER-001",description:"سداد YER",
      }),
      disposition:"created",
    },
  ]);
  await stageCustomerStatementPage("USD",1,[
    {
      externalId:"ONYX-USD-OPENING-001",
      fields:statementEntryFields({
        currency_code:"USD",entry_reference:"OB-USD-001",entry_date:statementYesterday,
        entry_type:"opening_balance",debit_amount:"5.50",
        source_document_number:"OPEN-ERP-USD-001",description:"رصيد افتتاحي USD",
      }),
      disposition:"created",
    },
  ]);

  const mappedStatementScopes = await db.unsafe(
    "select currency_code,scope_key,binding_revision,checkpoint_version,completed_watermark " +
    "from public.customer_financial_source_statement_scopes " +
    "where organization_id=$1::uuid and customer_id=$2::uuid order by currency_code",
    [orgId,customerId],
  );
  assert.deepEqual(mappedStatementScopes.map(row=>row.currency_code),["USD","YER"],
    "completed P4 checkpoints and P2 sync evidence map both customer currency scopes");
  assert.ok(mappedStatementScopes.every(row=>row.binding_revision===statementBinding.revision &&
    Number(row.checkpoint_version)===1 &&
    new Date(row.completed_watermark).getTime()===new Date(statementWatermark).getTime()),
    "each currency scope pins the exact binding revision, checkpoint version and watermark");

  const positiveExternalStatement = await rpc(
    customerDb,"select public.get_customer_account_statement() as result",
  );
  assert.equal(positiveExternalStatement.source_mode,"ONYX");
  assert.deepEqual(positiveExternalStatement.invoices,[]);
  assert.deepEqual(positiveExternalStatement.payments,[]);
  assert.deepEqual(positiveExternalStatement.credits,[]);
  assert.equal(positiveExternalStatement.summary,null);
  const positiveCurrencies = Object.fromEntries(
    positiveExternalStatement.external_statement.currencies.map(row=>[row.currency_code,row]),
  );
  assert.deepEqual(Object.keys(positiveCurrencies).sort(),["USD","YER"]);
  assert.equal(positiveCurrencies.YER.entry_count,2);
  assert.equal(Number(positiveCurrencies.YER.total_debit),100);
  assert.equal(Number(positiveCurrencies.YER.total_credit),20);
  assert.equal(Number(positiveCurrencies.YER.closing_balance),80);
  assert.equal(positiveCurrencies.YER.details_partial,false);
  const yerRunning = Object.fromEntries(
    positiveCurrencies.YER.entries.map(row=>[row.entry_reference,Number(row.running_balance)]),
  );
  assert.equal(yerRunning["JV-YER-001"],100);
  assert.equal(yerRunning["RC-YER-001"],80);
  assert.equal(positiveCurrencies.USD.entry_count,1);
  assert.equal(Number(positiveCurrencies.USD.total_debit),5.5);
  assert.equal(Number(positiveCurrencies.USD.total_credit),0);
  assert.equal(Number(positiveCurrencies.USD.closing_balance),5.5);
  assert.equal(Number(positiveCurrencies.USD.entries[0].running_balance),5.5);
  const externalDtoText = JSON.stringify(positiveExternalStatement.external_statement);
  for (const privateValue of [
    "ONYX-CUST-0001","ONYX-COMPANY-01","ONYX-BRANCH-01",
    statementScopeKeys.YER,statementScopeKeys.USD,"external_customer_id",
  ]) {
    assert.equal(externalDtoText.includes(privateValue),false,
      "customer statement does not expose raw provider or scope identity " + privateValue);
  }

  await stageCustomerStatementPage("YER",2,[
    {
      externalId:"ONYX-YER-WRONG-CURRENCY-001",
      fields:statementEntryFields({
        currency_code:"USD",entry_reference:"WRONG-CURRENCY-001",
        entry_type:"invoice",debit_amount:"1.00",
        description:"Deliberately malformed isolated test fixture",
      }),
      disposition:"created",
    },
    {
      externalId:"ONYX-YER-WRONG-CUSTOMER-001",
      fields:statementEntryFields({
        external_customer_id:"ONYX-OTHER-CUSTOMER",
        entry_reference:"WRONG-CUSTOMER-001",entry_type:"invoice",
        debit_amount:"2.00",description:"Deliberately misattributed isolated test fixture",
      }),
      disposition:"created",
    },
  ]);
  await expectFailure(
    "customer statement refuses a corrupted ERP row whose currency differs from its scope",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );

  await stageCustomerStatementPage("YER",3,[
    {
      externalId:"ONYX-YER-WRONG-CURRENCY-001",
      fields:statementEntryFields({
        currency_code:"YER",entry_reference:"ADJ-YER-001",
        entry_type:"adjustment",debit_amount:"1.00",
        description:"Corrected source currency after provider re-export",
      }),
      disposition:"updated",
    },
    {
      externalId:"ONYX-YER-WRONG-CUSTOMER-001",
      fields:statementEntryFields({
        external_customer_id:"ONYX-CUST-0001",
        entry_reference:"ADJ-YER-002",entry_type:"adjustment",
        debit_amount:"2.00",description:"Corrected customer identity after provider re-export",
      }),
      disposition:"updated",
    },
  ]);
  const correctedExternalStatement = await rpc(
    customerDb,"select public.get_customer_account_statement() as result",
  );
  const correctedYer = correctedExternalStatement.external_statement.currencies.find(
    row=>row.currency_code==="YER",
  );
  assert.equal(correctedYer.entry_count,4);
  assert.equal(Number(correctedYer.total_debit),103);
  assert.equal(Number(correctedYer.total_credit),20);
  assert.equal(Number(correctedYer.closing_balance),83);
  assert.ok("f".repeat(64) > "0".repeat(64), "stale v2 fingerprint deliberately sorts after corrected v3");
  assert.equal(correctedYer.entries.some(row=>row.entry_reference==="WRONG-CURRENCY-001"),false,
    "stale rejected outcome cannot shadow the later committed correction when outcome timestamps tie");
  assert.equal(correctedYer.entries.some(row=>row.entry_reference==="WRONG-CUSTOMER-001"),false,
    "a statement row for a different external customer must not be attributed to this customer");

  await stageCustomerStatementPage("YER",4,[
    {
      externalId:"ONYX-YER-UNATTRIBUTABLE-001",
      fields:{
        currency_code:"YER",entry_reference:"UNATTRIBUTABLE-001",
        entry_date:statementToday,due_date:null,entry_type:"invoice",
        debit_amount:"1.00",credit_amount:"0",source_document_number:null,
        description:"Rejected row without a customer identity",
      },
      disposition:"rejected",
      dispositionReason:"same_timestamp_payload_mismatch",
    },
  ]);
  await expectFailure(
    "customer statement refuses an unattributable rejected ERP row instead of publishing an incomplete balance",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );

  // Bound customer-visible ERP text and reject impossible dates. Each malformed
  // row is corrected under the same external ID in a later committed version.
  await stageCustomerStatementPage("YER",5,[
    {
      externalId:"ONYX-YER-UNATTRIBUTABLE-001",
      fields:statementEntryFields({
        entry_reference:"UNATTRIBUTABLE-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",description:"Corrected customer attribution",
      }),
      disposition:"updated",
    },
    {
      externalId:"ONYX-YER-DESCRIPTION-LIMIT-001",
      fields:statementEntryFields({
        entry_reference:"DESCRIPTION-LIMIT-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",description:"D".repeat(501),
      }),
      disposition:"created",
    },
  ]);
  await expectFailure(
    "customer statement rejects ERP descriptions longer than 500 characters",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );
  await stageCustomerStatementPage("YER",6,[
    {
      externalId:"ONYX-YER-DESCRIPTION-LIMIT-001",
      fields:statementEntryFields({
        entry_reference:"DESCRIPTION-LIMIT-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",description:"D".repeat(500),
      }),
      disposition:"updated",
    },
  ]);
  const afterDescriptionRepair = await rpc(customerDb,"select public.get_customer_account_statement() as result");
  const yerAfterDescriptionRepair = afterDescriptionRepair.external_statement.currencies.find(row=>row.currency_code==="YER");
  assert.ok(yerAfterDescriptionRepair);
  assert.equal(yerAfterDescriptionRepair.entry_count,6);
  assert.equal(Number(yerAfterDescriptionRepair.closing_balance),83.02);
  assert.equal(
    yerAfterDescriptionRepair.entries.find(row=>row.entry_reference==="DESCRIPTION-LIMIT-001")?.description.length,
    500,
    "the exact 500-character description boundary remains accepted",
  );

  await stageCustomerStatementPage("YER",7,[
    {
      externalId:"ONYX-YER-DOCUMENT-LIMIT-001",
      fields:statementEntryFields({
        entry_reference:"DOCUMENT-LIMIT-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",source_document_number:"D".repeat(161),
      }),
      disposition:"created",
    },
  ]);
  await expectFailure(
    "customer statement rejects source document numbers longer than 160 characters",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );
  await stageCustomerStatementPage("YER",8,[
    {
      externalId:"ONYX-YER-DOCUMENT-LIMIT-001",
      fields:statementEntryFields({
        entry_reference:"DOCUMENT-LIMIT-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",source_document_number:"N".repeat(160),
      }),
      disposition:"updated",
    },
  ]);
  const afterDocumentRepair = await rpc(customerDb,"select public.get_customer_account_statement() as result");
  const yerAfterDocumentRepair = afterDocumentRepair.external_statement.currencies.find(row=>row.currency_code==="YER");
  assert.ok(yerAfterDocumentRepair);
  assert.equal(Number(yerAfterDocumentRepair.closing_balance),83.03);
  assert.equal(
    yerAfterDocumentRepair.entries.find(row=>row.entry_reference==="DOCUMENT-LIMIT-001")?.source_document_number.length,
    160,
    "the exact 160-character source-document boundary remains accepted",
  );

  await stageCustomerStatementPage("YER",9,[
    {
      externalId:"ONYX-YER-INVALID-CALENDAR-DATE-001",
      fields:statementEntryFields({
        entry_reference:"INVALID-CALENDAR-DATE-001",entry_date:"2026-02-31",entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",
      }),
      disposition:"created",
    },
  ]);
  await expectFailure(
    "customer statement rejects impossible calendar dates with a controlled integrity error",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );
  await stageCustomerStatementPage("YER",10,[
    {
      externalId:"ONYX-YER-INVALID-CALENDAR-DATE-001",
      fields:statementEntryFields({
        entry_reference:"INVALID-CALENDAR-DATE-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",
      }),
      disposition:"updated",
    },
  ]);
  const afterDateRepair = await rpc(customerDb,"select public.get_customer_account_statement() as result");
  const yerAfterDateRepair = afterDateRepair.external_statement.currencies.find(row=>row.currency_code==="YER");
  assert.ok(yerAfterDateRepair);
  assert.equal(Number(yerAfterDateRepair.closing_balance),83.04);
  assert.equal(yerAfterDateRepair.entries.some(row=>row.entry_reference==="INVALID-CALENDAR-DATE-001"),true);

  await stageCustomerStatementPage("YER",11,[
    {
      externalId:"ONYX-YER-INVALID-DUE-DATE-001",
      fields:statementEntryFields({
        entry_reference:"INVALID-DUE-DATE-001",entry_date:statementToday,due_date:"2026-02-31",
        entry_type:"adjustment",debit_amount:"0.01",credit_amount:"0",
      }),
      disposition:"created",
    },
  ]);
  await expectFailure(
    "customer statement rejects impossible due dates with a controlled integrity error",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );
  await stageCustomerStatementPage("YER",12,[
    {
      externalId:"ONYX-YER-INVALID-DUE-DATE-001",
      fields:statementEntryFields({
        entry_reference:"INVALID-DUE-DATE-001",entry_date:statementToday,due_date:statementToday,
        entry_type:"adjustment",debit_amount:"0.01",credit_amount:"0",
      }),
      disposition:"updated",
    },
  ]);
  const afterDueDateRepair = await rpc(customerDb,"select public.get_customer_account_statement() as result");
  const yerAfterDueDateRepair = afterDueDateRepair.external_statement.currencies.find(row=>row.currency_code==="YER");
  assert.ok(yerAfterDueDateRepair);
  assert.equal(Number(yerAfterDueDateRepair.closing_balance),83.05);
  assert.equal(
    yerAfterDueDateRepair.entries.find(row=>row.entry_reference==="INVALID-DUE-DATE-001")?.due_date,
    statementToday,
    "a corrected due date becomes visible only after its later committed version",
  );

  await stageCustomerStatementPage("YER",13,[
    {
      externalId:"ONYX-YER-ZERO-AMOUNT-SIDES-001",
      fields:statementEntryFields({
        entry_reference:"ZERO-AMOUNT-SIDES-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0",credit_amount:"0",
      }),
      disposition:"created",
    },
  ]);
  await expectFailure(
    "customer statement rejects rows with neither a positive debit nor a positive credit",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );
  await stageCustomerStatementPage("YER",14,[
    {
      externalId:"ONYX-YER-ZERO-AMOUNT-SIDES-001",
      fields:statementEntryFields({
        entry_reference:"ZERO-AMOUNT-SIDES-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0",
      }),
      disposition:"updated",
    },
  ]);
  const afterZeroSideRepair = await rpc(customerDb,"select public.get_customer_account_statement() as result");
  assert.ok(afterZeroSideRepair.external_statement.currencies
    .find(row=>row.currency_code==="YER")?.entries
    .some(row=>row.entry_reference==="ZERO-AMOUNT-SIDES-001"),
    "later exact-one-side correction must become customer-visible");

  await stageCustomerStatementPage("YER",15,[
    {
      externalId:"ONYX-YER-DUAL-AMOUNT-SIDES-001",
      fields:statementEntryFields({
        entry_reference:"DUAL-AMOUNT-SIDES-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0.01",credit_amount:"0.01",
      }),
      disposition:"created",
    },
  ]);
  await expectFailure(
    "customer statement rejects rows with both a positive debit and positive credit",
    rpc(customerDb,"select public.get_customer_account_statement() as result"),
    "55000",
    "ERP customer statement contains rejected or invalid records",
  );
  await stageCustomerStatementPage("YER",16,[
    {
      externalId:"ONYX-YER-DUAL-AMOUNT-SIDES-001",
      fields:statementEntryFields({
        entry_reference:"DUAL-AMOUNT-SIDES-001",entry_date:statementToday,entry_type:"adjustment",
        debit_amount:"0",credit_amount:"0.01",
      }),
      disposition:"updated",
    },
  ]);
  const afterDualSideRepair = await rpc(customerDb,"select public.get_customer_account_statement() as result");
  assert.ok(afterDualSideRepair.external_statement.currencies
    .find(row=>row.currency_code==="YER")?.entries
    .some(row=>row.entry_reference==="DUAL-AMOUNT-SIDES-001"),
    "later credit-only correction must become customer-visible");

  await db.unsafe(
    "delete from public.customer_financial_source_statement_scopes " +
    "where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId,customerId],
  );
  if (p4HarnessAbsent) {
    await db.unsafe("drop table public.erp_sync_page_record_outcomes");
    await db.unsafe("drop table public.erp_sync_page_receipts");
    await db.unsafe("drop table public.erp_sync_checkpoints");
  }

  const syncStateBeforeFuture = await db.unsafe(
    "select source_as_of,last_synced_at,source_evidence_sha256 " +
    "from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  const syncCountBeforeFuture = await db.unsafe(
    "select count(*)::integer as count from public.customer_financial_source_sync_evidence " +
    "where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  const futureSyncTime = await serviceDb.unsafe("select statement_timestamp()+interval '1 minute' as as_of");
  await expectFailure(
    "provider sync rejects a future source watermark",
    rpc(serviceDb, syncSql, [
      orgId, customerId, "ONYX", "ONYX-CUST-0001", futureSyncTime[0].as_of,
      hash("future-source-watermark"), 1, ["YER"], "ONYX-COMPANY-01", "ONYX-BRANCH-01", "FUTURE-SNAPSHOT",
    ]),
    "22023",
    "valid ERP source sync evidence metadata",
  );
  const [syncStateAfterFuture,syncCountAfterFuture] = await Promise.all([
    db.unsafe(
      "select source_as_of,last_synced_at,source_evidence_sha256 " +
      "from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid",
      [orgId, customerId],
    ),
    db.unsafe(
      "select count(*)::integer as count from public.customer_financial_source_sync_evidence " +
      "where organization_id=$1::uuid and customer_id=$2::uuid",
      [orgId, customerId],
    ),
  ]);
  assert.deepEqual(syncStateAfterFuture, syncStateBeforeFuture,
    "rejected future watermark must not change the active source binding");
  assert.equal(syncCountAfterFuture[0].count, syncCountBeforeFuture[0].count,
    "rejected future watermark must not create a source sync evidence row");

  await expectFailure(
    "same provider evidence hash with changed metadata",
    rpc(serviceDb, syncSql, [...syncArgs.slice(0, 6), 4, syncArgs[7], syncArgs[8], syncArgs[9], syncArgs[10]]),
    "22023",
    "replayed with different metadata",
  );
  const staleTime = await serviceDb.unsafe("select statement_timestamp()-interval '10 minutes' as as_of");
  await expectFailure(
    "source watermark cannot move backwards",
    rpc(serviceDb, syncSql, [orgId, customerId, "ONYX", "ONYX-CUST-0001", staleTime[0].as_of, hash("old-snapshot"), 1, ["YER"], "ONYX-COMPANY-01", "ONYX-BRANCH-01", "OLD-SNAPSHOT"]),
    "40001",
    "move the customer statement watermark backwards",
  );
  await expectFailure(
    "sync cannot write another external customer account reference",
    rpc(serviceDb, syncSql, [orgId, customerId, "ONYX", "ONYX-CUST-OTHER", syncTime[0].as_of, hash("wrong-account"), 1, ["YER"], "ONYX-COMPANY-01", "ONYX-BRANCH-01", "WRONG-ACCOUNT"]),
    "42501",
    "does not match the active customer financial source binding",
  );
  await expectFailure(
    "matching customer account cannot be synced across an incorrect ERP company or branch",
    rpc(serviceDb, syncSql, [orgId, customerId, "ONYX", "ONYX-CUST-0001", syncTime[0].as_of, hash("wrong-company-branch"), 1, ["YER"], "ONYX-COMPANY-OTHER", "ONYX-BRANCH-OTHER", "WRONG-SCOPE"]),
    "42501",
    "does not match the active customer financial source binding",
  );

  const mutakamelRequest = await requestSource(
    accountantDb, customerId, "MUTAKAMEL", "MUT-CUST-0001",
    "cutover from Onyx to Mutakamel after full reconciliation", randomUUID() + randomUUID(), 2,
    "MUT-COMPANY-01", "MUT-BRANCH-01",
  );
  assert.equal(mutakamelRequest.status, "pending_reconciliation");
  const mutakamelTime = await serviceDb.unsafe("select (statement_timestamp()-interval '2 minutes')::text as as_of");
  await recordReconciliation(
    mutakamelRequest.request_id, "matched", mutakamelTime[0].as_of,
    hash("matched-mutakamel"), "MUT-REF-001", matchingCurrencyBalances,
  );
  const mutakamelApproved = await reviewSource(managerDb, mutakamelRequest.request_id, "approve", "Mutakamel opening balances and currencies reconciled");
  assert.equal(mutakamelApproved.source_mode, "MUTAKAMEL");
  assert.equal(mutakamelApproved.revision, 3);

  const mutakamelCustomerResolver = await rpc(
    customerDb,
    "select public.get_my_customer_financial_source() as result",
  );
  assert.equal(mutakamelCustomerResolver.source_mode, "MUTAKAMEL",
    "customer resolver must expose the approved MUTAKAMEL mode, not an APP_ONLY alias");
  assert.equal(mutakamelCustomerResolver.can_read_app_ledger, false,
    "MUTAKAMEL binding must never authorize the internal app ledger");
  await expectFailure(
    "MUTAKAMEL customer statement fails closed when its own provider evidence or P4 staging is unavailable",
    rpc(customerDb, "select public.get_customer_account_statement() as result"),
    "55000",
    "app ledger fallback is prohibited",
  );

  await expectFailure(
    "MUTAKAMEL source rejects internal single-invoice payment writes",
    rpc(accountantDb,
      "select public.record_customer_payment($1::uuid,1.00::numeric,'cash',$2::uuid,'MUTAKAMEL-WRITE','external-source write denial') as result",
      [sourceTestInvoiceId, randomUUID()]),
    "55000",
    "active APP_ONLY financial source",
  );

  await assertCreditMemoJournalWritesDenied("MUTAKAMEL");
  await assertInvoicePaymentJournalsDenied("MUTAKAMEL");

  const mutakamelJournalHeadersHidden = await managerDb.unsafe(
    "select id from public.accounting_journal_entries " +
    "where organization_id=$1::uuid and id=any($2::uuid[])",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.equal(mutakamelJournalHeadersHidden.length,0,
    "staff journal-header RLS hides APP_ONLY customer source rows after MUTAKAMEL cutover");
  const mutakamelJournalLinesHidden = await managerDb.unsafe(
    "select journal_entry_id from public.accounting_journal_lines " +
    "where organization_id=$1::uuid and journal_entry_id=any($2::uuid[])",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.equal(mutakamelJournalLinesHidden.length,0,
    "staff journal-line RLS hides APP_ONLY customer lines after MUTAKAMEL cutover");
  const mutakamelPostingRowsHidden = await managerDb.unsafe(
    "select id from public.accounting_customer_source_postings " +
    "where organization_id=$1::uuid and source_id=any($2::uuid[])",
    [orgId,[sourceTestInvoiceId,sourceTestSinglePaymentId]],
  );
  assert.equal(mutakamelPostingRowsHidden.length,0,
    "staff RLS hides APP_ONLY invoice/payment posting evidence after MUTAKAMEL cutover");
  const mutakamelCreditMemoHidden = await managerDb.unsafe(
    "select id from public.customer_return_credit_memos " +
    "where organization_id=$1::uuid and id=$2::uuid",
    [orgId,sourceTestCreditMemoId],
  );
  assert.equal(mutakamelCreditMemoHidden.length,0,
    "staff RLS hides APP_ONLY return-credit memo data after MUTAKAMEL cutover");

  await expectFailure(
    "MUTAKAMEL customer cannot list APP_ONLY receipts through the customer RPC",
    rpc(customerDb, "select public.get_my_customer_payment_receipt_print_options(50,0) as result"),
    "55000",
    "APP_ONLY customer receipt history",
  );
  await expectFailure(
    "MUTAKAMEL customer cannot print an APP_ONLY receipt through the customer RPC",
    rpc(customerDb, "select public.get_my_customer_payment_receipt_print_data($1::uuid) as result", [sourceTestReceiptId]),
    "55000",
    "APP_ONLY customer receipt print",
  );


  await expectFailure(
    "staff Customer 360 cannot return an APP_ONLY finance snapshot after MUTAKAMEL cutover",
    rpc(managerDb, "select public.get_staff_customer_360($1::uuid) as result", [customerId]),
    "55000",
    "APP_ONLY Customer 360 finance snapshot",
  );

  const mutakamelReceiptOptions = await rpc(accountantDb,
    "select public.get_customer_payment_receipt_print_options(100,0) as result");
  assert.equal(mutakamelReceiptOptions.receipts.some(row => row.id === sourceTestReceiptId), false,
    "APP_ONLY receipt remains excluded after MUTAKAMEL cutover");

  const mutakamelPaymentSourceDecision = await rpc(managerDb,
    "select public.staff_customer_app_only_financial_rows_read_allowed($1::uuid,$2::uuid) as result",
    [customerId, orgId]);
  assert.equal(mutakamelPaymentSourceDecision, false,
    "manager APP_ONLY payment-read guard denies app allocations after MUTAKAMEL cutover");
  await expectFailure(
    "MUTAKAMEL source cannot print an APP_ONLY receipt",
    rpc(accountantDb,
      "select public.get_staff_customer_payment_receipt_print_data($1::uuid) as result",
      [sourceTestReceiptId]),
    "55000",
    "APP_ONLY receipt print",
  );

  const appOnlyRequest = await requestSource(
    managerDb, customerId, "APP_ONLY", null,
    "return to app-only after closing and matching external balances", randomUUID() + randomUUID(), 3,
  );
  assert.equal(appOnlyRequest.status, "pending_reconciliation");
  const appOnlyTime = await serviceDb.unsafe("select (statement_timestamp()-interval '2 minutes')::text as as_of");
  await recordReconciliation(
    appOnlyRequest.request_id, "matched", appOnlyTime[0].as_of,
    hash("matched-app-only"), "APP-LEDGER-CUTOVER-001", matchingCurrencyBalances,
  );
  const appOnlyApproved = await reviewSource(accountantDb, appOnlyRequest.request_id, "approve", "all external balances reconciled to the app ledger before cutover");
  assert.equal(appOnlyApproved.source_mode, "APP_ONLY");
  assert.equal(appOnlyApproved.revision, 4);

  const restoredJournalHeaders = await managerDb.unsafe(
    "select id::text as id from public.accounting_journal_entries " +
    "where organization_id=$1::uuid and id=any($2::uuid[]) order by id",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.deepEqual(restoredJournalHeaders.map(row=>row.id).sort(),[...sourceBoundCustomerJournalIds].sort(),
    "staff source-bound journal headers reappear only after approved APP_ONLY return");
  const restoredJournalLines = await managerDb.unsafe(
    "select journal_entry_id from public.accounting_journal_lines " +
    "where organization_id=$1::uuid and journal_entry_id=any($2::uuid[])",
    [orgId,sourceBoundCustomerJournalIds],
  );
  assert.equal(restoredJournalLines.length,4,
    "staff customer journal lines reappear after APP_ONLY return");
  const restoredCustomerPostingRows = await managerDb.unsafe(
    "select id from public.accounting_customer_source_postings " +
    "where organization_id=$1::uuid and source_id=any($2::uuid[])",
    [orgId,[sourceTestInvoiceId,sourceTestSinglePaymentId]],
  );
  assert.equal(restoredCustomerPostingRows.length,2,
    "staff invoice/payment posting evidence reappears after APP_ONLY return");
  const restoredCreditMemoRows = await managerDb.unsafe(
    "select id from public.customer_return_credit_memos " +
    "where organization_id=$1::uuid and id=$2::uuid",
    [orgId,sourceTestCreditMemoId],
  );
  assert.equal(restoredCreditMemoRows.length,1,
    "staff return-credit memo header reappears after APP_ONLY return");


  for (const fixture of customerSourcePostingFixtures) {
    await expectFailure(
      "APP_ONLY accounting source-posting evidence remains append-only",
      db.unsafe(
        "update public.accounting_customer_source_postings set payload_fingerprint=payload_fingerprint " +
        "where organization_id=$1::uuid and journal_entry_id=$2::uuid",
        [orgId,fixture.journalId],
      ),
      "55000",
      "append-only",
    );
    await expectFailure(
      "APP_ONLY accounting source-posting evidence cannot be deleted",
      db.unsafe(
        "delete from public.accounting_customer_source_postings " +
        "where organization_id=$1::uuid and journal_entry_id=$2::uuid",
        [orgId,fixture.journalId],
      ),
      "55000",
      "append-only",
    );
  }
  for (const fixture of invoicePaymentJournalFixtures) {
    const restoredHeader = await db.unsafe(
      "update public.accounting_journal_entries set description=description " +
      "where id=$1::uuid and organization_id=$2::uuid returning id",
      [fixture.id,orgId],
    );
    assert.equal(restoredHeader.length,1,
      "APP_ONLY restores "+fixture.sourceType+" journal header writes");
    const restoredLine = await db.unsafe(
      "update public.accounting_journal_lines set memo=memo " +
      "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1 returning line_number",
      [orgId,fixture.id],
    );
    assert.equal(restoredLine.length,1,
      "APP_ONLY restores "+fixture.sourceType+" journal line writes");
    await expectFailure(
      "APP_ONLY "+fixture.sourceType+" journal cannot be detached from its immutable source identity",
      db.unsafe(
        "update public.accounting_journal_entries set source_type='manual',source_reference=NULL " +
        "where id=$1::uuid and organization_id=$2::uuid",
        [fixture.id,orgId],
      ),
      "55000",
      "source identity",
    );
  }

  const restoredCreditMemoJournalHeader = await db.unsafe(
    "update public.accounting_journal_entries set description=description " +
    "where id=$1::uuid and organization_id=$2::uuid returning id",
    [sourceTestCreditMemoJournalId,orgId],
  );
  assert.equal(restoredCreditMemoJournalHeader.length,1,
    "APP_ONLY source restores authorized mutations of its return-credit journal header");
  const restoredCreditMemoJournalLine = await db.unsafe(
    "update public.accounting_journal_lines set memo=memo " +
    "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1 returning line_number",
    [orgId,sourceTestCreditMemoJournalId],
  );
  assert.equal(restoredCreditMemoJournalLine.length,1,
    "APP_ONLY source restores authorized mutations of its return-credit journal lines");

  const restoredCreditMemoReversalHeader = await db.unsafe(
    "update public.accounting_journal_entries set description=description " +
    "where id=$1::uuid and organization_id=$2::uuid returning id",
    [sourceTestCreditMemoReversalJournalId,orgId],
  );
  assert.equal(restoredCreditMemoReversalHeader.length,1,
    "APP_ONLY source restores authorized mutations of credit-memo reversal journal header");
  const restoredCreditMemoReversalLine = await db.unsafe(
    "update public.accounting_journal_lines set memo=memo " +
    "where organization_id=$1::uuid and journal_entry_id=$2::uuid and line_number=1 returning line_number",
    [orgId,sourceTestCreditMemoReversalJournalId],
  );
  assert.equal(restoredCreditMemoReversalLine.length,1,
    "APP_ONLY source restores authorized mutations of credit-memo reversal journal line");
  await expectFailure(
    "APP_ONLY source-bound credit memo reversal journal cannot be detached from its immutable source identity",
    db.unsafe(
      "update public.accounting_journal_entries set source_type='manual',source_reference=NULL " +
      "where id=$1::uuid and organization_id=$2::uuid",
      [sourceTestCreditMemoReversalJournalId,orgId],
    ),
    "55000",
    "source identity",
  );

  await expectFailure(
    "APP_ONLY source-bound credit memo journal cannot be detached from its immutable source identity",
    db.unsafe(
      "update public.accounting_journal_entries set source_type='manual',source_reference=NULL " +
      "where id=$1::uuid and organization_id=$2::uuid",
      [sourceTestCreditMemoJournalId,orgId],
    ),
    "55000",
    "source identity",
  );

  await expectFailure(
    "service_role cannot directly suspend a customer financial-source binding",
    serviceDb.unsafe(
      "update public.customer_financial_source_bindings set source_status='suspended' where organization_id=$1::uuid and customer_id=$2::uuid",
      [orgId, customerId],
    ),
    "42501",
    "customer_financial_source_bindings",
  );
  await db.unsafe(
    "update public.customer_financial_source_bindings set source_status='suspended' where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  try {
    await expectFailure(
      "suspended APP_ONLY customer cannot list receipts",
      rpc(customerDb, "select public.get_my_customer_payment_receipt_print_options(50,0) as result"),
      "55000",
      "APP_ONLY customer receipt history",
    );
    await expectFailure(
      "suspended APP_ONLY customer cannot print receipts",
      rpc(customerDb, "select public.get_my_customer_payment_receipt_print_data($1::uuid) as result", [sourceTestReceiptId]),
      "55000",
      "APP_ONLY customer receipt print",
    );
  } finally {
    await db.unsafe(
      "update public.customer_financial_source_bindings set source_status='active' where organization_id=$1::uuid and customer_id=$2::uuid",
      [orgId, customerId],
    );
  }


  const identityIndex = await db.unsafe("select indexdef from pg_catalog.pg_indexes where schemaname='public' and indexname='customer_financial_source_external_identity_uniq'");
  assert.equal(identityIndex.length, 1, "ERP account identity unique index is installed");
  assert.ok(identityIndex[0].indexdef.includes("organization_id") && identityIndex[0].indexdef.includes("company_external_ref") && identityIndex[0].indexdef.includes("branch_external_ref") && identityIndex[0].indexdef.includes("external_account_ref"));
  const finalResolver = await rpc(customerDb, "select public.get_my_customer_financial_source() as result");
  assert.equal(finalResolver.source_mode, "APP_ONLY");
  assert.equal(finalResolver.can_read_app_ledger, true);

  const finalCustomer360 = await rpc(managerDb,
    "select public.get_staff_customer_360($1::uuid) as result",
    [customerId]);
  assert.equal(finalCustomer360.customer.id, customerId,
    "Customer 360 finance projection is restored only after approved APP_ONLY return");

  const finalStaffInvoiceRows = await managerDb.unsafe(
    "select id from public.customer_invoices where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
    [sourceTestInvoiceId, orgId, customerId],
  );
  const finalStaffInvoiceItemRows = await managerDb.unsafe(
    "select id from public.customer_invoice_items where id=$1::uuid and invoice_id=$2::uuid",
    [sourceTestInvoiceItemId, sourceTestInvoiceId],
  );
  assert.equal(finalStaffInvoiceRows.length, 1,
    "staff invoice metadata access returns only after approved APP_ONLY cutover");
  assert.equal(finalStaffInvoiceItemRows.length, 1,
    "staff invoice line access returns only after approved APP_ONLY cutover");
  const finalStatement = await rpc(customerDb, "select public.get_customer_account_statement() as result");
  assert.equal(finalStatement.source_mode, "APP_ONLY",
    "approved return exposes the internal customer ledger as the selected source again");
  assert.equal(JSON.stringify(finalStatement.summary), initialSummary,
    "source cutover must not synthesize or alter the app ledger");

  const singlePaymentReplayAfterReturn = await rpc(accountantDb,
    "select public.record_customer_payment($1::uuid,1.00::numeric,'cash',$2::uuid," +
      "'FIN-SOURCE-SINGLE','source routing single-payment acceptance fixture') as result",
    [sourceTestInvoiceId, sourceTestSinglePaymentIdempotencyKey],
  );
  assert.equal(singlePaymentReplayAfterReturn, sourceTestSinglePaymentId,
    "idempotent APP_ONLY payment replay is restored after approved source return");

  const receiptReplayAfterReturn = await rpc(accountantDb,
    "select public.record_customer_payment_allocation(" +
      "jsonb_build_array(" +
        "jsonb_build_object('invoice_id',$1::uuid,'amount','5.00')," +
        "jsonb_build_object('invoice_id',$2::uuid,'amount','7.00')" +
      "),'cash',$3::uuid,'FIN-SOURCE-RECEIPT','source routing acceptance fixture') as result",
    [sourceTestInvoiceId, sourceTestSecondInvoiceId, sourceTestReceiptIdempotencyKey],
  );
  assert.equal(receiptReplayAfterReturn.receipt_id, sourceTestReceiptId);
  assert.equal(receiptReplayAfterReturn.replayed, true,
    "idempotent multi-invoice receipt replay is restored after approved source return");

  const freshPaymentAfterReturn = await rpc(accountantDb,
    "select public.record_customer_payment($1::uuid,0.50::numeric,'cash',$2::uuid,'FIN-SOURCE-POST-RETURN','APP_ONLY payment writer restored') as result",
    [sourceTestInvoiceId, randomUUID()],
  );
  assert.ok(freshPaymentAfterReturn,
    "APP_ONLY single-invoice payment write is restored after approved source return");

  const freshReceiptAfterReturn = await rpc(accountantDb,
    "select public.record_customer_payment_allocation(" +
      "jsonb_build_array(" +
        "jsonb_build_object('invoice_id',$1::uuid,'amount','0.50')," +
        "jsonb_build_object('invoice_id',$2::uuid,'amount','0.75')" +
      "),'cash',$3::uuid,'FIN-SOURCE-POST-RETURN','APP_ONLY multi-invoice receipt writer restored') as result",
    [sourceTestInvoiceId, sourceTestSecondInvoiceId, randomUUID()],
  );
  assert.ok(freshReceiptAfterReturn.receipt_id);
  assert.equal(freshReceiptAfterReturn.allocation_count, 2);
  assert.equal(freshReceiptAfterReturn.replayed, false,
    "APP_ONLY multi-invoice receipt writer persists a new two-invoice receipt after return");
  const [freshReceiptHeaderRows,freshReceiptChildren] = await Promise.all([
    db.unsafe(
      "select id,total_amount::text as total_amount,allocation_count from public.customer_payment_receipts " +
      "where id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid",
      [freshReceiptAfterReturn.receipt_id,orgId,customerId],
    ),
    db.unsafe(
      "select invoice_id,amount::text as amount from public.customer_payments " +
      "where receipt_id=$1::uuid and organization_id=$2::uuid and customer_id=$3::uuid order by invoice_id",
      [freshReceiptAfterReturn.receipt_id,orgId,customerId],
    ),
  ]);
  assert.equal(freshReceiptHeaderRows.length, 1,
    "APP_ONLY multi-invoice receipt header is persisted after source return");
  assert.equal(freshReceiptHeaderRows[0].allocation_count, 2);
  assert.equal(freshReceiptChildren.length, 2,
    "APP_ONLY receipt writer persists one customer_payment allocation per invoice");

  const appOnlyInvoiceFixtureMarker = "ROLLBACK_APP_ONLY_INVOICE_SOURCE_WRITE_FIXTURE";
  const appOnlyInvoiceFixtureOrderId = randomUUID();
  const appOnlyInvoiceFixtureNumber = "FIN-SOURCE-RETURN-" + randomUUID().slice(0,8).toUpperCase();
  let appOnlyInvoiceFixtureRolledBack = false;
  try {
    await db.begin(async tx => {
      await tx.unsafe(
        "insert into public.orders(" +
          "id,organization_id,customer_id,order_number,status,notes,created_by,idempotency_key,idempotency_payload_hash" +
        ") values($1::uuid,$2::uuid,$3::uuid,$4::text,'pending','APP_ONLY source guard rollback fixture',$5::uuid,$6::text,$7::text)",
        [appOnlyInvoiceFixtureOrderId,orgId,customerId,appOnlyInvoiceFixtureNumber,customerProfile.id,randomUUID(),"f".repeat(64)],
      );
      const issuedInvoice = await tx.unsafe(
        "insert into public.customer_invoices(" +
          "organization_id,customer_id,order_id,invoice_number,status,currency,subtotal,tax_amount,total_amount" +
        ") values($1::uuid,$2::uuid,$3::uuid,$4::text,'issued','YER',1.00,0,1.00) returning id",
        [orgId,customerId,appOnlyInvoiceFixtureOrderId,"INV-"+appOnlyInvoiceFixtureNumber],
      );
      assert.equal(issuedInvoice.length,1,
        "APP_ONLY invoice source guard allows the real internal invoice header after approved source return");
      throw new Error(appOnlyInvoiceFixtureMarker);
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message!==appOnlyInvoiceFixtureMarker) throw error;
    appOnlyInvoiceFixtureRolledBack = true;
  }
  assert.equal(appOnlyInvoiceFixtureRolledBack,true,
    "APP_ONLY invoice fixture transaction is rolled back after proving the source guard allows it");
  const [rolledBackInvoice,rolledBackOrder]=await Promise.all([
    db.unsafe("select count(*)::integer as count from public.customer_invoices where organization_id=$1::uuid and order_id=$2::uuid",[orgId,appOnlyInvoiceFixtureOrderId]),
    db.unsafe("select count(*)::integer as count from public.orders where organization_id=$1::uuid and id=$2::uuid",[orgId,appOnlyInvoiceFixtureOrderId]),
  ]);
  assert.equal(rolledBackInvoice[0].count,0,"rolled-back APP_ONLY invoice leaves no financial document");
  assert.equal(rolledBackOrder[0].count,0,"rolled-back APP_ONLY invoice leaves no order fixture");

  const finalReceiptOptions = await rpc(accountantDb,
    "select public.get_customer_payment_receipt_print_options(100,0) as result");
  assert.ok(finalReceiptOptions.receipts.some(row => row.id === sourceTestReceiptId),
    "APP_ONLY receipt returns to the print selector after approved return cutover");
  const finalReceiptPrint = await rpc(accountantDb,
    "select public.get_staff_customer_payment_receipt_print_data($1::uuid) as result",
    [sourceTestReceiptId]);
  assert.equal(finalReceiptPrint.receipt.id, sourceTestReceiptId,
    "APP_ONLY receipt remains printable after source transitions");

  const finalPaymentSourceDecision = await rpc(managerDb,
    "select public.staff_customer_app_only_financial_rows_read_allowed($1::uuid,$2::uuid) as result",
    [customerId, orgId]);
  assert.equal(finalPaymentSourceDecision, true,
    "manager APP_ONLY payment-read guard is restored only after approved APP_ONLY cutover");

  await expectFailure(
    "staff cannot resolve a foreign tenant customer's financial source",
    rpc(managerDb, "select public.get_customer_financial_source_for_staff($1::uuid) as result", [foreignCustomerId]),
    "42501",
    "outside the active organization",
  );
  // Assert the complete source-history response is a strict staff-safe allowlist.
  const sourceHistory = await rpc(managerDb,
    "select public.get_customer_financial_source_change_history($1::uuid,20) as result",
    [customerId]);
  assert.ok(Array.isArray(sourceHistory.records));
  assert.ok(sourceHistory.total >= 3,
    "history retains all completed APP_ONLY / ONYX / MUTAKAMEL transitions");
  assert.ok(["APP_ONLY","ONYX","MUTAKAMEL"].every(mode =>
    sourceHistory.records.some(row => row.target_source_mode === mode)),
    "history preserves all three approved source modes");
  const historyPageIndex = await db.unsafe(
    "select idx.indisvalid,pg_catalog.pg_get_indexdef(idx.indexrelid) as indexdef " +
    "from pg_catalog.pg_index idx " +
    "join pg_catalog.pg_class index_class on index_class.oid=idx.indexrelid " +
    "join pg_catalog.pg_namespace ns on ns.oid=index_class.relnamespace " +
    "where ns.nspname='public' and index_class.relname='customer_financial_source_change_history_page_idx'",
  );
  assert.equal(historyPageIndex.length,1,
    "tenant/customer source history index is installed");
  assert.equal(historyPageIndex[0].indisvalid,true,
    "tenant/customer source history index is valid");
  assert.match(historyPageIndex[0].indexdef,
    /\(organization_id, customer_id, requested_at DESC, id DESC\)/i,
    "history index supports the exact tenant/customer newest-first keyset order");
  const safeHistoryKeys = [
    "can_review","current_source_mode","expected_binding_revision","reconciliation_currency_codes",
    "reconciliation_record_counts","reconciliation_result","reconciliation_source_as_of",
    "request_id","requested_at","review_reason","reviewed_at","reason",
    "status","target_source_mode",
  ].sort();
  for (const row of sourceHistory.records) {
    assert.deepEqual(Object.keys(row).sort(),safeHistoryKeys,
      "source history response stays within the documented DTO allowlist");
    assert.equal(typeof row.can_review,"boolean",
      "source history review affordance is a server-derived boolean");
    for (const forbidden of ["external_account_ref","company_external_ref","branch_external_ref",
      "evidence_hash","current_source_balance","target_source_balance"]) {
      assert.equal(Object.hasOwn(row,forbidden),false,
        "source history must not disclose " + forbidden);
    }
  }
  const oneRowHistory = await rpc(managerDb,
    "select public.get_customer_financial_source_change_history($1::uuid,1) as result",
    [customerId]);
  assert.equal(oneRowHistory.records.length,1,
    "legacy source history RPC remains compatible as a bounded first-page reader");
  assert.equal(oneRowHistory.total,sourceHistory.total,
    "source history total is consistent across bounded page sizes");

  const sourceHistoryPageOne = await rpc(managerDb,
    "select public.get_customer_financial_source_change_history_page(" +
      "$1::uuid,1,NULL::timestamptz,NULL::uuid) as result",
    [customerId]);
  assert.equal(sourceHistoryPageOne.records.length,1);
  assert.equal(sourceHistoryPageOne.has_more,true,
    "source history exposes another page when older changes remain");
  assert.equal(sourceHistoryPageOne.next_cursor.request_id,
    sourceHistoryPageOne.records[0].request_id,
    "source history cursor identifies the last visible row");
  const sourceHistoryPageTwo = await rpc(managerDb,
    "select public.get_customer_financial_source_change_history_page(" +
      "$1::uuid,1,$2::timestamptz,$3::uuid) as result",
    [customerId,sourceHistoryPageOne.next_cursor.requested_at,
      sourceHistoryPageOne.next_cursor.request_id]);
  assert.equal(sourceHistoryPageTwo.records.length,1,
    "source history cursor returns the next record");
  assert.notEqual(sourceHistoryPageTwo.records[0].request_id,
    sourceHistoryPageOne.records[0].request_id,
    "keyset pagination does not repeat the previous record");
  assert.equal(sourceHistoryPageTwo.total,sourceHistory.total,
    "keyset pages preserve the tenant/customer history total");
  await expectFailure(
    "source history rejects an incomplete cursor pair",
    rpc(managerDb,
      "select public.get_customer_financial_source_change_history_page(" +
        "$1::uuid,1,$2::timestamptz,NULL::uuid) as result",
      [customerId,new Date().toISOString()]),
    "22023",
    "cursor timestamp and request ID must be supplied together",
  );
  const historyPrivileges = await db.unsafe(
    "select " +
      "has_function_privilege('authenticated','public.get_customer_financial_source_change_history(uuid,integer)','EXECUTE') as authenticated_execute," +
      "has_function_privilege('anon','public.get_customer_financial_source_change_history(uuid,integer)','EXECUTE') as anon_execute," +
      "(select prosecdef from pg_catalog.pg_proc where oid='public.get_customer_financial_source_change_history(uuid,integer)'::regprocedure) as security_definer," +
      "has_function_privilege('authenticated','public.get_customer_financial_source_change_history_page(uuid,integer,timestamp with time zone,uuid)','EXECUTE') as page_authenticated_execute," +
      "has_function_privilege('anon','public.get_customer_financial_source_change_history_page(uuid,integer,timestamp with time zone,uuid)','EXECUTE') as page_anon_execute," +
      "(select prosecdef from pg_catalog.pg_proc where oid='public.get_customer_financial_source_change_history_page(uuid,integer,timestamp with time zone,uuid)'::regprocedure) as page_security_definer",
  );
  assert.equal(historyPrivileges[0].authenticated_execute,true);
  assert.equal(historyPrivileges[0].anon_execute,false);
  assert.equal(historyPrivileges[0].security_definer,true);
  assert.equal(historyPrivileges[0].page_authenticated_execute,true);
  assert.equal(historyPrivileges[0].page_anon_execute,false);
  assert.equal(historyPrivileges[0].page_security_definer,true);

  const audit = await db.unsafe(
    "select action,count(*)::integer as count from public.audit_logs where organization_id=$1::uuid and entity_id=$2::uuid and action like 'customer.financial_source.%' group by action order by action",
    [orgId, customerId],
  );
  const auditActions = new Set(audit.map(row => row.action));
  for (const expected of [
    "customer.financial_source.change.requested",
    "customer.financial_source.change.approved",
    "customer.financial_source.sync.recorded",
  ]) assert.ok(auditActions.has(expected), "missing financial-source audit action " + expected);

  const finalBinding = await db.unsafe(
    "select source_mode,source_status,external_account_ref,company_external_ref,branch_external_ref,revision from public.customer_financial_source_bindings where organization_id=$1::uuid and customer_id=$2::uuid",
    [orgId, customerId],
  );
  assert.equal(finalBinding[0].source_mode, "APP_ONLY");
  assert.equal(finalBinding[0].external_account_ref, null);
  assert.equal(finalBinding[0].company_external_ref, null);
  assert.equal(finalBinding[0].branch_external_ref, null);
  assert.equal(finalBinding[0].revision, 4);
  process.stdout.write(
    "Customer financial source routing PostgreSQL 17 acceptance: PASS " +
      JSON.stringify({
        transitions: ["APP_ONLY -> ONYX", "ONYX -> MUTAKAMEL", "MUTAKAMEL -> APP_ONLY"],
        concurrentIdempotency: true,
        sourceEvidenceAndFreshness: true,
        syncReplayAndMonotonicWatermark: true,
        sourceEvidenceAppendOnly: true,
        sourceChangeRequestIntentImmutable: true,
        makerChecker: true,
        financialPaymentWriteGuards: true,
        appOnlyPaymentWritesRestored: true,
        tenantIsolation: true,
        noExternalLedgerFallback: true,
        appLedgerSummaryUnchanged: true,
        auditActions: [...auditActions],
      }) +
      "\n",
  );
}

main()
  .catch(error => {
    process.stderr.write("Customer financial source routing acceptance failed: " + String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([db.end(), customerDb.end(), foreignCustomerDb.end(), managerDb.end(), managerRetryDb.end(), accountantDb.end(), serviceDb.end(), bindingLockProbeDb.end()]);
  });
