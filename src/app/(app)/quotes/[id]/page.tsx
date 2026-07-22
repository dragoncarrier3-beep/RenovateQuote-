"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  Plus,
  Trash2,
  Save,
  Download,
  Eye,
  Copy,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore, createEmptyLineItem, createLineFromPriceList, createScopeSection } from "@/lib/store";
import {
  calculateLineClientPriceExGst,
  calculateLineCost,
  calculateQuoteTotals,
  formatAud,
  formatPercent,
  validateMarginPercentage,
} from "@/lib/calculations";
import { clientFullName, formatDateAU } from "@/lib/format";
import {
  COST_CATEGORIES,
  DEFAULT_SCOPE_TEMPLATES,
  LINE_ITEM_TYPES,
  PROJECT_TYPES,
  QUOTE_STATUSES,
  UNITS,
  type GstTreatment,
  type LineItemCategory,
  type LineItemType,
  type PricingMethod,
  type ProjectType,
  type Quote,
  type QuoteLineItem,
  type QuoteStatus,
  type UnitType,
  type CostCategory,
} from "@/lib/types";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { downloadQuotePdf, openQuotePdfPreview } from "@/lib/pdf-actions";
import { ClientQuotePreview } from "@/components/quote/client-preview";

const STEPS = [
  "Client & Project",
  "Scope of Work",
  "Costing",
  "Summary",
] as const;

export default function QuoteEditorPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const quotes = useAppStore((s) => s.quotes);
  const clients = useAppStore((s) => s.clients);
  const priceList = useAppStore((s) => s.priceList);
  const settings = useAppStore((s) => s.settings);
  const updateQuote = useAppStore((s) => s.updateQuote);
  const addClient = useAppStore((s) => s.addClient);
  const duplicateQuote = useAppStore((s) => s.duplicateQuote);
  const setQuoteStatus = useAppStore((s) => s.setQuoteStatus);

  const quote = quotes.find((q) => q.id === id);
  const [step, setStep] = useState(0);
  const [view, setView] = useState<"internal" | "client">("internal");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline">("saved");
  const [pdfBusy, setPdfBusy] = useState(false);
  const draftRef = useRef<Quote | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (quote) draftRef.current = quote;
  }, [quote]);

  const persist = useCallback(
    (patch: Partial<Quote>) => {
      if (!quote) return;
      setSaveState("saving");
      const next = { ...quote, ...patch };
      draftRef.current = next;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        try {
          updateQuote(quote.id, patch);
          setSaveState(navigator.onLine ? "saved" : "offline");
          if (!navigator.onLine) {
            localStorage.setItem(
              `renovatequote-offline-${quote.id}`,
              JSON.stringify(draftRef.current)
            );
          }
        } catch {
          setSaveState("offline");
          localStorage.setItem(
            `renovatequote-offline-${quote.id}`,
            JSON.stringify(draftRef.current)
          );
          toast.message("Saved locally. Will sync when connection returns.");
        }
      }, 350);
    },
    [quote, updateQuote]
  );

  useEffect(() => {
    function onOnline() {
      const raw = localStorage.getItem(`renovatequote-offline-${id}`);
      if (raw) {
        try {
          const data = JSON.parse(raw) as Quote;
          updateQuote(id, data);
          localStorage.removeItem(`renovatequote-offline-${id}`);
          toast.success("Offline changes restored.");
          setSaveState("saved");
        } catch {
          /* ignore */
        }
      }
    }
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [id, updateQuote]);

  const client = clients.find((c) => c.id === quote?.clientId) || null;
  const totals = useMemo(
    () =>
      quote
        ? calculateQuoteTotals(quote, settings.defaultGstRate)
        : null,
    [quote, settings.defaultGstRate]
  );

  if (!quote || !totals) {
    return (
      <div className="space-y-4">
        <p className="text-[var(--rq-muted)]">
          This quote could not be found. It may have been deleted.
        </p>
        <Button variant="outline" onClick={() => router.push("/quotes")}>
          Back to quotes
        </Button>
      </div>
    );
  }

  function updateField<K extends keyof Quote>(key: K, value: Quote[K]) {
    persist({ [key]: value } as Partial<Quote>);
  }

  function updateLines(lineItems: QuoteLineItem[]) {
    persist({ lineItems });
  }

  function updateLine(lineId: string, patch: Partial<QuoteLineItem>) {
    updateLines(
      quote!.lineItems.map((l) => (l.id === lineId ? { ...l, ...patch } : l))
    );
  }

  function validatePricing(): boolean {
    if (quote!.pricingMethod === "margin") {
      const check = validateMarginPercentage(quote!.pricingPercentage);
      if (!check.valid) {
        toast.error(check.message);
        return false;
      }
    }
    if (quote!.pricingPercentage < 0) {
      toast.error("Percentage cannot be negative.");
      return false;
    }
    return true;
  }

  async function handlePdf(action: "download" | "preview" | "print") {
    if (!validatePricing()) return;
    if (!quote!.clientId) {
      toast.error("Select a client before generating the PDF.");
      setStep(0);
      return;
    }
    setPdfBusy(true);
    try {
      if (action === "download") {
        const total = await downloadQuotePdf(quote!, client, settings);
        if (total !== totals!.totalIncGst) {
          toast.error("PDF total mismatch detected. Please regenerate.");
        } else {
          toast.success("PDF downloaded.");
        }
      } else {
        await openQuotePdfPreview(quote!, client, settings);
        if (action === "print") {
          toast.message("Use your browser print dialog on the opened PDF.");
        }
      }
    } catch {
      toast.error("PDF generation failed. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="space-y-2">
          <button
            onClick={() => router.push("/quotes")}
            className="inline-flex items-center gap-1 text-sm text-[var(--rq-muted)] hover:text-[var(--rq-charcoal)]"
          >
            <ArrowLeft className="h-4 w-4" />
            All quotes
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl">
              {quote.quoteNumber}
            </h1>
            <StatusBadge status={quote.status} />
            <span className="text-sm text-[var(--rq-muted)]">v{quote.version}</span>
          </div>
          <p className="text-sm text-[var(--rq-muted)]">
            {quote.projectTitle || "Untitled project"} ·{" "}
            {clientFullName(client)} ·{" "}
            {saveState === "saving"
              ? "Saving…"
              : saveState === "offline"
                ? "Saved offline"
                : "All changes saved"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className="rq-select w-auto"
            value={quote.status}
            onChange={(e) =>
              setQuoteStatus(quote.id, e.target.value as QuoteStatus)
            }
          >
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            onClick={() => {
              persist({});
              toast.success("Draft saved.");
            }}
          >
            <Save className="h-4 w-4" />
            Save
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const newId = duplicateQuote(quote.id);
              if (newId) {
                toast.success("Quote duplicated.");
                router.push(`/quotes/${newId}`);
              }
            }}
          >
            <Copy className="h-4 w-4" />
            Duplicate
          </Button>
          <Button
            variant="outline"
            disabled={pdfBusy}
            onClick={() => handlePdf("preview")}
          >
            <Eye className="h-4 w-4" />
            Preview PDF
          </Button>
          <Button
            variant="outline"
            disabled={pdfBusy}
            onClick={() => handlePdf("print")}
          >
            <Printer className="h-4 w-4" />
            Print
          </Button>
          <Button
            className="bg-[var(--rq-navy)]"
            disabled={pdfBusy}
            onClick={() => handlePdf("download")}
          >
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <button
            key={label}
            onClick={() => setStep(i)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              step === i
                ? "bg-[var(--rq-navy)] text-white"
                : "bg-white text-[var(--rq-charcoal)] border border-[var(--rq-border)]"
            }`}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>

      {step === 3 ? (
        <div className="flex gap-2 rounded-lg bg-white p-1 border border-[var(--rq-border)] w-fit">
          <button
            className={`rounded-md px-3 py-1.5 text-sm ${
              view === "internal" ? "bg-[var(--rq-navy)] text-white" : ""
            }`}
            onClick={() => setView("internal")}
          >
            Internal Cost View
          </button>
          <button
            className={`rounded-md px-3 py-1.5 text-sm ${
              view === "client" ? "bg-[var(--rq-navy)] text-white" : ""
            }`}
            onClick={() => setView("client")}
          >
            Client Quote Preview
          </button>
        </div>
      ) : null}

      {step === 0 ? (
        <StepClientProject
          quote={quote}
          clients={clients.filter((c) => !c.archived)}
          onChange={persist}
          onAddClient={(data) => {
            const newId = addClient(data);
            persist({
              clientId: newId,
              projectAddress: data.projectAddress,
              suburb: data.suburb,
              state: data.state,
              postcode: data.postcode,
            });
            toast.success("Client added and selected.");
          }}
        />
      ) : null}

      {step === 1 ? (
        <StepScope quote={quote} onChange={persist} />
      ) : null}

      {step === 2 ? (
        <StepCosting
          quote={quote}
          priceList={priceList.filter((p) => p.active)}
          gstRate={settings.defaultGstRate}
          totals={totals}
          onChange={persist}
          updateLine={updateLine}
          updateLines={updateLines}
        />
      ) : null}

      {step === 3 ? (
        view === "internal" ? (
          <InternalSummary quote={quote} totals={totals} gstRate={settings.defaultGstRate} />
        ) : (
          <ClientQuotePreview
            quote={quote}
            client={client}
            settings={settings}
            totals={totals}
          />
        )
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rq-border)] pt-4">
        <Button
          variant="outline"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          Back
        </Button>
        <div className="text-sm text-[var(--rq-muted)]">
          Client total:{" "}
          <span className="font-semibold text-[var(--rq-charcoal)]">
            {formatAud(totals.totalIncGst)}
          </span>
          {" · "}
          Updated {formatDateAU(quote.updatedAt)}
        </div>
        {step < STEPS.length - 1 ? (
          <Button
            className="bg-[var(--rq-navy)]"
            onClick={() => {
              if (step === 0 && !quote.clientId) {
                toast.error("Please select or add a client before continuing.");
                return;
              }
              if (step === 0 && !quote.projectTitle.trim()) {
                toast.error("Please enter a project title.");
                return;
              }
              if (step === 2 && !validatePricing()) return;
              setStep((s) => s + 1);
            }}
          >
            Continue
          </Button>
        ) : (
          <Button
            className="bg-[var(--rq-navy)]"
            onClick={() => {
              if (!validatePricing()) return;
              setQuoteStatus(quote.id, "Ready to Send");
              toast.success("Quote marked Ready to Send.");
            }}
          >
            Mark Ready to Send
          </Button>
        )}
      </div>
    </div>
  );
}

function StepClientProject({
  quote,
  clients,
  onChange,
  onAddClient,
}: {
  quote: Quote;
  clients: ReturnType<typeof useAppStore.getState>["clients"];
  onChange: (p: Partial<Quote>) => void;
  onAddClient: (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    projectAddress: string;
    suburb: string;
    state: string;
    postcode: string;
    notes: string;
  }) => void;
}) {
  const [showNew, setShowNew] = useState(false);
  const [newClient, setNewClient] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    projectAddress: "",
    suburb: "",
    state: "NSW",
    postcode: "",
    notes: "",
  });

  return (
    <div className="rq-card space-y-4 p-5">
      <h2 className="text-lg font-semibold">Client and project</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="rq-label">Select existing client</label>
          <select
            className="rq-select"
            value={quote.clientId}
            onChange={(e) => {
              const c = clients.find((x) => x.id === e.target.value);
              onChange({
                clientId: e.target.value,
                ...(c
                  ? {
                      projectAddress: c.projectAddress || quote.projectAddress,
                      suburb: c.suburb || quote.suburb,
                      state: c.state || quote.state,
                      postcode: c.postcode || quote.postcode,
                    }
                  : {}),
              });
            }}
          >
            <option value="">Choose a client…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {clientFullName(c)} — {c.suburb}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="mt-2 text-sm font-medium text-[var(--rq-navy)]"
            onClick={() => setShowNew((v) => !v)}
          >
            {showNew ? "Hide new client form" : "+ Add new client"}
          </button>
        </div>

        {showNew ? (
          <div className="sm:col-span-2 grid gap-3 rounded-lg border border-dashed border-[var(--rq-border)] p-4 sm:grid-cols-2">
            {(
              [
                ["firstName", "First name"],
                ["lastName", "Last name"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["projectAddress", "Project address"],
                ["suburb", "Suburb"],
                ["state", "State"],
                ["postcode", "Postcode"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="rq-label">{label}</label>
                <input
                  className="rq-input"
                  value={newClient[key]}
                  onChange={(e) =>
                    setNewClient((f) => ({ ...f, [key]: e.target.value }))
                  }
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <Button
                onClick={() => {
                  if (!newClient.firstName || !newClient.lastName) {
                    toast.error("First and last name are required.");
                    return;
                  }
                  onAddClient(newClient);
                  setShowNew(false);
                }}
              >
                Save and select client
              </Button>
            </div>
          </div>
        ) : null}

        <div>
          <label className="rq-label">Project title</label>
          <input
            className="rq-input"
            value={quote.projectTitle}
            onChange={(e) => onChange({ projectTitle: e.target.value })}
          />
        </div>
        <div>
          <label className="rq-label">Project type</label>
          <select
            className="rq-select"
            value={quote.projectType}
            onChange={(e) =>
              onChange({ projectType: e.target.value as ProjectType })
            }
          >
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="rq-label">Project address</label>
          <input
            className="rq-input"
            value={quote.projectAddress}
            onChange={(e) => onChange({ projectAddress: e.target.value })}
          />
        </div>
        <div>
          <label className="rq-label">Suburb</label>
          <input
            className="rq-input"
            value={quote.suburb}
            onChange={(e) => onChange({ suburb: e.target.value })}
          />
        </div>
        <div>
          <label className="rq-label">State</label>
          <input
            className="rq-input"
            value={quote.state}
            onChange={(e) => onChange({ state: e.target.value })}
          />
        </div>
        <div>
          <label className="rq-label">Postcode</label>
          <input
            className="rq-input"
            value={quote.postcode}
            onChange={(e) => onChange({ postcode: e.target.value })}
          />
        </div>
        <div>
          <label className="rq-label">Quote issue date</label>
          <input
            type="date"
            className="rq-input"
            value={quote.issueDate}
            onChange={(e) => onChange({ issueDate: e.target.value })}
          />
        </div>
        <div>
          <label className="rq-label">Quote expiry date</label>
          <input
            type="date"
            className="rq-input"
            value={quote.expiryDate}
            onChange={(e) => onChange({ expiryDate: e.target.value })}
          />
        </div>
        <div>
          <label className="rq-label">Expected project duration</label>
          <input
            className="rq-input"
            value={quote.expectedDuration}
            onChange={(e) => onChange({ expectedDuration: e.target.value })}
            placeholder="e.g. 3–4 weeks"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="rq-label">Internal project notes</label>
          <textarea
            className="rq-textarea"
            value={quote.internalNotes}
            onChange={(e) => onChange({ internalNotes: e.target.value })}
            placeholder="Not shown on the client PDF"
          />
        </div>
      </div>
    </div>
  );
}

function StepScope({
  quote,
  onChange,
}: {
  quote: Quote;
  onChange: (p: Partial<Quote>) => void;
}) {
  const sections = [...quote.scopeSections].sort((a, b) => a.order - b.order);

  function setSections(next: typeof sections) {
    onChange({
      scopeSections: next.map((s, i) => ({ ...s, order: i })),
    });
  }

  return (
    <div className="space-y-4">
      <div className="rq-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Scope of work</h2>
          <div className="flex flex-wrap gap-2">
            <select
              className="rq-select w-auto"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                setSections([
                  ...sections,
                  createScopeSection(e.target.value, sections.length),
                ]);
                e.target.value = "";
              }}
            >
              <option value="">Add from template…</option>
              {DEFAULT_SCOPE_TEMPLATES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              onClick={() =>
                setSections([
                  ...sections,
                  createScopeSection("New section", sections.length),
                ])
              }
            >
              <Plus className="h-4 w-4" />
              Add section
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          {sections.map((section, index) => (
            <div
              key={section.id}
              className="rounded-lg border border-[var(--rq-border)] p-4"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <input
                  className="rq-input flex-1"
                  value={section.title}
                  onChange={(e) =>
                    setSections(
                      sections.map((s) =>
                        s.id === section.id
                          ? { ...s, title: e.target.value }
                          : s
                      )
                    )
                  }
                />
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={index === 0}
                  onClick={() => {
                    const next = [...sections];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    setSections(next);
                  }}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={index === sections.length - 1}
                  onClick={() => {
                    const next = [...sections];
                    [next[index + 1], next[index]] = [next[index], next[index + 1]];
                    setSections(next);
                  }}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    setSections(sections.filter((s) => s.id !== section.id))
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <label className="rq-label">Client-facing description</label>
              <textarea
                className="rq-textarea mb-3"
                value={section.clientDescription}
                onChange={(e) =>
                  setSections(
                    sections.map((s) =>
                      s.id === section.id
                        ? { ...s, clientDescription: e.target.value }
                        : s
                    )
                  )
                }
              />
              <label className="rq-label">Internal note (hidden from client)</label>
              <textarea
                className="rq-textarea"
                value={section.internalNote}
                onChange={(e) =>
                  setSections(
                    sections.map((s) =>
                      s.id === section.id
                        ? { ...s, internalNote: e.target.value }
                        : s
                    )
                  )
                }
              />
            </div>
          ))}
          {sections.length === 0 ? (
            <p className="text-sm text-[var(--rq-muted)]">
              No scope sections yet. Add templates or create a custom section.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StepCosting({
  quote,
  priceList,
  gstRate,
  totals,
  onChange,
  updateLine,
  updateLines,
}: {
  quote: Quote;
  priceList: ReturnType<typeof useAppStore.getState>["priceList"];
  gstRate: number;
  totals: ReturnType<typeof calculateQuoteTotals>;
  onChange: (p: Partial<Quote>) => void;
  updateLine: (id: string, patch: Partial<QuoteLineItem>) => void;
  updateLines: (items: QuoteLineItem[]) => void;
}) {
  const lines = [...quote.lineItems].sort((a, b) => a.order - b.order);
  const [priceListId, setPriceListId] = useState("");

  const marginInvalid =
    quote.pricingMethod === "margin" && quote.pricingPercentage >= 100;

  return (
    <div className="space-y-4">
      <div className="rq-card p-5">
        <h2 className="mb-4 text-lg font-semibold">Margin / markup</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="rq-label">Pricing method</label>
            <select
              className="rq-select"
              value={quote.pricingMethod}
              onChange={(e) =>
                onChange({ pricingMethod: e.target.value as PricingMethod })
              }
            >
              <option value="margin">Gross Margin</option>
              <option value="markup">Markup on Cost</option>
            </select>
          </div>
          <div>
            <label className="rq-label">
              Quote {quote.pricingMethod === "margin" ? "margin" : "markup"} %
            </label>
            <input
              type="number"
              min={0}
              max={quote.pricingMethod === "margin" ? 99.99 : 1000}
              step="0.1"
              className="rq-input"
              value={quote.pricingPercentage}
              onChange={(e) =>
                onChange({ pricingPercentage: Number(e.target.value) })
              }
            />
          </div>
          <div className="rounded-lg bg-[var(--rq-warm)] px-3 py-2 text-xs text-[var(--rq-muted)]">
            <p className="font-medium text-[var(--rq-charcoal)]">
              Using:{" "}
              {quote.pricingMethod === "margin"
                ? "Gross Margin"
                : "Markup on Cost"}
            </p>
            <p className="mt-1">
              {quote.pricingMethod === "margin"
                ? "Client Price = Cost ÷ (1 − Margin%)"
                : "Client Price = Cost × (1 + Markup%)"}
            </p>
          </div>
        </div>
        {marginInvalid ? (
          <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            Margin must be less than 100%. Please correct the percentage.
          </p>
        ) : null}
      </div>

      <div className="rq-card p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="text-lg font-semibold">Costing lines</h2>
          <div className="flex flex-wrap gap-2">
            <select
              className="rq-select w-auto min-w-[220px]"
              value={priceListId}
              onChange={(e) => setPriceListId(e.target.value)}
            >
              <option value="">Add from price list…</option>
              {priceList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatAud(p.defaultCost)})
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              onClick={() => {
                const item = priceList.find((p) => p.id === priceListId);
                if (!item) {
                  toast.error("Choose a price list item first.");
                  return;
                }
                updateLines([
                  ...lines,
                  createLineFromPriceList(item, lines.length),
                ]);
                setPriceListId("");
                toast.success("Item added with price snapshot.");
              }}
            >
              Add selected
            </Button>
            <Button
              onClick={() =>
                updateLines([...lines, createEmptyLineItem(lines.length)])
              }
            >
              <Plus className="h-4 w-4" />
              Custom item
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          {lines.map((line) => {
            const cost = calculateLineCost(line.quantity, line.unitCost);
            const clientEx = calculateLineClientPriceExGst(
              line,
              quote.pricingMethod,
              quote.pricingPercentage
            );
            return (
              <div
                key={line.id}
                className="rounded-lg border border-[var(--rq-border)] p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <select
                      className="rq-select w-auto"
                      value={line.type}
                      onChange={(e) =>
                        updateLine(line.id, {
                          type: e.target.value as LineItemType,
                          category:
                            e.target.value === "allowance"
                              ? "allowance"
                              : e.target.value === "labour"
                                ? "labour"
                                : e.target.value === "material"
                                  ? "material"
                                  : e.target.value === "subcontractor" ||
                                      e.target.value === "trade"
                                    ? "trade"
                                    : line.category,
                        })
                      }
                    >
                      {LINE_ITEM_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={line.clientVisible}
                        onChange={(e) =>
                          updateLine(line.id, {
                            clientVisible: e.target.checked,
                          })
                        }
                      />
                      Client-visible
                    </label>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      updateLines(lines.filter((l) => l.id !== line.id))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <div className="xl:col-span-2">
                    <label className="rq-label">Item name</label>
                    <input
                      className="rq-input"
                      value={line.name}
                      onChange={(e) =>
                        updateLine(line.id, { name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="rq-label">Category</label>
                    <select
                      className="rq-select"
                      value={line.costCategory}
                      onChange={(e) =>
                        updateLine(line.id, {
                          costCategory: e.target.value as CostCategory,
                        })
                      }
                    >
                      {COST_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="rq-label">Cost type</label>
                    <select
                      className="rq-select"
                      value={line.category}
                      onChange={(e) =>
                        updateLine(line.id, {
                          category: e.target.value as LineItemCategory,
                        })
                      }
                    >
                      <option value="trade">Trade</option>
                      <option value="material">Material</option>
                      <option value="labour">Labour</option>
                      <option value="allowance">Allowance</option>
                      <option value="subcontractor">Subcontractor</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="md:col-span-2 xl:col-span-4">
                    <label className="rq-label">Description</label>
                    <input
                      className="rq-input"
                      value={line.description}
                      onChange={(e) =>
                        updateLine(line.id, { description: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="rq-label">Qty</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="rq-input"
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(line.id, {
                          quantity: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="rq-label">Unit</label>
                    <select
                      className="rq-select"
                      value={line.unit}
                      onChange={(e) =>
                        updateLine(line.id, {
                          unit: e.target.value as UnitType,
                        })
                      }
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="rq-label">Unit cost</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="rq-input"
                      value={line.unitCost}
                      onChange={(e) =>
                        updateLine(line.id, {
                          unitCost: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="rq-label">Line cost</label>
                    <div className="rq-input flex items-center bg-[var(--rq-warm)] font-semibold tabular-nums">
                      {formatAud(cost)}
                    </div>
                  </div>
                  <div>
                    <label className="rq-label">Supplier / trade</label>
                    <input
                      className="rq-input"
                      value={line.supplier}
                      onChange={(e) =>
                        updateLine(line.id, { supplier: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="rq-label">Tax status</label>
                    <select
                      className="rq-select"
                      value={line.gstTreatment}
                      onChange={(e) =>
                        updateLine(line.id, {
                          gstTreatment: e.target.value as GstTreatment,
                        })
                      }
                    >
                      <option value="exclusive">GST exclusive</option>
                      <option value="inclusive">GST inclusive</option>
                      <option value="free">GST-free</option>
                    </select>
                  </div>
                  <div>
                    <label className="rq-label">Fixed client price override</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="rq-input"
                      value={line.fixedClientPrice ?? ""}
                      placeholder="Optional"
                      onChange={(e) =>
                        updateLine(line.id, {
                          fixedClientPrice:
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="rq-label">Client price (ex GST)</label>
                    <div className="rq-input flex items-center bg-[var(--rq-warm)] font-semibold tabular-nums">
                      {line.clientVisible ? formatAud(clientEx) : "Hidden"}
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="rq-label">Internal note</label>
                    <input
                      className="rq-input"
                      value={line.internalNote}
                      onChange={(e) =>
                        updateLine(line.id, { internalNote: e.target.value })
                      }
                    />
                  </div>
                  {(line.category === "allowance" || line.type === "allowance") && (
                    <div className="md:col-span-2">
                      <label className="rq-label">Client allowance explanation</label>
                      <input
                        className="rq-input"
                        value={line.allowanceExplanation}
                        onChange={(e) =>
                          updateLine(line.id, {
                            allowanceExplanation: e.target.value,
                          })
                        }
                      />
                    </div>
                  )}
                </div>
                {line.priceListItemId ? (
                  <p className="mt-2 text-xs text-[var(--rq-muted)]">
                    Snapshot from price list · original cost{" "}
                    {formatAud(line.costSnapshot)} (won’t change if price list updates)
                  </p>
                ) : null}
              </div>
            );
          })}
          {lines.length === 0 ? (
            <p className="text-sm text-[var(--rq-muted)]">
              No costing lines yet. Add items from your price list or create a custom cost.
            </p>
          ) : null}
        </div>
      </div>

      <div className="rq-card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryTile label="Total cost" value={formatAud(totals.totalCost)} />
        <SummaryTile
          label="Gross profit"
          value={formatAud(totals.grossProfit)}
        />
        <SummaryTile
          label="Effective margin"
          value={formatPercent(totals.effectiveMarginPercent)}
        />
        <SummaryTile
          label={`Total inc GST (${gstRate}%)`}
          value={formatAud(totals.totalIncGst)}
          emphasize
        />
      </div>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div>
      <p className="text-sm text-[var(--rq-muted)]">{label}</p>
      <p
        className={`mt-1 text-xl font-semibold tabular-nums ${
          emphasize ? "text-[var(--rq-navy)]" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function InternalSummary({
  quote,
  totals,
  gstRate,
}: {
  quote: Quote;
  totals: ReturnType<typeof calculateQuoteTotals>;
  gstRate: number;
}) {
  const updateQuote = useAppStore((s) => s.updateQuote);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rq-card space-y-3 p-5">
        <h2 className="text-lg font-semibold">Internal cost summary</h2>
        <Row label="Direct trade costs" value={formatAud(totals.tradeCost)} />
        <Row label="Material costs" value={formatAud(totals.materialCost)} />
        <Row label="Labour costs" value={formatAud(totals.labourCost)} />
        <Row label="Allowances" value={formatAud(totals.allowanceCost)} />
        <Row label="Other costs" value={formatAud(totals.otherCost)} />
        <Row
          label="Total estimated cost"
          value={formatAud(totals.totalCost)}
          bold
        />
      </div>
      <div className="rq-card space-y-3 p-5">
        <h2 className="text-lg font-semibold">Pricing & GST</h2>
        <Row
          label="Method"
          value={
            quote.pricingMethod === "margin"
              ? `Gross Margin ${formatPercent(quote.pricingPercentage)}`
              : `Markup on Cost ${formatPercent(quote.pricingPercentage)}`
          }
        />
        <Row label="Gross profit" value={formatAud(totals.grossProfit)} />
        <Row
          label="Effective margin"
          value={formatPercent(totals.effectiveMarginPercent)}
        />
        <Row
          label="Subtotal before GST"
          value={formatAud(totals.subtotalExGst)}
        />
        <Row label={`GST (${gstRate}%)`} value={formatAud(totals.gst)} />
        <Row
          label="Final client total"
          value={formatAud(totals.totalIncGst)}
          bold
        />
        {quote.internalNotes ? (
          <div className="mt-4 rounded-lg bg-[var(--rq-warm)] p-3 text-sm">
            <p className="font-medium">Internal notes</p>
            <p className="mt-1 text-[var(--rq-muted)]">{quote.internalNotes}</p>
          </div>
        ) : null}
      </div>

      <div className="rq-card space-y-3 p-5 lg:col-span-2">
        <h2 className="text-lg font-semibold">Document content</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {(
            [
              ["exclusions", "Exclusions"],
              ["assumptions", "Assumptions"],
              ["paymentSchedule", "Payment schedule"],
              ["terms", "Terms and conditions"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="rq-label">{label}</label>
              <textarea
                className="rq-textarea min-h-[140px]"
                value={quote[key]}
                onChange={(e) =>
                  updateQuote(quote.id, { [key]: e.target.value })
                }
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[var(--rq-border)] py-2 text-sm">
      <span className="text-[var(--rq-muted)]">{label}</span>
      <span className={`tabular-nums ${bold ? "text-base font-semibold" : ""}`}>
        {value}
      </span>
    </div>
  );
}
