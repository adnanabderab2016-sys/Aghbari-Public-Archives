import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import postgres from "postgres";

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " is required for Customer 360 order history PostgreSQL 17 acceptance.");
  return value;
}

const db = postgres(requiredEnv("TEST_DATABASE_URL"), { max: 1, prepare: false, idle_timeout: 5 });
const fixtureIds = [];
let organizationId = null;
let customerId = null;

function asJson(value) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}

async function setIdentity(client, authUserId, email) {
  await client.unsafe("reset role").catch(() => {});
  await client.unsafe(
    "insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) " +
      "values($1::uuid,$1::uuid,now(),now(),now(),null,'Customer 360 order history PG17 acceptance','127.0.0.1'::inet) " +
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

async function page(client, targetCustomerId, limit, cursor = null) {
  const rows = await client.unsafe(
    "select public.get_staff_customer_order_history_page(" +
      "$1::uuid,$2::integer,$3::timestamptz,$4::uuid" +
    ") as result",
    [targetCustomerId, limit, cursor?.created_at ?? null, cursor?.id ?? null],
  );
  assert.equal(rows.length, 1, "order history page RPC must return exactly one row");
  return asJson(rows[0].result);
}

async function expectFailure(label, promise, code, messagePart) {
  let error = null;
  try { await promise; } catch (caught) { error = caught; }
  assert.ok(error, label + " must be rejected");
  assert.equal(String(error.code), code, label + " SQLSTATE");
  if (messagePart) assert.ok(String(error.message ?? "").includes(messagePart), label + " rejection reason");
  return error;
}

try {
  const versionRows = await db.unsafe("select current_setting('server_version_num') as version");
  const version = Number(versionRows[0]?.version);
  assert.ok(version >= 170000 && version < 180000, "acceptance must run on PostgreSQL 17");

  const adminEmail = requiredEnv("E2E_DEVICE_ADMIN_EMAIL").toLowerCase();
  const staffEmail = requiredEnv("E2E_STAFF_EMAIL").toLowerCase();
  const customerEmail = requiredEnv("E2E_EMAIL").toLowerCase();
  const foreignCustomerEmail = requiredEnv("E2E_EMAIL_B").toLowerCase();

  const staffRows = await db.unsafe(
    "select p.id as profile_id,p.auth_user_id,p.organization_id,p.email " +
      "from public.profiles p join public.user_roles r on r.profile_id=p.id " +
      "where lower(p.email)=lower($1) and r.role='admin' and p.is_active=true",
    [adminEmail],
  );
  assert.equal(staffRows.length, 1, "one active admin fixture must exist");
  const staff = staffRows[0];
  organizationId = staff.organization_id;
  const operationsStaffRows = await db.unsafe(
    "select p.profile_id as id,p.auth_user_id,p.organization_id,p.email " +
      "from (select p.id as profile_id,p.auth_user_id,p.organization_id,p.email " +
      "from public.profiles p join public.user_roles r on r.profile_id=p.id " +
      "where lower(p.email)=lower($1) and r.role='staff' and p.is_active=true) p " +
      "where p.organization_id=$2::uuid",
    [staffEmail, organizationId],
  );
  assert.equal(operationsStaffRows.length, 1, "one active operations staff fixture must exist in the admin tenant");

  const customerRows = await db.unsafe(
    "select c.id,c.organization_id from public.customers c " +
      "where c.organization_id=$1::uuid and lower(c.email)=lower($2) and c.status='approved'",
    [organizationId, customerEmail],
  );
  assert.equal(customerRows.length, 1, "one approved same-tenant customer fixture must exist");
  customerId = customerRows[0].id;

  const foreignRows = await db.unsafe(
    "select c.id from public.customers c " +
      "where lower(c.email)=lower($1) and c.organization_id<>$2::uuid",
    [foreignCustomerEmail, organizationId],
  );
  assert.equal(foreignRows.length, 1, "one foreign-tenant customer fixture must exist");

  const customerProfileRows = await db.unsafe(
    "select p.auth_user_id,p.email " +
      "from public.customers c " +
      "join public.profiles p on p.id=c.profile_id and p.organization_id=c.organization_id " +
      "where c.id=$1::uuid and c.organization_id=$2::uuid and c.status='approved' and p.is_active=true",
    [customerId, organizationId],
  );
  assert.equal(customerProfileRows.length, 1, "customer profile fixture must exist");

  const beforeRows = await db.unsafe(
    "select pg_catalog.count(*)::integer as count from public.orders where organization_id=$1::uuid and customer_id=$2::uuid",
    [organizationId, customerId],
  );
  const existingCount = Number(beforeRows[0].count);

  const fixtureTag = randomUUID().replaceAll("-", "");
  const atRows = await db.unsafe("select (pg_catalog.clock_timestamp()-interval '2 minutes')::timestamptz as at");
  const createdAt = atRows[0].at;
  const fixtures = Array.from({ length: 43 }, (_, index) => {
    const id = randomUUID();
    fixtureIds.push(id);
    return { id, orderNumber: "PG17-ORD-" + fixtureTag + "-" + String(index).padStart(3, "0"), index };
  });

  // Keep the real staff actor in JWT settings for order insert triggers, then
  // return to the privileged test connection for isolated fixture writes.
  await setIdentity(db, staff.auth_user_id, staff.email);
  await db.unsafe("reset role");

  await db.begin(async (tx) => {
    for (const fixture of fixtures) {
      await tx.unsafe(
        "insert into public.orders(" +
          "id,organization_id,customer_id,created_by,order_number,status,total_amount,total_items,created_at,updated_at" +
        ") values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,'confirmed',$6::numeric,$7::integer,$8::timestamptz,$8::timestamptz)",
        [fixture.id, organizationId, customerId, staff.profile_id, fixture.orderNumber, 1000 + fixture.index, 1 + (fixture.index % 5), createdAt],
      );
    }
  });

  await setIdentity(db, staff.auth_user_id, staff.email);
  const allRecords = [];
  let cursor = null;
  let pageNumber = 0;
  const expectedCount = existingCount + fixtures.length;
  for (;;) {
    const result = await page(db, customerId, 20, cursor);
    assert.ok(result && typeof result === "object", "order history result must be an object");
    assert.ok(Array.isArray(result.items), "order history items must be an array");
    assert.equal(typeof result.has_more, "boolean", "order history must declare continuation state");
    assert.ok(result.items.length <= 20, "order history must respect page limit");
    allRecords.push(...result.items);
    pageNumber += 1;

    if (result.has_more) {
      assert.ok(result.next_cursor, "non-terminal order page must return a cursor");
      const last = result.items[result.items.length - 1];
      assert.equal(result.next_cursor.id, last.id, "cursor must point to the last returned order");
      assert.equal(result.next_cursor.created_at, last.created_at);
      cursor = result.next_cursor;
    } else {
      assert.equal(result.next_cursor, null, "terminal order page must not return a cursor");
      break;
    }
    assert.ok(pageNumber <= 10, "order history pagination must terminate");
  }

  assert.equal(allRecords.length, expectedCount, "all existing and fixture orders must be returned exactly once");
  assert.equal(new Set(allRecords.map((row) => row.id)).size, expectedCount, "keyset pages must not duplicate orders");
  for (const id of fixtureIds) assert.ok(allRecords.some((row) => row.id === id), "every fixture order must appear");
  for (let index = 1; index < allRecords.length; index += 1) {
    const previous = allRecords[index - 1];
    const current = allRecords[index];
    const previousTime = Date.parse(previous.created_at);
    const currentTime = Date.parse(current.created_at);
    assert.ok(
      previousTime > currentTime || (previousTime === currentTime && previous.id > current.id),
      "all pages must retain created_at DESC, id DESC order",
    );
  }

  await expectFailure(
    "partial order-history cursor",
    page(db, customerId, 20, { created_at: createdAt, id: null }),
    "22023",
    "cursor must include both ordering fields",
  );
  await expectFailure(
    "foreign-tenant order history",
    page(db, foreignRows[0].id, 20, null),
    "42501",
    "customer is unavailable for the active organization",
  );

  await setIdentity(db, customerProfileRows[0].auth_user_id, customerProfileRows[0].email);
  await expectFailure(
    "customer role cannot read staff Customer 360 order history",
    page(db, customerId, 20, null),
    "42501",
    "finance-authorized staff permission is required",
  );

  await setIdentity(db, operationsStaffRows[0].auth_user_id, operationsStaffRows[0].email);
  await expectFailure(
    "operations staff role cannot bypass the Customer 360 finance authorization boundary",
    page(db, customerId, 20, null),
    "42501",
    "finance-authorized staff permission is required",
  );

  process.stdout.write(
    "CUSTOMER360_ORDER_HISTORY_PG17_PASS rows=" + allRecords.length +
    " pages=" + pageNumber +
    " duplicates=0 stable_order=PASS tenant_denial=PASS non_staff_denial=PASS partial_cursor_denial=PASS\n",
  );
} finally {
  await db.unsafe("reset role").catch(() => {});
  if (fixtureIds.length > 0) {
    await db.unsafe("delete from public.orders where id=any($1::uuid[])", [fixtureIds]).catch(() => {});
  }
  await db.end({ timeout: 5 }).catch(() => {});
}
