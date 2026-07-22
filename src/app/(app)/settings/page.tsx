"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import type { PricingMethod } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { validateMarginPercentage } from "@/lib/calculations";

export default function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetToSeed = useAppStore((s) => s.resetToSeed);
  const [form, setForm] = useState(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function save() {
    if (form.defaultPricingMethod === "margin") {
      const check = validateMarginPercentage(form.defaultPricingPercentage);
      if (!check.valid) {
        toast.error(check.message);
        return;
      }
    }
    if (form.defaultGstRate < 0 || form.defaultGstRate > 100) {
      toast.error("GST rate must be between 0 and 100.");
      return;
    }
    if (!form.businessName.trim()) {
      toast.error("Business name is required.");
      return;
    }
    updateSettings(form);
    toast.success("Business settings saved. New quotes and PDFs will use these details.");
  }

  function onLogoChange(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file for the logo.");
      return;
    }
    if (file.size > 2_000_000) {
      toast.error("Logo must be under 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      set("logoDataUrl", String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          Business Settings
        </h1>
        <p className="mt-1 text-[var(--rq-muted)]">
          Branding, defaults, and document content — no coding required
        </p>
      </div>

      <section className="rq-card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Business details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="rq-label">Business name</label>
            <input
              className="rq-input"
              value={form.businessName}
              onChange={(e) => set("businessName", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">ABN</label>
            <input
              className="rq-input"
              value={form.abn}
              onChange={(e) => set("abn", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">Phone</label>
            <input
              className="rq-input"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">Email</label>
            <input
              className="rq-input"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">Website</label>
            <input
              className="rq-input"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="rq-label">Address</label>
            <input
              className="rq-input"
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">Suburb</label>
            <input
              className="rq-input"
              value={form.suburb}
              onChange={(e) => set("suburb", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">State</label>
            <input
              className="rq-input"
              value={form.state}
              onChange={(e) => set("state", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">Postcode</label>
            <input
              className="rq-input"
              value={form.postcode}
              onChange={(e) => set("postcode", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">PDF accent colour</label>
            <input
              type="color"
              className="h-10 w-full cursor-pointer rounded-lg border border-[var(--rq-border)]"
              value={form.pdfAccentColour}
              onChange={(e) => set("pdfAccentColour", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="rq-label">Logo</label>
            <input
              type="file"
              accept="image/*"
              className="rq-input"
              onChange={(e) => onLogoChange(e.target.files?.[0] || null)}
            />
            {form.logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.logoDataUrl}
                alt="Business logo"
                className="mt-3 h-16 object-contain"
              />
            ) : (
              <p className="mt-2 text-xs text-[var(--rq-muted)]">
                Optional. Appears on client PDFs.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="rq-card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Pricing defaults</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="rq-label">Default pricing method</label>
            <select
              className="rq-select"
              value={form.defaultPricingMethod}
              onChange={(e) =>
                set("defaultPricingMethod", e.target.value as PricingMethod)
              }
            >
              <option value="margin">Gross Margin</option>
              <option value="markup">Markup on Cost</option>
            </select>
          </div>
          <div>
            <label className="rq-label">
              Default {form.defaultPricingMethod === "margin" ? "margin" : "markup"} %
            </label>
            <input
              type="number"
              min={0}
              max={form.defaultPricingMethod === "margin" ? 99.99 : 1000}
              step="0.1"
              className="rq-input"
              value={form.defaultPricingPercentage}
              onChange={(e) =>
                set("defaultPricingPercentage", Number(e.target.value))
              }
            />
          </div>
          <div>
            <label className="rq-label">Default GST rate %</label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              className="rq-input"
              value={form.defaultGstRate}
              onChange={(e) => set("defaultGstRate", Number(e.target.value))}
            />
          </div>
          <div>
            <label className="rq-label">Quote validity (days)</label>
            <input
              type="number"
              min={1}
              className="rq-input"
              value={form.quoteValidityDays}
              onChange={(e) =>
                set("quoteValidityDays", Number(e.target.value) || 30)
              }
            />
          </div>
          <div>
            <label className="rq-label">Quote number prefix</label>
            <input
              className="rq-input"
              value={form.quoteNumberPrefix}
              onChange={(e) => set("quoteNumberPrefix", e.target.value)}
            />
          </div>
          <div>
            <label className="rq-label">Next quote sequence</label>
            <input
              type="number"
              min={1}
              className="rq-input"
              value={form.nextQuoteSequence}
              onChange={(e) =>
                set("nextQuoteSequence", Number(e.target.value) || 1)
              }
            />
          </div>
        </div>
        <p className="rounded-lg bg-[var(--rq-warm)] px-3 py-2 text-xs text-[var(--rq-muted)]">
          Gross Margin and Markup are different. Margin 30% on $10,000 = $14,285.71.
          Markup 30% on $10,000 = $13,000.
        </p>
      </section>

      <section className="rq-card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Default document content</h2>
        {(
          [
            ["defaultPaymentSchedule", "Payment schedule"],
            ["defaultExclusions", "Exclusions"],
            ["defaultAssumptions", "Assumptions"],
            ["defaultTerms", "Terms and conditions"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label className="rq-label">{label}</label>
            <textarea
              className="rq-textarea min-h-[120px]"
              value={form[key]}
              onChange={(e) => set(key, e.target.value)}
            />
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <Button className="h-11 bg-[var(--rq-navy)]" onClick={save}>
          Save settings
        </Button>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => {
            if (
              confirm(
                "Reset all demo data to the original sample? This replaces clients, quotes, price list and settings in this browser."
              )
            ) {
              resetToSeed();
              setForm(useAppStore.getState().settings);
              toast.success("Demo data restored.");
            }
          }}
        >
          Reset demo data
        </Button>
      </div>
    </div>
  );
}
