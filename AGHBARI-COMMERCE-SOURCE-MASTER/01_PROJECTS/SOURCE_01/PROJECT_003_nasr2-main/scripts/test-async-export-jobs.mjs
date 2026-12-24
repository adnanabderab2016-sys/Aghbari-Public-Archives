import { logError, logInfo } from "./diagnostic-logger.mjs";
import assert from "node:assert/strict";
import postgres from "postgres";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required; run after npm run test:db against PostgreSQL 17.");

const org = "a0000000-0000-0000-0000-000000000001";
const actor = "f0000000-0000-0000-0000-000000000001";
const actorAuth = "33333333-3333-4333-8333-333333333333";
const foreignOrg = "e9888888-8888-4888-8888-888888888888";
const foreignProfile = "f9888888-8888-4888-8888-888888888888";
const foreignAuth = "99888888-8888-4888-8888-888888888888";
const customerProfile = "f9899999-9999-4999-8999-999999999999";
const customerAuth = "99899999-9999-4999-8999-999999999999";
const prefix = "CI-ASYNC-EXPORT-P1-";
const filters = { date_from: "2026-10-01", date_to: "2026-10-20" };
const admin = postgres(url, { max: 1, prepare: false });
const first = postgres(url, { max: 1, prepare: false });
const foreign = postgres(url, { max: 1, prepare: false });
const customer = postgres(url, { max: 1, prepare: false });
const raceWorker = postgres(url, { max: 1, prepare: false });
const cancelRaceGatePool = postgres(url, { max: 1, prepare: false });
const cancelRaceUserPool = postgres(url, { max: 1, prepare: false });
const cancelRaceWorkerPool = postgres(url, { max: 1, prepare: false });
const cancelClaimFirstPool = postgres(url, { max: 1, prepare: false });

async function identity(db, authUser, email) {
  await db.unsafe("reset role").catch(() => {});
  await db.unsafe("insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) values($1,$2,now(),now(),now(),null,'CI isolated session','127.0.0.1'::inet) on conflict(id) do update set user_id=excluded.user_id,updated_at=now(),refreshed_at=now(),not_after=null", [authUser, authUser]);
  await db.unsafe("select set_config('request.jwt.claim.sub',$1,false)", [authUser]);
  await db.unsafe("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify({ sub: authUser, email, email_confirmed_at: new Date().toISOString(), role: "authenticated", session_id: authUser }),
  ]);
  await db.unsafe("set role authenticated");
}
async function rpc(db, query, args = []) {
  return (await db.unsafe(query, args))[0]?.result;
}
async function denied(label, action) {
  let error;
  try { await action(); } catch (caught) { error = caught; }
  assert.ok(error, label + " must be denied");
  assert.match(String(error.message), /permission denied/i, label + " must fail by table privilege");
}
async function waitForLock(pid, queryNeedle, label) {
  let lastActivity = [];
  for (let attempt = 0; attempt < 400; attempt += 1) {
    lastActivity = await admin.unsafe(
      "select pid,state,wait_event_type,wait_event,left(query,240) as query " +
        "from pg_catalog.pg_stat_activity where pid=$1::integer",
      [pid],
    );
    if (lastActivity.some((row) =>
      Number(row.pid) === pid && row.state === "active" &&
      row.wait_event_type === "Lock" && String(row.query).includes(queryNeedle)
    )) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.fail(label + ": expected a lock wait on the exact backend; observed " + JSON.stringify(lastActivity));
}

async function createJob(db, key, f = filters) {
  return rpc(db, "select public.request_async_export_job('orders_csv',$1::jsonb,$2::text) as result", [f, key]);
}
async function cleanup() {
  await admin.unsafe("delete from public.async_export_jobs where idempotency_key like $1 or idempotency_key like $2", [prefix + "%", prefix + "FOREIGN-%"]).catch(() => {});
  await admin.unsafe("delete from public.audit_logs where action like 'async_export.%' and (actor_id in ($1,$2,$3) or entity_id in (select id from public.async_export_jobs where idempotency_key like $4))", [actor, foreignProfile, customerProfile, prefix + "%"]).catch(() => {});
  await admin.unsafe("delete from public.user_roles where profile_id in ($1,$2)", [foreignProfile, customerProfile]).catch(() => {});
  await admin.unsafe("delete from public.profiles where id in ($1,$2)", [foreignProfile, customerProfile]).catch(() => {});
  await admin.unsafe("delete from public.organizations where id=$1 and name='CI Async Export Foreign Tenant'", [foreignOrg]).catch(() => {});
}
async function main() {
  await cleanup();
  const base = await admin.unsafe(
    "select p.organization_id,p.is_active,exists(select 1 from public.user_roles r where r.profile_id=p.id and r.role='admin') as is_admin from public.profiles p where p.id=$1 and p.auth_user_id=$2",
    [actor, actorAuth],
  );
  assert.equal(base[0]?.organization_id, org, "fixture admin must belong to the target organization");
  assert.equal(base[0]?.is_active, true, "fixture admin must be active");
  assert.equal(base[0]?.is_admin, true, "fixture actor must have an admin role");

  await admin.unsafe(
    "insert into public.organizations(id,name) values($1,'CI Async Export Foreign Tenant') on conflict(id) do update set name=excluded.name",
    [foreignOrg],
  );
  await admin.unsafe(
    "insert into public.profiles(id,auth_user_id,organization_id,full_name,email,is_active) values($1,$2,$3,'CI Async Export Foreign','archive-731444647a86@example.invalid',true) on conflict(id) do update set auth_user_id=excluded.auth_user_id,organization_id=excluded.organization_id,is_active=true",
    [foreignProfile, foreignAuth, foreignOrg],
  );
  await admin.unsafe(
    "insert into public.user_roles(profile_id,role) values($1,'admin') on conflict(profile_id,role) do nothing",
    [foreignProfile],
  );
  await admin.unsafe(
    "insert into public.profiles(id,auth_user_id,organization_id,full_name,email,is_active) values($1,$2,$3,'CI Async Export Customer','archive-86ee5e4fda54@example.invalid',true) on conflict(id) do update set auth_user_id=excluded.auth_user_id,organization_id=excluded.organization_id,is_active=true",
    [customerProfile, customerAuth, org],
  );
  await admin.unsafe(
    "insert into public.user_roles(profile_id,role) values($1,'customer') on conflict(profile_id,role) do nothing",
    [customerProfile],
  );

  await identity(first, actorAuth, "archive-d6dde359c610@example.invalid");
  await identity(foreign, foreignAuth, "archive-731444647a86@example.invalid");
  await identity(customer, customerAuth, "archive-86ee5e4fda54@example.invalid");

  const created = await createJob(first, prefix + "PRIMARY");
  assert.ok(created?.job_id, "request RPC must return a job ID");
  assert.equal(created.status, "queued");
  assert.equal(created.already_requested, false);

  const duplicate = await createJob(first, prefix + "PRIMARY");
  assert.equal(duplicate.job_id, created.job_id, "repeated idempotency key returns the original job");
  assert.equal(duplicate.already_requested, true, "duplicate request is explicit");
  await assert.rejects(
    () => createJob(first, prefix + "PRIMARY", { date_from: "2026-09-01", date_to: "2026-09-20" }),
    /idempotency key reused with different export filters/,
  );
  await assert.rejects(
    () => createJob(first, prefix + "BAD-FILTER", { date_from: "2026-10-01", date_to: "2026-10-20", organization_id: foreignOrg }),
    /order export requires exactly date_from and date_to/,
  );
  await assert.rejects(
    () => createJob(customer, prefix + "CUSTOMER"),
    /admin, manager or accountant role required/,
  );

  const foreignCreated = await createJob(foreign, prefix + "FOREIGN-PRIMARY");
  assert.ok(foreignCreated?.job_id, "second tenant admin can create its own job");
  const firstList = await rpc(first, "select public.list_my_async_export_jobs(50) as result");
  assert.ok(firstList.some((row) => row.job_id === created.job_id), "actor can enumerate own job");
  assert.ok(!firstList.some((row) => row.job_id === foreignCreated.job_id), "tenant owner cannot enumerate foreign job");
  const foreignBefore = await admin.unsafe(
    "select status,attempt_count,lease_owner from public.async_export_jobs where id=$1::uuid",
    [foreignCreated.job_id],
  );
  assert.equal(foreignBefore.length, 1, "foreign export fixture must exist");
  await assert.rejects(
    () => rpc(first, "select public.cancel_my_async_export_job($1::uuid) as result", [foreignCreated.job_id]),
    /export job not found/,
    "a tenant owner cannot cancel a foreign export job",
  );
  const foreignClaim = await first.unsafe(
    "select id from public.claim_my_async_export_job($1::uuid,$2::text)",
    [foreignCreated.job_id, "ci-foreign-claim-attempt"],
  );
  assert.equal(foreignClaim.length, 0, "an authenticated claimant cannot acquire another tenant's job");
  const foreignAfter = await admin.unsafe(
    "select status,attempt_count,lease_owner from public.async_export_jobs where id=$1::uuid",
    [foreignCreated.job_id],
  );
  assert.deepEqual(foreignAfter[0], foreignBefore[0], "foreign cancel/claim attempts must have no side effects");
  await assert.rejects(
    () => rpc(customer, "select public.claim_my_async_export_job($1::uuid,$2::text) as result", [created.job_id, "ci-customer-claim"]),
    /export worker claim denied/,
    "customer role cannot claim an export worker lease",
  );
  await denied(
    "authenticated service worker queue claim",
    () => first.unsafe("select id from public.claim_async_export_jobs($1,1,300,$2::uuid)", ["ci-untrusted-worker", created.job_id]),
  );
  const foreignDownload = await rpc(first, "select public.get_my_async_export_download($1::uuid) as result", [foreignCreated.job_id]);
  assert.equal(foreignDownload, null, "download RPC must not disclose a foreign job");

  await denied("authenticated direct SELECT on async_export_jobs", () => first.unsafe("select id from public.async_export_jobs"));
  await denied("authenticated direct INSERT on async_export_jobs", () => first.unsafe(
    "insert into public.async_export_jobs(organization_id,requested_by,export_type,filters,idempotency_key,request_hash) values($1,$2,'orders_csv',$3::jsonb,$4,md5('x'))",
    [org, actor, JSON.stringify(filters), prefix + "DIRECT"],
  ));
  await denied("authenticated direct UPDATE on async_export_jobs", () => first.unsafe(
    "update public.async_export_jobs set status='ready' where id=$1", [created.job_id],
  ));

  // P1 acceptance: two independent database sessions must never claim the same queued export job.
  const raceJob = await createJob(first, prefix + "RACE-CLAIM");
  assert.ok(raceJob?.job_id, "race fixture must be persisted before competing worker claims");
  const raceWorkers = ["ci-async-export-race-a", "ci-async-export-race-b"];
  const [raceClaimsA, raceClaimsB] = await Promise.all([
    admin.unsafe(
      "select id::text as id,organization_id::text as organization_id,lease_owner,attempt_count,status " +
        "from public.claim_async_export_jobs($1,1,300,$2::uuid)",
      [raceWorkers[0], raceJob.job_id],
    ),
    raceWorker.unsafe(
      "select id::text as id,organization_id::text as organization_id,lease_owner,attempt_count,status " +
        "from public.claim_async_export_jobs($1,1,300,$2::uuid)",
      [raceWorkers[1], raceJob.job_id],
    ),
  ]);
  assert.equal(raceClaimsA.length + raceClaimsB.length, 1,
    "two concurrent workers must yield exactly one claim for the same queued job");
  const raceWinner = raceClaimsA[0] || raceClaimsB[0];
  assert.equal(raceWinner.id, raceJob.job_id);
  assert.equal(raceWinner.status, "processing");
  assert.equal(raceWinner.attempt_count, 1, "concurrent claims must increment the attempt count only once");
  assert.ok(raceWorkers.includes(raceWinner.lease_owner), "stored lease owner must be the winning worker");

  // The previous worker must be unable to publish an artifact after its lease expires.
  const raceObjectPath = org + "/" + raceJob.job_id + "/orders.csv";
  const raceSha = "b".repeat(64);
  const expiredLeaseUpdate = await admin.unsafe(
    "update public.async_export_jobs set lease_expires_at=now()-interval '1 second' " +
      "where id=$1::uuid and status='processing' and lease_owner=$2 returning id",
    [raceJob.job_id, raceWinner.lease_owner],
  );
  assert.equal(expiredLeaseUpdate.length, 1, "test must expire the exact winning worker lease");
  await assert.rejects(
    () => admin.unsafe(
      "select public.complete_async_export_job($1::uuid,$2::text,$3::text,'orders.csv','text/csv',100,$4::text,1)",
      [raceJob.job_id, raceWinner.lease_owner, raceObjectPath, raceSha],
    ),
    /async export worker lease mismatch/,
    "an expired worker cannot mark the export ready",
  );

  const recoveryWorker = "ci-async-export-recovery";
  const recoveredClaims = await admin.unsafe(
    "select id::text as id,organization_id::text as organization_id,lease_owner,attempt_count,status " +
      "from public.claim_async_export_jobs($1,1,300,$2::uuid)",
    [recoveryWorker, raceJob.job_id],
  );
  assert.equal(recoveredClaims.length, 1, "worker may reclaim a job after the prior lease expires");
  assert.equal(recoveredClaims[0].id, raceJob.job_id);
  assert.equal(recoveredClaims[0].lease_owner, recoveryWorker);
  assert.equal(recoveredClaims[0].status, "processing");
  assert.equal(recoveredClaims[0].attempt_count, 2,
    "expired lease recovery must count as the next bounded attempt");
  const recoveredComplete = await rpc(admin,
    "select public.complete_async_export_job($1::uuid,$2::text,$3::text,'orders.csv','text/csv',100,$4::text,1) as result",
    [raceJob.job_id, recoveryWorker, raceObjectPath, raceSha],
  );
  assert.equal(recoveredComplete.status, "ready",
    "the current lease owner can finish the recovered export");
  const raceAudit = await admin.unsafe(
    "select action from public.audit_logs where organization_id=$1::uuid and entity_id=$2::uuid " +
      "and action in ('async_export.queued','async_export.ready') order by action",
    [org, raceJob.job_id],
  );
  assert.deepEqual(raceAudit.map((row) => row.action), ["async_export.queued", "async_export.ready"],
    "concurrent claim and recovery must still produce one queued event and one ready event");

  const claimed = await admin.unsafe(
    "select id,organization_id,lease_owner,attempt_count from public.claim_async_export_jobs($1,1,300,$2::uuid)",
    ["ci-async-export-worker-primary", created.job_id],
  );
  assert.equal(claimed.length, 1, "trusted worker can atomically claim the requested job");
  assert.equal(claimed[0].attempt_count, 1);
  await assert.rejects(
    () => admin.unsafe(
      "select public.complete_async_export_job($1,$2,$3,'orders.csv','text/csv',100,$4,1)",
      [created.job_id, "wrong-worker", org + "/" + created.job_id + "/orders.csv", "a".repeat(64)],
    ),
    /async export worker lease mismatch/,
  );
  const complete = await rpc(admin,
    "select public.complete_async_export_job($1::uuid,$2::text,$3::text,'orders.csv','text/csv',100,$4::text,1) as result",
    [created.job_id, "ci-async-export-worker-primary", org + "/" + created.job_id + "/orders.csv", "a".repeat(64)],
  );
  assert.equal(complete.status, "ready");
  assert.equal(complete.row_count, 1);
  const ownDownload = await rpc(first, "select public.get_my_async_export_download($1::uuid) as result", [created.job_id]);
  assert.equal(ownDownload.artifact_path, org + "/" + created.job_id + "/orders.csv");

  await admin.unsafe("update public.async_export_jobs set expires_at=now()-interval '1 second' where id=$1", [created.job_id]);
  const expired = await admin.unsafe(
    "select job_id,object_path from public.sweep_expired_async_export_jobs(25) where job_id=$1",
    [created.job_id],
  );
  assert.equal(expired[0]?.object_path, org + "/" + created.job_id + "/orders.csv");
  const cleared = await rpc(admin,
    "select public.clear_expired_async_export_artifact($1::uuid,$2::text) as result",
    [created.job_id, expired[0].object_path],
  );
  assert.equal(cleared, true, "expiry cleanup clears storage path only after the trusted worker removes it");
  const afterExpiry = await rpc(first, "select public.get_my_async_export_download($1::uuid) as result", [created.job_id]);
  assert.equal(afterExpiry, null, "expired artifact is no longer downloadable");

  const cancelJob = await createJob(first, prefix + "CANCEL");
  const cancel = await rpc(first, "select public.cancel_my_async_export_job($1::uuid) as result", [cancelJob.job_id]);
  assert.equal(cancel.cancelled, true);
  assert.equal(cancel.status, "cancelled");

  // P1 acceptance: cancellation and worker claim must serialize without a ghost export.
  // Case A: cancellation holds the row first; FOR UPDATE SKIP LOCKED must not claim it.
  // Case B: worker claim holds the row first; cancellation must report the live processing state,
  // and only the current lease owner may complete it. These are controlled PostgreSQL 17 races.
  const cancelFirstJob = await createJob(first, prefix + "CANCEL-CLAIM-CANCEL-FIRST");
  const claimFirstJob = await createJob(first, prefix + "CANCEL-CLAIM-CLAIM-FIRST");
  const cancelRaceGate = await cancelRaceGatePool.reserve();
  const cancelRaceUser = await cancelRaceUserPool.reserve();
  const cancelRaceWorker = await cancelRaceWorkerPool.reserve();
  const claimFirstClient = await cancelClaimFirstPool.reserve();
  let cancelGateOpen = false;
  let claimFirstTransactionOpen = false;
  let pendingCancellation = null;
  try {
    await identity(cancelRaceUser, actorAuth, "archive-d6dde359c610@example.invalid");

    await cancelRaceGate.unsafe("begin");
    cancelGateOpen = true;
    const cancelFirstLock = await cancelRaceGate.unsafe(
      "select id from public.async_export_jobs where id=$1::uuid for update",
      [cancelFirstJob.job_id],
    );
    assert.equal(cancelFirstLock.length, 1, "cancel-first race must lock its queued job");
    await cancelRaceUser.unsafe("select set_config('application_name',$1,false)", ["ci-async-export-cancel-first"]);
    const cancelFirstPid = Number((await cancelRaceUser.unsafe("select pg_catalog.pg_backend_pid() as pid"))[0].pid);
    pendingCancellation = cancelRaceUser.unsafe(
      "select public.cancel_my_async_export_job($1::uuid) as result",
      [cancelFirstJob.job_id],
    ).then((rows) => rows[0].result);
    await waitForLock(cancelFirstPid, "cancel_my_async_export_job",
      "cancel-first case must observe the caller blocked behind the exact locked export row");

    const claimDuringCancel = await cancelRaceWorker.unsafe(
      "select id::text as id,lease_owner,status,attempt_count " +
        "from public.claim_async_export_jobs($1,1,300,$2::uuid)",
      ["ci-async-export-cancel-race-worker", cancelFirstJob.job_id],
    );
    assert.equal(claimDuringCancel.length, 0,
      "trusted worker must skip the row while cancellation owns its lock");
    await cancelRaceGate.unsafe("commit");
    cancelGateOpen = false;
    const cancelFirstResult = await pendingCancellation;
    pendingCancellation = null;
    assert.equal(cancelFirstResult.cancelled, true, "cancellation wins when the queued row is serialized first");
    assert.equal(cancelFirstResult.status, "cancelled");
    const cancelFirstState = await admin.unsafe(
      "select status,attempt_count,lease_owner,lease_expires_at from public.async_export_jobs where id=$1::uuid",
      [cancelFirstJob.job_id],
    );
    assert.deepEqual(cancelFirstState[0], {
      status: "cancelled", attempt_count: 0, lease_owner: null, lease_expires_at: null,
    }, "a cancelled job must never acquire a worker lease or increment attempts");
    const cancelFirstAudit = await admin.unsafe(
      "select action from public.audit_logs where organization_id=$1::uuid and entity_id=$2::uuid " +
        "and action in ('async_export.queued','async_export.cancelled','async_export.ready') order by " +
        "case action when 'async_export.queued' then 1 when 'async_export.cancelled' then 2 when 'async_export.ready' then 3 else 4 end",
      [org, cancelFirstJob.job_id],
    );
    assert.deepEqual(cancelFirstAudit.map((row) => row.action), ["async_export.queued","async_export.cancelled"],
      "cancel-first race must create one cancellation event and no ready event");

    // Case B: claim holds the source row in an open transaction; cancellation waits, then sees processing.
    await cancelRaceUser.unsafe("select set_config('application_name',$1,false)", ["ci-async-export-cancel-during-claim"]);
    const claimFirstCancelPid = Number((await cancelRaceUser.unsafe("select pg_catalog.pg_backend_pid() as pid"))[0].pid);
    await claimFirstClient.unsafe("begin");
    claimFirstTransactionOpen = true;
    const claimFirstRows = await claimFirstClient.unsafe(
      "select id::text as id,lease_owner,status,attempt_count " +
        "from public.claim_async_export_jobs($1,1,300,$2::uuid)",
      ["ci-async-export-claim-first-worker", claimFirstJob.job_id],
    );
    assert.equal(claimFirstRows.length, 1, "claim-first race must issue one real processing lease");
    assert.equal(claimFirstRows[0].status, "processing");
    assert.equal(claimFirstRows[0].attempt_count, 1);
    pendingCancellation = cancelRaceUser.unsafe(
      "select public.cancel_my_async_export_job($1::uuid) as result",
      [claimFirstJob.job_id],
    ).then((rows) => rows[0].result);
    await waitForLock(claimFirstCancelPid, "cancel_my_async_export_job",
      "claim-first case must observe cancellation waiting for the worker's exact row lock");
    await claimFirstClient.unsafe("commit");
    claimFirstTransactionOpen = false;
    const cancelAfterClaim = await pendingCancellation;
    pendingCancellation = null;
    assert.equal(cancelAfterClaim.cancelled, false,
      "a running job cannot be reported as cancelled after its worker lease has been granted");
    assert.equal(cancelAfterClaim.status, "processing",
      "cancellation response must expose the serialized processing state");
    const claimFirstPath = org + "/" + claimFirstJob.job_id + "/orders.csv";
    const claimFirstComplete = await rpc(cancelRaceWorker,
      "select public.complete_async_export_job($1::uuid,$2::text,$3::text,'orders.csv','text/csv',100,$4::text,1) as result",
      [claimFirstJob.job_id, "ci-async-export-claim-first-worker", claimFirstPath, "e".repeat(64)],
    );
    assert.equal(claimFirstComplete.status, "ready",
      "the active lease owner may complete after cancellation correctly reports processing");
    const claimFirstState = await admin.unsafe(
      "select status,attempt_count,lease_owner,lease_expires_at from public.async_export_jobs where id=$1::uuid",
      [claimFirstJob.job_id],
    );
    assert.equal(claimFirstState[0].status, "ready");
    assert.equal(claimFirstState[0].attempt_count, 1);
    assert.equal(claimFirstState[0].lease_owner, null);
    assert.equal(claimFirstState[0].lease_expires_at, null);
    const claimFirstAudit = await admin.unsafe(
      "select action from public.audit_logs where organization_id=$1::uuid and entity_id=$2::uuid " +
        "and action in ('async_export.queued','async_export.cancelled','async_export.ready') order by " +
        "case action when 'async_export.queued' then 1 when 'async_export.cancelled' then 2 when 'async_export.ready' then 3 else 4 end",
      [org, claimFirstJob.job_id],
    );
    assert.deepEqual(claimFirstAudit.map((row) => row.action), ["async_export.queued","async_export.ready"],
      "claim-first race must not write a false cancellation audit");
  } finally {
    if (cancelGateOpen) await cancelRaceGate.unsafe("rollback").catch(() => {});
    if (claimFirstTransactionOpen) await claimFirstClient.unsafe("rollback").catch(() => {});
    if (pendingCancellation) await Promise.allSettled([pendingCancellation]);
    for (const client of [cancelRaceGate,cancelRaceUser,cancelRaceWorker,claimFirstClient]) {
      try { client.release(); } catch { /* preserve the original acceptance error */ }
    }
  }

  const retryJob = await createJob(first, prefix + "RETRY");
  let worker = "ci-async-export-retry";
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    if (attempt > 1) {
      await admin.unsafe("update public.async_export_jobs set next_attempt_at=now()-interval '1 second' where id=$1 and status='retry'", [retryJob.job_id]);
    }
    const lease = await admin.unsafe(
      "select id,attempt_count from public.claim_async_export_jobs($1,1,300,$2::uuid)",
      [worker, retryJob.job_id],
    );
    assert.equal(lease.length, 1, "retry worker can reclaim due export job at attempt " + attempt);
    assert.equal(lease[0].attempt_count, attempt);
    const failure = await rpc(admin,
      "select public.fail_async_export_job($1::uuid,$2::text,'SOURCE_READ_FAILED') as result",
      [retryJob.job_id, worker],
    );
    assert.equal(failure.status, attempt === 5 ? "failed" : "retry");
  }
  const finalRetry = await admin.unsafe("select status,attempt_count from public.async_export_jobs where id=$1", [retryJob.job_id]);
  assert.equal(finalRetry[0].status, "failed");
  assert.equal(finalRetry[0].attempt_count, 5);

  const auditRows = await admin.unsafe(
    "select action from public.audit_logs where organization_id=$1 and actor_id=$2 and entity_id=$3 and action in ('async_export.queued','async_export.ready') order by action",
    [org, actor, created.job_id],
  );
  assert.deepEqual(auditRows.map((r) => r.action).sort(), ["async_export.queued", "async_export.ready"]);
  logInfo("PASS async export jobs: idempotency, filter allowlist, role/tenant isolation, RPC-only writes, worker lease ownership, retry cap, artifact expiry, one-time download authorization and audit");
}
main().finally(async () => {
  await cleanup();
  await Promise.all([admin.end(), first.end(), foreign.end(), customer.end(), raceWorker.end(),
    cancelRaceGatePool.end(), cancelRaceUserPool.end(), cancelRaceWorkerPool.end(), cancelClaimFirstPool.end()]);
}).catch((error) => {
  logError("ASYNC_EXPORT_JOBS_FAILED:", error?.message ?? error);
  process.exitCode = 1;
});
