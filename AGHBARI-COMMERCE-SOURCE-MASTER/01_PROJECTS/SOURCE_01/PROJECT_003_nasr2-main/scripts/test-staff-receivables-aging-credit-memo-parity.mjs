import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import postgres from "postgres";

const connectionString = process.env.TEST_DATABASE_URL;
if (!connectionString) throw new Error("TEST_DATABASE_URL is required for receivables aging credit-memo acceptance.");
const db = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const concurrentDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const observerDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const creditMemoRaceDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });
const settlementGateDb = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5 });

const organizationId = "a0000000-0000-0000-0000-000000000001";
const customerProfileId = "f1111111-1111-4111-8111-111111111111";
const customerAuthId = "11111111-1111-4111-8111-111111111111";
const managerProfileId = "f7777777-7777-4777-8777-777777777777";
const managerAuthId = "77777777-7777-4777-8777-777777777777";
const suffix = randomUUID().replaceAll("-", "");

function asJson(value) {
  return typeof value === "string" ? JSON.parse(value) : value;
}

async function setManagerIdentity(sessionId) {
  const hasSessionTable = (await db.unsafe("select pg_catalog.to_regclass('auth.sessions') is not null as present"))[0].present;
  const claims = { sub: managerAuthId, email: "archive-a045c248afaf@example.invalid", role: "authenticated" };
  if (hasSessionTable) {
    await db.unsafe(
      "insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) " +
      "values($1::uuid,$2::uuid,pg_catalog.now(),pg_catalog.now(),pg_catalog.now(),null,'CI receivables aging acceptance','192.0.2.44'::inet) " +
      "on conflict(id) do update set user_id=excluded.user_id,updated_at=excluded.updated_at,refreshed_at=excluded.refreshed_at,not_after=null",
      [sessionId, managerAuthId],
    );
    claims.session_id = sessionId;
  }
  await db.unsafe("select set_config('request.jwt.claim.sub',$1,false)", [managerAuthId]);
  await db.unsafe("select set_config('request.jwt.claims',$1,false)", [JSON.stringify(claims)]);
  await db.unsafe("set role authenticated");
}

async function receivablesItem(invoiceId) {
  const limit = 500;
  const firstRaw = await db.unsafe(
    "select public.fetch_staff_receivables_aging($1::integer,$2::integer) as result",
    [limit, 0],
  );
  const first = asJson(firstRaw[0].result);
  const match = (first.items || []).find((row) => row.id === invoiceId);
  if (match) return { page: first, item: match };
  const total = Number(first.total_open_invoices || 0);
  for (let offset = limit; offset < total; offset += limit) {
    const raw = await db.unsafe(
      "select public.fetch_staff_receivables_aging($1::integer,$2::integer) as result",
      [limit, offset],
    );
    const page = asJson(raw[0].result);
    const item = (page.items || []).find((row) => row.id === invoiceId);
    if (item) return { page, item };
  }
  throw new Error("Expected source invoice was not found in the complete paginated receivables aging result.");
}

async function expectDbFailure(label, operation, expectedPattern) {
  let failure;
  try { await operation(); } catch (error) { failure = error; }
  assert.ok(failure, label + ": operation unexpectedly succeeded");
  assert.match(String(failure.message || failure), expectedPattern, label + ": unexpected database error");
}

async function main() {
  await db.unsafe("reset role");
  const paymentRpcBoundary = await db.unsafe(
    "select " +
    "pg_catalog.to_regprocedure('public.record_customer_payment(uuid,numeric,text,text,text)')::text as legacy_signature, " +
    "pg_catalog.to_regprocedure('public.record_customer_payment(uuid,numeric,text,uuid,text,text)')::text as current_signature, " +
    "pg_catalog.has_function_privilege('anon','public.record_customer_payment(uuid,numeric,text,uuid,text,text)','EXECUTE') as anon_can_execute, " +
    "pg_catalog.has_function_privilege('authenticated','public.record_customer_payment(uuid,numeric,text,uuid,text,text)','EXECUTE') as authenticated_can_execute",
  );
  assert.equal(paymentRpcBoundary[0].legacy_signature,null,
    "the old five-argument payment RPC must not remain callable without a request key");
  assert.ok(paymentRpcBoundary[0].current_signature,
    "the six-argument idempotent payment RPC must be installed");
  assert.equal(paymentRpcBoundary[0].anon_can_execute,false,
    "anonymous callers cannot execute the financial payment RPC");
  assert.equal(paymentRpcBoundary[0].authenticated_can_execute,true,
    "the authenticated role can invoke the guarded payment RPC");
  await db.unsafe(
    "insert into auth.users(id,email,email_confirmed_at) values($1::uuid,'archive-a045c248afaf@example.invalid',pg_catalog.now()) " +
    "on conflict(id) do update set email=excluded.email,email_confirmed_at=excluded.email_confirmed_at",
    [managerAuthId],
  );
  await db.unsafe(
    "insert into public.profiles(id,auth_user_id,organization_id,full_name,email,is_active) " +
    "values($1::uuid,$2::uuid,$3::uuid,'CI Return Manager','archive-a045c248afaf@example.invalid',true) " +
    "on conflict(id) do update set auth_user_id=excluded.auth_user_id,organization_id=excluded.organization_id,is_active=true",
    [managerProfileId, managerAuthId, organizationId],
  );
  await db.unsafe(
    "insert into public.user_roles(profile_id,role) values($1::uuid,'manager') on conflict(profile_id,role) do nothing",
    [managerProfileId],
  );

  // Choose a real issued invoice line with enough receivable balance and no prior return request for that order line.
  const sourceRows = await db.unsafe(
    "select ci.id::text as invoice_id,ci.customer_id::text as customer_id,ci.order_id::text as order_id," +
    "ci.currency,ci.total_amount::text as total_amount,cii.id::text as invoice_item_id," +
    "cii.order_item_id::text as order_item_id,cii.product_id::text as product_id,cii.item_code,cii.description,cii.unit," +
    "cii.quantity::text as quantity,cii.line_total::text as line_total " +
    "from public.customer_invoices ci " +
    "join public.customers c on c.id=ci.customer_id and c.organization_id=ci.organization_id and c.profile_id=$2::uuid " +
    "join public.customer_invoice_items cii on cii.organization_id=ci.organization_id and cii.invoice_id=ci.id " +
    "where ci.organization_id=$1::uuid and ci.status<>'void' and ci.currency='YER' " +
    "and ci.id in (select recent.id from public.customer_invoices recent where recent.organization_id=$1::uuid order by recent.issued_at desc,recent.id limit 500) " +
    "and cii.order_item_id is not null and cii.quantity>=1.000 " +
    "and NOT EXISTS (select 1 from public.customer_return_request_items prior_item " +
    " join public.customer_return_requests prior_request on prior_request.id=prior_item.return_request_id " +
    " and prior_request.organization_id=prior_item.organization_id " +
    " where prior_item.organization_id=ci.organization_id and prior_item.order_item_id=cii.order_item_id) " +
    "and ci.total_amount=ci.subtotal+ci.tax_amount " +
    "and greatest(ci.total_amount-coalesce((select pg_catalog.sum(cp.amount) from public.customer_payments cp " +
    " where cp.organization_id=ci.organization_id and cp.invoice_id=ci.id),0)-coalesce((select pg_catalog.sum(cm.total_amount) " +
    " from public.customer_return_credit_memos cm where cm.organization_id=ci.organization_id and cm.invoice_id=ci.id " +
    " and cm.status='posted' and cm.currency=ci.currency),0),0) > ci.total_amount*0.500 " +
    "and coalesce((select pg_catalog.sum(mi.returned_quantity) from public.customer_return_credit_memo_items mi " +
    " join public.customer_return_credit_memos cm on cm.id=mi.credit_memo_id and cm.organization_id=mi.organization_id " +
    " where mi.organization_id=ci.organization_id and mi.invoice_item_id=cii.id and cm.status in ('draft','posted')),0)+0.500 <= cii.quantity " +
    "order by ci.issued_at desc,ci.id,cii.id limit 1",
    [organizationId, customerProfileId],
  );
  assert.equal(sourceRows.length, 1, "an eligible source-linked invoice line is required for receivables aging acceptance");
  const source = sourceRows[0];
  const warehouseRows = await db.unsafe(
    "select id::text as id from public.warehouses where organization_id=$1::uuid and is_active order by created_at,id limit 1",
    [organizationId],
  );
  assert.equal(warehouseRows.length, 1, "an active warehouse is required for the isolated return receipt");

  const requestId = randomUUID();
  const requestItemId = randomUUID();
  const receiptKey = "ci-aging-receipt-" + suffix;
  const requestKey = "ci-aging-request-" + suffix;
  const requestNumber = "CI-AGE-" + suffix.slice(0, 16).toUpperCase();
  const sessionId = randomUUID();
  const quantity = 0.500;

  await db.unsafe(
    "insert into public.customer_return_requests(" +
    "id,organization_id,customer_id,order_id,request_number,status,reason,notes,requested_by,reviewed_by,reviewed_at,review_note,idempotency_key,payload_fingerprint) " +
    "values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,'approved','other','CI source-linked credit for aging acceptance',$6::uuid,$7::uuid," +
    "pg_catalog.now(),'approved in isolated database acceptance',$8,pg_catalog.md5($8))",
    [requestId,organizationId,source.customer_id,source.order_id,requestNumber,customerProfileId,managerProfileId,requestKey],
  );
  await db.unsafe(
    "insert into public.customer_return_request_items(" +
    "id,organization_id,return_request_id,order_item_id,product_id,item_code_snapshot,product_name_snapshot,unit_snapshot,requested_quantity) " +
    "values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6,$7,$8,$9::numeric)",
    [requestItemId,organizationId,requestId,source.order_item_id,source.product_id,source.item_code,source.description,source.unit,quantity],
  );

  await setManagerIdentity(sessionId);
  const before = await receivablesItem(source.invoice_id);
  await db.unsafe("reset role");
  const accountRows = await db.unsafe(
    "select " +
    "(select id::text from public.accounting_accounts where organization_id=$1::uuid and is_active and account_type='asset' order by code,id limit 1) as receivable_id," +
    "(select id::text from public.accounting_accounts where organization_id=$1::uuid and is_active and account_type='revenue' order by code,id limit 1) as revenue_id",
    [organizationId],
  );
  assert.ok(accountRows[0].receivable_id, "an active same-tenant receivable account is required");
  assert.ok(accountRows[0].revenue_id, "an active same-tenant revenue account is required");
  await setManagerIdentity(sessionId);

  const receiptRaw = await db.unsafe(
    "select public.receive_customer_return($1::uuid,$2::uuid,$3::jsonb,$4::text,$5::text) as result",
    [requestId,warehouseRows[0].id,db.json([{request_item_id:requestItemId,received_quantity:quantity,restockable_quantity:quantity}]),
      "CI source-linked return for aging acceptance",receiptKey],
  );
  const receipt = asJson(receiptRaw[0].result);
  assert.equal(receipt.request_status,"received", "the return must reach a fully received state before crediting");

  const afterReceipt = await receivablesItem(source.invoice_id);
  assert.equal(Number(afterReceipt.item.credit_memo_amount),Number(before.item.credit_memo_amount),
    "physical receipt alone must not reduce accounting receivables");
  assert.equal(Number(afterReceipt.item.outstanding_amount),Number(before.item.outstanding_amount),
    "physical receipt alone must not change the invoice ledger balance");

  const draftRaw = await db.unsafe(
    "select public.prepare_customer_return_credit_memo($1::uuid,$2::uuid,$3::uuid,null,$4::uuid) as result",
    [requestId,accountRows[0].receivable_id,accountRows[0].revenue_id,randomUUID()],
  );
  const draft = asJson(draftRaw[0].result);
  assert.equal(draft.status,"draft", "credit memo must start as an unposted draft");
  assert.ok(Number(draft.total_amount)>0,"credit memo amount must be computed from the recorded source line");
  const withDraft = await receivablesItem(source.invoice_id);
  assert.equal(Number(withDraft.item.credit_memo_amount),Number(before.item.credit_memo_amount),
    "draft credit memos have no financial effect on receivables aging");
  assert.equal(Number(withDraft.item.outstanding_amount),Number(before.item.outstanding_amount),
    "draft credit memos do not reduce outstanding invoices");

  // FIN-INVOICE-001: a payment and posted credit memo share one invoice settlement lock.
  // Hold that lock, queue the real journal-post operation first, then queue a payment that
  // would fit before the credit but exceed the receivable after the credit is posted.
  const creditMemoRaceSessionId = randomUUID();
  const creditMemoRaceHasSessionTable = (await creditMemoRaceDb.unsafe(
    "select pg_catalog.to_regclass('auth.sessions') is not null as present",
  ))[0].present;
  const creditMemoRaceClaims = {
    sub: managerAuthId,
    email: "archive-a045c248afaf@example.invalid",
    role: "authenticated",
  };
  if (creditMemoRaceHasSessionTable) {
    await creditMemoRaceDb.unsafe(
      "insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) " +
        "values($1::uuid,$2::uuid,pg_catalog.now(),pg_catalog.now(),pg_catalog.now(),null,'CI payment vs credit memo race','192.0.2.46'::inet) " +
        "on conflict(id) do update set user_id=excluded.user_id,updated_at=excluded.updated_at,refreshed_at=excluded.refreshed_at,not_after=null",
      [creditMemoRaceSessionId, managerAuthId],
    );
    creditMemoRaceClaims.session_id = creditMemoRaceSessionId;
  }
  await creditMemoRaceDb.unsafe("select set_config('request.jwt.claim.sub',$1,false)", [managerAuthId]);
  await creditMemoRaceDb.unsafe("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify(creditMemoRaceClaims),
  ]);
  await creditMemoRaceDb.unsafe("select set_config('application_name',$1,false)", [
    "ci-payment-v-creditmemo-race",
  ]);
  await creditMemoRaceDb.unsafe("set role authenticated");

  const outstandingBeforeCreditCents = Math.round(Number(withDraft.item.outstanding_amount) * 100);
  const creditAmountCents = Math.round(Number(draft.total_amount) * 100);
  const racePaymentAmountCents = outstandingBeforeCreditCents - creditAmountCents + 1;
  assert.ok(creditAmountCents > 0, "the race needs a positive posted credit memo");
  assert.ok(
    racePaymentAmountCents > 0 && racePaymentAmountCents <= outstandingBeforeCreditCents,
    "the competing payment must be valid before posting the credit but exceed the remaining balance afterward",
  );
  const racePaymentAmount = (racePaymentAmountCents / 100).toFixed(2);
  const racePaymentKey = randomUUID();
  const racePaymentReference = "CI payment-v-credit-memo " + suffix;

  let settlementGateOpen = false;
  let creditPostAttempt;
  let competingPaymentAttempt;
  try {
    await settlementGateDb.unsafe("begin");
    settlementGateOpen = true;
    await settlementGateDb.unsafe(
      "select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended($1::text,0))",
      [organizationId + ":customer-invoice-settlement:" + source.invoice_id],
    );

    creditPostAttempt = db.begin(async (tx) => {
      await tx.unsafe("select set_config('application_name',$1,true)", ["ci-credit-memo-post-race"]);
      const rows = await tx.unsafe(
        "select public.post_general_journal_entry($1::uuid) as result",
        [draft.journal_entry_id],
      );
      return asJson(rows[0].result);
    }).then(
      (result) => ({ ok: true, result }),
      (error) => ({ ok: false, error }),
    );

    let creditMemoAdvisoryWaitObserved = false;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const waiting = await observerDb.unsafe(
        "select exists(select 1 from pg_catalog.pg_stat_activity " +
          "where application_name='ci-credit-memo-post-race' and state='active' " +
          "and wait_event_type='Lock' and wait_event='advisory' " +
          "and query ilike '%post_general_journal_entry%') as waiting",
      );
      if (waiting[0].waiting) {
        creditMemoAdvisoryWaitObserved = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    assert.equal(
      creditMemoAdvisoryWaitObserved,
      true,
      "credit-memo posting must reach and wait on the shared invoice settlement lock",
    );

    competingPaymentAttempt = creditMemoRaceDb.unsafe(
      "select public.record_customer_payment($1::uuid,$2::numeric,'cash',$3::uuid,$4::text,$5::text) as payment_id",
      [
        source.invoice_id,
        racePaymentAmount,
        racePaymentKey,
        racePaymentReference,
        "Must roll back because the earlier queued credit consumes the receivable",
      ],
    ).then(
      (rows) => ({ ok: true, paymentId: rows[0].payment_id }),
      (error) => ({ ok: false, error }),
    );

    let paymentAdvisoryWaitObserved = false;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const waiting = await observerDb.unsafe(
        "select exists(select 1 from pg_catalog.pg_stat_activity " +
          "where application_name='ci-payment-v-creditmemo-race' and state='active' " +
          "and wait_event_type='Lock' and wait_event='advisory' " +
          "and query ilike '%record_customer_payment%') as waiting",
      );
      if (waiting[0].waiting) {
        paymentAdvisoryWaitObserved = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    assert.equal(
      paymentAdvisoryWaitObserved,
      true,
      "payment must queue behind the already-waiting credit-memo posting on the same invoice lock",
    );

    await settlementGateDb.unsafe("commit");
    settlementGateOpen = false;

    const creditPostResult = await creditPostAttempt;
    assert.equal(creditPostResult.ok, true, "credit-memo posting must win the shared-lock race");
    const posted = creditPostResult.result;
    assert.equal(
      posted.status,
      "posted",
      "the source-linked balanced journal must post before the credit affects aging",
    );
    const competingPaymentResult = await competingPaymentAttempt;
    assert.equal(
      competingPaymentResult.ok,
      false,
      "payment that was valid before the credit must be rejected after the credit commits",
    );
    assert.match(
      String(competingPaymentResult.error?.message || ""),
      /payment exceeds invoice balance after posted credit memos/i,
    );

    const persistedRacingPayments = await observerDb.unsafe(
      "select id from public.customer_payments where organization_id=$1::uuid " +
        "and invoice_id=$2::uuid and idempotency_key=$3::uuid",
      [organizationId, source.invoice_id, racePaymentKey],
    );
    assert.equal(
      persistedRacingPayments.length,
      0,
      "rejected post-credit payment must leave no customer_payments row",
    );
    const racingPaymentAudit = await observerDb.unsafe(
      "select id from public.audit_logs where organization_id=$1::uuid " +
        "and action='customer_payment.recorded' and entity_type='customer_payment' " +
        "and new_value->>'reference'=$2",
      [organizationId, racePaymentReference],
    );
    assert.equal(
      racingPaymentAudit.length,
      0,
      "rejected post-credit payment must leave no payment audit event",
    );
    process.stdout.write(
      "PASS payment-vs-credit-memo race: credit posting wins the shared invoice lock, the later payment is rejected, and no payment/audit side effects remain\\n",
    );
  } finally {
    if (settlementGateOpen) await settlementGateDb.unsafe("rollback").catch(() => {});
    if (creditPostAttempt || competingPaymentAttempt) {
      await Promise.allSettled(
        [creditPostAttempt, competingPaymentAttempt].filter(Boolean),
      );
    }
  }
  const after = await receivablesItem(source.invoice_id);
  assert.equal(Number(after.item.credit_memo_amount)-Number(before.item.credit_memo_amount),Number(draft.total_amount),
    "the posted credit increases the invoice credit-memo aggregate by its source amount");
  const financeRaw = await db.unsafe("select public.fetch_staff_finance_data() as result");
  const financeData = asJson(financeRaw[0].result);
  const financeInvoice = (financeData.invoices || []).find((row) => row.id === source.invoice_id);
  assert.ok(financeInvoice, "source invoice is available to finance users inside the bounded UI invoice list");
  assert.equal(Number(financeInvoice.paid_amount),Number(after.item.paid_amount),
    "finance invoice payload exposes the full-ledger paid aggregate");
  assert.equal(Number(financeInvoice.credit_memo_amount),Number(after.item.credit_memo_amount),
    "finance invoice payload exposes only the posted credit aggregate");
  assert.equal(Number(financeInvoice.outstanding_amount),Number(after.item.outstanding_amount),
    "finance invoice payload exposes the authoritative full-ledger outstanding balance");

  const overpaymentAmount = (Number(after.item.outstanding_amount) + 0.01).toFixed(2);
  await expectDbFailure(
    "record_customer_payment rejects a payment above outstanding after posted credits",
    () => db.unsafe("select public.record_customer_payment($1::uuid,$2::numeric,'cash',$4::uuid,null,$3::text)",
      [source.invoice_id,overpaymentAmount,"CI must reject credit-adjusted overpayment",randomUUID()]),
    /payment exceeds invoice balance after posted credit memos/i,
  );
  await expectDbFailure(
    "record_customer_payment rejects more than two decimal places",
    () => db.unsafe("select public.record_customer_payment($1::uuid,0.011::numeric,'cash',$2::uuid,null,'precision guard')",
      [source.invoice_id,randomUUID()]),
    /at most two decimal places/i,
  );
  assert.equal(Number(before.item.outstanding_amount)-Number(after.item.outstanding_amount),Number(draft.total_amount),
    "posting the credit reduces outstanding receivables by exactly the posted source amount");

  await db.unsafe("reset role");
  const expectedRows = await db.unsafe(
    "select ci.total_amount::numeric(15,2)::text as total_amount," +
    "coalesce((select pg_catalog.sum(cp.amount) from public.customer_payments cp where cp.organization_id=ci.organization_id and cp.invoice_id=ci.id),0)::numeric(15,2)::text as paid_amount," +
    "coalesce((select pg_catalog.sum(cm.total_amount) from public.customer_return_credit_memos cm " +
    " where cm.organization_id=ci.organization_id and cm.invoice_id=ci.id and cm.status='posted' and cm.currency=ci.currency),0)::numeric(15,2)::text as credit_memo_amount," +
    "greatest(ci.total_amount-coalesce((select pg_catalog.sum(cp.amount) from public.customer_payments cp where cp.organization_id=ci.organization_id and cp.invoice_id=ci.id),0)-" +
    "coalesce((select pg_catalog.sum(cm.total_amount) from public.customer_return_credit_memos cm where cm.organization_id=ci.organization_id and cm.invoice_id=ci.id and cm.status='posted' and cm.currency=ci.currency),0),0)::numeric(15,2)::text as outstanding_amount " +
    "from public.customer_invoices ci where ci.organization_id=$1::uuid and ci.id=$2::uuid",
    [organizationId,source.invoice_id],
  );
  assert.equal(expectedRows.length,1);
  assert.equal(Number(after.item.credit_memo_amount),Number(expectedRows[0].credit_memo_amount),
    "reported posted-credit total must match all saved, same-currency posted credit memos");
  assert.equal(Number(after.item.outstanding_amount),Number(expectedRows[0].outstanding_amount),
    "aging outstanding must reconcile to saved invoice total less payments less posted credits");
  assert.ok(after.page.summary.some((s)=>s.currency==="YER"),"currency-separated aging summary remains present");
  assert.ok(Number(after.item.outstanding_amount)>=0,"the aging balance cannot become negative");

  // Two independent authenticated sessions race to collect the same invoice balance.
  // The first holds the transaction open after creating a real payment; the second must wait on
  // the shared invoice advisory lock and then reject against the newly committed balance.
  const openingBalance = Number(after.item.outstanding_amount);
  assert.ok(Number.isFinite(openingBalance) && openingBalance >= 0.01,
    "race acceptance requires at least one cent of outstanding invoice balance");
  const concurrentSessionId = randomUUID();
  const concurrentHasSessionTable = (await concurrentDb.unsafe(
    "select pg_catalog.to_regclass('auth.sessions') is not null as present",
  ))[0].present;
  const managerClaims = { sub: managerAuthId, email: "archive-a045c248afaf@example.invalid", role: "authenticated" };
  if (concurrentHasSessionTable) {
    await concurrentDb.unsafe(
      "insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) " +
      "values($1::uuid,$2::uuid,pg_catalog.now(),pg_catalog.now(),pg_catalog.now(),null,'CI concurrent payment acceptance','192.0.2.45'::inet) " +
      "on conflict(id) do update set user_id=excluded.user_id,updated_at=excluded.updated_at,refreshed_at=excluded.refreshed_at,not_after=null",
      [concurrentSessionId,managerAuthId],
    );
    managerClaims.session_id = concurrentSessionId;
  }
  await concurrentDb.unsafe("select set_config('request.jwt.claim.sub',$1,false)",[managerAuthId]);
  await concurrentDb.unsafe("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(managerClaims)]);
  await concurrentDb.unsafe("set role authenticated");

  const firstCollectorIdempotencyKey = randomUUID();
  let signalPaymentCreated;
  let signalPaymentFailed;
  const firstPaymentReady = new Promise((resolve,reject) => {
    signalPaymentCreated = resolve;
    signalPaymentFailed = reject;
  });
  const firstPaymentTransaction = db.begin(async (tx) => {
    try {
      const created = await tx.unsafe(
        "select public.record_customer_payment($1::uuid,0.01::numeric,'cash',$2::uuid,null,'CI concurrent first collector') as payment_id",
        [source.invoice_id,firstCollectorIdempotencyKey],
      );
      signalPaymentCreated(created[0].payment_id);
      await tx.unsafe("select pg_catalog.pg_sleep(4)");
      return created[0].payment_id;
    } catch (error) {
      signalPaymentFailed(error);
      throw error;
    }
  });
  const firstPaymentId = await firstPaymentReady;
  const competingPayment = concurrentDb.unsafe(
    "select public.record_customer_payment($1::uuid,$2::numeric,'cash',$3::uuid,null,'CI concurrent competing collector') as payment_id",
    [source.invoice_id,openingBalance.toFixed(2),randomUUID()],
  ).then(
    (rows) => ({ ok:true, paymentId:rows[0].payment_id }),
    (error) => ({ ok:false, error }),
  );

  let advisoryWaitObserved = false;
  for (let attempt=0; attempt<60; attempt+=1) {
    const waiting = await observerDb.unsafe(
      "select exists(" +
      "select 1 from pg_catalog.pg_stat_activity " +
      "where pid<>pg_catalog.pg_backend_pid() and datname=pg_catalog.current_database() " +
      "and query ilike '%record_customer_payment%' and state='active' " +
      "and wait_event_type='Lock' and wait_event='advisory') as waiting",
    );
    if (waiting[0].waiting) {
      advisoryWaitObserved = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve,50));
  }
  const committedFirstPaymentId = await firstPaymentTransaction;
  assert.equal(committedFirstPaymentId,firstPaymentId,"the first concurrent payment commits exactly once");
  const competingResult = await competingPayment;
  assert.ok(advisoryWaitObserved,
    "the competing database session must be observed waiting on the invoice advisory lock");
  assert.equal(competingResult.ok,false,
    "the second individually-valid amount must be rejected after the first concurrent payment commits");
  assert.match(String(competingResult.error?.message || ""),/payment exceeds invoice balance after posted credit memos/i);

  const afterRace = await receivablesItem(source.invoice_id);
  assert.equal(Number(afterRace.item.paid_amount),Number(after.item.paid_amount)+0.01,
    "exactly one racing payment is included in the invoice paid aggregate");
  assert.equal(Number(afterRace.item.outstanding_amount),Math.max(0,openingBalance-0.01),
    "the concurrent over-collection does not overshoot the authoritative invoice balance");
  const raceAuditRows = await db.unsafe(
    "select count(*)::integer as count from public.customer_payments where organization_id=$1::uuid and invoice_id=$2::uuid and id=$3::uuid",
    [organizationId,source.invoice_id,firstPaymentId],
  );
  assert.equal(raceAuditRows[0].count,1,"the successful concurrent payment persists once");

  // FIN-INVOICE-001: create a dedicated invoice so retries are tested independently of the
  // posted-credit balance/race fixture above.
  await db.unsafe("reset role");
  const idempotencyTestOrderId = randomUUID();
  const idempotencyTestInvoiceId = randomUUID();
  await db.unsafe(
    "insert into public.orders(id,organization_id,customer_id,order_number,status,total_amount,total_items,notes) " +
    "values($1::uuid,$2::uuid,$3::uuid,$4,'draft',100,1,'CI payment idempotency acceptance')",
    [idempotencyTestOrderId,organizationId,source.customer_id,"CI-PAY-IDEMP-"+suffix],
  );
  await db.unsafe(
    "insert into public.customer_invoices(id,organization_id,customer_id,order_id,invoice_number,status,currency,subtotal,tax_amount,total_amount) " +
    "values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,'issued','YER',100,0,100)",
    [idempotencyTestInvoiceId,organizationId,source.customer_id,idempotencyTestOrderId,"CI-PAY-"+suffix],
  );
  await db.unsafe("set role authenticated");

  const tenantScopedPaymentKey = randomUUID();
  const firstIdempotentRaw = await db.unsafe(
    "select public.record_customer_payment($1::uuid,10.00::numeric,'cash',$2::uuid,'CI idempotency reference','CI idempotency notes') as payment_id",
    [idempotencyTestInvoiceId,tenantScopedPaymentKey],
  );
  const firstIdempotentPaymentId = firstIdempotentRaw[0].payment_id;
  assert.ok(firstIdempotentPaymentId,"first idempotent request must persist and return a payment id");
  const replayRaw = await db.unsafe(
    "select public.record_customer_payment($1::uuid,10.00::numeric,'cash',$2::uuid,'CI idempotency reference','CI idempotency notes') as payment_id",
    [idempotencyTestInvoiceId,tenantScopedPaymentKey],
  );
  assert.equal(replayRaw[0].payment_id,firstIdempotentPaymentId,
    "same organization, key and canonical payload replay the original payment id");
  await expectDbFailure(
    "payment idempotency key must reject a changed amount",
    () => db.unsafe(
      "select public.record_customer_payment($1::uuid,11.00::numeric,'cash',$2::uuid,'CI idempotency reference','CI idempotency notes')",
      [idempotencyTestInvoiceId,tenantScopedPaymentKey],
    ),
    /payment idempotency key reused with different payload/i,
  );
  // Direct table reads are intentionally denied to authenticated clients. Inspect the
  // persisted fingerprint with the privileged fixture connection, then restore the
  // authenticated role before continuing the RPC concurrency tests.
  await db.unsafe("reset role");
  const firstKeyRows = await db.unsafe(
    "select id::text as id,request_fingerprint from public.customer_payments where organization_id=$1::uuid and invoice_id=$2::uuid and idempotency_key=$3::uuid",
    [organizationId,idempotencyTestInvoiceId,tenantScopedPaymentKey],
  );
  assert.equal(firstKeyRows.length,1,"an identical retry cannot create a second payment row");
  assert.equal(firstKeyRows[0].id,firstIdempotentPaymentId);
  assert.match(firstKeyRows[0].request_fingerprint,/^[0-9a-f]{64}$/,"canonical request fingerprint is persisted as SHA-256");
  await db.unsafe("set role authenticated");

  // Two simultaneous sessions submit a fresh identical request key. The second waits on the
  // request-key advisory lock, then replays the original committed row rather than inserting.
  const concurrentIdempotencyKey = randomUUID();
  let signalIdempotentCreated;
  let signalIdempotentFailed;
  const idempotentReady = new Promise((resolve,reject) => {
    signalIdempotentCreated = resolve;
    signalIdempotentFailed = reject;
  });
  const firstIdempotentTransaction = db.begin(async (tx) => {
    try {
      const created = await tx.unsafe(
        "select public.record_customer_payment($1::uuid,15.00::numeric,'cash',$2::uuid,'CI concurrent idempotent reference','CI concurrent idempotent notes') as payment_id",
        [idempotencyTestInvoiceId,concurrentIdempotencyKey],
      );
      signalIdempotentCreated(created[0].payment_id);
      await tx.unsafe("select pg_catalog.pg_sleep(3)");
      return created[0].payment_id;
    } catch (error) {
      signalIdempotentFailed(error);
      throw error;
    }
  });
  const firstIdempotentConcurrentId = await idempotentReady;
  const idempotentReplayResult = concurrentDb.unsafe(
    "select public.record_customer_payment($1::uuid,15.00::numeric,'cash',$2::uuid,'CI concurrent idempotent reference','CI concurrent idempotent notes') as payment_id",
    [idempotencyTestInvoiceId,concurrentIdempotencyKey],
  ).then(
    (rows) => ({ok:true,paymentId:rows[0].payment_id}),
    (error) => ({ok:false,error}),
  );
  let keyLockWaitObserved = false;
  for (let attempt=0;attempt<60;attempt+=1) {
    const waiting = await observerDb.unsafe(
      "select exists(" +
      "select 1 from pg_catalog.pg_stat_activity " +
      "where pid<>pg_catalog.pg_backend_pid() and datname=pg_catalog.current_database() " +
      "and query ilike '%record_customer_payment%' and state='active' " +
      "and wait_event_type='Lock' and wait_event='advisory') as waiting",
    );
    if (waiting[0].waiting) {
      keyLockWaitObserved = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve,50));
  }
  const committedIdempotentId = await firstIdempotentTransaction;
  assert.equal(committedIdempotentId,firstIdempotentConcurrentId,
    "the first concurrent identical payment request commits exactly once");
  const concurrentReplay = await idempotentReplayResult;
  assert.ok(keyLockWaitObserved,"the second session must wait on the tenant idempotency-key advisory lock");
  assert.equal(concurrentReplay.ok,true,"a concurrent identical retry must resolve to the saved result");
  assert.equal(concurrentReplay.paymentId,firstIdempotentConcurrentId,
    "both concurrent callers receive the same payment id");
  // Direct payment rows are not readable by authenticated clients; inspect this
  // persistence assertion using the privileged isolated-test connection before seeding
  // the cross-tenant fixture.
  await db.unsafe("reset role");
  const concurrentKeyRows = await db.unsafe(
    "select id::text as id from public.customer_payments where organization_id=$1::uuid and invoice_id=$2::uuid and idempotency_key=$3::uuid",
    [organizationId,idempotencyTestInvoiceId,concurrentIdempotencyKey],
  );
  assert.equal(concurrentKeyRows.length,1,"concurrent identical requests persist exactly one payment");

  // The same request key may exist in a different organization without exposing/replaying
  // the first organization's payment; every lookup and uniqueness constraint is tenant-scoped.
  const secondOrganizationId = randomUUID();
  const secondAuthId = randomUUID();
  const secondProfileId = randomUUID();
  const secondCustomerId = randomUUID();
  const secondOrderId = randomUUID();
  const secondInvoiceId = randomUUID();
  const secondSessionId = randomUUID();
  const secondEmail = "ci-payment-tenant-" + suffix + "@example.test";
  await db.unsafe(
    "insert into public.organizations(id,name,currency) values($1::uuid,'CI Payment Idempotency Tenant','YER')",
    [secondOrganizationId],
  );
  await db.unsafe(
    "insert into auth.users(id,email,email_confirmed_at) values($1::uuid,$2,pg_catalog.now())",
    [secondAuthId,secondEmail],
  );
  await db.unsafe(
    "insert into public.profiles(id,auth_user_id,organization_id,full_name,email,is_active) values($1::uuid,$2::uuid,$3::uuid,'CI Payment Tenant Manager',$4,true)",
    [secondProfileId,secondAuthId,secondOrganizationId,secondEmail],
  );
  await db.unsafe(
    "insert into public.user_roles(profile_id,role) values($1::uuid,'manager')",
    [secondProfileId],
  );
  await db.unsafe(
    "insert into public.customers(id,organization_id,customer_code,business_name,tier,status,approved_at) " +
    "values($1::uuid,$2::uuid,$3,'CI Payment Tenant Customer','retail','approved',pg_catalog.now())",
    [secondCustomerId,secondOrganizationId,"CI-PAY-CUST-"+suffix],
  );
  await db.unsafe(
    "insert into public.orders(id,organization_id,customer_id,order_number,status,total_amount,total_items,notes) " +
    "values($1::uuid,$2::uuid,$3::uuid,$4,'draft',100,1,'CI payment tenant idempotency acceptance')",
    [secondOrderId,secondOrganizationId,secondCustomerId,"CI-PAY-TENANT-"+suffix],
  );
  await db.unsafe(
    "insert into public.customer_invoices(id,organization_id,customer_id,order_id,invoice_number,status,currency,subtotal,tax_amount,total_amount) " +
    "values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,'issued','YER',100,0,100)",
    [secondInvoiceId,secondOrganizationId,secondCustomerId,secondOrderId,"CI-PAY-TENANT-"+suffix],
  );
  await db.unsafe(
    "insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) " +
    "values($1::uuid,$2::uuid,pg_catalog.now(),pg_catalog.now(),pg_catalog.now(),null,'CI payment tenant idempotency','192.0.2.46'::inet)",
    [secondSessionId,secondAuthId],
  );
  await db.unsafe("select set_config('request.jwt.claim.sub',$1,false)",[secondAuthId]);
  await db.unsafe("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({
    sub:secondAuthId,email:secondEmail,role:"authenticated",session_id:secondSessionId,
  })]);
  await db.unsafe("set role authenticated");
  const secondTenantRaw = await db.unsafe(
    "select public.record_customer_payment($1::uuid,10.00::numeric,'cash',$2::uuid,'CI idempotency reference','CI idempotency notes') as payment_id",
    [secondInvoiceId,tenantScopedPaymentKey],
  );
  assert.notEqual(secondTenantRaw[0].payment_id,firstIdempotentPaymentId,
    "a different organization can use the same UUID without replaying another tenant's payment");
  await db.unsafe("reset role");
  const tenantScopedRows = await db.unsafe(
    "select organization_id::text as organization_id,id::text as id from public.customer_payments where idempotency_key=$1::uuid order by organization_id",
    [tenantScopedPaymentKey],
  );
  assert.equal(tenantScopedRows.length,2,"the unique payment request key is scoped by organization");
  assert.deepEqual(new Set(tenantScopedRows.map((row)=>row.organization_id)),new Set([organizationId,secondOrganizationId]));
  assert.equal(tenantScopedRows.find((row)=>row.organization_id===organizationId)?.id,firstIdempotentPaymentId);
  assert.equal(tenantScopedRows.find((row)=>row.organization_id===secondOrganizationId)?.id,secondTenantRaw[0].payment_id);

  // A tenant cannot use another organization's saved key and invoice id to read/replay its payment.
  await db.unsafe("select set_config('request.jwt.claim.sub',$1,false)",[secondAuthId]);
  await db.unsafe("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({
    sub:secondAuthId,email:secondEmail,role:"authenticated",session_id:secondSessionId,
  })]);
  await db.unsafe("set role authenticated");
  await expectDbFailure(
    "tenant-scoped lookup cannot resolve an invoice/payment from another organization",
    () => db.unsafe(
      "select public.record_customer_payment($1::uuid,0.01::numeric,'cash',$2::uuid,null,'CI concurrent first collector')",
      [source.invoice_id,firstCollectorIdempotencyKey],
    ),
    /active invoice not found in this organization/i,
  );
  await db.unsafe("reset role");


  // Ordinary staff must not read invoice/payment aggregates through a SECURITY DEFINER RPC.
  const staffAuthId = randomUUID();
  const staffProfileId = randomUUID();
  const staffEmail = "ci-nonfinance-" + suffix + "@example.test";
  await db.unsafe("reset role");
  await db.unsafe(
    "insert into auth.users(id,email,email_confirmed_at) values($1::uuid,$2,pg_catalog.now()) on conflict(id) do update set email=excluded.email,email_confirmed_at=excluded.email_confirmed_at",
    [staffAuthId,staffEmail],
  );
  await db.unsafe(
    "insert into public.profiles(id,auth_user_id,organization_id,full_name,email,is_active) values($1::uuid,$2::uuid,$3::uuid,'CI Non-finance Staff',$4,true) on conflict(id) do update set auth_user_id=excluded.auth_user_id,organization_id=excluded.organization_id,is_active=true",
    [staffProfileId,staffAuthId,organizationId,staffEmail],
  );
  await db.unsafe(
    "insert into public.user_roles(profile_id,role) values($1::uuid,'staff') on conflict(profile_id,role) do nothing",
    [staffProfileId],
  );
  await db.unsafe("select set_config('request.jwt.claim.sub',$1,false)",[staffAuthId]);
  await db.unsafe("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:staffAuthId,email:staffEmail,role:"authenticated"})]);
  await db.unsafe("set role authenticated");
  await expectDbFailure(
    "ordinary staff cannot read staff finance invoice/payment aggregates",
    () => db.unsafe("select public.fetch_staff_finance_data()"),
    /finance permission required/i,
  );
  await db.unsafe("reset role");
  process.stdout.write("PASS staff receivables aging: source-linked posted credits reduce outstanding exactly once; drafts and physical receipts do not; balances reconcile to the stored invoice, payment and posted-credit ledgers.\n");
}

main().catch((error) => {
  process.stderr.write((error && error.stack) || String(error));
  process.exitCode = 1;
}).finally(async () => {
  await Promise.all([
    db.end({ timeout: 5 }).catch(() => {}),
    concurrentDb.end({ timeout: 5 }).catch(() => {}),
    observerDb.end({ timeout: 5 }).catch(() => {}),
    creditMemoRaceDb.end({ timeout: 5 }).catch(() => {}),
    settlementGateDb.end({ timeout: 5 }).catch(() => {}),
  ]);
});
