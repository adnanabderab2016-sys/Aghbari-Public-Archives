import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import postgres from "postgres";

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " is required for customer interaction history PostgreSQL 17 acceptance.");
  return value;
}

const db = postgres(requiredEnv("TEST_DATABASE_URL"), { max: 1, prepare: false, idle_timeout: 5 });
const fixtureIds = [];
let organizationId = null;
let customerId = null;
let staffProfileId = null;

function asJson(value) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}

async function setIdentity(client, authUserId, email) {
  await client.unsafe("reset role").catch(() => {});
  await client.unsafe(
    "insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) " +
      "values($1::uuid,$1::uuid,now(),now(),now(),null,'Customer interaction history PG17 acceptance','127.0.0.1'::inet) " +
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
    "select public.get_customer_interaction_history_page(" +
      "$1::uuid,$2::integer,$3::timestamptz,$4::timestamptz,$5::uuid" +
    ") as result",
    [
      targetCustomerId,
      limit,
      cursor?.interaction_at ?? null,
      cursor?.created_at ?? null,
      cursor?.id ?? null,
    ],
  );
  assert.equal(rows.length, 1, "history page RPC must return exactly one row");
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
  const pgVersionRows = await db.unsafe("select current_setting('server_version_num') as version");
  const pgVersion = Number(pgVersionRows[0]?.version);
  assert.ok(pgVersion >= 170000 && pgVersion < 180000, "acceptance must run on PostgreSQL 17");

  const adminEmail = requiredEnv("E2E_DEVICE_ADMIN_EMAIL").toLowerCase();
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
  staffProfileId = staff.profile_id;

  const customerRows = await db.unsafe(
    "select c.id,c.organization_id from public.customers c " +
      "where c.organization_id=$1::uuid and lower(c.email)=lower($2) and c.status='approved'",
    [organizationId, customerEmail],
  );
  assert.equal(customerRows.length, 1, "one approved same-tenant customer fixture must exist");
  customerId = customerRows[0].id;


  const foreignRows = await db.unsafe(
    "select c.id,c.organization_id from public.customers c " +
      "where lower(c.email)=lower($1) and c.organization_id<>$2::uuid",
    [foreignCustomerEmail, organizationId],
  );
  assert.equal(foreignRows.length, 1, "one foreign-tenant customer fixture must exist");

  const interactionAtRows = await db.unsafe("select (pg_catalog.clock_timestamp()-interval '1 minute')::timestamptz as at");
  const interactionAt = interactionAtRows[0].at;
  const fixtureTag = randomUUID().replaceAll("-", "");
  const rows = Array.from({ length: 103 }, (_, index) => {
    const id = randomUUID();
    fixtureIds.push(id);
    return {
      id,
      idempotencyKey: "pg17interaction" + fixtureTag + String(index).padStart(3, "0"),
      index,
    };
  });

  await db.begin(async (tx) => {
    for (const row of rows) {
      await tx.unsafe(
        "insert into public.customer_interactions(" +
          "id,organization_id,customer_id,recorded_by,idempotency_key,interaction_type,subject,details,interaction_at,created_at" +
        ") values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,'note',$6,$7,$8::timestamptz,$8::timestamptz)",
        [
          row.id, organizationId, customerId, staffProfileId, row.idempotencyKey,
          "PG17-HISTORY-" + fixtureTag + "-" + row.index,
          "Customer interaction history pagination fixture " + row.index,
          interactionAt,
        ],
      );
    }
  });

  // Capture the distinct customer's Auth identity while the test connection still
  // has fixture-setup privileges. After SET ROLE authenticated, profiles RLS
  // intentionally prevents staff from enumerating unrelated customer profiles.
  const customerProfileRows = await db.unsafe(
    "select p.auth_user_id,p.email " +
      "from public.customers c " +
      "join public.profiles p on p.id=c.profile_id and p.organization_id=c.organization_id " +
      "where c.id=$1::uuid and c.organization_id=$2::uuid and c.status='approved' and p.is_active=true",
    [customerId, organizationId],
  );
  assert.equal(customerProfileRows.length, 1, "customer profile fixture must exist");

  await setIdentity(db, staff.auth_user_id, staff.email);
  const allIds = [];
  let cursor = null;
  let pageNumber = 0;
  for (;;) {
    const result = await page(db, customerId, 40, cursor);
    assert.ok(result && typeof result === "object", "history page result must be an object");
    assert.ok(Array.isArray(result.items), "history page items must be an array");
    assert.equal(typeof result.has_more, "boolean", "history page must declare continuation state");
    pageNumber += 1;
    assert.ok(result.items.length <= 40, "history page must respect requested limit");
    allIds.push(...result.items.map((item) => item.id));
    if (result.has_more) {
      assert.ok(result.next_cursor, "non-terminal page must return a keyset cursor");
      const last = result.items[result.items.length - 1];
      assert.equal(result.next_cursor.id, last.id, "cursor must point to last returned row");
      assert.equal(result.next_cursor.interaction_at, last.interaction_at);
      assert.equal(result.next_cursor.created_at, last.created_at);
      cursor = result.next_cursor;
    } else {
      assert.equal(result.next_cursor, null, "terminal page must not return a cursor");
      break;
    }
    assert.ok(pageNumber <= 4, "pagination must terminate without repeated cursors");
  }

  assert.equal(pageNumber, 3, "103 rows at a page size of 40 must produce three pages");
  assert.equal(allIds.length, 103, "all seeded interactions must be returned exactly once");
  assert.equal(new Set(allIds).size, 103, "keyset pages must not duplicate interactions");
  for (const id of fixtureIds) assert.ok(allIds.includes(id), "all fixture interaction IDs must be visible");

  const cursorFailure = await expectFailure(
    "partial keyset cursor",
    page(db, customerId, 40, { interaction_at: interactionAt, created_at: interactionAt, id: null }),
    "22023",
    "cursor must include all ordering fields",
  );
  assert.ok(cursorFailure);

  await expectFailure(
    "foreign-tenant customer history",
    page(db, foreignRows[0].id, 40, null),
    "42501",
    "customer is unavailable for the active organization",
  );

  await setIdentity(db, customerProfileRows[0].auth_user_id, customerProfileRows[0].email);
  await expectFailure(
    "customer role cannot read staff interaction history",
    page(db, customerId, 40, null),
    "42501",
    "active staff permission is required",
  );

  process.stdout.write(
    "CUSTOMER_INTERACTION_HISTORY_PG17_PASS pages=" + pageNumber +
    " rows=" + allIds.length +
    " duplicate_ids=0 tenant_denial=PASS non_staff_denial=PASS partial_cursor_denial=PASS\n",
  );
} finally {
  await db.unsafe("reset role").catch(() => {});
  await db.unsafe("delete from public.customer_interactions where id=any($1::uuid[])", [fixtureIds]).catch(() => {});
  await db.end({ timeout: 5 }).catch(() => {});
}
