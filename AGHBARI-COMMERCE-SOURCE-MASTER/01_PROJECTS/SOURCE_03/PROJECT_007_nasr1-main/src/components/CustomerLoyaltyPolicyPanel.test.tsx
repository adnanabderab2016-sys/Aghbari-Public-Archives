// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  configure: vi.fn(),
  disable: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock("@/lib/customer-loyalty-wallet", () => ({
  configureCustomerLoyaltyPolicy: mocks.configure,
  disableCustomerLoyaltyPolicy: mocks.disable,
  fetchCustomerLoyaltyPoliciesForAdmin: mocks.fetch,
}));
import { CustomerLoyaltyPolicyPanel } from "./CustomerLoyaltyPolicyPanel";

const policy = {
  currency: "YER",
  pointsPerCurrencyUnit: "1.500000",
  enabled: true,
  policyRevision: 1,
  effectiveFrom: "2026-12-11T00:00:00.000Z",
  updatedAt: "2026-12-11T00:00:00.000Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("crypto", { randomUUID: () => "60000000-0000-4000-8000-000000000001" });
  mocks.fetch.mockResolvedValue([policy]);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("CustomerLoyaltyPolicyPanel", () => {
  it("loads the server policy and submits a new explicit currency policy", async () => {
    mocks.configure.mockResolvedValue({ currency: "USD", policyRevision: 1, enabled: true, redemptionEnabled: false });
    render(<CustomerLoyaltyPolicyPanel />);
    await screen.findByText("1.500000");
    fireEvent.change(screen.getByLabelText("عملة برنامج الولاء"), { target: { value: "USD" } });
    fireEvent.change(screen.getByLabelText("معدل نقاط الولاء"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "تفعيل سياسة جديدة" }));
    await waitFor(() => expect(mocks.configure).toHaveBeenCalledWith({
      currency: "USD", pointsPerCurrencyUnit: 2,
      idempotencyKey: "60000000-0000-4000-8000-000000000001",
    }));
    expect(await screen.findByText(/تم تفعيل سياسة USD/)).toBeInTheDocument();
  });

  it("disables an active policy and reloads the server projection", async () => {
    mocks.disable.mockResolvedValue({ currency: "YER", policyRevision: 2, enabled: false, redemptionEnabled: false });
    render(<CustomerLoyaltyPolicyPanel />);
    fireEvent.click(await screen.findByRole("button", { name: "إيقاف السياسة" }));
    await waitFor(() => expect(mocks.disable).toHaveBeenCalledWith({
      currency: "YER", idempotencyKey: "60000000-0000-4000-8000-000000000001",
    }));
    expect(mocks.fetch).toHaveBeenCalledTimes(2);
  });

  it("replays a policy write after a lost acknowledgement with the same idempotency key", async () => {
    mocks.configure.mockRejectedValueOnce(new Error("network lost"))
      .mockResolvedValueOnce({ currency: "USD", policyRevision: 1, enabled: true, redemptionEnabled: false });
    render(<CustomerLoyaltyPolicyPanel />);
    await screen.findByText("1.500000");
    fireEvent.change(screen.getByLabelText("عملة برنامج الولاء"), { target: { value: "USD" } });
    fireEvent.change(screen.getByLabelText("معدل نقاط الولاء"), { target: { value: "2" } });

    fireEvent.click(screen.getByRole("button", { name: "تفعيل سياسة جديدة" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("network lost");

    fireEvent.click(screen.getByRole("button", { name: "تفعيل سياسة جديدة" }));
    await waitFor(() => expect(mocks.configure).toHaveBeenCalledTimes(2));
    expect(mocks.configure.mock.calls[1][0].idempotencyKey)
      .toBe(mocks.configure.mock.calls[0][0].idempotencyKey);
    expect(await screen.findByText(/تم تفعيل سياسة USD/)).toBeInTheDocument();
  });

  it("replays a policy disable after a lost acknowledgement with the same idempotency key", async () => {
    mocks.disable.mockRejectedValueOnce(new Error("network lost"))
      .mockResolvedValueOnce({ currency: "YER", policyRevision: 2, enabled: false, redemptionEnabled: false });
    render(<CustomerLoyaltyPolicyPanel />);
    const disable = await screen.findByRole("button", { name: "إيقاف السياسة" });
    fireEvent.click(disable);
    expect(await screen.findByRole("alert")).toHaveTextContent("network lost");

    fireEvent.click(screen.getByRole("button", { name: "إيقاف السياسة" }));
    await waitFor(() => expect(mocks.disable).toHaveBeenCalledTimes(2));
    expect(mocks.disable.mock.calls[1][0].idempotencyKey)
      .toBe(mocks.disable.mock.calls[0][0].idempotencyKey);
    expect(await screen.findByText(/تم إيقاف سياسة YER/)).toBeInTheDocument();
  });

  it("never shows a success state when a policy write fails", async () => {
    mocks.configure.mockRejectedValue(new Error("policy denied"));
    render(<CustomerLoyaltyPolicyPanel />);
    await screen.findByText("1.500000");
    fireEvent.change(screen.getByLabelText("عملة برنامج الولاء"), { target: { value: "USD" } });
    fireEvent.change(screen.getByLabelText("معدل نقاط الولاء"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "تفعيل سياسة جديدة" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("policy denied");
    expect(screen.queryByText(/تم تفعيل سياسة/)).not.toBeInTheDocument();
  });
});
