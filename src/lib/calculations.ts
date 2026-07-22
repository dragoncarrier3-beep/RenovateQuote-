import type {
  GstTreatment,
  PricingMethod,
  Quote,
  QuoteLineItem,
} from "./types";

/** Round to 2 decimal places using banker's-safe cents rounding */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function safeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return n;
}

export function clampNonNegative(value: number): number {
  return Math.max(0, safeNumber(value));
}

export function validateMarginPercentage(percentage: number): {
  valid: boolean;
  message?: string;
} {
  const p = safeNumber(percentage);
  if (p < 0) return { valid: false, message: "Margin cannot be negative." };
  if (p >= 100)
    return {
      valid: false,
      message: "Margin must be less than 100%. A 100% margin is mathematically invalid.",
    };
  return { valid: true };
}

export function validateMarkupPercentage(percentage: number): {
  valid: boolean;
  message?: string;
} {
  const p = safeNumber(percentage);
  if (p < 0) return { valid: false, message: "Markup cannot be negative." };
  return { valid: true };
}

/** Line Cost = Quantity × Unit Cost */
export function calculateLineCost(quantity: number, unitCost: number): number {
  return roundMoney(clampNonNegative(quantity) * clampNonNegative(unitCost));
}

/**
 * Gross Margin: Client Price = Cost ÷ (1 − Margin%)
 * Markup: Client Price = Cost × (1 + Markup%)
 */
export function applyPricing(
  cost: number,
  method: PricingMethod,
  percentage: number
): number {
  const c = clampNonNegative(cost);
  const p = safeNumber(percentage) / 100;

  if (method === "margin") {
    if (p >= 1) return c; // invalid — caller should block
    if (p <= 0) return roundMoney(c);
    return roundMoney(c / (1 - p));
  }

  // markup
  return roundMoney(c * (1 + Math.max(0, p)));
}

export function getEffectivePricing(
  item: QuoteLineItem,
  quoteMethod: PricingMethod,
  quotePercentage: number
): { method: PricingMethod; percentage: number } {
  return {
    method: item.pricingOverride ?? quoteMethod,
    percentage: item.percentageOverride ?? quotePercentage,
  };
}

/** Client-facing line amount before GST considerations (ex-GST selling price) */
export function calculateLineClientPriceExGst(
  item: QuoteLineItem,
  quoteMethod: PricingMethod,
  quotePercentage: number
): number {
  if (item.fixedClientPrice != null && Number.isFinite(item.fixedClientPrice)) {
    // Fixed override is treated as exclusive of GST for consistency
    return roundMoney(clampNonNegative(item.fixedClientPrice));
  }

  const cost = calculateLineCost(item.quantity, item.unitCost);
  const { method, percentage } = getEffectivePricing(
    item,
    quoteMethod,
    quotePercentage
  );
  return applyPricing(cost, method, percentage);
}

export interface LineGstBreakdown {
  exGst: number;
  gst: number;
  incGst: number;
}

/**
 * Convert a client line price into GST components based on treatment.
 * - exclusive: price is ex-GST; GST = price × rate
 * - inclusive: price includes GST; extract GST
 * - free: no GST
 */
export function splitGst(
  amount: number,
  treatment: GstTreatment,
  gstRate: number
): LineGstBreakdown {
  const a = roundMoney(clampNonNegative(amount));
  const rate = clampNonNegative(gstRate);

  if (treatment === "free" || rate === 0) {
    return { exGst: a, gst: 0, incGst: a };
  }

  if (treatment === "inclusive") {
    const exGst = roundMoney(a / (1 + rate / 100));
    const gst = roundMoney(a - exGst);
    return { exGst, gst, incGst: a };
  }

  // exclusive
  const gst = roundMoney(a * (rate / 100));
  return { exGst: a, gst, incGst: roundMoney(a + gst) };
}

export interface QuoteTotals {
  totalCost: number;
  tradeCost: number;
  materialCost: number;
  labourCost: number;
  allowanceCost: number;
  otherCost: number;
  subtotalExGst: number;
  gst: number;
  totalIncGst: number;
  grossProfit: number;
  effectiveMarginPercent: number;
  pricingMethod: PricingMethod;
  pricingPercentage: number;
  visibleLineCount: number;
}

export function calculateQuoteTotals(
  quote: Pick<Quote, "lineItems" | "pricingMethod" | "pricingPercentage">,
  gstRate: number
): QuoteTotals {
  let tradeCost = 0;
  let materialCost = 0;
  let labourCost = 0;
  let allowanceCost = 0;
  let otherCost = 0;

  let subtotalExGst = 0;
  let gst = 0;
  let visibleLineCount = 0;

  for (const item of quote.lineItems) {
    const cost = calculateLineCost(item.quantity, item.unitCost);

    switch (item.category) {
      case "trade":
      case "subcontractor":
        tradeCost = roundMoney(tradeCost + cost);
        break;
      case "material":
        materialCost = roundMoney(materialCost + cost);
        break;
      case "labour":
        labourCost = roundMoney(labourCost + cost);
        break;
      case "allowance":
        allowanceCost = roundMoney(allowanceCost + cost);
        break;
      default:
        otherCost = roundMoney(otherCost + cost);
    }

    if (!item.clientVisible) continue;

    visibleLineCount += 1;
    const clientEx = calculateLineClientPriceExGst(
      item,
      quote.pricingMethod,
      quote.pricingPercentage
    );

    // For GST-inclusive treatment, clientEx is treated as the inclusive amount
    // when fixedClientPrice is set as inclusive-style; otherwise calculate from ex.
    // Spec: support GST inclusive/exclusive/free per line.
    // Our calculated price from margin/markup is always ex-GST base.
    // If treatment is inclusive, we treat the calculated/fixed amount as GST-inclusive.
    const breakdown =
      item.gstTreatment === "inclusive"
        ? splitGst(clientEx, "inclusive", gstRate)
        : splitGst(clientEx, item.gstTreatment, gstRate);

    subtotalExGst = roundMoney(subtotalExGst + breakdown.exGst);
    gst = roundMoney(gst + breakdown.gst);
  }

  const totalCost = roundMoney(
    tradeCost + materialCost + labourCost + allowanceCost + otherCost
  );
  const totalIncGst = roundMoney(subtotalExGst + gst);
  const grossProfit = roundMoney(subtotalExGst - totalCost);
  const effectiveMarginPercent =
    subtotalExGst > 0
      ? roundMoney((grossProfit / subtotalExGst) * 100)
      : 0;

  return {
    totalCost,
    tradeCost,
    materialCost,
    labourCost,
    allowanceCost,
    otherCost,
    subtotalExGst,
    gst,
    totalIncGst,
    grossProfit,
    effectiveMarginPercent,
    pricingMethod: quote.pricingMethod,
    pricingPercentage: quote.pricingPercentage,
    visibleLineCount,
  };
}

export function formatAud(amount: number): string {
  const n = roundMoney(safeNumber(amount));
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
  }).format(n);
}

export function formatPercent(value: number, digits = 1): string {
  const n = safeNumber(value);
  return `${n.toFixed(digits)}%`;
}
