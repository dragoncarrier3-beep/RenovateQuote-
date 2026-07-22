import { calculateQuoteTotals } from "./calculations";
import type { BusinessSettings, Client, Quote } from "./types";
import { clientFullName, formatAddress, formatDateAU } from "./format";

export interface PdfPayload {
  quote: Quote;
  client: Client | null;
  settings: BusinessSettings;
  totals: ReturnType<typeof calculateQuoteTotals>;
}

export function buildPdfPayload(
  quote: Quote,
  client: Client | null,
  settings: BusinessSettings
): PdfPayload {
  return {
    quote,
    client,
    settings,
    totals: calculateQuoteTotals(quote, settings.defaultGstRate),
  };
}

export function getClientFacingLines(quote: Quote) {
  return [...quote.lineItems]
    .filter((l) => l.clientVisible)
    .sort((a, b) => a.order - b.order);
}

export function getAllowances(quote: Quote) {
  return getClientFacingLines(quote).filter(
    (l) => l.category === "allowance" || l.type === "allowance"
  );
}

export { clientFullName, formatAddress, formatDateAU };
