import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { validateCashExpenseEndpoints } from "./lib/local-endpoint-guard.mjs";
function env(n){const v=process.env[n]?.trim();if(!v)throw Error(n+" is required");return v.replace(/^"(.*)"$/s,"$1");}
const conn=env("TEST_DATABASE_URL");validateCashExpenseEndpoints(env("E2E_SUPABASE_URL"),conn);
const org="a0000000-0000-0000-0000-000000000001",product="a1000000-0000-0000-0000-000000000001",supplier="a2000000-0000-0000-0000-000000000001",warehouse="d0000000-0000-0000-0000-000000000001";
const db=postgres(conn,{max:1,prepare:false,idle_timeout:5});
function json(v){return typeof v==="string"?JSON.parse(v):v;}
let authenticatedRole=false;
async function resetRole(){
 await db.unsafe("reset role");
 authenticatedRole=false;
}
// Direct database fixtures execute as the local database owner, never by widening
// operational table privileges to staff. Restore the authenticated JWT role afterwards.
async function fixtureQuery(q,a){
 const restoreAuthenticated=authenticatedRole;
 if(restoreAuthenticated) await resetRole();
 try { return await db.unsafe(q,a); }
 finally {
  if(restoreAuthenticated){
   await db.unsafe("set role authenticated");
   authenticatedRole=true;
  }
 }
}
async function balance(productId,targetWarehouse=warehouse){
 const rows=await fixtureQuery(
  "select quantity_on_hand::text quantity_on_hand,quantity_reserved::text quantity_reserved,"+
  "quantity_available::text quantity_available from public.inventory_balances "+
  "where product_id=$1::uuid and warehouse_id=$2::uuid",
  [productId,targetWarehouse],
 );
 assert.equal(rows.length,1,"the FEFO test balance snapshot must resolve one exact product/warehouse row");
 return rows[0];
}
async function rpc(q,a){return json((await db.unsafe(q,a))[0].result);}
// Deliberate ledger-drift fixtures bypass only the aggregate-to-batch sync trigger.
// These mutations run against the disposable local PostgreSQL database as its owner;
// the trigger is always restored before any RPC is invoked.
async function withReservationLedgerDriftFixture(mutator){
 await resetRole();
 await db.unsafe("alter table public.inventory_balances disable trigger inventory_balances_batch_sync_after_update");
 try { await mutator(); }
 finally { await db.unsafe("alter table public.inventory_balances enable trigger inventory_balances_batch_sync_after_update"); }
}
async function actor(email){const r=await db.unsafe("select id,auth_user_id,email from public.profiles where organization_id=$1::uuid and lower(email)=lower($2) and is_active limit 1",[org,email.toLowerCase()]);assert.equal(r.length,1);return r[0];}
async function as(a){
 await resetRole();
 await db.unsafe("insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at,not_after,user_agent,ip) values($1::uuid,$1::uuid,now(),now(),now(),null,'CI FEFO acceptance','127.0.0.1'::inet) on conflict(id) do update set user_id=excluded.user_id,updated_at=now(),refreshed_at=now(),not_after=null",[a.auth_user_id]);
 await db.unsafe("select set_config('request.jwt.claim.sub',$1,false)",[a.auth_user_id]);
 await db.unsafe("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:a.auth_user_id,email:a.email,role:"authenticated",session_id:a.auth_user_id})]);
 await db.unsafe("set role authenticated");
 authenticatedRole=true;
}
async function receipt(manager,batch,expiry,quantity=1,targetWarehouse=warehouse){
 await as(manager);
 const po=(await rpc("select public.create_purchase_order($1::uuid,$2::uuid,$3::jsonb,$4::text,$5::text) result",
 [supplier,targetWarehouse,db.json([{product_id:product,quantity,unit_cost:125.5}]),"FEFO "+batch,randomUUID().replaceAll("-","")])).purchase_order.id;
 assert.ok(po);await rpc("select public.submit_purchase_order($1::uuid) result",[po]);
 const visibleOrders=await rpc("select public.fetch_purchase_orders() result");
 assert.ok(Array.isArray(visibleOrders),"authorized purchase-order reader must return an array");
 const visibleOrder=visibleOrders.find(value=>value.id===po);
 assert.ok(visibleOrder,"manager must read the submitted purchase order through the tenant-authorized RPC");
 assert.equal(visibleOrder.organization_id,org,"purchase-order detail must remain inside the active organization");
 const item=visibleOrder.items?.find(value=>value.product_id===product && Number(value.remaining_quantity)===quantity);
 assert.ok(item,"purchase-order RPC must return the submitted line with its remaining quantity");
 const line={id:item.id};
 const input={item_id:line.id,quantity,batch_number:batch,expiry_date:expiry},key="fefo-"+randomUUID().replaceAll("-","");
 const first=await rpc("select public.receive_purchase_order($1::uuid,$2::jsonb,$3::text,$4::text) result",[po,db.json([input]),"Physical FEFO acceptance",key]);
 const replay=await rpc("select public.receive_purchase_order($1::uuid,$2::jsonb,$3::text,$4::text) result",[po,db.json([input]),"Physical FEFO acceptance",key]);
 assert.ok(first.receipt.id);assert.equal(replay.idempotent_replay,true);
 await resetRole();return {receiptId:first.receipt.id,batch,expiry};
}
// FEFO acceptance exercises the order transition triggers, not table-write authorization.
 // Keep the authenticated manager JWT claims for the trigger's staff/tenant checks,
 // but run this isolated fixture UPDATE as the local database owner because direct
 // orders-table DML is deliberately unavailable to authenticated clients. This
 // does not grant table privileges or claim browser status-transition acceptance.
 async function status(manager,id,s){
  await as(manager);
  await resetRole();
  try {
   await db.unsafe("update public.orders set status=$2::text,updated_at=now() where id=$1::uuid",[id,s]);
  } finally {
   await resetRole();
  }
 }
async function main(){
 const manager=await actor(env("E2E_MANAGER_EMAIL")),customer=await actor(env("E2E_EMAIL")),admin=await actor(env("E2E_DEVICE_ADMIN_EMAIL"));
 const cust=(await fixtureQuery("select id::text from public.customers where organization_id=$1::uuid and status='approved' order by created_at limit 1",[org]))[0];assert.ok(cust);
 const ds=(await fixtureQuery("select to_char((now() at time zone 'UTC')::date+10,'YYYY-MM-DD') e,to_char((now() at time zone 'UTC')::date+30,'YYYY-MM-DD') l"))[0];
 const suffix=randomUUID().replaceAll("-","").slice(0,10).toUpperCase();
 const early=await receipt(manager,"FEFO-EARLY-"+suffix,ds.e),late=await receipt(manager,"FEFO-LATE-"+suffix,ds.l);
 const expiredBatchId=randomUUID(),expiredBatch="FEFO-EXPIRED-"+suffix;
 const expiredDate=(await fixtureQuery("select to_char((now() at time zone 'UTC')::date-1,'YYYY-MM-DD') d"))[0].d;
 await fixtureQuery("insert into public.inventory_batches(id,organization_id,product_id,warehouse_id,batch_number,expiry_date,received_at,quantity_on_hand,quantity_reserved,source_type,source_reference_type) values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6::date,now(),1,0,'unattributed_balance_increase','fefo_acceptance_expired_fixture')",[expiredBatchId,org,product,warehouse,expiredBatch,expiredDate]);
 const expiredBalance=(await fixtureQuery("update public.inventory_balances set quantity_on_hand=quantity_on_hand+1,last_movement_at=now(),updated_at=now() where product_id=$1::uuid and warehouse_id=$2::uuid returning quantity_available",[product,warehouse]))[0];
 assert.ok(expiredBalance);
 await fixtureQuery("insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) values($1::uuid,$2::uuid,'inventory_adjustment',1,$3,'inventory_adjustment',$5::uuid,'Temporary expired-lot fixture for PostgreSQL 17 acceptance',$4::uuid,$5::uuid)",[product,warehouse,expiredBalance.quantity_available,manager.id,expiredBatchId]);
 const lotRows=await fixtureQuery("select batch_number,expiry_date::text from public.inventory_batches where receipt_id in ($1::uuid,$2::uuid) order by expiry_date,id",[early.receiptId,late.receiptId]);
 assert.equal(lotRows.length,2);assert.equal(lotRows[0].batch_number,early.batch);assert.equal(lotRows[1].batch_number,late.batch);
 await as(manager);const print=await rpc("select public.get_purchase_receipt_print_data($1::uuid) result",[early.receiptId]);
 assert.equal(print.items[0].batch_number,early.batch);assert.equal(print.items[0].expiry_date,ds.e);
 const order=(await rpc("select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
 [cust.id,db.json([{product_id:product,quantity:1}]),"FEFO sale lot",randomUUID().replaceAll("-",""),"cash_on_delivery"])).id;
 assert.ok(order);await status(manager,order,"confirmed");
 const res=(await fixtureQuery("select im.inventory_batch_id::text id,b.batch_number,b.expiry_date::text from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='reserve'",[order]));
 assert.equal(res.length,1);assert.equal(res[0].batch_number,early.batch);assert.equal(res[0].expiry_date,ds.e);
 await status(manager,order,"processing");await status(manager,order,"shipped");
 const sale=(await fixtureQuery("select im.inventory_batch_id::text id,im.quantity::text q from public.inventory_movements im where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='sale'",[order]));
 assert.equal(sale.length,1);assert.equal(sale[0].id,res[0].id);assert.equal(Number(sale[0].q),-1);
 const consumed=(await fixtureQuery("select quantity_on_hand::text h,quantity_reserved::text r from public.inventory_batches where id=$1::uuid",[res[0].id]))[0];
 assert.equal(Number(consumed.h),0);assert.equal(Number(consumed.r),0);
 const parity=(await fixtureQuery("select ib.quantity_on_hand::text h,ib.quantity_reserved::text r,coalesce(sum(b.quantity_on_hand),0)::text bh,coalesce(sum(b.quantity_reserved),0)::text br from public.inventory_balances ib left join public.inventory_batches b on b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id where ib.product_id=$1::uuid and ib.warehouse_id=$2::uuid group by ib.id",[product,warehouse]))[0];
 assert.equal(Number(parity.h),Number(parity.bh));assert.equal(Number(parity.r),Number(parity.br));
 await as(manager);const order2=(await rpc("select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
 [cust.id,db.json([{product_id:product,quantity:1}]),"FEFO release",randomUUID().replaceAll("-",""),"cash_on_delivery"])).id;
 await status(manager,order2,"confirmed");
 const res2=(await fixtureQuery("select inventory_batch_id::text id from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='reserve'",[order2]))[0];
 const batch2=(await fixtureQuery("select batch_number from public.inventory_batches where id=$1::uuid",[res2.id]))[0];
 assert.equal(batch2.batch_number,late.batch);await status(manager,order2,"cancelled");
 const rel=(await fixtureQuery("select inventory_batch_id::text id from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='release_reservation'",[order2]));
 assert.equal(rel.length,1);assert.equal(rel[0].id,res2.id);
 const restored=(await fixtureQuery("select quantity_on_hand::text h,quantity_reserved::text r from public.inventory_batches where id=$1::uuid",[res2.id]))[0];
 assert.equal(Number(restored.h),1);assert.equal(Number(restored.r),0);

 // A lot may expire while the customer order is waiting in processing. The
 // shipment must fail closed until a manager moves that reservation to a valid
 // FEFO lot, preserving immutable reserve/release movement evidence.
 await as(manager);
 const order3=(await rpc("select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
  [cust.id,db.json([{product_id:product,quantity:1}]),"FEFO reallocate expired reservation",randomUUID().replaceAll("-",""),"cash_on_delivery"])).id;
 assert.ok(order3);
 await status(manager,order3,"confirmed");
 await status(manager,order3,"processing");
 const originalReservation=(await fixtureQuery(
  "select im.inventory_batch_id::text id,b.batch_number,b.expiry_date::text " +
  "from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id " +
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='reserve'",
  [order3],
 ))[0];
 assert.ok(originalReservation);
 assert.equal(originalReservation.batch_number,late.batch,
  "the still-valid next FEFO receipt lot must be reserved before it expires");
 // Move the clock condition forward deterministically by making that test-only lot
 // previous-day expired while keeping its reservation and aggregate balance intact.
 await fixtureQuery(
  "update public.inventory_batches set expiry_date=$2::date where id=$1::uuid",
  [originalReservation.id,expiredDate],
 );
 await assert.rejects(
  () => status(manager,order3,"shipped"),
  error => String(error?.code)==="55000" && String(error?.message).includes("expired reserved batch"),
  "shipment must be rejected while its active reservation points to an expired batch",
 );

 const replacementDate=(await fixtureQuery(
  "select to_char((pg_catalog.now() at time zone 'UTC')::date+1,'YYYY-MM-DD') d",
 ))[0].d;
 await resetRole();
 const alternateWarehouse=(await fixtureQuery(
  "select id::text from public.warehouses where organization_id=$1::uuid and is_active=true " +
  "and id<>$2::uuid and code in ('P2-LOCAL-RLS-A','P2-LOCAL-RLS-B') order by code limit 1",
  [org,warehouse],
 ))[0];
 assert.ok(alternateWarehouse,"FEFO cross-warehouse rollback acceptance requires one isolated unassigned tenant warehouse");

 // The expired source itself is protected before the idempotency lock. A manager
 // whose source assignment is revoked cannot list or reserve the operation, and
 // the denied request must not create an idempotency record.
 const activeSourceScope=(await fixtureQuery(
  "select revision,is_active from public.authorization_profile_scopes " +
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,warehouse],
 ))[0];
 assert.ok(activeSourceScope?.is_active,"the manager test fixture must start assigned to the expired source warehouse");
 await as(admin);
 const sourceScopeRevoked=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,false,$4::integer) result",
  [manager.id,warehouse,"P2 FEFO prove source warehouse scope is mandatory",activeSourceScope.revision],
 );
 assert.equal(sourceScopeRevoked.changed,true);
 assert.equal(sourceScopeRevoked.is_active,false);
 await as(manager);
 const sourceCapabilityDenied=(await db.unsafe(
  "select public.current_actor_has_capability('inventory.order_reservation.reallocate',$1::uuid) allowed",
  [warehouse],
 ))[0];
 assert.equal(sourceCapabilityDenied.allowed,false);
 const reconcileCapabilityDenied=(await db.unsafe(
  "select public.current_actor_has_capability('inventory.order_reservation.reconcile',$1::uuid) allowed",
  [warehouse],
 ))[0];
 assert.equal(reconcileCapabilityDenied.allowed,false);
 const sourceScopedWorklist=await rpc("select public.list_orders_with_expired_fefo_reservations(50,0) result");
 assert.equal(sourceScopedWorklist.orders.some(entry=>entry.order_id===order3),false,
  "worklist must not expose an expired order whose source warehouse is outside the manager scope");
 const sourceDeniedKey="fefo-source-scope-"+randomUUID().replaceAll("-","");
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,sourceDeniedKey,"Source warehouse assignment has been revoked"],
  ),
  error => String(error?.code)==="42501",
  "source warehouse authorization must fail before idempotency locking",
 );
 await resetRole();
 const sourceDeniedLedger=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_order_reservation_reallocations " +
  "where organization_id=$1::uuid and idempotency_key=$2",
  [org,sourceDeniedKey],
 ))[0].count;
 assert.equal(sourceDeniedLedger,0,"a source-scope denial must happen before an idempotency record is created");
 const sourceReconcileDeniedKey="fefo-source-reconcile-denied-"+randomUUID().replaceAll("-","");
 await as(manager);
 await assert.rejects(
  () => rpc("select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,sourceReconcileDeniedKey,"Denied source scope must precede shortage idempotency"]),
  error => String(error?.code)==="42501",
  "shortage repair must reject an unassigned source warehouse before the idempotency lock");
 const sourceReleaseDeniedKey="fefo-source-release-denied-"+randomUUID().replaceAll("-","");
 await assert.rejects(
  () => rpc("select public.release_excess_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,sourceReleaseDeniedKey,"Denied source scope must precede excess idempotency"]),
  error => String(error?.code)==="42501",
  "excess release must reject an unassigned source warehouse before the idempotency lock");
 await resetRole();
 const sourceDeniedRepairRows=await fixtureQuery(
  "select id from public.inventory_order_reservation_reconciliations where organization_id=$1::uuid and idempotency_key=ANY($2::text[])",
  [org,[sourceReconcileDeniedKey,sourceReleaseDeniedKey]],
 );
 assert.equal(sourceDeniedRepairRows.length,0,"denied repair calls must not create idempotency rows");
 const inactiveSourceScope=(await fixtureQuery(
  "select revision from public.authorization_profile_scopes " +
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,warehouse],
 ))[0];
 await as(admin);
 const sourceScopeRestored=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,true,$4::integer) result",
  [manager.id,warehouse,"P2 FEFO restore source warehouse after negative authorization proof",inactiveSourceScope.revision],
 );
 assert.equal(sourceScopeRestored.changed,true);
 assert.equal(sourceScopeRestored.is_active,true);
 await resetRole();

 // Re-read the current scope revision instead of assuming the fixture has never
 // been assigned. The scope RPC uses optimistic concurrency and requires the
 // exact persisted revision even when the local seed contains an inactive row.
 const priorAlternateScope=await fixtureQuery(
  "select revision from public.authorization_profile_scopes " +
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' " +
  "and warehouse_id=$3::uuid",
  [org,manager.id,alternateWarehouse.id],
 );
 const expectedScopeRevision=priorAlternateScope[0]?.revision ?? 0;
 // Grant the manager explicit, audited scope on this one disposable destination
 // using the authenticated local administrator, matching the production scope API.
 await as(admin);
 const alternateScope=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,true,$4::integer) result",
  [manager.id,alternateWarehouse.id,"P2 FEFO cross-warehouse acceptance destination scope",expectedScopeRevision],
 );
 assert.equal(alternateScope.changed,true,"local admin must persist the additional manager warehouse scope");
 assert.equal(alternateScope.is_active,true,"the destination scope must be active before the manager receives the lot");
 await resetRole();
 const replacement=await receipt(manager,"FEFO-REPLACEMENT-"+suffix,replacementDate,1,alternateWarehouse.id);
 const replacementCandidate=(await fixtureQuery(
  "select id::text batch_id from public.inventory_batches where receipt_id=$1::uuid and product_id=$2::uuid order by received_at desc,id desc limit 1",
  [replacement.receiptId,product],
 ))[0];
 assert.ok(replacementCandidate,"replacement receipt must create a traceable batch in the alternate warehouse");

 // Prove the new FEFO command capability is bound to both warehouse endpoints.
 // Revoke only the alternate destination assignment while keeping the expired
 // source warehouse assigned; the manager must not consume the destination lot.
 const activeAlternateScope=(await fixtureQuery(
  "select revision,is_active from public.authorization_profile_scopes " +
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,alternateWarehouse.id],
 ))[0];
 assert.ok(activeAlternateScope?.is_active,"the destination warehouse must be assigned before the negative authorization proof");
 await as(admin);
 const revokedAlternateScope=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,false,$4::integer) result",
  [manager.id,alternateWarehouse.id,"P2 FEFO deny reallocation outside assigned destination",activeAlternateScope.revision],
 );
 assert.equal(revokedAlternateScope.changed,true);
 assert.equal(revokedAlternateScope.is_active,false);
 await as(manager);
 const destinationDenied=(await db.unsafe(
  "select public.current_actor_has_capability('inventory.order_reservation.reallocate',$1::uuid) allowed",
  [alternateWarehouse.id],
 ))[0];
 assert.equal(destinationDenied.allowed,false,"a manager without destination assignment must be denied FEFO reallocation capability");
 // Warehouse batch rows remain private: prove direct authenticated access is denied,
 // then inspect fixture counters as the local DB owner without widening any table grant.
 await assert.rejects(
  () => db.unsafe("select id from public.inventory_batches limit 1"),
  /permission denied/i,
  "manager must use the scoped inventory RPC rather than read protected batch rows directly",
 );
 await resetRole();
 // The shared CI seed may contain sellable units in the manager's own warehouse.
 // Preserve exact batch and aggregate on-hand counters, then temporarily reduce
 // only free stock in the authorized source scope. This also supports legacy rows,
 // which must never receive a fabricated batch number or expiry date.
 const inScopeBatchSnapshot=await fixtureQuery(
  "select b.id::text id,b.quantity_on_hand::text quantity_on_hand " +
  "from public.inventory_batches b where b.organization_id=$1::uuid and b.product_id=$2::uuid " +
  "and b.quantity_on_hand>b.quantity_reserved " +
  "and public.current_actor_has_capability('inventory.order_reservation.reallocate',b.warehouse_id)",
  [org,product],
 );
 const inScopeBatchIds=inScopeBatchSnapshot.map(row=>row.id);
 const inScopeBalanceSnapshot=inScopeBatchIds.length
  ? await fixtureQuery(
     "select ib.id::text id,ib.quantity_on_hand::text quantity_on_hand " +
     "from public.inventory_balances ib " +
     "where ib.product_id=$1::uuid and ib.warehouse_id in (" +
     "select distinct b.warehouse_id from public.inventory_batches b where b.id=any($2::uuid[]))",
     [product,inScopeBatchIds],
    )
  : [];
 if(inScopeBatchIds.length){
  await withReservationLedgerDriftFixture(async()=>{
   await db.unsafe(
    "update public.inventory_batches b set quantity_on_hand=b.quantity_reserved " +
    "where b.id=any($1::uuid[]) and b.quantity_on_hand>=b.quantity_reserved",
    [inScopeBatchIds],
   );
   await db.unsafe(
    "update public.inventory_balances ib set quantity_on_hand=coalesce((" +
    "select pg_catalog.sum(b.quantity_on_hand) from public.inventory_batches b " +
    "where b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id),0) " +
    "where ib.id=any($1::uuid[])",
    [inScopeBalanceSnapshot.map(row=>row.id)],
   );
  });
 }
 const scopedReplacementQuantity=(await fixtureQuery(
  "select coalesce(pg_catalog.sum(b.quantity_on_hand-b.quantity_reserved),0)::text quantity " +
  "from public.inventory_batches b where b.organization_id=$1::uuid and b.product_id=$2::uuid " +
  "and b.quantity_on_hand>b.quantity_reserved " +
  "and public.current_actor_has_capability('inventory.order_reservation.reallocate',b.warehouse_id)",
  [org,product],
 ))[0];
 assert.equal(Number(scopedReplacementQuantity.quantity),0,
  "the manager must have no other in-scope FEFO candidate during the unassigned-destination denial proof");
 const deniedReallocationMovementCount=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [order3],
 ))[0].count;
 const deniedReallocationSource=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [originalReservation.id],
 ))[0];
 const deniedReallocationTarget=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [replacementCandidate.batch_id],
 ))[0];
 await as(manager);
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,"fefo-no-destination-scope-"+randomUUID().replaceAll("-",""),"Must not consume an unassigned warehouse lot"],
  ),
  error => String(error?.code)==="P0001" && String(error?.message).includes("insufficient non-expired FEFO stock"),
  "reallocation must fail closed when replacement stock exists only in an unassigned warehouse",
 );
 await resetRole();
 const deniedReallocationMovementCountAfter=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [order3],
 ))[0].count;
 const deniedReallocationSourceAfter=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [originalReservation.id],
 ))[0];
 const deniedReallocationTargetAfter=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [replacementCandidate.batch_id],
 ))[0];
 assert.equal(deniedReallocationMovementCountAfter,deniedReallocationMovementCount,
  "an unassigned destination must not append release or reserve movement evidence");
 assert.equal(deniedReallocationSourceAfter.reserved,deniedReallocationSource.reserved,
  "an unassigned destination must leave the expired source reservation unchanged");
 assert.equal(deniedReallocationTargetAfter.reserved,deniedReallocationTarget.reserved,
  "an unassigned destination must leave its replacement batch reservation unchanged");
 if(inScopeBatchIds.length){
  await withReservationLedgerDriftFixture(async()=>{
   await db.unsafe(
    "update public.inventory_batches b set quantity_on_hand=snapshot.quantity_on_hand " +
    "from rows from (pg_catalog.unnest($1::uuid[]), pg_catalog.unnest($2::numeric[])) as snapshot(id,quantity_on_hand) " +
    "where b.id=snapshot.id",
    [inScopeBatchIds,inScopeBatchSnapshot.map(row=>row.quantity_on_hand)],
   );
   await db.unsafe(
    "update public.inventory_balances ib set quantity_on_hand=snapshot.quantity_on_hand " +
    "from rows from (pg_catalog.unnest($1::uuid[]), pg_catalog.unnest($2::numeric[])) as snapshot(id,quantity_on_hand) " +
    "where ib.id=snapshot.id",
    [inScopeBalanceSnapshot.map(row=>row.id),inScopeBalanceSnapshot.map(row=>row.quantity_on_hand)],
   );
  });
 }

 // Restore the same audited assignment with its persisted revision. The original
 // FEFO success path below then proves valid, assigned cross-warehouse reallocation.
 const inactiveAlternateScope=(await fixtureQuery(
  "select revision,is_active from public.authorization_profile_scopes " +
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,alternateWarehouse.id],
 ))[0];
 await as(admin);
 const restoredAlternateScope=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,true,$4::integer) result",
  [manager.id,alternateWarehouse.id,"P2 FEFO restore authorized destination for positive acceptance",inactiveAlternateScope.revision],
 );
 assert.equal(restoredAlternateScope.changed,true);
 assert.equal(restoredAlternateScope.is_active,true);
 await resetRole();

 const stillProcessing=(await fixtureQuery("select status from public.orders where id=$1::uuid",[order3]))[0];
 assert.equal(stillProcessing.status,"processing","failed shipment must leave order status unchanged");

 await as(manager);
 const expiredWorklist=await rpc(
  "select public.list_orders_with_expired_fefo_reservations(50,0) result",
 );
 assert.equal(expiredWorklist.limit,50);
 assert.equal(expiredWorklist.offset,0);
 assert.ok(expiredWorklist.total>=1);
 const worklistOrder=expiredWorklist.orders.find(entry=>entry.order_id===order3);
 assert.ok(worklistOrder,"the manager work queue must return the processing order with an expired reservation");
 assert.equal(worklistOrder.status,"processing");
 assert.equal(Number(worklistOrder.expired_reserved_quantity),1);
 assert.equal(worklistOrder.expired_lot_count,1);
 assert.equal(worklistOrder.expired_lots[0].batch_number,late.batch);
 assert.equal(worklistOrder.expired_lots[0].reservation_matches_batch,true);
 assert.equal(worklistOrder.expired_lots[0].reservation_matches_balance,true,
  "expired worklist must confirm aggregate warehouse reserved parity as well as batch parity");
 assert.ok(Number(worklistOrder.expired_lots[0].replacement_available_quantity)>=1,
  "work queue must expose in-date replacement quantity before the manager reallocates");
 await assert.rejects(
  () => rpc("select public.list_orders_with_expired_fefo_reservations(101,0) result"),
  error => String(error?.code)==="22023",
  "expired FEFO work queue must reject invalid pagination limits",
 );
 await assert.rejects(
  () => rpc("select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,"fefo-expiry-prerequisite-"+randomUUID().replaceAll("-",""),"Do not reconcile while a reserved lot is expired"]),
  error => String(error?.code)==="55000" && String(error?.message).includes("expired reservations require FEFO reallocation"),
  "incomplete reservation repair must refuse an order with an expired active batch reservation",
 );


 await as(manager);
 const reallocationKey="fefo-reallocate-"+randomUUID().replaceAll("-","");
 const reallocationReason="Replace a reserved lot that expired before shipment";

 // Keep this negative-path fixture deterministic across the shared CI seed:
 // the RPC may allocate from ANY authorized, in-date lot, not only the latest
 // replacement receipt. Freeze every other eligible lot at its already-reserved
 // quantity, then leave exactly this replacement lot with one physical free unit.
 // Its warehouse aggregate is deliberately held at zero available to prove that
 // batch-level stock cannot bypass the aggregate balance predicate.
 await resetRole();
 const targetBalanceBefore=(await fixtureQuery(
  "select id::text id,quantity_on_hand::text on_hand,quantity_reserved::text reserved,quantity_available::text available " +
  "from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,alternateWarehouse.id],
 ))[0];
 assert.ok(targetBalanceBefore,"replacement warehouse must have an aggregate balance row");
 assert.ok(Number(targetBalanceBefore.on_hand)>=1,"replacement warehouse must retain the physical batch unit");
 const candidateStateBefore=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [replacementCandidate.batch_id],
 ))[0];
 assert.equal(Number(candidateStateBefore.on_hand)-Number(candidateStateBefore.reserved),1,
  "replacement FEFO batch must expose one free unit");
 const sourceStateBefore=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [originalReservation.id],
 ))[0];
 const sourceBalanceBefore=(await fixtureQuery(
  "select id::text id,quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 assert.ok(sourceBalanceBefore,"expired source warehouse aggregate balance must exist");
 const movementCountBefore=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [order3],
 ))[0].count;
 const fallbackBatchSnapshots=await fixtureQuery(
  "select b.id::text id,b.warehouse_id::text warehouse_id," +
  "b.quantity_on_hand::text quantity_on_hand,b.quantity_reserved::text quantity_reserved " +
  "from public.inventory_batches b " +
  "join public.warehouses w on w.id=b.warehouse_id and w.organization_id=$1::uuid and w.is_active=true " +
  "where b.organization_id=$1::uuid and b.product_id=$2::uuid and b.id<>$3::uuid " +
  "and b.quantity_on_hand>b.quantity_reserved " +
  "and (b.expiry_date is null or b.expiry_date>=(pg_catalog.now() at time zone 'UTC')::date) " +
  "and public.current_actor_has_capability('inventory.order_reservation.reallocate',b.warehouse_id)",
  [org,product,replacementCandidate.batch_id],
 );
 const affectedWarehouseIds=[...new Set([
  alternateWarehouse.id,
  ...fallbackBatchSnapshots.map(row=>row.warehouse_id),
 ])];
 const fallbackBalanceSnapshots=await fixtureQuery(
  "select ib.id::text id,ib.warehouse_id::text warehouse_id," +
  "ib.quantity_on_hand::text quantity_on_hand,ib.quantity_reserved::text quantity_reserved," +
  "ib.last_movement_at::text last_movement_at,ib.updated_at::text updated_at " +
  "from public.inventory_balances ib " +
  "where ib.product_id=$1::uuid and ib.warehouse_id=any($2::uuid[])",
  [product,affectedWarehouseIds],
 );
 assert.equal(fallbackBalanceSnapshots.length,affectedWarehouseIds.length,
  "every warehouse touched by the FEFO negative fixture must have one aggregate balance snapshot");
 assert.ok(fallbackBatchSnapshots.some(row=>row.warehouse_id===warehouse),
  "negative fixture must include a source-warehouse free lot so the source ledger can be reconciled after freezing alternatives");
 await withReservationLedgerDriftFixture(async()=>{
  if(fallbackBatchSnapshots.length){
   await db.unsafe(
    "update public.inventory_batches b set quantity_on_hand=b.quantity_reserved " +
    "where b.id=any($1::uuid[])",
    [fallbackBatchSnapshots.map(row=>row.id)],
   );
  }
  // Keep the expired source warehouse physically balanced while freezing all
  // alternative lots. Only the destination aggregate below is deliberately
  // held at zero available against its one-unit replacement batch.
  await db.unsafe(
   "update public.inventory_balances ib set quantity_on_hand=(" +
   "select coalesce(pg_catalog.sum(b.quantity_on_hand),0)::numeric(15,3) " +
   "from public.inventory_batches b where b.organization_id=$2::uuid " +
   "and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id), " +
   "last_movement_at=now(),updated_at=now() where ib.id=$1::uuid",
   [sourceBalanceBefore.id,org],
  );
  await db.unsafe(
   "update public.inventory_balances set quantity_on_hand=quantity_reserved,last_movement_at=now(),updated_at=now() " +
   "where id=$1::uuid",
   [targetBalanceBefore.id],
  );
 });
 const reconciledSource=(await fixtureQuery(
  "select ib.quantity_on_hand::text on_hand,ib.quantity_reserved::text reserved,"+
  "coalesce((select pg_catalog.sum(b.quantity_on_hand) from public.inventory_batches b "+
  "where b.organization_id=$2::uuid and b.product_id=ib.product_id "+
  "and b.warehouse_id=ib.warehouse_id),0)::text batch_on_hand,"+
  "coalesce((select pg_catalog.sum(b.quantity_reserved) from public.inventory_batches b "+
  "where b.organization_id=$2::uuid and b.product_id=ib.product_id "+
  "and b.warehouse_id=ib.warehouse_id),0)::text batch_reserved "+
  "from public.inventory_balances ib where ib.id=$1::uuid",
  [sourceBalanceBefore.id,org],
 ))[0];
 assert.equal(Number(reconciledSource.on_hand),Number(reconciledSource.batch_on_hand),
  "expired source physical balance must match its batch ledger before reallocation");
 assert.equal(Number(reconciledSource.reserved),Number(reconciledSource.batch_reserved),
  "expired source reserved balance must match its batch ledger before reallocation");
 const remainingEligibleCandidates=await fixtureQuery(
  "select b.id::text id from public.inventory_batches b " +
  "join public.warehouses w on w.id=b.warehouse_id and w.organization_id=$1::uuid and w.is_active=true " +
  "where b.organization_id=$1::uuid and b.product_id=$2::uuid " +
  "and b.quantity_on_hand>b.quantity_reserved " +
  "and (b.expiry_date is null or b.expiry_date>=(pg_catalog.now() at time zone 'UTC')::date) " +
  "and public.current_actor_has_capability('inventory.order_reservation.reallocate',b.warehouse_id)",
  [org,product],
 );
 assert.equal(remainingEligibleCandidates.length,1,
  "negative aggregate test must have exactly one in-scope, in-date replacement lot");
 assert.equal(remainingEligibleCandidates[0].id,replacementCandidate.batch_id,
  "the deliberately inconsistent replacement lot must be the only FEFO candidate");
 const blockedTarget=(await fixtureQuery(
  "select quantity_available::text available from public.inventory_balances where id=$1::uuid",
  [targetBalanceBefore.id],
 ))[0];
 assert.equal(Number(blockedTarget.available),0);
 const reallocationPreflight=(await fixtureQuery(
  "select o.status, " +
  "exists(select 1 from public.inventory_movements sale where sale.reference_type='order' and sale.reference_id=o.id and sale.movement_type='sale') has_sale, " +
  "count(*) filter (where im.movement_type='reserve' and im.inventory_batch_id is null)::integer unbatched_reservations " +
  "from public.orders o left join public.inventory_movements im on im.reference_type='order' and im.reference_id=o.id " +
  "where o.id=$1::uuid group by o.id",
  [order3],
 ))[0];
 assert.equal(reallocationPreflight.status,"processing",
  "FEFO reallocation precondition: order must remain processing");
 assert.equal(reallocationPreflight.has_sale,false,
  "FEFO reallocation precondition: no sale movement may exist for the order");
 assert.equal(reallocationPreflight.unbatched_reservations,0,
  "FEFO reallocation precondition: every active reserve must retain batch lineage");
 await as(manager);
 let aggregateGuardError=null;
 try{
  await rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,reallocationKey,reallocationReason],
  );
 }catch(error){
  aggregateGuardError=error;
 }
 await resetRole();
 assert.ok(aggregateGuardError,
  "reallocation must reject when the only eligible replacement lot has no aggregate availability");
 assert.equal(String(aggregateGuardError.code),"40001",
  "the isolated destination aggregate shortage must fail before either reservation counter is mutated; received " +
  String(aggregateGuardError.code)+": "+String(aggregateGuardError.message));
 assert.ok(String(aggregateGuardError.message).includes("aggregate available balance"),
  "the destination aggregate availability guard must identify the blocked replacement warehouse");
 const movementCountAfter=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [order3],
 ))[0].count;
 assert.equal(movementCountAfter,movementCountBefore,
  "failed cross-warehouse reallocation must roll back both source release and target reserve movement");
 const sourceStateAfter=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [originalReservation.id],
 ))[0];
 const candidateStateAfter=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [replacementCandidate.batch_id],
 ))[0];
 assert.equal(Number(sourceStateAfter.reserved),Number(sourceStateBefore.reserved),
  "failed reallocation must restore the expired source batch reservation");
 assert.equal(Number(candidateStateAfter.reserved),Number(candidateStateBefore.reserved),
  "failed reallocation must not reserve the mismatched target batch");
 const sourceBalanceAfter=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 const targetBalanceAfterFailure=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_balances where id=$1::uuid",
  [targetBalanceBefore.id],
 ))[0];
 assert.equal(sourceBalanceAfter.on_hand,reconciledSource.on_hand,
  "failed reallocation must leave the balanced source fixture's on-hand quantity unchanged");
 assert.equal(sourceBalanceAfter.reserved,reconciledSource.reserved,
  "failed reallocation must leave the source warehouse reservation counter unchanged");
 assert.equal(targetBalanceAfterFailure.reserved,targetBalanceBefore.reserved,
  "failed reallocation must not increment the replacement warehouse aggregate reservation counter");
 // Restore every affected batch and aggregate snapshot together while the batch-sync
 // trigger is disabled. Re-enabling it against a partially restored warehouse would
 // let the test fixture itself create another stock-ledger discrepancy.
 await withReservationLedgerDriftFixture(async()=>{
  if(fallbackBatchSnapshots.length){
   await db.unsafe(
    "update public.inventory_batches b set quantity_on_hand=snapshot.quantity_on_hand," +
    "quantity_reserved=snapshot.quantity_reserved " +
    "from jsonb_to_recordset($1::jsonb) as snapshot(" +
    "id uuid,quantity_on_hand numeric,quantity_reserved numeric) " +
    "where b.id=snapshot.id",
    [db.json(Array.from(fallbackBatchSnapshots,row=>({
     id:row.id,
     quantity_on_hand:row.quantity_on_hand,
     quantity_reserved:row.quantity_reserved,
    })))],
   );
  }
  if(fallbackBalanceSnapshots.length){
   await db.unsafe(
    "update public.inventory_balances ib set quantity_on_hand=snapshot.quantity_on_hand," +
    "quantity_reserved=snapshot.quantity_reserved,last_movement_at=snapshot.last_movement_at," +
    "updated_at=snapshot.updated_at " +
    "from jsonb_to_recordset($1::jsonb) as snapshot(" +
    "id uuid,quantity_on_hand numeric,quantity_reserved numeric," +
    "last_movement_at timestamptz,updated_at timestamptz) " +
    "where ib.id=snapshot.id",
    [db.json(Array.from(fallbackBalanceSnapshots,row=>({
     id:row.id,
     quantity_on_hand:row.quantity_on_hand,
     quantity_reserved:row.quantity_reserved,
     last_movement_at:row.last_movement_at,
     updated_at:row.updated_at,
    })))],
   );
  }
 });
 const restoredParity=await fixtureQuery(
  "select ib.id::text id,ib.quantity_on_hand::text aggregate_on_hand," +
  "ib.quantity_reserved::text aggregate_reserved," +
  "coalesce(pg_catalog.sum(b.quantity_on_hand),0)::text batch_on_hand," +
  "coalesce(pg_catalog.sum(b.quantity_reserved),0)::text batch_reserved " +
  "from public.inventory_balances ib left join public.inventory_batches b " +
  "on b.organization_id=$2::uuid and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id " +
  "where ib.id=any($1::uuid[]) group by ib.id",
  [fallbackBalanceSnapshots.map(row=>row.id),org],
 );
 assert.equal(restoredParity.length,fallbackBalanceSnapshots.length);
 for(const balanceRow of restoredParity){
  assert.equal(balanceRow.aggregate_on_hand,balanceRow.batch_on_hand,
   "every affected warehouse on-hand aggregate must match its restored batch ledger");
  assert.equal(balanceRow.aggregate_reserved,balanceRow.batch_reserved,
   "every affected warehouse reservation aggregate must match its restored batch ledger");
 }
 const targetBalanceRestored=(await fixtureQuery(
  "select quantity_available::text available from public.inventory_balances where id=$1::uuid",
  [targetBalanceBefore.id],
 ))[0];
 assert.ok(Number(targetBalanceRestored.available)>=1,
  "exact snapshot restore must make the assigned destination available before positive retry");

 // The negative assertion is complete and the exact original fixture is now
 // restored. Re-isolate only the positive-path candidates while preserving
 // aggregate/subledger parity, so FEFO deterministically consumes the intended
 // replacement receipt rather than an unrelated seeded lot.
 await withReservationLedgerDriftFixture(async()=>{
  if(fallbackBatchSnapshots.length){
   await db.unsafe(
    "update public.inventory_batches b set quantity_on_hand=b.quantity_reserved " +
    "where b.id=any($1::uuid[])",
    [fallbackBatchSnapshots.map(row=>row.id)],
   );
  }
  if(fallbackBalanceSnapshots.length){
   await db.unsafe(
    "update public.inventory_balances ib set quantity_on_hand=(" +
    "select coalesce(pg_catalog.sum(b.quantity_on_hand),0)::numeric(15,3) " +
    "from public.inventory_batches b where b.organization_id=$2::uuid " +
    "and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id) " +
    "where ib.id=any($1::uuid[])",
    [fallbackBalanceSnapshots.map(row=>row.id),org],
   );
  }
 });
 const positiveCandidates=await fixtureQuery(
  "select b.id::text id from public.inventory_batches b " +
  "join public.warehouses w on w.id=b.warehouse_id and w.organization_id=$1::uuid and w.is_active=true " +
  "where b.organization_id=$1::uuid and b.product_id=$2::uuid " +
  "and b.quantity_on_hand>b.quantity_reserved " +
  "and (b.expiry_date is null or b.expiry_date>=(pg_catalog.now() at time zone 'UTC')::date) " +
  "and public.current_actor_has_capability('inventory.order_reservation.reallocate',b.warehouse_id)",
  [org,product],
 );
 assert.equal(positiveCandidates.length,1,
  "positive FEFO retry must expose exactly one authorized in-date replacement batch");
 assert.equal(positiveCandidates[0].id,replacementCandidate.batch_id,
  "positive FEFO retry must consume the intended receipt-rooted replacement batch");
 const positiveParity=await fixtureQuery(
  "select ib.id::text id,ib.quantity_available::text available," +
  "ib.quantity_on_hand::text aggregate_on_hand,ib.quantity_reserved::text aggregate_reserved," +
  "coalesce(pg_catalog.sum(b.quantity_on_hand),0)::text batch_on_hand," +
  "coalesce(pg_catalog.sum(b.quantity_reserved),0)::text batch_reserved " +
  "from public.inventory_balances ib left join public.inventory_batches b " +
  "on b.organization_id=$2::uuid and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id " +
  "where ib.id=any($1::uuid[]) group by ib.id",
  [fallbackBalanceSnapshots.map(row=>row.id),org],
 );
 assert.equal(positiveParity.length,fallbackBalanceSnapshots.length);
 for(const balanceRow of positiveParity){
  assert.equal(balanceRow.aggregate_on_hand,balanceRow.batch_on_hand,
   "balanced positive fixture must preserve physical batch/aggregate parity");
  assert.equal(balanceRow.aggregate_reserved,balanceRow.batch_reserved,
   "balanced positive fixture must preserve reservation batch/aggregate parity");
 }
 const positiveTarget=positiveParity.find(row=>row.id===targetBalanceBefore.id);
 assert.ok(positiveTarget);
 assert.equal(Number(positiveTarget.available),1,
  "positive FEFO fixture must expose exactly the replacement receipt's one free unit");
 await as(manager);
 const reallocated=await rpc(
  "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
  [order3,reallocationKey,reallocationReason],
 );
 assert.equal(reallocated.reallocation_status,"reallocated");
 assert.equal(Number(reallocated.reallocated_quantity),1);
 assert.equal(reallocated.released_lot_count,1);
 assert.equal(reallocated.replacement_lot_count,1);
 assert.equal(reallocated.idempotent_replay,false);
 assert.equal(reallocated.replacement_allocations.length,1);
 const replacementBatchId=reallocated.replacement_allocations[0].to_batch_id;
 const replacementBatch=(await fixtureQuery(
  "select batch_number,expiry_date::text,quantity_reserved::text from public.inventory_batches where id=$1::uuid",
  [replacementBatchId],
 ))[0];
 assert.equal(replacementBatch.batch_number,replacement.batch);
 assert.equal(replacementBatch.expiry_date,replacementDate);
 assert.equal(Number(replacementBatch.quantity_reserved),1);

 // Restore the unrelated stock quantities after the real reservation commit.
 // Keep the newly reserved target counter and its movement timestamps intact;
 // only restore test-isolated on-hand stock and recompute each affected aggregate
 // from its complete batch ledger.
 await withReservationLedgerDriftFixture(async()=>{
  if(fallbackBatchSnapshots.length){
   await db.unsafe(
    "update public.inventory_batches b set quantity_on_hand=snapshot.quantity_on_hand " +
    "from jsonb_to_recordset($1::jsonb) as snapshot(id uuid,quantity_on_hand numeric) " +
    "where b.id=snapshot.id",
    [db.json(Array.from(fallbackBatchSnapshots,row=>({
     id:row.id,
     quantity_on_hand:row.quantity_on_hand,
    })))],
   );
  }
  if(fallbackBalanceSnapshots.length){
   await db.unsafe(
    "update public.inventory_balances ib set quantity_on_hand=(" +
    "select coalesce(pg_catalog.sum(b.quantity_on_hand),0)::numeric(15,3) " +
    "from public.inventory_batches b where b.organization_id=$2::uuid " +
    "and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id) " +
    "where ib.id=any($1::uuid[])",
    [fallbackBalanceSnapshots.map(row=>row.id),org],
   );
  }
 });
 const committedParity=await fixtureQuery(
  "select ib.id::text id,ib.quantity_on_hand::text aggregate_on_hand," +
  "ib.quantity_reserved::text aggregate_reserved," +
  "coalesce(pg_catalog.sum(b.quantity_on_hand),0)::text batch_on_hand," +
  "coalesce(pg_catalog.sum(b.quantity_reserved),0)::text batch_reserved " +
  "from public.inventory_balances ib left join public.inventory_batches b " +
  "on b.organization_id=$2::uuid and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id " +
  "where ib.id=any($1::uuid[]) group by ib.id",
  [fallbackBalanceSnapshots.map(row=>row.id),org],
 );
 assert.equal(committedParity.length,fallbackBalanceSnapshots.length);
 for(const balanceRow of committedParity){
  assert.equal(balanceRow.aggregate_on_hand,balanceRow.batch_on_hand,
   "post-reallocation physical balance must match all restored batch quantities");
  assert.equal(balanceRow.aggregate_reserved,balanceRow.batch_reserved,
   "post-reallocation reserved balance must retain exact ledger parity");
 }

 const reallocationReplay=await rpc(
  "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
  [order3,reallocationKey,reallocationReason],
 );
 assert.equal(reallocationReplay.idempotent_replay,true);
 assert.equal(reallocationReplay.reallocation_id,reallocated.reallocation_id);
 assert.equal(reallocationReplay.replacement_allocations.length,1,
  "replayed reallocation returns the original saved replacement evidence without rebooking stock");

 // The replay is also protected by live endpoint scopes: revoking the destination
 // must deny disclosure of the saved allocation without appending new movements.
 const scopeBeforeReplayRevoke=(await fixtureQuery(
  "select revision from public.authorization_profile_scopes " +
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,alternateWarehouse.id],
 ))[0];
 await as(admin);
 const replayScopeRevoked=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,false,$4::integer) result",
  [manager.id,alternateWarehouse.id,"P2 FEFO prevent stale replay after destination revocation",scopeBeforeReplayRevoke.revision],
 );
 assert.equal(replayScopeRevoked.changed,true);
 assert.equal(replayScopeRevoked.is_active,false);
 await as(manager);
 const deniedReplayMovementCount=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [order3],
 ))[0].count;
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,reallocationKey,reallocationReason],
  ),
  error => String(error?.code)==="42501",
  "idempotent replay must re-check both endpoint warehouse assignments",
 );
 await resetRole();
 const deniedReplayMovementCountAfter=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [order3],
 ))[0].count;
 assert.equal(deniedReplayMovementCountAfter,deniedReplayMovementCount,
  "a denied idempotent replay must not append movement rows");
 const scopeBeforeReplayRestore=(await fixtureQuery(
  "select revision from public.authorization_profile_scopes " +
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,alternateWarehouse.id],
 ))[0];
 await as(admin);
 const replayScopeRestored=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,true,$4::integer) result",
  [manager.id,alternateWarehouse.id,"P2 FEFO restore destination after replay authorization proof",scopeBeforeReplayRestore.revision],
 );
 assert.equal(replayScopeRestored.changed,true);
 assert.equal(replayScopeRestored.is_active,true);
 await as(manager);

 const noExpiredRemainder=await rpc(
  "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
  [order3,"fefo-noop-"+randomUUID().replaceAll("-",""),"Verify all active reservations are valid"],
 );
 assert.equal(noExpiredRemainder.reallocation_status,"no_expired_reservations");
 assert.equal(Number(noExpiredRemainder.reallocated_quantity),0,
  "the server must report an explicit no-op when the order has no expired outstanding reservation");
 const worklistAfterReallocation=await rpc(
  "select public.list_orders_with_expired_fefo_reservations(50,0) result",
 );
 assert.equal(
  worklistAfterReallocation.orders.some(entry=>entry.order_id===order3),
  false,
  "successfully reallocated orders must leave the expired reservation work queue",
 );
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,reallocationKey,"Changed payload must not reuse the reallocation key"],
  ),
  error => String(error?.code)==="22023" && String(error?.message).includes("payload conflict"),
  "a reused reallocation key with a changed reason must be rejected",
 );

 const reallocationMovements=await fixtureQuery(
  "select im.movement_type,b.batch_number,pg_catalog.sum(im.quantity)::text quantity " +
  "from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id " +
  "where im.reference_type='order' and im.reference_id=$1::uuid " +
  "and im.movement_type in ('reserve','release_reservation') " +
  "group by im.movement_type,b.batch_number order by b.batch_number,im.movement_type",
  [order3],
 );
 assert.ok(reallocationMovements.some(row=>row.movement_type==="reserve"&&row.batch_number===late.batch&&Number(row.quantity)===1));
 assert.ok(reallocationMovements.some(row=>row.movement_type==="release_reservation"&&row.batch_number===late.batch&&Number(row.quantity)===1));
 assert.ok(reallocationMovements.some(row=>row.movement_type==="reserve"&&row.batch_number===replacement.batch&&Number(row.quantity)===1));

 await status(manager,order3,"shipped");
 const reallocatedSale=(await fixtureQuery(
  "select im.inventory_batch_id::text id,im.quantity::text quantity,b.batch_number " +
  "from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id " +
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='sale'",
  [order3],
 ));
 assert.equal(reallocatedSale.length,1);
 assert.equal(reallocatedSale[0].id,replacementBatchId,
  "shipment must consume the replacement batch, not the expired original reservation");
 assert.equal(reallocatedSale[0].batch_number,replacement.batch);
 assert.equal(Number(reallocatedSale[0].quantity),-1);

 // A manager may cancel an order after its expired reservation has already
 // been reallocated. Cancellation must release only the replacement lot; it
 // must not try to release the already-released expired source lot again.
 const cancelSourceDate=(await fixtureQuery(
  "select to_char((pg_catalog.now() at time zone 'UTC')::date+3,'YYYY-MM-DD') d",
 ))[0].d;
 const cancelReplacementDate=(await fixtureQuery(
  "select to_char((pg_catalog.now() at time zone 'UTC')::date+4,'YYYY-MM-DD') d",
 ))[0].d;
 const cancelSource=await receipt(manager,"FEFO-CANCEL-SOURCE-"+suffix,cancelSourceDate);
 const cancelReplacement=await receipt(manager,"FEFO-CANCEL-REPLACEMENT-"+suffix,cancelReplacementDate);
 await as(manager);
 const cancelOrder=(await rpc(
  "select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
  [cust.id,db.json([{product_id:product,quantity:1}]),"FEFO cancellation after reallocation",randomUUID().replaceAll("-",""),"cash_on_delivery"],
 )).id;
 assert.ok(cancelOrder);
 await status(manager,cancelOrder,"confirmed");
 await status(manager,cancelOrder,"processing");
 const cancelOriginalReservation=(await fixtureQuery(
  "select im.inventory_batch_id::text id,b.batch_number " +
  "from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id " +
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='reserve'",
  [cancelOrder],
 ))[0];
 assert.ok(cancelOriginalReservation);
 assert.equal(cancelOriginalReservation.batch_number,cancelSource.batch);
 await fixtureQuery(
  "update public.inventory_batches set expiry_date=$2::date where id=$1::uuid",
  [cancelOriginalReservation.id,expiredDate],
 );
 await as(manager);
 const cancelReallocation=await rpc(
  "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
  [cancelOrder,"fefo-cancel-reallocate-"+randomUUID().replaceAll("-",""),"Reallocate before cancellation to validate net release"],
 );
 assert.equal(cancelReallocation.reallocation_status,"reallocated");
 assert.equal(Number(cancelReallocation.reallocated_quantity),1);
 const cancelReplacementId=cancelReallocation.replacement_allocations[0].to_batch_id;
 const cancelReplacementLot=(await fixtureQuery(
  "select batch_number,quantity_reserved::text from public.inventory_batches where id=$1::uuid",
  [cancelReplacementId],
 ))[0];
 assert.equal(cancelReplacementLot.batch_number,cancelReplacement.batch);
 assert.equal(Number(cancelReplacementLot.quantity_reserved),1);
 await status(manager,cancelOrder,"cancelled");
 const cancelReleaseMovements=await fixtureQuery(
  "select b.batch_number,pg_catalog.sum(im.quantity)::text released_quantity " +
  "from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id " +
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='release_reservation' " +
  "group by b.batch_number order by b.batch_number",
  [cancelOrder],
 );
 assert.equal(cancelReleaseMovements.length,2,
  "reallocation and later cancellation must each release exactly their own batch reservation");
 assert.ok(cancelReleaseMovements.some(row=>row.batch_number===cancelSource.batch&&Number(row.released_quantity)===1));
 assert.ok(cancelReleaseMovements.some(row=>row.batch_number===cancelReplacement.batch&&Number(row.released_quantity)===1));
 const cancelLotBalances=await fixtureQuery(
  "select batch_number,quantity_on_hand::text on_hand,quantity_reserved::text reserved " +
  "from public.inventory_batches where id=ANY($1::uuid[]) order by batch_number",
  [[cancelOriginalReservation.id,cancelReplacementId]],
 );
 assert.equal(cancelLotBalances.length,2);
 assert.ok(cancelLotBalances.every(row=>Number(row.reserved)===0),
  "cancellation after reallocation must leave no residual reservation on either source or replacement lot");
 assert.ok(cancelLotBalances.every(row=>Number(row.on_hand)===1),
  "cancellation must release reservations without consuming either lot's on-hand stock");
 const cancelledStatus=(await fixtureQuery("select status from public.orders where id=$1::uuid",[cancelOrder]))[0];
 assert.equal(cancelledStatus.status,"cancelled");

 // Shipment must not finalize an order when its net lot reservations are
 // smaller than the commercial order quantities, even if every remaining
 // reserved lot is still in date.
 const shortShipmentExpiry=(await fixtureQuery(
  "select to_char((pg_catalog.now() at time zone 'UTC')::date+8,'YYYY-MM-DD') d",
 ))[0].d;
 const shortShipmentReceipt=await receipt(
  manager,"FEFO-SHORT-SHIP-"+suffix,shortShipmentExpiry,2,
 );
 assert.ok(shortShipmentReceipt.receiptId);
 await as(manager);
 const shortShipmentOrder=(await rpc(
  "select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
  [cust.id,db.json([{product_id:product,quantity:2}]),"FEFO shipment completeness guard",randomUUID().replaceAll("-",""),"cash_on_delivery"],
 )).id;
 assert.ok(shortShipmentOrder);
 await status(manager,shortShipmentOrder,"confirmed");
 await status(manager,shortShipmentOrder,"processing");
 const shortShipmentReserves=await fixtureQuery(
  "select im.inventory_batch_id::text batch_id,im.product_id::text product_id,im.warehouse_id::text warehouse_id,im.quantity::text quantity " +
  "from public.inventory_movements im " +
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='reserve' " +
  "order by im.inventory_batch_id",
  [shortShipmentOrder],
 );
 assert.ok(shortShipmentReserves.length>=1);
 assert.equal(shortShipmentReserves.reduce((sum,row)=>sum+Number(row.quantity),0),2,
  "a new two-unit order must begin with complete lot reservation");

 const partialSource=shortShipmentReserves[0];
 const partialReleaseQuantity=Math.min(1,Number(partialSource.quantity));
 assert.ok(partialReleaseQuantity>0);
 const partialBatchAfter=await fixtureQuery(
  "update public.inventory_batches set quantity_reserved=quantity_reserved-$2::numeric " +
  "where id=$1::uuid and quantity_reserved>=$2::numeric returning quantity_reserved",
  [partialSource.batch_id,partialReleaseQuantity],
 );
 assert.equal(partialBatchAfter.length,1,
  "the controlled local release fixture must change exactly the selected batch");
 const partialBalanceAfter=(await fixtureQuery(
  "update public.inventory_balances set quantity_reserved=quantity_reserved-$3::numeric," +
  "last_movement_at=now(),updated_at=now() " +
  "where product_id=$1::uuid and warehouse_id=$2::uuid and quantity_reserved>=$3::numeric " +
  "returning quantity_available",
  [partialSource.product_id,partialSource.warehouse_id,partialReleaseQuantity],
 ))[0];
 assert.ok(partialBalanceAfter);
 await fixtureQuery(
  "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) " +
  "values($1::uuid,$2::uuid,'release_reservation',$3::numeric,$4,'order',$5::uuid," +
  "'Local acceptance fixture: simulate one released unit before shipment',$6::uuid,$7::uuid)",
  [partialSource.product_id,partialSource.warehouse_id,partialReleaseQuantity,
   partialBalanceAfter.quantity_available,shortShipmentOrder,manager.id,partialSource.batch_id],
 );

 const orderedAndReservedBeforeShipment=(await fixtureQuery(
  "select " +
  "(select pg_catalog.sum(oi.quantity)::numeric(15,3) from public.order_items oi where oi.order_id=$1::uuid)::text ordered_quantity,"+
  "(select pg_catalog.sum(case when im.movement_type='reserve' then im.quantity else -im.quantity end)::numeric(15,3) " +
  " from public.inventory_movements im where im.reference_type='order' and im.reference_id=$1::uuid " +
  " and im.movement_type in ('reserve','release_reservation'))::text net_reserved_quantity",
  [shortShipmentOrder],
 ))[0];
 assert.equal(Number(orderedAndReservedBeforeShipment.ordered_quantity),2);
 assert.equal(Number(orderedAndReservedBeforeShipment.net_reserved_quantity),1,
  "the fixture must represent a real one-unit short reservation against a two-unit order");
 const reservedLotBeforeShipment=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved " +
  "from public.inventory_batches where id=$1::uuid",
  [partialSource.batch_id],
 ))[0];
 const aggregateBeforeShortShipment=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved " +
  "from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [partialSource.product_id,partialSource.warehouse_id],
 ))[0];
 await assert.rejects(
  () => status(manager,shortShipmentOrder,"shipped"),
  error => String(error?.code)==="55000" &&
    String(error?.message).includes("net reservation quantity does not match ordered quantity"),
  "a partially reserved order must not be marked shipped or create a partial sale movement",
 );
 const shortShipmentStatus=(await fixtureQuery(
  "select status from public.orders where id=$1::uuid",
  [shortShipmentOrder],
 ))[0];
 assert.equal(shortShipmentStatus.status,"processing");
 const shortShipmentSales=await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements " +
  "where reference_type='order' and reference_id=$1::uuid and movement_type='sale'",
  [shortShipmentOrder],
 );
 assert.equal(shortShipmentSales[0].count,0,
  "shipment completeness rejection must not create any sale movement");
 const reservedLotAfterShipment=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved " +
  "from public.inventory_batches where id=$1::uuid",
  [partialSource.batch_id],
 ))[0];
 const aggregateAfterShortShipment=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved " +
  "from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [partialSource.product_id,partialSource.warehouse_id],
 ))[0];
 assert.deepEqual(reservedLotAfterShipment,reservedLotBeforeShipment,
  "rejected partial shipment must preserve the affected lot counters");
 assert.deepEqual(aggregateAfterShortShipment,aggregateBeforeShortShipment,
  "rejected partial shipment must preserve aggregate stock counters");

 await as(manager);
 const incompleteWorklist=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 const incompleteOrder=incompleteWorklist.orders.find(row=>row.order_id===shortShipmentOrder);
 assert.ok(incompleteOrder,"short-reserved order must appear in manager reconciliation worklist");
 assert.equal(incompleteOrder.status,"processing");
 assert.equal(Number(incompleteOrder.ordered_quantity),2);
 assert.equal(Number(incompleteOrder.reserved_quantity),1);
 assert.equal(Number(incompleteOrder.missing_quantity),1);
 assert.equal(incompleteOrder.requires_expired_reallocation,false);
 assert.equal(incompleteOrder.lines.length,1);
 assert.equal(Number(incompleteOrder.lines[0].missing_quantity),1);
 assert.ok(Number(incompleteOrder.lines[0].replacement_available_quantity)>=1,
  "worklist must expose enough in-date FEFO stock before repair");
 await assert.rejects(
  () => rpc("select public.list_orders_with_incomplete_inventory_reservations(101,0) result"),
  error => String(error?.code)==="22023",
  "incomplete reservation worklist must reject invalid pagination",
 );

 const reconciliationKey="fefo-complete-short-"+randomUUID().replaceAll("-","");
 const reconciliationReason="Restore the missing reservation before shipment";
 const reconciled=await rpc(
  "select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
  [shortShipmentOrder,reconciliationKey,reconciliationReason],
 );
 assert.equal(reconciled.reconciliation_status,"reconciled");
 assert.equal(Number(reconciled.reconciled_quantity),1);
 assert.ok(reconciled.allocation_lot_count>=1);
 assert.ok(reconciled.allocations.length>=1);
 const reconciliationAudit=await fixtureQuery(
  "select count(*)::integer count from public.audit_logs " +
  "where action='inventory.order_reservation.reconciled' " +
  "and entity_type='order_reservation_reconciliation' and entity_id=$1::uuid",
  [reconciled.reconciliation_id],
 );
 assert.equal(reconciliationAudit[0].count,1,
  "successful reservation reconciliation must write one source audit event");
 const reconciliationReplay=await rpc(
  "select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
  [shortShipmentOrder,reconciliationKey,reconciliationReason],
 );
 assert.equal(reconciliationReplay.idempotent_replay,true);
 assert.equal(reconciliationReplay.reconciliation_id,reconciled.reconciliation_id);
 assert.deepEqual(reconciliationReplay.allocations,reconciled.allocations);
 await assert.rejects(
  () => rpc("select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
   [shortShipmentOrder,reconciliationKey,"Changed reason must not reuse the key"]),
  error => String(error?.code)==="22023" && String(error?.message).includes("idempotency payload conflict"),
  "changed idempotency payload must be rejected",
 );
 const completeNoop=await rpc(
  "select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
  [shortShipmentOrder,"fefo-complete-noop-"+randomUUID().replaceAll("-",""),"Verify reservation is complete"],
 );
 assert.equal(completeNoop.reconciliation_status,"already_complete");
 assert.equal(Number(completeNoop.reconciled_quantity),0);
 const incompleteAfter=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 assert.equal(incompleteAfter.orders.some(row=>row.order_id===shortShipmentOrder),false,
  "fully reserved order must leave incomplete worklist");
 const completeNet=(await fixtureQuery(
  "select pg_catalog.sum(case when movement_type='reserve' then quantity else -quantity end)::text quantity " +
  "from public.inventory_movements where reference_type='order' and reference_id=$1::uuid " +
  "and movement_type in ('reserve','release_reservation')",[shortShipmentOrder],
 ))[0];
 assert.equal(Number(completeNet.quantity),2);
 const repairMovements=await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid " +
  "and movement_type='reserve' and reason like 'استكمال الحجز الناقص للطلب حسب FEFO:%'",
  [shortShipmentOrder],
 );
 assert.ok(repairMovements[0].count>=1,"repair must append real reserve source movements");
 await status(manager,shortShipmentOrder,"shipped");
 const completedSales=await fixtureQuery(
  "select pg_catalog.sum(quantity)::text quantity,count(*)::integer count from public.inventory_movements " +
  "where reference_type='order' and reference_id=$1::uuid and movement_type='sale'",[shortShipmentOrder],
 );
 assert.equal(Number(completedSales[0].quantity),-2,
  "shipment after repair must settle the complete two-unit commercial order");
 assert.ok(completedSales[0].count>=1);

 const finalParity=(await fixtureQuery(
  "select ib.quantity_on_hand::text h,ib.quantity_reserved::text r,"+
  "coalesce(pg_catalog.sum(b.quantity_on_hand),0)::text bh,"+
  "coalesce(pg_catalog.sum(b.quantity_reserved),0)::text br "+
  "from public.inventory_balances ib left join public.inventory_batches b "+
  "on b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id "+
  "where ib.product_id=$1::uuid and ib.warehouse_id=$2::uuid group by ib.id",
  [product,warehouse],
 ))[0];
 assert.equal(Number(finalParity.h),Number(finalParity.bh));
 assert.equal(Number(finalParity.r),Number(finalParity.br),
  "aggregate reserved quantities must remain in exact parity after release, replacement and shipment");

 // If no valid lot can replace an expired reservation, the release itself must
 // roll back: no partial release movement, no lower aggregate reserve, no audit.
 const failedReplacementReceipt=await receipt(manager,"FEFO-ATOMIC-FAIL-"+suffix,
  (await fixtureQuery("select to_char((pg_catalog.now() at time zone 'UTC')::date+2,'YYYY-MM-DD') d"))[0].d);
 assert.ok(failedReplacementReceipt.receiptId,"a real received batch must exist before the insufficient-stock scenario");
 await as(manager);
 const order4=(await rpc(
  "select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
  [cust.id,db.json([{product_id:product,quantity:1}]),"FEFO insufficient replacement rollback",randomUUID().replaceAll("-",""),"cash_on_delivery"],
 )).id;
 assert.ok(order4);
 await status(manager,order4,"confirmed");
 await status(manager,order4,"processing");
 const failedSource=(await fixtureQuery(
  "select im.inventory_batch_id::text id,b.batch_number " +
  "from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id " +
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='reserve'",
  [order4],
 ))[0];
 assert.ok(failedSource,"the fourth order must hold a real FEFO lot before the rollback case");
 // Expire every physically positive lot in this disposable product so that no
 // alternate batch can satisfy the reservation. Include the reserved lot itself.
 await fixtureQuery(
  "update public.inventory_batches " +
  "set batch_number=coalesce(batch_number,'FEFO-FORCED-EXPIRED-'||pg_catalog.left(id::text,8)),expiry_date=$2::date " +
  "where organization_id=$1::uuid and product_id=$3::uuid and quantity_on_hand>0",
  [org,expiredDate,product],
 );
 const noReplacementLots=await fixtureQuery(
  "select count(*)::integer count from public.inventory_batches " +
  "where organization_id=$1::uuid and product_id=$2::uuid and quantity_on_hand>quantity_reserved " +
  "and (expiry_date is null or expiry_date>=(pg_catalog.now() at time zone 'UTC')::date)",
  [org,product],
 );
 assert.equal(noReplacementLots[0].count,0);
 const balanceBeforeFailedReallocation=await balance(product);
 const reservedBeforeFailedReallocation=(await fixtureQuery(
  "select quantity_reserved::text from public.inventory_batches where id=$1::uuid",
  [failedSource.id],
 ))[0];
 await as(manager);
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [order4,"fefo-no-stock-"+randomUUID().replaceAll("-",""),"No replacement lot exists; reject partial release"],
  ),
  error => String(error?.code)==="P0001" && String(error?.message).includes("no changes were committed"),
  "reallocation must fail atomically when no non-expired replacement lot exists",
 );
 const reservedAfterFailedReallocation=(await fixtureQuery(
  "select quantity_reserved::text from public.inventory_batches where id=$1::uuid",
  [failedSource.id],
 ))[0];
 assert.equal(Number(reservedAfterFailedReallocation.quantity_reserved),Number(reservedBeforeFailedReallocation.quantity_reserved),
  "failed replacement must restore the original expired-lot reservation");
 const releaseAfterFailedReallocation=await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='release_reservation'",
  [order4],
 );
 assert.equal(releaseAfterFailedReallocation[0].count,0,
  "failed transaction must not leave a release movement behind");
 const balanceAfterFailedReallocation=await balance(product);
 assert.equal(Number(balanceAfterFailedReallocation.quantity_reserved),Number(balanceBeforeFailedReallocation.quantity_reserved),
  "failed transaction must preserve aggregate reserved stock");
 const failureParity=(await fixtureQuery(
  "select ib.quantity_reserved::text r,coalesce(pg_catalog.sum(b.quantity_reserved),0)::text br " +
  "from public.inventory_balances ib left join public.inventory_batches b " +
  "on b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id " +
  "where ib.product_id=$1::uuid and ib.warehouse_id=$2::uuid group by ib.id",
  [product,warehouse],
 ))[0];
 assert.equal(Number(failureParity.r),Number(failureParity.br),
  "failed replacement must preserve aggregate-to-batch reservation parity");

 // Detect a cross-order ledger mismatch: two active orders share one expired
 // lot, while the physical lot and aggregate reserved counters under-report
 // their combined immutable reserve movements by one unit.
 const ledgerBatchId=randomUUID();
 const ledgerBatchNumber="FEFO-LEDGER-MISMATCH-"+suffix;
 const ledgerFutureDate=(await fixtureQuery(
  "select to_char((pg_catalog.now() at time zone 'UTC')::date+3,'YYYY-MM-DD') d",
 ))[0].d;
 await fixtureQuery(
  "insert into public.inventory_batches(id,organization_id,product_id,warehouse_id,batch_number,expiry_date,received_at,quantity_on_hand,quantity_reserved,source_type,source_reference_type) " +
  "values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6::date,now(),2,0,'unattributed_balance_increase','fefo_acceptance_ledger_fixture')",
  [ledgerBatchId,org,product,warehouse,ledgerBatchNumber,ledgerFutureDate],
 );
 const ledgerBalanceAfterReceipt=(await fixtureQuery(
  "update public.inventory_balances set quantity_on_hand=quantity_on_hand+2,last_movement_at=now(),updated_at=now() " +
  "where product_id=$1::uuid and warehouse_id=$2::uuid returning quantity_available",
  [product,warehouse],
 ))[0];
 assert.ok(ledgerBalanceAfterReceipt);
 await fixtureQuery(
  "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) " +
  "values($1::uuid,$2::uuid,'inventory_adjustment',2,$3,'inventory_adjustment',$5::uuid,'Temporary shared-lot ledger fixture for PostgreSQL 17 acceptance',$4::uuid,$5::uuid)",
  [product,warehouse,ledgerBalanceAfterReceipt.quantity_available,manager.id,ledgerBatchId],
 );

 async function createSharedLotOrder(label){
  await as(manager);
  const id=(await rpc(
   "select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
   [cust.id,db.json([{product_id:product,quantity:1}]),label,randomUUID().replaceAll("-",""),"cash_on_delivery"],
  )).id;
  assert.ok(id);
  await status(manager,id,"confirmed");
  await status(manager,id,"processing");
  return id;
 }
 const ledgerOrderA=await createSharedLotOrder("FEFO shared-lot ledger A");
 const ledgerOrderB=await createSharedLotOrder("FEFO shared-lot ledger B");
 const sharedLotReservations=await fixtureQuery(
  "select reference_id::text order_id,inventory_batch_id::text batch_id,quantity::text " +
  "from public.inventory_movements where reference_type='order' and reference_id=ANY($1::uuid[]) " +
  "and movement_type='reserve' order by reference_id",
  [[ledgerOrderA,ledgerOrderB]],
 );
 assert.equal(sharedLotReservations.length,2);
 assert.ok(sharedLotReservations.every(row=>row.batch_id===ledgerBatchId),
  "both active orders must reserve the same dedicated acceptance lot");
 const ledgerOrderAItem=(await fixtureQuery(
  "select id::text from public.order_items where order_id=$1::uuid and product_id=$2::uuid",
  [ledgerOrderA,product],
 ))[0];
 assert.ok(ledgerOrderAItem,"shared-lot ledger test order must have one persisted commercial line");

 // A peer order with negative net on the same lot must not disappear from
 // combined parity. Counter=1 would falsely match order A (+1) if order B (-1)
 // were filtered out of the active movement ledger.
 await withReservationLedgerDriftFixture(async()=>{
  await fixtureQuery("update public.inventory_batches set expiry_date=$2::date,quantity_reserved=1 where id=$1::uuid",[ledgerBatchId,expiredDate]);
  await fixtureQuery(
   "update public.inventory_balances ib set quantity_reserved=("+
   "select coalesce(pg_catalog.sum(b.quantity_reserved),0) from public.inventory_batches b "+
   "where b.organization_id=$3::uuid and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id),"+
   "last_movement_at=now(),updated_at=now() "+
   "where ib.product_id=$1::uuid and ib.warehouse_id=$2::uuid",[product,warehouse,org]
  );
 });
 const negativePeerBalance=(await fixtureQuery(
  "select quantity_available::text available from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse]
 ))[0];
 await fixtureQuery(
  "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) "+
  "values($1::uuid,$2::uuid,'release_reservation',2,$3::numeric,'order',$4::uuid,'Negative reservation-net acceptance fixture',$5::uuid,$6::uuid)",
  [product,warehouse,negativePeerBalance.available,ledgerOrderB,manager.id,ledgerBatchId]
 );
 await as(manager);
 const negativePeerExpiredQueue=await rpc("select public.list_orders_with_expired_fefo_reservations(50,0) result");
 const negativePeerExpired=negativePeerExpiredQueue.orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(negativePeerExpired,"positive peer order remains visible for expired-lot remediation");
 assert.equal(negativePeerExpired.expired_lots[0].reservation_matches_batch,false,
  "negative peer net must invalidate exact batch parity");
 assert.equal(negativePeerExpired.expired_lots[0].reservation_matches_balance,false,
  "negative peer net must invalidate exact warehouse parity");
 const negativePeerIncompleteQueue=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 const negativePeerIncomplete=negativePeerIncompleteQueue.orders.find(value=>value.order_id===ledgerOrderB);
 assert.ok(negativePeerIncomplete,"negative-net order must appear as incomplete reservation");
 assert.equal(negativePeerIncomplete.lines[0].reservation_batch_ledger_matches,false);
 assert.equal(negativePeerIncomplete.lines[0].reservation_balance_ledger_matches,false);
 await resetRole();
 const negativePeerBatchBefore=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",[ledgerBatchId]
 ))[0];
 const negativePeerBalanceBefore=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse]
 ))[0];
 const negativePeerMovesBefore=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=ANY($1::uuid[]) and movement_type in ('reserve','release_reservation')",
  [[ledgerOrderA,ledgerOrderB]]
 ))[0].count;
 await as(manager);
 await assert.rejects(
  ()=>status(manager,ledgerOrderA,"shipped"),
  error=>String(error?.code)==="40001" && String(error?.message).includes("negative active order reservation movement ledger"),
  "shipment must refuse a negative peer reservation ledger before posting any sale"
 );
 const statusAfterNegativePeerShip=(await fixtureQuery(
  "select status from public.orders where id=$1::uuid",[ledgerOrderA]
 ))[0];
 const salesAfterNegativePeerShip=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='sale'",
  [ledgerOrderA]
 ))[0].count;
 assert.equal(statusAfterNegativePeerShip.status,"processing",
  "rejected shipment must leave the order in processing");
 assert.equal(salesAfterNegativePeerShip,0,
  "rejected shipment must not post a sale movement");
 await as(manager);
 await assert.rejects(
  ()=>rpc("select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [ledgerOrderA,"fefo-negative-peer-"+randomUUID().replaceAll("-",""),"Reject negative peer reservation ledger"]),
  error=>String(error?.code)==="40001" && String(error?.message).includes("negative active order reservation movement ledger"),
  "FEFO reallocation must reject negative net on any active peer order before releasing source stock"
 );
 await resetRole();
 const negativePeerBatchAfter=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",[ledgerBatchId]
 ))[0];
 const negativePeerBalanceAfter=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse]
 ))[0];
 const negativePeerMovesAfter=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=ANY($1::uuid[]) and movement_type in ('reserve','release_reservation')",
  [[ledgerOrderA,ledgerOrderB]]
 ))[0].count;
 assert.equal(negativePeerBatchAfter.reserved,negativePeerBatchBefore.reserved);
 assert.equal(negativePeerBalanceAfter.reserved,negativePeerBalanceBefore.reserved);
 assert.equal(negativePeerMovesAfter,negativePeerMovesBefore);
 await withReservationLedgerDriftFixture(async()=>{
  await fixtureQuery("update public.inventory_batches set quantity_reserved=2 where id=$1::uuid",[ledgerBatchId]);
  await fixtureQuery(
   "update public.inventory_balances ib set quantity_reserved=("+
   "select coalesce(pg_catalog.sum(b.quantity_reserved),0) from public.inventory_batches b "+
   "where b.organization_id=$3::uuid and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id),"+
   "last_movement_at=now(),updated_at=now() "+
   "where ib.product_id=$1::uuid and ib.warehouse_id=$2::uuid",[product,warehouse,org]
  );
 });
 const restoredNegativePeerBalance=(await fixtureQuery(
  "select quantity_available::text available from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse]
 ))[0];
 await fixtureQuery(
  "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) "+
  "values($1::uuid,$2::uuid,'reserve',2,$3::numeric,'order',$4::uuid,'Restore negative reservation-net acceptance fixture',$5::uuid,$6::uuid)",
  [product,warehouse,restoredNegativePeerBalance.available,ledgerOrderB,manager.id,ledgerBatchId]
 );



 // Keep one real quantity deficit visible so the incomplete-reservation worklist
 // exposes its per-product batch and warehouse parity preflight fields.
 await fixtureQuery(
  "update public.order_items set quantity=2 where id=$1::uuid",
  [ledgerOrderAItem.id],
 );
 await withReservationLedgerDriftFixture(async()=>{
  await fixtureQuery(
   "update public.inventory_batches set expiry_date=$2::date,quantity_reserved=quantity_reserved-1 where id=$1::uuid",
   [ledgerBatchId,expiredDate],
  );
  await fixtureQuery(
   "update public.inventory_balances set quantity_reserved=quantity_reserved-1,last_movement_at=now(),updated_at=now() " +
   "where product_id=$1::uuid and warehouse_id=$2::uuid",
   [product,warehouse],
  );
 });

 await as(manager);
 const ledgerMismatchWorklist=await rpc(
  "select public.list_orders_with_expired_fefo_reservations(50,0) result",
 );
 for(const ledgerOrderId of [ledgerOrderA,ledgerOrderB]){
  const entry=ledgerMismatchWorklist.orders.find(value=>value.order_id===ledgerOrderId);
  assert.ok(entry,"both active shared-lot orders must remain visible in the expired FEFO worklist");
  assert.equal(entry.expired_lots[0].reservation_matches_batch,false,
   "the lot match flag must compare its reserved counter with all active orders, not only the current order");
  assert.equal(entry.expired_lots[0].reservation_matches_balance,false,
   "the expired worklist must expose aggregate warehouse under-reporting across all active orders");
 }
 const sharedIncomplete=await rpc(
  "select public.list_orders_with_incomplete_inventory_reservations(50,0) result",
 );
 const sharedIncompleteEntry=sharedIncomplete.orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(sharedIncompleteEntry,"the deliberately short order must be visible in the incomplete-reservation queue");
 assert.equal(sharedIncompleteEntry.lines[0].reservation_status,"short");
 assert.equal(sharedIncompleteEntry.lines[0].reservation_batch_ledger_matches,false);
 assert.equal(sharedIncompleteEntry.lines[0].reservation_balance_ledger_matches,false);
 const batchReservedBeforeLedgerGuard=(await fixtureQuery(
  "select quantity_reserved::text from public.inventory_batches where id=$1::uuid",
  [ledgerBatchId],
 ))[0];
 const aggregateReservedBeforeLedgerGuard=(await fixtureQuery(
  "select quantity_reserved::text from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [ledgerOrderA,"fefo-ledger-mismatch-"+randomUUID().replaceAll("-",""),"Reject an under-reported shared batch reservation ledger"],
  ),
  error => String(error?.code)==="40001" && String(error?.message).includes("active order reservation movement ledger"),
  "reallocation must fail closed when aggregate active-order reserve movements exceed the batch subledger",
 );
 const batchReservedAfterLedgerGuard=(await fixtureQuery(
  "select quantity_reserved::text from public.inventory_batches where id=$1::uuid",
  [ledgerBatchId],
 ))[0];
 const aggregateReservedAfterLedgerGuard=(await fixtureQuery(
  "select quantity_reserved::text from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 assert.equal(batchReservedAfterLedgerGuard.quantity_reserved,batchReservedBeforeLedgerGuard.quantity_reserved,
  "ledger mismatch rejection must not change the batch reserved counter");
 assert.equal(aggregateReservedAfterLedgerGuard.quantity_reserved,aggregateReservedBeforeLedgerGuard.quantity_reserved,
  "ledger mismatch rejection must not change the aggregate reserved counter");
 const ledgerMismatchReleaseCount=await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='release_reservation'",
  [ledgerOrderA],
 );
 assert.equal(ledgerMismatchReleaseCount[0].count,0,
  "ledger mismatch rejection must not append a partial release movement");

 // Restore the deliberately corrupted disposable fixture after asserting
 // fail-closed behavior so subsequent independent acceptance scenarios start
 // from reconciled batch and aggregate reserved ledgers.
 await withReservationLedgerDriftFixture(async()=>{
  await fixtureQuery(
   "update public.inventory_batches set quantity_reserved=quantity_reserved+1 where id=$1::uuid",
   [ledgerBatchId],
  );
  await fixtureQuery(
   "update public.inventory_balances set quantity_reserved=quantity_reserved+1,last_movement_at=now(),updated_at=now() "+
   "where product_id=$1::uuid and warehouse_id=$2::uuid",
   [product,warehouse],
  );
 });

 // Isolate aggregate-only drift while the batch subledger remains exact.
 // Both manager queues must identify the warehouse counter as the blocker.
 const batchParityAfterRestore=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [ledgerBatchId],
 ))[0];
 await withReservationLedgerDriftFixture(async()=>{
  await fixtureQuery(
   "update public.inventory_balances set quantity_reserved=quantity_reserved-1,last_movement_at=now(),updated_at=now() "+
   "where product_id=$1::uuid and warehouse_id=$2::uuid",
   [product,warehouse],
  );
 });
 await as(manager);
 const aggregateOnlyExpiredQueue=await rpc(
  "select public.list_orders_with_expired_fefo_reservations(50,0) result",
 );
 const aggregateOnlyEntry=aggregateOnlyExpiredQueue.orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(aggregateOnlyEntry);
 assert.equal(aggregateOnlyEntry.expired_lots[0].reservation_matches_batch,true,
  "batch subledger remains reconciled in the aggregate-only mismatch fixture");
 assert.equal(aggregateOnlyEntry.expired_lots[0].reservation_matches_balance,false,
  "expired worklist must flag aggregate-only warehouse counter drift");
 const aggregateOnlyIncompleteQueue=await rpc(
  "select public.list_orders_with_incomplete_inventory_reservations(50,0) result",
 );
 const aggregateOnlyIncomplete=aggregateOnlyIncompleteQueue.orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(aggregateOnlyIncomplete);
 assert.equal(aggregateOnlyIncomplete.lines[0].reservation_batch_ledger_matches,true);
 assert.equal(aggregateOnlyIncomplete.lines[0].reservation_balance_ledger_matches,false);
 await resetRole();
 const balanceBeforeAggregateOnlyReject=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 const movementsBeforeAggregateOnlyReject=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [ledgerOrderA],
 ))[0].count;
 await as(manager);
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [ledgerOrderA,"fefo-balance-only-mismatch-"+randomUUID().replaceAll("-",""),"Reject aggregate reservation counter drift"],
  ),
  error => String(error?.code)==="40001" && String(error?.message).includes("aggregate reserved quantity differs"),
  "reallocation must reject aggregate-only reserved-counter under-reporting before the source lot is released",
 );
 await resetRole();
 const balanceAfterAggregateOnlyReject=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 const movementsAfterAggregateOnlyReject=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [ledgerOrderA],
 ))[0].count;
 assert.equal(balanceAfterAggregateOnlyReject.reserved,balanceBeforeAggregateOnlyReject.reserved,
  "aggregate-only mismatch must not mutate the warehouse reservation counter");
 assert.equal(movementsAfterAggregateOnlyReject,movementsBeforeAggregateOnlyReject,
  "aggregate-only mismatch must not append a partial release or reserve movement");
 await withReservationLedgerDriftFixture(async()=>{
  await fixtureQuery(
   "update public.inventory_balances set quantity_reserved=quantity_reserved+1,last_movement_at=now(),updated_at=now() "+
   "where product_id=$1::uuid and warehouse_id=$2::uuid",
   [product,warehouse],
  );
 });
 await fixtureQuery(
  "update public.order_items set quantity=1 where id=$1::uuid",
  [ledgerOrderAItem.id],
 );
 assert.ok(Number(batchParityAfterRestore.reserved)>=2,
  "fixture must retain the expected shared-lot reservations after aggregate recovery");

 // Prove that over-reported counters are rejected just like under-reported counters.
 // The immutable batch invariant still requires reserved <= physical on-hand.
 // Add one real test-only physical unit to both the lot and aggregate first, so
 // the deliberately over-reported reservation remains within that invariant.
 await withReservationLedgerDriftFixture(async()=>{
  const extraPhysicalBatch=await fixtureQuery(
   "update public.inventory_batches set quantity_on_hand=quantity_on_hand+1 "+
   "where id=$1::uuid and quantity_on_hand>=quantity_reserved "+
   "returning quantity_on_hand::text on_hand,quantity_reserved::text reserved",
   [ledgerBatchId],
  );
  assert.equal(extraPhysicalBatch.length,1,
   "over-reported reservation fixture must add physical stock before increasing the reserved counter");
  const extraPhysicalAggregate=await fixtureQuery(
   "update public.inventory_balances set quantity_on_hand=quantity_on_hand+1,last_movement_at=now(),updated_at=now() "+
   "where product_id=$1::uuid and warehouse_id=$2::uuid "+
   "returning quantity_on_hand::text on_hand,quantity_reserved::text reserved",
   [product,warehouse],
  );
  assert.equal(extraPhysicalAggregate.length,1);
  const overReportBalancedState=await fixtureQuery(
   "select ib.quantity_on_hand::text aggregate_on_hand,ib.quantity_reserved::text aggregate_reserved,"+
   "coalesce(pg_catalog.sum(b.quantity_on_hand),0)::text batch_on_hand,"+
   "coalesce(pg_catalog.sum(b.quantity_reserved),0)::text batch_reserved "+
   "from public.inventory_balances ib left join public.inventory_batches b "+
   "on b.organization_id=$3::uuid and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id "+
   "where ib.product_id=$1::uuid and ib.warehouse_id=$2::uuid group by ib.id",
   [product,warehouse,org],
  );
  assert.equal(overReportBalancedState.length,1);
  assert.equal(overReportBalancedState[0].aggregate_on_hand,overReportBalancedState[0].batch_on_hand,
   "the over-report fixture must keep total batch and aggregate physical stock balanced");
  if(overReportBalancedState.length===1 &&
     overReportBalancedState[0].aggregate_reserved!==overReportBalancedState[0].batch_reserved){
   const batchRows=await fixtureQuery(
    "select id::text,batch_number,source_type,source_reference_type,expiry_date::text,"+
    "quantity_on_hand::text on_hand,quantity_reserved::text reserved "+
    "from public.inventory_batches where organization_id=$1::uuid and product_id=$2::uuid "+
    "and warehouse_id=$3::uuid order by expiry_date nulls last,received_at,id",
    [org,product,warehouse],
   );
   const orderReservationMovements=await fixtureQuery(
    "select m.reference_id::text order_id,o.status,m.inventory_batch_id::text batch_id,"+
    "m.movement_type,m.quantity::text quantity,m.created_at "+
    "from public.inventory_movements m left join public.orders o "+
    "on m.reference_type='order' and o.id=m.reference_id "+
    "where m.product_id=$1::uuid and m.warehouse_id=$2::uuid and m.reference_type='order' "+
    "and m.movement_type in ('reserve','release_reservation') "+
    "order by m.created_at,m.reference_id,m.id",
    [product,warehouse],
   );
   process.stderr.write("FEFO_LEDGER_PARITY_DIAGNOSTIC "+JSON.stringify({
    aggregate:overReportBalancedState[0],
    batches:batchRows,
    order_movements:orderReservationMovements,
   })+"\\n");
  }
  assert.equal(overReportBalancedState[0].aggregate_reserved,overReportBalancedState[0].batch_reserved,
   "the over-report fixture must keep total batch and aggregate reservations balanced before corruption");
 });
 await fixtureQuery("update public.order_items set quantity=2 where id=$1::uuid",[ledgerOrderAItem.id]);
 await withReservationLedgerDriftFixture(async()=>{
  const overBatch=await fixtureQuery(
   "update public.inventory_batches set quantity_reserved=quantity_reserved+1 "+
   "where id=$1::uuid and quantity_on_hand>=quantity_reserved+1 "+
   "returning quantity_on_hand::text on_hand,quantity_reserved::text reserved",
   [ledgerBatchId],
  );
  assert.equal(overBatch.length,1,
   "the over-reported batch counter must remain within the physical quantity CHECK");
 });
 await as(manager);
 const batchOverExpired=(await rpc("select public.list_orders_with_expired_fefo_reservations(50,0) result"))
  .orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(batchOverExpired);
 assert.equal(batchOverExpired.expired_lots[0].reservation_matches_batch,false);
 assert.equal(batchOverExpired.expired_lots[0].reservation_matches_balance,true);
 const batchOverIncomplete=(await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result"))
  .orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(batchOverIncomplete);
 assert.equal(batchOverIncomplete.lines[0].reservation_batch_ledger_matches,false);
 assert.equal(batchOverIncomplete.lines[0].reservation_balance_ledger_matches,true);
 await resetRole();
 const batchOverBefore=(await fixtureQuery("select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",[ledgerBatchId]))[0];
 const batchOverMovementsBefore=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [ledgerOrderA]
 ))[0].count;
 await as(manager);
 await assert.rejects(
  ()=>rpc("select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [ledgerOrderA,"fefo-batch-over-"+randomUUID().replaceAll("-",""),"Reject over-reported batch counter"]),
  error=>String(error?.code)==="40001" && String(error?.message).includes("batch reserved quantity differs"),
  "reallocation must reject an over-reported batch counter before releasing an expired reservation"
 );
 await resetRole();
 const batchOverAfter=(await fixtureQuery("select quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",[ledgerBatchId]))[0];
 const batchOverMovementsAfter=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [ledgerOrderA]
 ))[0].count;
 assert.equal(batchOverAfter.reserved,batchOverBefore.reserved);
 assert.equal(batchOverMovementsAfter,batchOverMovementsBefore);
 await withReservationLedgerDriftFixture(async()=>{
  const restoredBatch=await fixtureQuery(
   "update public.inventory_batches set quantity_reserved=quantity_reserved-1 "+
   "where id=$1::uuid and quantity_reserved>=1 and quantity_on_hand>=quantity_reserved "+
   "returning quantity_on_hand::text on_hand,quantity_reserved::text reserved",
   [ledgerBatchId],
  );
  assert.equal(restoredBatch.length,1,
   "restore only the over-reported batch counter; retain the temporary physical unit for the independent aggregate test");
  const retainedAggregate=await fixtureQuery(
   "select ib.quantity_on_hand::text aggregate_on_hand,ib.quantity_reserved::text aggregate_reserved,"+
   "coalesce(pg_catalog.sum(b.quantity_on_hand),0)::text batch_on_hand,"+
   "coalesce(pg_catalog.sum(b.quantity_reserved),0)::text batch_reserved "+
   "from public.inventory_balances ib left join public.inventory_batches b "+
   "on b.organization_id=$3::uuid and b.product_id=ib.product_id and b.warehouse_id=ib.warehouse_id "+
   "where ib.product_id=$1::uuid and ib.warehouse_id=$2::uuid group by ib.id",
   [product,warehouse,org],
  );
  assert.equal(retainedAggregate.length,1);
  assert.equal(retainedAggregate[0].aggregate_on_hand,retainedAggregate[0].batch_on_hand,
   "batch-only over-report recovery must retain total physical batch/aggregate parity");
  assert.equal(retainedAggregate[0].aggregate_reserved,retainedAggregate[0].batch_reserved,
   "batch-only over-report recovery must retain total aggregate reservation parity");
 });

 // Now test an over-reported warehouse aggregate independently of the batch ledger.
 await withReservationLedgerDriftFixture(async()=>{
  await fixtureQuery(
   "update public.inventory_balances set quantity_reserved=quantity_reserved+1,last_movement_at=now(),updated_at=now() "+
   "where product_id=$1::uuid and warehouse_id=$2::uuid",
   [product,warehouse]
  );
 });
 await as(manager);
 const balanceOverExpired=(await rpc("select public.list_orders_with_expired_fefo_reservations(50,0) result"))
  .orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(balanceOverExpired);
 assert.equal(balanceOverExpired.expired_lots[0].reservation_matches_batch,true);
 assert.equal(balanceOverExpired.expired_lots[0].reservation_matches_balance,false);
 const balanceOverIncomplete=(await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result"))
  .orders.find(value=>value.order_id===ledgerOrderA);
 assert.ok(balanceOverIncomplete);
 assert.equal(balanceOverIncomplete.lines[0].reservation_batch_ledger_matches,true);
 assert.equal(balanceOverIncomplete.lines[0].reservation_balance_ledger_matches,false);
 await resetRole();
 const balanceOverBefore=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse]
 ))[0];
 const balanceOverMovementsBefore=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [ledgerOrderA]
 ))[0].count;
 await as(manager);
 await assert.rejects(
  ()=>rpc("select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [ledgerOrderA,"fefo-balance-over-"+randomUUID().replaceAll("-",""),"Reject over-reported warehouse aggregate"]),
  error=>String(error?.code)==="40001" && String(error?.message).includes("aggregate reserved quantity differs"),
  "reallocation must reject an over-reported warehouse counter before releasing an expired reservation"
 );
 await resetRole();
 const balanceOverAfter=(await fixtureQuery(
  "select quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse]
 ))[0];
 const balanceOverMovementsAfter=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type in ('reserve','release_reservation')",
  [ledgerOrderA]
 ))[0].count;
 assert.equal(balanceOverAfter.reserved,balanceOverBefore.reserved);
 assert.equal(balanceOverMovementsAfter,balanceOverMovementsBefore);
 await withReservationLedgerDriftFixture(async()=>{
  const restoredAggregate=await fixtureQuery(
   "update public.inventory_balances set quantity_reserved=quantity_reserved-1,"+
   "quantity_on_hand=quantity_on_hand-1,last_movement_at=now(),updated_at=now() "+
   "where product_id=$1::uuid and warehouse_id=$2::uuid "+
   "returning quantity_on_hand::text on_hand,quantity_reserved::text reserved",
   [product,warehouse]
  );
  assert.equal(restoredAggregate.length,1,
   "restore the aggregate-only over-report and remove the temporary physical unit");
  const restoredBatch=await fixtureQuery(
   "update public.inventory_batches set quantity_on_hand=quantity_on_hand-1 "+
   "where id=$1::uuid and quantity_on_hand>quantity_reserved "+
   "returning id::text",
   [ledgerBatchId]
  );
  assert.equal(restoredBatch.length,1,
   "restore the test-only batch physical quantity after aggregate over-report acceptance");
  const restoredBatchTotals=await fixtureQuery(
   "select coalesce(pg_catalog.sum(b.quantity_on_hand),0)::text on_hand,"+
   "coalesce(pg_catalog.sum(b.quantity_reserved),0)::text reserved "+
   "from public.inventory_batches b where b.organization_id=$1::uuid "+
   "and b.product_id=$2::uuid and b.warehouse_id=$3::uuid",
   [org,product,warehouse],
  );
  assert.equal(restoredBatchTotals.length,1);
  assert.equal(restoredBatchTotals[0].on_hand,restoredAggregate[0].on_hand,
   "final over-report cleanup must restore total physical batch/aggregate parity for the product and warehouse");
  assert.equal(restoredBatchTotals[0].reserved,restoredAggregate[0].reserved,
   "final over-report cleanup must restore total reserved batch/aggregate parity for the product and warehouse");
 });
 await fixtureQuery("update public.order_items set quantity=1 where id=$1::uuid",[ledgerOrderAItem.id]);

 // Prove atomic rollback in the missing-reservation repair action when a
 // source order has one unit unreserved and no other in-date free lot remains.
 const reconcileFailureDate=(await fixtureQuery(
  "select to_char((pg_catalog.now() at time zone 'UTC')::date+12,'YYYY-MM-DD') d",
 ))[0].d;
 const reconcileFailureReceipt=await receipt(
  manager,"FEFO-RECONCILE-FAIL-"+suffix,reconcileFailureDate,2,
 );
 assert.ok(reconcileFailureReceipt.receiptId);
 await as(manager);
 const reconcileFailureOrder=(await rpc(
  "select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
  [cust.id,db.json([{product_id:product,quantity:2}]),"FEFO reconcile atomic shortage",randomUUID().replaceAll("-",""),"cash_on_delivery"],
 )).id;
 assert.ok(reconcileFailureOrder);
 await status(manager,reconcileFailureOrder,"confirmed");
 await status(manager,reconcileFailureOrder,"processing");
 const reconcileFailureSource=(await fixtureQuery(
  "select im.inventory_batch_id::text batch_id,im.product_id::text product_id,im.warehouse_id::text warehouse_id,"+
  "im.quantity::text quantity,b.batch_number,b.expiry_date::text expiry_date "+
  "from public.inventory_movements im join public.inventory_batches b on b.id=im.inventory_batch_id "+
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='reserve'",
  [reconcileFailureOrder],
 ))[0];
 assert.ok(reconcileFailureSource);
 assert.equal(Number(reconcileFailureSource.quantity),2);
 await fixtureQuery(
  "update public.inventory_batches set quantity_reserved=quantity_reserved-1 where id=$1::uuid and quantity_reserved>=1",
  [reconcileFailureSource.batch_id],
 );
 const afterPartialRelease=(await fixtureQuery(
  "update public.inventory_balances set quantity_reserved=quantity_reserved-1,last_movement_at=now(),updated_at=now() "+
  "where product_id=$1::uuid and warehouse_id=$2::uuid and quantity_reserved>=1 returning quantity_available",
  [product,warehouse],
 ))[0];
 assert.ok(afterPartialRelease);
 await fixtureQuery(
  "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) "+
  "values($1::uuid,$2::uuid,'release_reservation',1,$3,'order',$4::uuid,'Local fixture release before failed missing-reservation repair',$5::uuid,$6::uuid)",
  [product,warehouse,afterPartialRelease.quantity_available,reconcileFailureOrder,manager.id,reconcileFailureSource.batch_id],
 );

 // Remove the remaining free unit as a physical-loss fixture, keeping batch
 // and aggregate ledgers aligned so the only failure is genuine stock shortage.
 const afterPhysicalLoss=(await fixtureQuery(
  "update public.inventory_batches set quantity_on_hand=quantity_on_hand-1 "+
  "where id=$1::uuid and quantity_on_hand-quantity_reserved>=1 returning quantity_on_hand::text on_hand,quantity_reserved::text reserved",
  [reconcileFailureSource.batch_id],
 ))[0];
 assert.ok(afterPhysicalLoss);
 const aggregateAfterPhysicalLoss=(await fixtureQuery(
  "update public.inventory_balances set quantity_on_hand=quantity_on_hand-1,last_movement_at=now(),updated_at=now() "+
  "where product_id=$1::uuid and warehouse_id=$2::uuid and quantity_available>=1 returning quantity_available",
  [product,warehouse],
 ))[0];
 assert.ok(aggregateAfterPhysicalLoss);
 await fixtureQuery(
  "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) "+
  "values($1::uuid,$2::uuid,'inventory_adjustment',-1,$3,'inventory_adjustment',$4::uuid,'Local fixture physical loss before no-stock reconciliation',$5::uuid,$6::uuid)",
  [product,warehouse,aggregateAfterPhysicalLoss.quantity_available,reconcileFailureOrder,manager.id,reconcileFailureSource.batch_id],
 );
 assert.equal(Number(afterPhysicalLoss.on_hand),1);
 assert.equal(Number(afterPhysicalLoss.reserved),1);

 // This acceptance product also has opening stock and lots created by earlier
 // FEFO scenarios. A single-lot loss cannot establish "no replacement stock".
 // Remove every remaining in-date lot that this manager is authorized to use,
 // retaining each reservation and recording a matching adjustment per batch.
 await as(manager);
 await resetRole();
 const replacementLots=await fixtureQuery(
  "select b.id::text batch_id,b.warehouse_id::text warehouse_id,"+
  "(b.quantity_on_hand-b.quantity_reserved)::text free_quantity "+
  "from public.inventory_batches b join public.warehouses w "+
  "on w.id=b.warehouse_id and w.organization_id=b.organization_id "+
  "where b.organization_id=$1::uuid and b.product_id=$2::uuid and w.is_active=true "+
  "and b.quantity_on_hand>b.quantity_reserved "+
  "and (b.expiry_date is null or b.expiry_date>=(pg_catalog.now() at time zone 'UTC')::date) "+
  "and public.current_actor_has_capability('inventory.order_reservation.reconcile',b.warehouse_id) "+
  "order by b.warehouse_id,b.id",
  [org,product],
 );
 for(const lot of replacementLots){
  const freeQuantity=String(lot.free_quantity);
  const removedBatch=await fixtureQuery(
   "update public.inventory_batches set quantity_on_hand=quantity_reserved "+
   "where id=$1::uuid and organization_id=$2::uuid "+
   "and quantity_on_hand-quantity_reserved=$3::numeric returning id::text",
   [lot.batch_id,org,freeQuantity],
  );
  assert.equal(removedBatch.length,1,
   "every no-stock fixture lot must be depleted without changing its reserved quantity");
  const adjustedBalance=(await fixtureQuery(
   "update public.inventory_balances set quantity_on_hand=quantity_on_hand-$3::numeric,"+
   "last_movement_at=now(),updated_at=now() "+
   "where product_id=$1::uuid and warehouse_id=$2::uuid and quantity_available>=$3::numeric "+
   "returning quantity_available",
   [product,lot.warehouse_id,freeQuantity],
  ))[0];
  assert.ok(adjustedBalance,
   "each physical batch loss must have a matching non-negative aggregate stock adjustment");
  await fixtureQuery(
   "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,"+
   "reference_type,reference_id,reason,created_by,inventory_batch_id) "+
   "values($1::uuid,$2::uuid,'inventory_adjustment',-$3::numeric,$4,'inventory_adjustment',$5::uuid,"+
   "'Local fixture depletion of remaining in-date FEFO stock before no-stock repair',$6::uuid,$7::uuid)",
   [product,lot.warehouse_id,freeQuantity,adjustedBalance.quantity_available,
    reconcileFailureOrder,manager.id,lot.batch_id],
  );
 }
 const remainingEligibleFree=(await fixtureQuery(
  "select coalesce(pg_catalog.sum(b.quantity_on_hand-b.quantity_reserved),0)::text quantity "+
  "from public.inventory_batches b join public.warehouses w "+
  "on w.id=b.warehouse_id and w.organization_id=b.organization_id "+
  "where b.organization_id=$1::uuid and b.product_id=$2::uuid and w.is_active=true "+
  "and b.quantity_on_hand>b.quantity_reserved "+
  "and (b.expiry_date is null or b.expiry_date>=(pg_catalog.now() at time zone 'UTC')::date) "+
  "and public.current_actor_has_capability('inventory.order_reservation.reconcile',b.warehouse_id)",
  [org,product],
 ))[0];
 assert.equal(Number(remainingEligibleFree.quantity),0,
  "no in-date replacement batch may remain in any manager-authorized warehouse");

 await resetRole();
 const noStockActiveScope=(await fixtureQuery(
  "select revision,is_active from public.authorization_profile_scopes "+
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,warehouse],
 ))[0];
 assert.ok(noStockActiveScope?.is_active);
 await as(admin);
 const noStockScopeRevoked=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,false,$4::integer) result",
  [manager.id,warehouse,"P2 prove shortage worklist and repair respect source warehouse scope",noStockActiveScope.revision],
 );
 assert.equal(noStockScopeRevoked.changed,true);
 assert.equal(noStockScopeRevoked.is_active,false);
 await as(manager);
 const hiddenNoStockQueue=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 assert.equal(hiddenNoStockQueue.orders.some(row=>row.order_id===reconcileFailureOrder),false,
  "incomplete reservation worklist must hide orders whose active source warehouse is unassigned");
 const noStockScopeDeniedKey="fefo-no-stock-scope-denied-"+randomUUID().replaceAll("-","");
 await assert.rejects(
  () => rpc("select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
   [reconcileFailureOrder,noStockScopeDeniedKey,"Source warehouse scope is required before repair"]),
  error => String(error?.code)==="42501",
  "shortage repair must fail closed when the order source warehouse is unassigned");
 await resetRole();
 const noStockScopeDeniedRows=await fixtureQuery(
  "select id from public.inventory_order_reservation_reconciliations where organization_id=$1::uuid and idempotency_key=$2",
  [org,noStockScopeDeniedKey],
 );
 assert.equal(noStockScopeDeniedRows.length,0);
 const noStockRevokedScope=(await fixtureQuery(
  "select revision from public.authorization_profile_scopes "+
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,warehouse],
 ))[0];
 await as(admin);
 const noStockScopeRestored=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,true,$4::integer) result",
  [manager.id,warehouse,"P2 restore shortage warehouse scope after denial proof",noStockRevokedScope.revision],
 );
 assert.equal(noStockScopeRestored.changed,true);
 await resetRole();
 await as(manager);
 const noStockWorklist=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 const noStockEntry=noStockWorklist.orders.find(row=>row.order_id===reconcileFailureOrder);
 assert.ok(noStockEntry);
 assert.equal(Number(noStockEntry.missing_quantity),1);
 assert.equal(Number(noStockEntry.lines[0].replacement_available_quantity),0);
 const noStockBatchBefore=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [reconcileFailureSource.batch_id],
 ))[0];
 const noStockBalanceBefore=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 const noStockReserveCountBefore=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='reserve'",
  [reconcileFailureOrder],
 ))[0].count;
 const noStockKey="fefo-reconcile-no-stock-"+randomUUID().replaceAll("-","");
 await assert.rejects(
  () => rpc(
   "select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
   [reconcileFailureOrder,noStockKey,"No valid free lot remains; require atomic rollback"],
  ),
  error => String(error?.code)==="P0001" && String(error?.message).includes("no changes were committed"),
  "incomplete reservation repair must roll back when no valid FEFO stock can cover the deficit",
 );
 const noStockBatchAfter=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_batches where id=$1::uuid",
  [reconcileFailureSource.batch_id],
 ))[0];
 const noStockBalanceAfter=(await fixtureQuery(
  "select quantity_on_hand::text on_hand,quantity_reserved::text reserved from public.inventory_balances where product_id=$1::uuid and warehouse_id=$2::uuid",
  [product,warehouse],
 ))[0];
 assert.deepEqual(noStockBatchAfter,noStockBatchBefore,
  "failed missing-reservation repair must preserve source batch counters");
 assert.deepEqual(noStockBalanceAfter,noStockBalanceBefore,
  "failed missing-reservation repair must preserve aggregate stock counters");
 const noStockReserveCountAfter=(await fixtureQuery(
  "select count(*)::integer count from public.inventory_movements where reference_type='order' and reference_id=$1::uuid and movement_type='reserve'",
  [reconcileFailureOrder],
 ))[0].count;
 assert.equal(noStockReserveCountAfter,noStockReserveCountBefore,
  "failed missing-reservation repair must not append a reserve movement");
 const noStockIdempotencyRow=await fixtureQuery(
  "select id from public.inventory_order_reservation_reconciliations where organization_id=$1::uuid and idempotency_key=$2::text",
  [org,noStockKey],
 );
 assert.equal(noStockIdempotencyRow.length,0,
  "failed missing-reservation repair must not persist an idempotency result");

 // Exercise the opposite mismatch: an order has one extra unit reserved in a
 // valid lot. The worklist must identify the excess, and the manager RPC must
 // release only that excess while preserving the one unit actually ordered.
 const excessDates=(await fixtureQuery(
  "select to_char((pg_catalog.now() at time zone 'UTC')::date+13,'YYYY-MM-DD') early_date,"+
  "to_char((pg_catalog.now() at time zone 'UTC')::date+14,'YYYY-MM-DD') late_date",
 ))[0];
 const excessEarlyReceipt=await receipt(manager,"FEFO-EXCESS-EARLY-"+suffix,excessDates.early_date,1);
 const excessLateReceipt=await receipt(manager,"FEFO-EXCESS-LATE-"+suffix,excessDates.late_date,1);
 assert.ok(excessEarlyReceipt.receiptId);
 assert.ok(excessLateReceipt.receiptId);
 const excessEarlyBatch=(await fixtureQuery(
  "select id::text batch_id,batch_number from public.inventory_batches where receipt_id=$1::uuid",
  [excessEarlyReceipt.receiptId],
 ))[0];
 const excessLateBatch=(await fixtureQuery(
  "select id::text batch_id,batch_number from public.inventory_batches where receipt_id=$1::uuid",
  [excessLateReceipt.receiptId],
 ))[0];
 assert.ok(excessEarlyBatch);
 assert.ok(excessLateBatch);
 await as(manager);
 const excessOrder=(await rpc(
  "select public.create_staff_order($1::uuid,$2::jsonb,$3::text,$4::text,$5::text) result",
  [cust.id,db.json([{product_id:product,quantity:1}]),"FEFO excess reservation correction",randomUUID().replaceAll("-",""),"cash_on_delivery"],
 )).id;
 assert.ok(excessOrder);
 await status(manager,excessOrder,"confirmed");
 await status(manager,excessOrder,"processing");
 const originalExcessReserve=(await fixtureQuery(
  "select im.quantity::text,b.batch_number from public.inventory_movements im "+
  "join public.inventory_batches b on b.id=im.inventory_batch_id "+
  "where im.reference_type='order' and im.reference_id=$1::uuid and im.movement_type='reserve' "+
  "and im.inventory_batch_id=$2::uuid",
  [excessOrder,excessEarlyBatch.batch_id],
 ))[0];
 assert.equal(Number(originalExcessReserve.quantity),1);
 assert.equal(originalExcessReserve.batch_number,excessEarlyBatch.batch_number,
  "initial one-unit order reservation must select the earlier-expiry FEFO lot");
 const extraReserveBalance=(await fixtureQuery(
  "update public.inventory_batches set quantity_reserved=quantity_reserved+1 "+
  "where id=$1::uuid and quantity_on_hand>=quantity_reserved+1 returning quantity_reserved::text reserved",
  [excessLateBatch.batch_id],
 ))[0];
 assert.ok(extraReserveBalance);
 const extraReserveAggregate=(await fixtureQuery(
  "update public.inventory_balances set quantity_reserved=quantity_reserved+1,last_movement_at=now(),updated_at=now() "+
  "where product_id=$1::uuid and warehouse_id=$2::uuid and quantity_available>=1 returning quantity_available",
  [product,warehouse],
 ))[0];
 assert.ok(extraReserveAggregate);
 await fixtureQuery(
  "insert into public.inventory_movements(product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,reason,created_by,inventory_batch_id) "+
  "values($1::uuid,$2::uuid,'reserve',1,$3,'order',$4::uuid,'Local acceptance fixture: one excess reservation in the later-expiry batch',$5::uuid,$6::uuid)",
  [product,warehouse,extraReserveAggregate.quantity_available,excessOrder,manager.id,excessLateBatch.batch_id],
 );

 await resetRole();
 const excessActiveScope=(await fixtureQuery(
  "select revision,is_active from public.authorization_profile_scopes "+
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,warehouse],
 ))[0];
 assert.ok(excessActiveScope?.is_active);
 await as(admin);
 const excessScopeRevoked=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,false,$4::integer) result",
  [manager.id,warehouse,"P2 prove excess worklist and release respect source warehouse scope",excessActiveScope.revision],
 );
 assert.equal(excessScopeRevoked.changed,true);
 assert.equal(excessScopeRevoked.is_active,false);
 await as(manager);
 const hiddenExcessQueue=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 assert.equal(hiddenExcessQueue.orders.some(row=>row.order_id===excessOrder),false,
  "incomplete reservation worklist must hide excess orders whose active source warehouse is unassigned");
 const excessScopeDeniedKey="fefo-excess-scope-denied-"+randomUUID().replaceAll("-","");
 await assert.rejects(
  () => rpc("select public.release_excess_order_reservations($1::uuid,$2::text,$3::text) result",
   [excessOrder,excessScopeDeniedKey,"Source warehouse scope is required before excess release"]),
  error => String(error?.code)==="42501",
  "excess release must fail closed when the order source warehouse is unassigned");
 await resetRole();
 const excessScopeDeniedRows=await fixtureQuery(
  "select id from public.inventory_order_reservation_reconciliations where organization_id=$1::uuid and idempotency_key=$2",
  [org,excessScopeDeniedKey],
 );
 assert.equal(excessScopeDeniedRows.length,0);
 const excessRevokedScope=(await fixtureQuery(
  "select revision from public.authorization_profile_scopes "+
  "where organization_id=$1::uuid and profile_id=$2::uuid and scope_kind='warehouse' and warehouse_id=$3::uuid",
  [org,manager.id,warehouse],
 ))[0];
 await as(admin);
 const excessScopeRestored=await rpc(
  "select public.set_authorization_profile_scope($1::uuid,'warehouse',$2::uuid,$3::text,NULL::timestamptz,true,$4::integer) result",
  [manager.id,warehouse,"P2 restore excess warehouse scope after denial proof",excessRevokedScope.revision],
 );
 assert.equal(excessScopeRestored.changed,true);
 await resetRole();
 await as(manager);
 const excessWorklist=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 const excessEntry=excessWorklist.orders.find(row=>row.order_id===excessOrder);
 assert.ok(excessEntry,"over-reserved active order must appear in the inventory mismatch worklist");
 assert.equal(excessEntry.has_excess,true);
 assert.equal(excessEntry.has_shortage,false);
 assert.equal(Number(excessEntry.excess_quantity),1);
 assert.equal(Number(excessEntry.missing_quantity),0);
 assert.equal(Number(excessEntry.lines[0].excess_quantity),1);
 assert.equal(excessEntry.lines[0].reservation_status,"excess");

 const excessReleaseKey="fefo-excess-release-"+randomUUID().replaceAll("-","");
 const excessReleaseReason="Release one unit reserved beyond the commercial order quantity";
 const excessReleased=await rpc(
  "select public.release_excess_order_reservations($1::uuid,$2::text,$3::text) result",
  [excessOrder,excessReleaseKey,excessReleaseReason],
 );
 assert.equal(excessReleased.release_status,"excess_released");
 assert.equal(Number(excessReleased.released_quantity),1);
 assert.equal(excessReleased.released_lot_count,1);
 assert.equal(excessReleased.allocations.length,1);
 assert.equal(excessReleased.allocations[0].batch_id,excessLateBatch.batch_id,
  "excess release must remove the latest-expiry lot first and preserve the earlier FEFO reservation");
 await assert.rejects(
  () => rpc(
   "select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
   [excessOrder,excessReleaseKey,excessReleaseReason],
  ),
  error => String(error?.code)==="22023" && String(error?.message).includes("idempotency payload conflict"),
  "the shared reservation-repair ledger must reject reuse of an excess-release key by the shortage-reconcile action",
 );
 const excessAudit=await fixtureQuery(
  "select count(*)::integer count from public.audit_logs where action='inventory.order_reservation.excess_released' "+
  "and entity_type='order_reservation_reconciliation' and entity_id=$1::uuid",
  [excessReleased.reconciliation_id],
 );
 assert.equal(excessAudit[0].count,1,"excess release must append one audit event");

 const excessReplay=await rpc(
  "select public.release_excess_order_reservations($1::uuid,$2::text,$3::text) result",
  [excessOrder,excessReleaseKey,excessReleaseReason],
 );
 assert.equal(excessReplay.idempotent_replay,true);
 assert.equal(excessReplay.reconciliation_id,excessReleased.reconciliation_id);
 await assert.rejects(
  () => rpc(
   "select public.release_excess_order_reservations($1::uuid,$2::text,$3::text) result",
   [excessOrder,excessReleaseKey,"Changed reason must not reuse the idempotency key"],
  ),
  error => String(error?.code)==="22023" && String(error?.message).includes("idempotency payload conflict"),
  "excess release must reject changed payload reuse",
 );
 const excessWorklistAfter=await rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result");
 assert.equal(excessWorklistAfter.orders.some(row=>row.order_id===excessOrder),false,
  "order with reconciled reservation quantity must leave the mismatch worklist");
 const excessNet=(await fixtureQuery(
  "select pg_catalog.sum(case when movement_type='reserve' then quantity else -quantity end)::text quantity "+
  "from public.inventory_movements where reference_type='order' and reference_id=$1::uuid "+
  "and movement_type in ('reserve','release_reservation')",
  [excessOrder],
 ))[0];
 assert.equal(Number(excessNet.quantity),1,
  "release action must retain exactly the one unit ordered");
 const excessBatchStates=await fixtureQuery(
  "select id::text batch_id,quantity_on_hand::text on_hand,quantity_reserved::text reserved "+
  "from public.inventory_batches where id=ANY($1::uuid[])",
  [[excessEarlyBatch.batch_id,excessLateBatch.batch_id]],
 );
 assert.equal(excessBatchStates.length,2);
 const retainedEarly=excessBatchStates.find(row=>row.batch_id===excessEarlyBatch.batch_id);
 const releasedLate=excessBatchStates.find(row=>row.batch_id===excessLateBatch.batch_id);
 assert.equal(Number(retainedEarly.on_hand),1);
 assert.equal(Number(retainedEarly.reserved),1,
  "the earlier-expiry FEFO batch remains reserved for the order");
 assert.equal(Number(releasedLate.on_hand),1);
 assert.equal(Number(releasedLate.reserved),0,
  "the later-expiry lot is the one released as excess");
 await status(manager,excessOrder,"shipped");
 const excessSale=(await fixtureQuery(
  "select pg_catalog.sum(im.quantity)::text quantity,pg_catalog.count(*)::integer count,"+
  "pg_catalog.min(im.inventory_batch_id::text) batch_id "+
  "from public.inventory_movements im where im.reference_type='order' "+
  "and im.reference_id=$1::uuid and im.movement_type='sale'",
  [excessOrder],
 ))[0];
 assert.equal(Number(excessSale.quantity),-1);
 assert.equal(excessSale.count,1);
 assert.equal(excessSale.batch_id,excessEarlyBatch.batch_id,
  "shipment must consume the earlier-expiry FEFO lot kept after excess release");

 await as(customer);
 await assert.rejects(
  () => rpc(
   "select public.reallocate_expired_order_reservations($1::uuid,$2::text,$3::text) result",
   [order3,"customer-forbidden-"+randomUUID().replaceAll("-",""),"Customer cannot reallocate inventory"],
  ),
  error => String(error?.code)==="42501",
  "customer must not invoke the manager-only inventory reallocation RPC",
 );
 await assert.rejects(
  () => rpc("select public.list_orders_with_expired_fefo_reservations(50,0) result"),
  error => String(error?.code)==="42501",
  "customer must not read the manager-only expired reservation work queue",
 );
 await assert.rejects(
  () => rpc("select public.list_orders_with_incomplete_inventory_reservations(50,0) result"),
  error => String(error?.code)==="42501",
  "customer must not read the manager-only incomplete reservation worklist",
 );
 await assert.rejects(
  () => rpc("select public.reconcile_incomplete_order_reservations($1::uuid,$2::text,$3::text) result",
   [shortShipmentOrder,"customer-reconcile-"+randomUUID().replaceAll("-",""),"Customer cannot reconcile stock"]),
  error => String(error?.code)==="42501",
  "customer must not reconcile order reservations",
 );
 await assert.rejects(
  () => rpc("select public.release_excess_order_reservations($1::uuid,$2::text,$3::text) result",
   [shortShipmentOrder,"customer-excess-"+randomUUID().replaceAll("-",""),"Customer cannot release order reservation"]),
  error => String(error?.code)==="42501",
  "customer must not release excess order reservations",
 );

 const reallocationPrivileges=await fixtureQuery(
  "select " +
   "has_function_privilege('anon','public.reallocate_expired_order_reservations(uuid,text,text)','EXECUTE') as anon_execute," +
   "has_function_privilege('authenticated','public.reallocate_expired_order_reservations(uuid,text,text)','EXECUTE') as authenticated_execute," +
   "has_function_privilege('anon','public.list_orders_with_expired_fefo_reservations(integer,integer)','EXECUTE') as anon_worklist_execute," +
   "has_function_privilege('authenticated','public.list_orders_with_expired_fefo_reservations(integer,integer)','EXECUTE') as authenticated_worklist_execute," +
   "has_function_privilege('service_role','public.list_orders_with_expired_fefo_reservations(integer,integer)','EXECUTE') as service_worklist_execute," +
   "has_function_privilege('service_role','public.reallocate_expired_order_reservations(uuid,text,text)','EXECUTE') as service_execute," +
   "has_table_privilege('authenticated','public.inventory_order_reservation_reallocations','SELECT') as authenticated_table_read," +
   "has_table_privilege('service_role','public.inventory_order_reservation_reallocations','SELECT') as service_table_read," +
   "(select scope_kind from public.authorization_capabilities where capability_key='inventory.order_reservation.reallocate') as reallocation_scope_kind," +
   "(select count(*)::integer from public.authorization_role_capabilities where capability_key='inventory.order_reservation.reallocate' and role in ('admin','manager')) as reallocation_role_grants," +
   "(select pg_catalog.bool_and(target.valid_from=source.valid_from and target.expires_at is not distinct from source.expires_at) " +
   "from public.authorization_role_capabilities target join public.authorization_role_capabilities source on source.role=target.role " +
   "and source.capability_key='inventory.transfer.execute' where target.capability_key='inventory.order_reservation.reallocate') as reallocation_grant_windows_match",
 );
 assert.equal(reallocationPrivileges[0].anon_execute,false);
 assert.equal(reallocationPrivileges[0].authenticated_execute,true,
  "authenticated callers can reach only the RPC; the function enforces manager/admin capability");
 assert.equal(reallocationPrivileges[0].service_execute,false,
  "service_role must not expose the SECURITY DEFINER reallocation API through the Data API");
 assert.equal(reallocationPrivileges[0].authenticated_worklist_execute,true);
 assert.equal(reallocationPrivileges[0].anon_worklist_execute,false);
 assert.equal(reallocationPrivileges[0].service_worklist_execute,false);
 assert.equal(reallocationPrivileges[0].authenticated_table_read,false);
 assert.equal(reallocationPrivileges[0].service_table_read,false,
  "the server-only idempotency ledger is not directly readable");
 assert.equal(reallocationPrivileges[0].reallocation_scope_kind,"warehouse",
  "expired reservation reallocation must be registered as a warehouse-scoped capability");
 assert.equal(reallocationPrivileges[0].reallocation_role_grants,2,
  "only the explicit legacy admin/manager parity roles receive the new reallocation capability");
 assert.equal(reallocationPrivileges[0].reallocation_grant_windows_match,true,
  "the new capability must preserve each source role grant's valid_from and expires_at window");

 const reconciliationPrivileges=await fixtureQuery(
  "select "+
   "has_function_privilege('anon','public.reconcile_incomplete_order_reservations(uuid,text,text)','EXECUTE') anon_execute,"+
   "has_function_privilege('authenticated','public.reconcile_incomplete_order_reservations(uuid,text,text)','EXECUTE') authenticated_execute,"+
   "has_function_privilege('service_role','public.reconcile_incomplete_order_reservations(uuid,text,text)','EXECUTE') service_execute,"+
   "has_function_privilege('anon','public.list_orders_with_incomplete_inventory_reservations(integer,integer)','EXECUTE') anon_worklist_execute,"+
   "has_function_privilege('authenticated','public.list_orders_with_incomplete_inventory_reservations(integer,integer)','EXECUTE') authenticated_worklist_execute,"+
   "has_function_privilege('service_role','public.list_orders_with_incomplete_inventory_reservations(integer,integer)','EXECUTE') service_worklist_execute,"+
   "has_table_privilege('authenticated','public.inventory_order_reservation_reconciliations','SELECT') authenticated_table_read,"+
   "has_table_privilege('service_role','public.inventory_order_reservation_reconciliations','SELECT') service_table_read,"+
   "(select scope_kind from public.authorization_capabilities where capability_key='inventory.order_reservation.reconcile') reconciliation_scope_kind,"+
   "(select count(*)::integer from public.authorization_role_capabilities where capability_key='inventory.order_reservation.reconcile' and role in ('admin','manager')) reconciliation_role_grants,"+
   "(select pg_catalog.bool_and(target.valid_from=source.valid_from and target.expires_at is not distinct from source.expires_at) "+
   "from public.authorization_role_capabilities target join public.authorization_role_capabilities source on source.role=target.role "+
   "and source.capability_key='inventory.order_reservation.reallocate' where target.capability_key='inventory.order_reservation.reconcile') reconciliation_grant_windows_match"
 );
 const excessReleasePrivileges=await fixtureQuery(
  "select "+
   "has_function_privilege('anon','public.release_excess_order_reservations(uuid,text,text)','EXECUTE') anon_execute,"+
   "has_function_privilege('authenticated','public.release_excess_order_reservations(uuid,text,text)','EXECUTE') authenticated_execute,"+
   "has_function_privilege('service_role','public.release_excess_order_reservations(uuid,text,text)','EXECUTE') service_execute"
 );
 assert.equal(reconciliationPrivileges[0].anon_execute,false);
 assert.equal(reconciliationPrivileges[0].authenticated_execute,true);
 assert.equal(reconciliationPrivileges[0].service_execute,false);
 assert.equal(reconciliationPrivileges[0].anon_worklist_execute,false);
 assert.equal(reconciliationPrivileges[0].authenticated_worklist_execute,true);
 assert.equal(reconciliationPrivileges[0].service_worklist_execute,false);
 assert.equal(reconciliationPrivileges[0].authenticated_table_read,false);
 assert.equal(reconciliationPrivileges[0].service_table_read,false,
  "the reconciliation idempotency ledger must remain server-only");
 assert.equal(reconciliationPrivileges[0].reconciliation_scope_kind,"warehouse");
 assert.equal(reconciliationPrivileges[0].reconciliation_role_grants,2);
 assert.equal(reconciliationPrivileges[0].reconciliation_grant_windows_match,true);
 assert.equal(excessReleasePrivileges[0].anon_execute,false);
 assert.equal(excessReleasePrivileges[0].authenticated_execute,true);
 assert.equal(excessReleasePrivileges[0].service_execute,false,
  "only authenticated callers may reach excess release; the function body enforces manager/admin");

 // Compare the previous-day test lot with today, not with its own expiry date.
 const expiredState=(await fixtureQuery("select quantity_on_hand::text h,quantity_reserved::text r,expiry_date<(pg_catalog.now() at time zone 'UTC')::date expired from public.inventory_batches where id=$1::uuid",[expiredBatchId]))[0];
 assert.equal(expiredState.expired,true);assert.equal(Number(expiredState.h),1);assert.equal(Number(expiredState.r),0);
 await as(manager);const trace=await rpc("select public.list_inventory_batch_stock($1::uuid,$2::uuid) result",[product,warehouse]);assert.equal(trace.product_id,product);assert.ok(trace.lots.some(x=>x.batch_number===late.batch));assert.ok(trace.lots.some(x=>x.batch_number===expiredBatch&&x.expired===true));
 await as(customer);
 await assert.rejects(()=>db.unsafe("select * from public.inventory_batches limit 1"),/permission denied/i);
 await assert.rejects(()=>rpc("select public.list_inventory_batch_stock($1::uuid,$2::uuid) result",[product,warehouse]),/inventory\.read_balance capability|warehouse assignment/i);
 await resetRole();
 process.stdout.write("PASS FEFO batches: receipt lot creation/replay, receipt print, FEFO reserve/sale, expired-order reallocation, incomplete-reservation recovery and shortage rollback, excess-reservation release, batch/aggregate ledger preflight, full shipment, post-reallocation cancellation, shared-lot ledger guard, access denial and balance parity\n");
}
main().catch(e=>{
 process.stderr.write("FAIL inventory batch FEFO: "+String(e?.stack??e)+"\\n");
 process.stderr.write("FEFO_DATABASE_ERROR "+JSON.stringify({
  code:e?.code??null,
  table:e?.table??e?.table_name??null,
  constraint:e?.constraint??e?.constraint_name??null,
  detail:e?.detail??null,
  hint:e?.hint??null,
  where:e?.where??null,
  query:e?.query??null,
  routine:e?.routine??null,
 })+"\\n");
 process.exitCode=1;
}).finally(async()=>{await db.end({timeout:5}).catch(()=>{});});
