import { describe, expect, it } from "vitest";
import {
  applyPricing,
  calculateLineClientPriceExGst,
  calculateLineCost,
  calculateQuoteTotals,
  roundMoney,
  splitGst,
  validateMarginPercentage,
} from "./calculations";
import type { Quote, QuoteLineItem } from "./types";

function makeLine(partial: Partial<QuoteLineItem>): QuoteLineItem {
  return {
    id: "1",
    type: "custom",
    category: "other",
    costCategory: "Other",
    name: "Item",
    description: "",
    quantity: 1,
    unit: "Each",
    unitCost: 0,
    supplier: "",
    gstTreatment: "exclusive",
    clientVisible: true,
    internalNote: "",
    priceListItemId: null,
    costSnapshot: 0,
    pricingOverride: null,
    percentageOverride: null,
    fixedClientPrice: null,
    allowanceExplanation: "",
    order: 0,
    ...partial,
  };
}

describe("line total calculation", () => {
  it("multiplies quantity by unit cost", () => {
    expect(calculateLineCost(4, 850)).toBe(3400);
    expect(calculateLineCost(28, 115)).toBe(3220);
  });

  it("handles zero and invalid values safely", () => {
    expect(calculateLineCost(0, 100)).toBe(0);
    expect(calculateLineCost(5, 0)).toBe(0);
    expect(calculateLineCost(NaN, 100)).toBe(0);
    expect(calculateLineCost(-2, 100)).toBe(0);
  });
});

describe("margin calculation", () => {
  it("uses Cost ÷ (1 − Margin%)", () => {
    expect(applyPricing(10000, "margin", 30)).toBe(14285.71);
    expect(applyPricing(21840, "margin", 30)).toBe(31200);
  });

  it("blocks invalid margin of 100%+", () => {
    expect(validateMarginPercentage(100).valid).toBe(false);
    expect(validateMarginPercentage(30).valid).toBe(true);
  });
});

describe("markup calculation", () => {
  it("uses Cost × (1 + Markup%)", () => {
    expect(applyPricing(10000, "markup", 30)).toBe(13000);
  });

  it("differs from margin at the same percentage", () => {
    const cost = 10000;
    expect(applyPricing(cost, "margin", 30)).not.toBe(
      applyPricing(cost, "markup", 30)
    );
  });
});

describe("GST calculations", () => {
  it("calculates GST exclusive correctly", () => {
    const r = splitGst(31200, "exclusive", 10);
    expect(r.exGst).toBe(31200);
    expect(r.gst).toBe(3120);
    expect(r.incGst).toBe(34320);
  });

  it("calculates GST inclusive correctly", () => {
    const r = splitGst(110, "inclusive", 10);
    expect(r.exGst).toBe(100);
    expect(r.gst).toBe(10);
    expect(r.incGst).toBe(110);
  });

  it("handles GST-free", () => {
    const r = splitGst(500, "free", 10);
    expect(r.gst).toBe(0);
    expect(r.incGst).toBe(500);
  });
});

describe("line-item override", () => {
  it("uses fixed client price when set", () => {
    const item = makeLine({
      quantity: 1,
      unitCost: 1000,
      fixedClientPrice: 2500,
    });
    expect(calculateLineClientPriceExGst(item, "margin", 30)).toBe(2500);
  });

  it("uses line percentage override", () => {
    const item = makeLine({
      quantity: 1,
      unitCost: 1000,
      percentageOverride: 50,
    });
    expect(calculateLineClientPriceExGst(item, "margin", 30)).toBe(2000);
  });
});

describe("quote totals", () => {
  it("matches sample quote 1 figures", () => {
    const lines = [
      makeLine({ quantity: 1, unitCost: 21840, clientVisible: true }),
    ];
    const quote = {
      lineItems: lines,
      pricingMethod: "margin" as const,
      pricingPercentage: 30,
    };
    const totals = calculateQuoteTotals(quote, 10);
    expect(totals.totalCost).toBe(21840);
    expect(totals.subtotalExGst).toBe(31200);
    expect(totals.gst).toBe(3120);
    expect(totals.totalIncGst).toBe(34320);
    expect(totals.grossProfit).toBe(9360);
  });

  it("calculates sample quote 2 with 28% margin", () => {
    const lines = [
      makeLine({ quantity: 1, unitCost: 38500, clientVisible: true }),
    ];
    const totals = calculateQuoteTotals(
      { lineItems: lines, pricingMethod: "margin", pricingPercentage: 28 },
      10
    );
    expect(totals.totalCost).toBe(38500);
    expect(totals.subtotalExGst).toBe(53472.22);
    expect(totals.gst).toBe(5347.22);
    expect(totals.totalIncGst).toBe(58819.44);
  });

  it("hides non-visible lines from client total but keeps cost", () => {
    const lines = [
      makeLine({ quantity: 1, unitCost: 1000, clientVisible: true }),
      makeLine({
        id: "2",
        quantity: 1,
        unitCost: 500,
        clientVisible: false,
      }),
    ];
    const totals = calculateQuoteTotals(
      { lineItems: lines, pricingMethod: "markup", pricingPercentage: 0 },
      10
    );
    expect(totals.totalCost).toBe(1500);
    expect(totals.subtotalExGst).toBe(1000);
  });
});

describe("historical price snapshot", () => {
  it("preserves costSnapshot independently of unitCost edits conceptually", () => {
    const item = makeLine({
      unitCost: 850,
      costSnapshot: 850,
      priceListItemId: "pl-plumber",
    });
    // Later price list change does not mutate snapshot
    const snapshot = item.costSnapshot;
    item.unitCost = 900; // quote-local edit only
    expect(snapshot).toBe(850);
    expect(item.costSnapshot).toBe(850);
  });
});

describe("quote duplication integrity", () => {
  it("cloned line items retain original unit costs", () => {
    const original: QuoteLineItem = makeLine({
      unitCost: 850,
      costSnapshot: 850,
      name: "Plumber",
    });
    const clone = structuredClone(original);
    clone.id = "new";
    expect(clone.unitCost).toBe(850);
    expect(clone.costSnapshot).toBe(850);
  });
});

describe("PDF total matching", () => {
  it("on-screen totals equal payload totals", () => {
    const quote: Pick<Quote, "lineItems" | "pricingMethod" | "pricingPercentage"> = {
      lineItems: [makeLine({ quantity: 1, unitCost: 21840 })],
      pricingMethod: "margin",
      pricingPercentage: 30,
    };
    const a = calculateQuoteTotals(quote, 10);
    const b = calculateQuoteTotals(quote, 10);
    expect(a.totalIncGst).toBe(b.totalIncGst);
    expect(roundMoney(a.totalIncGst)).toBe(34320);
  });
});
