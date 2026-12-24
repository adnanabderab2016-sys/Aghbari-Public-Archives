import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: { rpc: mocks.rpc } }));

import { fetchStaffCustomerOrderHistoryPage } from './api';

const CUSTOMER_ID = '10000000-0000-4000-8000-000000000001';
const FIRST_ID = '20000000-0000-4000-8000-000000000001';
const NEXT_ID = '20000000-0000-4000-8000-000000000002';
const CURSOR = { created_at: '2026-12-12T10:00:00.000Z', id: FIRST_ID };

function order(id = FIRST_ID, orderNumber = 'ORD-1001') {
  return {
    id,
    order_number: orderNumber,
    status: 'confirmed',
    total_amount: 1250,
    total_items: 4,
    created_at: '2026-12-12T10:00:00.000Z',
  };
}

describe('fetchStaffCustomerOrderHistoryPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requests the first order page and validates a stable continuation cursor', async () => {
    mocks.rpc.mockResolvedValue({
      data: { items: [order()], has_more: true, next_cursor: CURSOR },
      error: null,
    });

    const page = await fetchStaffCustomerOrderHistoryPage(CUSTOMER_ID, 20);

    expect(mocks.rpc).toHaveBeenCalledWith('get_staff_customer_order_history_page', {
      p_customer_id: CUSTOMER_ID,
      p_limit: 20,
      p_before_created_at: null,
      p_before_id: null,
    });
    expect(page.records).toHaveLength(1);
    expect(page.records[0]?.order_number).toBe('ORD-1001');
    expect(page.hasMore).toBe(true);
    expect(page.nextCursor).toEqual(CURSOR);
  });

  it('sends the exact cursor and accepts the terminal page', async () => {
    mocks.rpc.mockResolvedValue({
      data: { items: [order(NEXT_ID, 'ORD-1002')], has_more: false, next_cursor: null },
      error: null,
    });

    const page = await fetchStaffCustomerOrderHistoryPage(CUSTOMER_ID, 20, CURSOR);

    expect(mocks.rpc).toHaveBeenCalledWith('get_staff_customer_order_history_page', {
      p_customer_id: CUSTOMER_ID,
      p_limit: 20,
      p_before_created_at: CURSOR.created_at,
      p_before_id: CURSOR.id,
    });
    expect(page.records[0]?.id).toBe(NEXT_ID);
    expect(page.hasMore).toBe(false);
    expect(page.nextCursor).toBeNull();
  });

  it('rejects an incomplete cursor before invoking the RPC', async () => {
    await expect(fetchStaffCustomerOrderHistoryPage(
      CUSTOMER_ID,
      20,
      { created_at: CURSOR.created_at, id: 'invalid' },
    )).rejects.toThrow('مؤشر صفحة سجل الطلبات غير صالح');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('fails closed when more rows are claimed without a cursor', async () => {
    mocks.rpc.mockResolvedValue({
      data: { items: [order()], has_more: true, next_cursor: null },
      error: null,
    });
    await expect(fetchStaffCustomerOrderHistoryPage(CUSTOMER_ID)).rejects.toThrow(
      'تسلسل صفحات سجل الطلبات غير متسق',
    );
  });

  it('rejects malformed rows, invalid page sizes and an unexpected non-terminal cursor', async () => {
    mocks.rpc.mockResolvedValue({
      data: { items: [order()], has_more: false, next_cursor: CURSOR },
      error: null,
    });
    await expect(fetchStaffCustomerOrderHistoryPage(CUSTOMER_ID)).rejects.toThrow(
      'تسلسل صفحات سجل الطلبات غير متسق',
    );
    await expect(fetchStaffCustomerOrderHistoryPage(CUSTOMER_ID, 101)).rejects.toThrow(
      'حدّ صفحة سجل الطلبات غير صالح',
    );
    mocks.rpc.mockResolvedValue({
      data: { items: [{ ...order(), total_amount: 'unknown' }], has_more: false, next_cursor: null },
      error: null,
    });
    await expect(fetchStaffCustomerOrderHistoryPage(CUSTOMER_ID)).rejects.toThrow(
      'حقول سجل الطلب 1 غير صالحة',
    );
  });
});
