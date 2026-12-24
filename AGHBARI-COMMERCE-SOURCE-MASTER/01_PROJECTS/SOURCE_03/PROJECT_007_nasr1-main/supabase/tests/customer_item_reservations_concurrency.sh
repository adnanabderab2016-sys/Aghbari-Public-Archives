#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

run_reservation() {
  local profile_id="$1"
  local auth_user_id="$2"
  local quantity="$3"
  local idempotency_key="$4"
  local output="$5"

  psql "$DATABASE_URL" --no-psqlrc --quiet --set ON_ERROR_STOP=1 \
    --command "BEGIN;
      SELECT set_config('app.profile_id','${profile_id}',true);
      SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
      SELECT set_config('request.jwt.claim.sub','${auth_user_id}',true);
      SELECT pg_sleep(0.15);
      SELECT public.create_customer_item_reservation(
        '70000000-0000-4000-8000-000000000001',
        '60000000-0000-4000-8000-000000000001',
        ${quantity},'كرتون','${idempotency_key}'
      );
      COMMIT;" >"$output" 2>&1
}

# Same user + same key submitted concurrently: both calls must succeed and
# the second must receive an idempotent replay of the first reservation.
run_reservation \
  "30000000-0000-4000-8000-000000000002" \
  "40000000-0000-4000-8000-000000000002" \
  2 "customer-concurrent-same-key-001" "$tmp_dir/same-a.log" &
same_a=$!
run_reservation \
  "30000000-0000-4000-8000-000000000002" \
  "40000000-0000-4000-8000-000000000002" \
  2 "customer-concurrent-same-key-001" "$tmp_dir/same-b.log" &
same_b=$!
wait "$same_a"
wait "$same_b"

if ! grep -q '"idempotent_replay": true' "$tmp_dir/same-a.log" \
   && ! grep -q '"idempotent_replay": true' "$tmp_dir/same-b.log"; then
  cat "$tmp_dir/same-a.log" "$tmp_dir/same-b.log"
  echo "Concurrent same-key retry did not replay the existing reservation" >&2
  exit 1
fi

same_count="$(psql "$DATABASE_URL" --no-psqlrc --tuples-only --no-align --set ON_ERROR_STOP=1 \
  --command "SELECT count(*) FROM public.customer_item_reservations WHERE idempotency_key='customer-concurrent-same-key-001';")"
same_quantity="$(psql "$DATABASE_URL" --no-psqlrc --tuples-only --no-align --set ON_ERROR_STOP=1 \
  --command "SELECT COALESCE(sum(base_quantity),0) FROM public.customer_item_reservations WHERE idempotency_key='customer-concurrent-same-key-001';")"
if [[ "$same_count" != "1" || "$same_quantity" != "2.000" ]]; then
  echo "Expected exactly one 2-unit reservation for concurrent same-key requests; got count=$same_count quantity=$same_quantity" >&2
  exit 1
fi

# Two different buyers compete for the same remaining stock. One 6-unit hold
# must win, one must fail, and no partial reservation may survive the loser.
set +e
run_reservation \
  "30000000-0000-4000-8000-000000000002" \
  "40000000-0000-4000-8000-000000000002" \
  6 "customer-concurrent-buyer-a-001" "$tmp_dir/buyer-a.log" &
buyer_a=$!
run_reservation \
  "30000000-0000-4000-8000-000000000004" \
  "40000000-0000-4000-8000-000000000004" \
  6 "customer-concurrent-buyer-b-001" "$tmp_dir/buyer-b.log" &
buyer_b=$!
wait "$buyer_a"
status_a=$?
wait "$buyer_b"
status_b=$?
set -e

if ! { [[ "$status_a" -eq 0 && "$status_b" -ne 0 ]] || [[ "$status_a" -ne 0 && "$status_b" -eq 0 ]]; }; then
  cat "$tmp_dir/buyer-a.log" "$tmp_dir/buyer-b.log"
  echo "Expected one successful buyer and one insufficient-stock rejection; exit codes: $status_a / $status_b" >&2
  exit 1
fi

winning_count="$(psql "$DATABASE_URL" --no-psqlrc --tuples-only --no-align --set ON_ERROR_STOP=1 \
  --command "SELECT count(*) FROM public.customer_item_reservations WHERE idempotency_key IN ('customer-concurrent-buyer-a-001','customer-concurrent-buyer-b-001');")"
winning_quantity="$(psql "$DATABASE_URL" --no-psqlrc --tuples-only --no-align --set ON_ERROR_STOP=1 \
  --command "SELECT COALESCE(sum(base_quantity),0) FROM public.customer_item_reservations WHERE idempotency_key IN ('customer-concurrent-buyer-a-001','customer-concurrent-buyer-b-001');")"
if [[ "$winning_count" != "1" || "$winning_quantity" != "6.000" ]]; then
  echo "Concurrent oversell guard failed: expected one 6-unit hold; got count=$winning_count quantity=$winning_quantity" >&2
  exit 1
fi

violations="$(psql "$DATABASE_URL" --no-psqlrc --tuples-only --no-align --set ON_ERROR_STOP=1 \
  --command "SELECT count(*) FROM public.inventory_batches WHERE quantity_reserved>quantity_on_hand;")"
if [[ "$violations" != "0" ]]; then
  echo "Inventory batch oversell detected: $violations rows" >&2
  exit 1
fi

echo "PASS concurrent customer reservations: same-key replay creates one hold; competing buyers cannot reserve more than available FEFO stock."
