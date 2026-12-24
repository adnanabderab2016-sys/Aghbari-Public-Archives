import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { OperationalTask } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  fetchOperationalTasks: vi.fn(),
  fetchOperationalTaskAssignees: vi.fn(),
  refreshOperationalTasks: vi.fn(),
  createOperationalTask: vi.fn(),
  setOperationalTaskStatus: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/lib/api", () => ({
  fetchOperationalTasks: mocks.fetchOperationalTasks,
  fetchOperationalTaskAssignees: mocks.fetchOperationalTaskAssignees,
  refreshOperationalTasks: mocks.refreshOperationalTasks,
  createOperationalTask: mocks.createOperationalTask,
  setOperationalTaskStatus: mocks.setOperationalTaskStatus,
}));
vi.mock("@/components/CustomerReturnReviewQueue", () => ({
  CustomerReturnReviewQueue: () => <div data-testid="return-review-queue" />,
}));
vi.mock("@/components/CustomerReturnReceiptQueue", () => ({
  CustomerReturnReceiptQueue: () => <div data-testid="return-receipt-queue" />,
}));
vi.mock("@/components/CustomerReturnCreditMemoQueue", () => ({
  CustomerReturnCreditMemoQueue: () => <div data-testid="return-credit-queue" />,
}));

import { TaskCenter } from "@/components/TaskCenter";

function task(overrides: Partial<OperationalTask> & Pick<OperationalTask, "id" | "title" | "task_role">): OperationalTask {
  return {
    id: overrides.id,
    organization_id: "org-test",
    title: overrides.title,
    description: null,
    task_type: "operational",
    priority: "medium",
    status: "pending",
    assigned_to: null,
    created_at: "2026-10-21T10:00:00.000Z",
    completed_at: null,
    task_role: overrides.task_role,
    source_event_key: null,
    source_entity_type: "orders",
    source_entity_id: overrides.id,
    due_at: null,
    created_by: "profile-manager",
    completed_by: null,
    resolution_note: null,
    task_payload: {},
    updated_at: "2026-10-21T10:00:00.000Z",
    ...overrides,
  };
}

const rows = [
  task({ id: "sales-order", title: "طلب عميل للتجهيز", task_role: "sales" }),
  task({ id: "finance-ledger", title: "مراجعة قيد محاسبي خاص", task_role: "accountant", source_entity_type: "customer_invoices" }),
  task({ id: "warehouse-count", title: "حركة جرد المخزن", task_role: "warehouse", source_entity_type: "inventory_balances" }),
];

function setUser(roles: string[]) {
  mocks.useAuth.mockReturnValue({
    ready: true,
    loading: false,
    user: {
      id: "auth-user",
      profileId: "profile-current",
      email: "archive-ea7155153491@example.invalid",
      name: "موظف اختبار",
      roles,
      isStaff: true,
    },
  });
}

let originalPrint: PropertyDescriptor | undefined;
let printMock: ReturnType<typeof vi.fn>;

describe("TaskCenter role-boundary and print integration", () => {
  beforeEach(() => {
    mocks.useAuth.mockReset();
    mocks.fetchOperationalTasks.mockReset().mockResolvedValue(rows);
    mocks.fetchOperationalTaskAssignees.mockReset().mockResolvedValue([]);
    mocks.refreshOperationalTasks.mockReset().mockResolvedValue({
      organization_id: "org-test",
      source_records_refreshed: 0,
      refreshed_at: "2026-10-21T10:00:00.000Z",
    });
    mocks.createOperationalTask.mockReset().mockResolvedValue("new-task");
    mocks.setOperationalTaskStatus.mockReset().mockResolvedValue(undefined);
    originalPrint = Object.getOwnPropertyDescriptor(window, "print");
    printMock = vi.fn();
    Object.defineProperty(window, "print", { configurable: true, writable: true, value: printMock });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    if (originalPrint) Object.defineProperty(window, "print", originalPrint);
    else Reflect.deleteProperty(window, "print");
  });

  it("hides task roles outside a staff member's permission set from both the screen and print output", async () => {
    setUser(["staff"]);
    render(<TaskCenter onNotice={vi.fn()} />);

    await screen.findByRole("heading", { name: "طلب عميل للتجهيز" });
    expect(screen.getByRole("heading", { name: "حركة جرد المخزن" })).toBeInTheDocument();
    expect(screen.queryByText("مراجعة قيد محاسبي خاص")).not.toBeInTheDocument();

    const printRoot = document.querySelector(".operational-task-print");
    expect(printRoot).not.toBeNull();
    expect(printRoot).toHaveTextContent("طلب عميل للتجهيز");
    expect(printRoot).toHaveTextContent("حركة جرد المخزن");
    expect(printRoot).not.toHaveTextContent("مراجعة قيد محاسبي خاص");

    fireEvent.click(screen.getByRole("button", { name: /طباعة/ }));
    expect(printMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("option", { name: "المحاسبة والتحصيل" })).not.toBeInTheDocument();
  });

  it("keeps summary metrics inside the same role boundary as visible task rows", async () => {
    setUser(["staff"]);
    mocks.fetchOperationalTasks.mockResolvedValue([
      task({ id: "visible-open", title: "مهمة بيع مرئية", task_role: "sales", status: "pending" }),
      task({ id: "visible-complete", title: "مهمة مخزن مكتملة", task_role: "warehouse", status: "completed", completed_at: "2026-10-21T11:00:00.000Z" }),
      task({ id: "hidden-finance-late", title: "مهمة محاسبة مخفية", task_role: "accountant", status: "pending", due_at: "2020-01-01T00:00:00.000Z" }),
      task({ id: "hidden-management-complete", title: "مهمة إدارة مخفية", task_role: "management", status: "completed", completed_at: "2026-10-21T11:00:00.000Z" }),
    ]);

    render(<TaskCenter onNotice={vi.fn()} />);
    await screen.findByRole("heading", { name: "مهمة بيع مرئية" });
    expect(screen.queryByText("مهمة محاسبة مخفية")).not.toBeInTheDocument();

    const openMetrics = screen.getByText("المهام المفتوحة").closest("article");
    expect(within(openMetrics as HTMLElement).getByText((1).toLocaleString("ar-YE"))).toBeInTheDocument();
    const lateMetrics = screen.getByText("متأخرة حسب موعد المصدر").closest("article");
    expect(within(lateMetrics as HTMLElement).getByText((0).toLocaleString("ar-YE"))).toBeInTheDocument();
    const completedMetrics = Array.from(document.querySelectorAll(".task-center-metrics article"))
      .find((card) => card.querySelector("span")?.textContent?.includes("مكتملة"));
    expect(completedMetrics).toBeDefined();
    expect(within(completedMetrics as HTMLElement).getByText((1).toLocaleString("ar-YE"))).toBeInTheDocument();
  });

  it("prints only the currently searched rows when the print scope is filtered", async () => {
    setUser(["manager"]);
    render(<TaskCenter onNotice={vi.fn()} />);

    await screen.findByRole("heading", { name: "مراجعة قيد محاسبي خاص" });
    fireEvent.change(screen.getByPlaceholderText("عنوان المهمة أو التفاصيل أو مرجع المصدر"), {
      target: { value: "طلب عميل" },
    });
    fireEvent.change(screen.getByLabelText("نطاق الطباعة"), { target: { value: "filtered" } });

    const printRoot = document.querySelector(".operational-task-print");
    expect(printRoot).not.toBeNull();
    const table = (printRoot as HTMLElement).querySelector("table");
    expect(table).not.toBeNull();
    expect(table).toHaveTextContent("طلب عميل للتجهيز");
    expect(table).not.toHaveTextContent("مراجعة قيد محاسبي خاص");
    expect(table).not.toHaveTextContent("حركة جرد المخزن");

    fireEvent.click(screen.getByRole("button", { name: /طباعة/ }));
    expect(printMock).toHaveBeenCalledTimes(1);
  });

  it("routes a task status action through the API and reloads persisted tasks", async () => {
    setUser(["manager"]);
    render(<TaskCenter onNotice={vi.fn()} />);

    await screen.findByRole("heading", { name: "طلب عميل للتجهيز" });
    fireEvent.click(screen.getAllByRole("button", { name: "استلام" })[0]);

    await waitFor(() => expect(mocks.setOperationalTaskStatus).toHaveBeenCalledWith(
      "sales-order",
      "in_progress",
      undefined,
    ));
    await waitFor(() => expect(mocks.fetchOperationalTasks).toHaveBeenCalledTimes(2));
  });
});
