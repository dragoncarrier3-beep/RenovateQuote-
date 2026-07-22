"use client";

import { pdf } from "@react-pdf/renderer";
import { QuotePdfDocument } from "@/components/pdf/quote-pdf";
import type { BusinessSettings, Client, Quote } from "@/lib/types";
import { calculateQuoteTotals } from "@/lib/calculations";

export async function downloadQuotePdf(
  quote: Quote,
  client: Client | null,
  settings: BusinessSettings
) {
  const totals = calculateQuoteTotals(quote, settings.defaultGstRate);
  const blob = await pdf(
    <QuotePdfDocument
      quote={quote}
      client={client}
      settings={settings}
      totals={totals}
    />
  ).toBlob();

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${quote.quoteNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return totals.totalIncGst;
}

export async function openQuotePdfPreview(
  quote: Quote,
  client: Client | null,
  settings: BusinessSettings
) {
  const totals = calculateQuoteTotals(quote, settings.defaultGstRate);
  const blob = await pdf(
    <QuotePdfDocument
      quote={quote}
      client={client}
      settings={settings}
      totals={totals}
    />
  ).toBlob();
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  return totals.totalIncGst;
}
