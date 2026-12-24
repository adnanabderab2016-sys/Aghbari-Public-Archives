// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { SupplierQuoteComparisonAssistantResult } from "@/lib/intelligence/supplier-quote-comparison-assistant";
import { SupplierQuoteComparisonAssistant } from "./SupplierQuoteComparisonAssistant";

function comparisonResult(
  overrides: Partial<SupplierQuoteComparisonAssistantResult> = {},
): SupplierQuoteComparisonAssistantResult {
  return {
    kind: "SUPPLIER_QUOTE_COMPARISON",
    state: "PARTIAL",
    intent: "SUPPLIER_QUOTE_COMPARISON_OVERVIEW",
    sourceRpc: "fetch_purchase_supplier_quotes",
    queriedAt: "2026-12-12T23:00:00.000Z",
    supplierPerformance: {
      status: "UNAVAILABLE",
      asOf: null,
      period: null,
      totalSupplierCount: null,
      returnedSupplierCount: null,
      completePopulation: null,
      message: "supplier performance source unavailable",
    },
    quoteCount: 2,
    completePopulation: true,
    quoteCounts: { received: 2, awarded: 0, expired: 0 },
    comparisonGroupCount: 0,
    comparisons: [],
    comparisonsTruncated: false,
    priceHistory: [],
    priceHistoryGroupCount: 0,
    priceHistoryTruncated: false,
    withheldGroupCount: 0,
    withheld: [],
    warnings: [
      "SUPPLIER_PERFORMANCE_NOT_COMPLETE: supplier performance is unavailable.",
    ],
    answer: "Saved supplier offers were loaded.",
    ...overrides,
  };
}

describe("SupplierQuoteComparisonAssistant coverage status", () => {
  afterEach(() => cleanup());
  it("keeps complete quote coverage distinct from unavailable supplier-performance evidence", () => {
    render(<SupplierQuoteComparisonAssistant result={comparisonResult()} />);

    const comparison = screen.getByRole("region", { name: "مقارنة عروض الموردين" });
    expect(comparison).toHaveTextContent("نطاق العروض المعاد كامل");
    expect(comparison).toHaveTextContent("أداء التوريد الفعلي: المصدر غير متاح");
    expect(comparison).not.toHaveTextContent("نطاق عروض جزئي — حد 200 عرض");
  });

  it("reports the 200-quote limit only when the quote population itself is partial", () => {
    render(
      <SupplierQuoteComparisonAssistant
        result={comparisonResult({
          completePopulation: false,
          supplierPerformance: {
            status: "READY",
            asOf: "2026-12-12T23:00:00.000Z",
            period: { from: "2026-10-01", to: "2026-12-12" },
            totalSupplierCount: 8,
            returnedSupplierCount: 8,
            completePopulation: true,
            message: null,
          },
        })}
      />,
    );

    expect(screen.getByRole("region", { name: "مقارنة عروض الموردين" }))
      .toHaveTextContent("نطاق عروض جزئي — حد 200 عرض");
  });
});
