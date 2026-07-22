"use client";

import type { BusinessSettings, Client, Quote } from "@/lib/types";
import type { QuoteTotals } from "@/lib/calculations";
import {
  calculateLineClientPriceExGst,
  formatAud,
  splitGst,
} from "@/lib/calculations";
import { clientFullName, formatAddress, formatDateAU } from "@/lib/format";

interface Props {
  quote: Quote;
  client: Client | null;
  settings: BusinessSettings;
  totals: QuoteTotals;
}

export function ClientQuotePreview({
  quote,
  client,
  settings,
  totals,
}: Props) {
  const visible = [...quote.lineItems]
    .filter((l) => l.clientVisible)
    .sort((a, b) => a.order - b.order);

  const allowances = visible.filter(
    (l) => l.category === "allowance" || l.type === "allowance"
  );

  return (
    <div className="rq-card overflow-hidden">
      <div
        className="h-2"
        style={{ backgroundColor: settings.pdfAccentColour || "#a67c2d" }}
      />
      <div className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:justify-between">
          <div>
            {settings.logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logoDataUrl}
                alt=""
                className="mb-3 h-14 object-contain"
              />
            ) : null}
            <h2 className="font-[family-name:var(--font-display)] text-2xl">
              {settings.businessName}
            </h2>
            <p className="mt-1 text-sm text-[var(--rq-muted)]">
              ABN {settings.abn}
            </p>
            <p className="text-sm text-[var(--rq-muted)]">
              {[settings.address, settings.suburb, settings.state, settings.postcode]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-sm text-[var(--rq-muted)]">
              {settings.phone}
              {settings.email ? ` · ${settings.email}` : ""}
            </p>
          </div>
          <div className="sm:text-right">
            <p
              className="text-sm font-semibold tracking-wide"
              style={{ color: settings.pdfAccentColour }}
            >
              QUOTE
            </p>
            <p className="mt-1 text-xl font-semibold">{quote.quoteNumber}</p>
            <p className="text-sm text-[var(--rq-muted)]">
              Issue {formatDateAU(quote.issueDate)}
            </p>
            <p className="text-sm text-[var(--rq-muted)]">
              Valid until {formatDateAU(quote.expiryDate)}
            </p>
          </div>
        </div>

        <div className="grid gap-4 border-y border-[var(--rq-border)] py-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--rq-muted)]">
              Client
            </p>
            <p className="font-medium">{clientFullName(client)}</p>
            <p className="text-sm text-[var(--rq-muted)]">{client?.email}</p>
            <p className="text-sm text-[var(--rq-muted)]">{client?.phone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--rq-muted)]">
              Project
            </p>
            <p className="font-medium">{quote.projectTitle}</p>
            <p className="text-sm">{quote.projectType}</p>
            <p className="text-sm text-[var(--rq-muted)]">
              {formatAddress(quote) || "Address to be confirmed"}
            </p>
          </div>
        </div>

        <section>
          <h3 className="mb-3 text-lg font-semibold text-[var(--rq-navy)]">
            Scope of work
          </h3>
          <div className="space-y-3">
            {[...quote.scopeSections]
              .sort((a, b) => a.order - b.order)
              .map((s) => (
                <div key={s.id}>
                  <p className="font-medium">{s.title}</p>
                  <p className="text-sm text-[var(--rq-muted)]">
                    {s.clientDescription}
                  </p>
                </div>
              ))}
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-lg font-semibold text-[var(--rq-navy)]">
            Pricing
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-[var(--rq-warm)]">
                <tr>
                  <th className="px-3 py-2 font-medium">Description</th>
                  <th className="px-3 py-2 font-medium text-right">Qty</th>
                  <th className="px-3 py-2 font-medium text-right">Unit</th>
                  <th className="px-3 py-2 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rq-border)]">
                {visible.map((item) => {
                  const ex = calculateLineClientPriceExGst(
                    item,
                    quote.pricingMethod,
                    quote.pricingPercentage
                  );
                  const breakdown =
                    item.gstTreatment === "inclusive"
                      ? splitGst(ex, "inclusive", settings.defaultGstRate)
                      : splitGst(ex, item.gstTreatment, settings.defaultGstRate);
                  return (
                    <tr key={item.id}>
                      <td className="px-3 py-2">
                        <p className="font-medium">{item.name}</p>
                        {item.description ? (
                          <p className="text-xs text-[var(--rq-muted)]">
                            {item.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-2 text-right">{item.unit}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatAud(breakdown.exGst)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Subtotal (ex GST)</span>
              <span className="tabular-nums">
                {formatAud(totals.subtotalExGst)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>GST ({settings.defaultGstRate}%)</span>
              <span className="tabular-nums">{formatAud(totals.gst)}</span>
            </div>
            <div
              className="flex justify-between border-t pt-2 text-base font-semibold"
              style={{ borderColor: settings.pdfAccentColour }}
            >
              <span>Total including GST</span>
              <span className="tabular-nums">
                {formatAud(totals.totalIncGst)}
              </span>
            </div>
          </div>
        </section>

        {allowances.length > 0 ? (
          <section>
            <h3 className="mb-2 text-lg font-semibold text-[var(--rq-navy)]">
              Allowances
            </h3>
            <p className="mb-3 text-sm text-[var(--rq-muted)]">
              Differences between an allowance and the final selected product
              price may become a variation requiring written approval.
            </p>
            <ul className="space-y-2 text-sm">
              {allowances.map((a) => (
                <li key={a.id}>
                  <span className="font-medium">{a.name}</span>
                  {" — "}
                  {a.allowanceExplanation || a.description}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {(
          [
            ["Exclusions", quote.exclusions],
            ["Assumptions", quote.assumptions],
            ["Payment schedule", quote.paymentSchedule],
            ["Terms and conditions", quote.terms],
          ] as const
        ).map(([title, body]) => (
          <section key={title}>
            <h3 className="mb-2 text-lg font-semibold text-[var(--rq-navy)]">
              {title}
            </h3>
            <div className="whitespace-pre-wrap text-sm text-[var(--rq-muted)]">
              {body}
            </div>
          </section>
        ))}

        <section className="rounded-lg border border-[var(--rq-border)] p-4">
          <h3 className="font-semibold">Client acceptance</h3>
          <p className="mt-2 text-sm text-[var(--rq-muted)]">
            I accept this quote ({quote.quoteNumber}) for the total of{" "}
            {formatAud(totals.totalIncGst)} including GST.
          </p>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <p>Name: ______________________________</p>
            <p>Date: ______________________________</p>
            <p className="sm:col-span-2">
              Signature: ____________________________________________
            </p>
          </div>
        </section>

        <p className="text-xs text-[var(--rq-muted)]">
          Internal costs, margins, supplier pricing and profit figures are never
          shown on this client preview or PDF.
        </p>
      </div>
    </div>
  );
}
