// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminStorefrontProductDetailsEditor } from "./AdminStorefrontProductDetailsEditor";
import { EMPTY_ADMIN_STOREFRONT_PRODUCT_DETAILS } from "@/lib/storefront-product-details";

const mocks = vi.hoisted(() => ({
  fetchAdminProductOptions: vi.fn(),
  fetchAdminProductOptionById: vi.fn(),
  fetchProductUnitOptions: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  fetchAdminProductOptions: mocks.fetchAdminProductOptions,
  fetchAdminProductOptionById: mocks.fetchAdminProductOptionById,
}));
vi.mock("@/lib/product-unit-conversions", () => ({
  fetchProductUnitOptions: mocks.fetchProductUnitOptions,
}));

const candidate = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "شاي الأغبري",
  item_code: "TEA-001",
};

function renderEditor() {
  const onChange = vi.fn();
  function ControlledEditor() {
    const [value, setValue] = useState({ ...EMPTY_ADMIN_STOREFRONT_PRODUCT_DETAILS });
    return (
      <AdminStorefrontProductDetailsEditor
        productId={null}
        baseUnit="كيس"
        value={value}
        onChange={(patch) => {
          onChange(patch);
          setValue((current) => ({ ...current, ...patch }));
        }}
      />
    );
  }
  render(<ControlledEditor />);
  return { onChange };
}

describe("mounted admin storefront product details editor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchAdminProductOptions.mockResolvedValue({
      rows: [candidate],
      page: 1,
      pageSize: 50,
      hasNextPage: false,
    });
    mocks.fetchAdminProductOptionById.mockResolvedValue(candidate);
    mocks.fetchProductUnitOptions.mockResolvedValue({ base_unit: "كيس", units: [] });
  });

  afterEach(() => cleanup());

  it("edits merchant-supplied brand and origin fields without auto-verifying them", () => {
    const { onChange } = renderEditor();
    fireEvent.change(screen.getByLabelText("العلامة التجارية"), { target: { value: "علامة موثقة" } });
    expect(onChange).toHaveBeenLastCalledWith({ brandName: "علامة موثقة" });

    fireEvent.change(screen.getByLabelText("بلد المنشأ — رمز ISO من حرفين"), { target: { value: "ye" } });
    expect(onChange).toHaveBeenLastCalledWith({ countryOfOriginCode: "YE" });
    expect(onChange).not.toHaveBeenCalledWith({ originVerified: true });
  });

  it("adds and edits structured specifications and provides an explicit verification control", () => {
    const { onChange } = renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "إضافة مواصفة" }));
    expect(onChange).toHaveBeenCalledWith({
      specifications: [{ name: "", value: "", unit: null }],
    });
    fireEvent.change(screen.getByLabelText("اسم المواصفة 1"), { target: { value: "الوزن" } });
    expect(onChange).toHaveBeenLastCalledWith({
      specifications: [{ name: "الوزن", value: "", unit: null }],
    });
    fireEvent.click(screen.getByLabelText("اعتماد المواصفات بعد التحقق منها"));
    expect(onChange).toHaveBeenLastCalledWith({ specificationsVerified: true });
  });

  it("searches tenant-scoped active products and adds an explicit alternative relation", async () => {
    const { onChange } = renderEditor();
    fireEvent.change(screen.getByLabelText("البحث عن منتج مرتبط"), { target: { value: "شاي" } });
    fireEvent.click(screen.getByRole("button", { name: "بحث" }));
    await waitFor(() => expect(mocks.fetchAdminProductOptions).toHaveBeenCalledWith({
      page: 1,
      pageSize: 50,
      search: "شاي",
      activeOnly: true,
    }));
    fireEvent.change(screen.getByLabelText("اختيار منتج مرتبط"), { target: { value: candidate.id } });
    fireEvent.click(screen.getByRole("button", { name: "إضافة كبديل" }));
    expect(onChange).toHaveBeenLastCalledWith({ alternatives: [candidate.id] });
  });

  it("loads alternate sale units only for a persisted product", async () => {
    render(
      <AdminStorefrontProductDetailsEditor
        productId={candidate.id}
        baseUnit="كيس"
        value={{ ...EMPTY_ADMIN_STOREFRONT_PRODUCT_DETAILS }}
        onChange={vi.fn()}
      />,
    );
    await waitFor(() => expect(mocks.fetchProductUnitOptions).toHaveBeenCalledWith(candidate.id));
  });

  it("keeps every edit control disabled when the caller has not granted write access", () => {
    render(
      <AdminStorefrontProductDetailsEditor
        productId={null}
        baseUnit="كيس"
        value={{ ...EMPTY_ADMIN_STOREFRONT_PRODUCT_DETAILS }}
        disabled
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("العلامة التجارية")).toBeDisabled();
    expect(screen.getByRole("button", { name: "إضافة مواصفة" })).toBeDisabled();
    expect(screen.getByLabelText("اعتماد بلد المنشأ بعد التحقق")).toBeDisabled();
    expect(screen.getByRole("button", { name: "بحث" })).toBeDisabled();
  });
});
