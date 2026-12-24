import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: { rpc: mocks.rpc } }));

import { fetchCustomerInteractionHistoryPage } from './api';

const CUSTOMER_ID = '10000000-0000-4000-8000-000000000001';
const INTERACTION_ID = '20000000-0000-4000-8000-000000000001';
const NEXT_ID = '20000000-0000-4000-8000-000000000002';
const CURSOR = {
  interaction_at: '2026-12-12T10:00:00.000Z',
  created_at: '2026-12-12T10:00:01.000Z',
  id: INTERACTION_ID,
};

function interaction(id = INTERACTION_ID) {
  return {
    id,
    interaction_type: 'call',
    subject: 'متابعة عرض السعر',
    details: 'تم التواصل مع العميل',
    interaction_at: '2026-12-12T10:00:00.000Z',
    next_follow_up_at: null,
    created_at: '2026-12-12T10:00:01.000Z',
    recorded_by_name: 'مسؤول المبيعات',
    follow_up_task_id: null,
    follow_up_due_at: null,
    follow_up_status: null,
    follow_up_cancellation_reason: null,
    follow_up_updated_at: null,
  };
}

describe('fetchCustomerInteractionHistoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requests the first page without a cursor and validates the has-more cursor', async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        items: [interaction()],
        has_more: true,
        next_cursor: CURSOR,
      },
      error: null,
    });

    const page = await fetchCustomerInteractionHistoryPage(CUSTOMER_ID, 25);

    expect(mocks.rpc).toHaveBeenCalledWith('get_customer_interaction_history_page', {
      p_customer_id: CUSTOMER_ID,
      p_limit: 25,
      p_before_interaction_at: null,
      p_before_created_at: null,
      p_before_id: null,
    });
    expect(page.records).toHaveLength(1);
    expect(page.records[0]?.id).toBe(INTERACTION_ID);
    expect(page.hasMore).toBe(true);
    expect(page.nextCursor).toEqual(CURSOR);
  });

  it('sends the exact keyset cursor and accepts the final page', async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        items: [interaction(NEXT_ID)],
        has_more: false,
        next_cursor: null,
      },
      error: null,
    });

    const page = await fetchCustomerInteractionHistoryPage(CUSTOMER_ID, 50, CURSOR);

    expect(mocks.rpc).toHaveBeenCalledWith('get_customer_interaction_history_page', {
      p_customer_id: CUSTOMER_ID,
      p_limit: 50,
      p_before_interaction_at: CURSOR.interaction_at,
      p_before_created_at: CURSOR.created_at,
      p_before_id: CURSOR.id,
    });
    expect(page.records[0]?.id).toBe(NEXT_ID);
    expect(page.hasMore).toBe(false);
    expect(page.nextCursor).toBeNull();
  });

  it('rejects incomplete cursors before any server request', async () => {
    await expect(fetchCustomerInteractionHistoryPage(
      CUSTOMER_ID,
      50,
      { interaction_at: CURSOR.interaction_at, created_at: CURSOR.created_at, id: 'invalid' },
    )).rejects.toThrow('مؤشر صفحة سجل التواصل غير صالح');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('fails closed when the server claims more rows without a usable cursor', async () => {
    mocks.rpc.mockResolvedValue({
      data: { items: [interaction()], has_more: true, next_cursor: null },
      error: null,
    });

    await expect(fetchCustomerInteractionHistoryPage(CUSTOMER_ID)).rejects.toThrow(
      'تسلسل صفحات سجل التواصل غير متسق',
    );
  });

  it('rejects a non-terminal cursor and invalid page size', async () => {
    mocks.rpc.mockResolvedValue({
      data: { items: [interaction()], has_more: false, next_cursor: CURSOR },
      error: null,
    });
    await expect(fetchCustomerInteractionHistoryPage(CUSTOMER_ID)).rejects.toThrow(
      'تسلسل صفحات سجل التواصل غير متسق',
    );
    await expect(fetchCustomerInteractionHistoryPage(CUSTOMER_ID, 101)).rejects.toThrow(
      'حدّ صفحة سجل التواصل غير صالح',
    );
  });
});
