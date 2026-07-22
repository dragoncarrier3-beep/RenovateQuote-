"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Copy,
  Archive,
  Trash2,
  ArrowUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { calculateQuoteTotals, formatAud } from "@/lib/calculations";
import { clientFullName, formatDateAU } from "@/lib/format";
import { PROJECT_TYPES, QUOTE_STATUSES, type QuoteStatus } from "@/lib/types";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";

function QuotesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const quotes = useAppStore((s) => s.quotes);
  const clients = useAppStore((s) => s.clients);
  const settings = useAppStore((s) => s.settings);
  const createQuote = useAppStore((s) => s.createQuote);
  const duplicateQuote = useAppStore((s) => s.duplicateQuote);
  const archiveQuote = useAppStore((s) => s.archiveQuote);
  const deleteDraftQuote = useAppStore((s) => s.deleteDraftQuote);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "All");
  const [projectType, setProjectType] = useState("All");
  const [clientId, setClientId] = useState("All");
  const [sort, setSort] = useState<"updated" | "value">("updated");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = quotes.filter((quote) => {
      if (status !== "All" && quote.status !== status) return false;
      if (projectType !== "All" && quote.projectType !== projectType) return false;
      if (clientId !== "All" && quote.clientId !== clientId) return false;
      if (!q) return true;
      const client = clients.find((c) => c.id === quote.clientId);
      const hay = `${quote.quoteNumber} ${quote.projectTitle} ${clientFullName(client)} ${quote.suburb}`.toLowerCase();
      return hay.includes(q);
    });

    list = [...list].sort((a, b) => {
      if (sort === "value") {
        const ta = calculateQuoteTotals(a, settings.defaultGstRate).totalIncGst;
        const tb = calculateQuoteTotals(b, settings.defaultGstRate).totalIncGst;
        return tb - ta;
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return list;
  }, [quotes, clients, query, status, projectType, clientId, sort, settings.defaultGstRate]);

  function handleNew() {
    const id = createQuote();
    router.push(`/quotes/${id}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl">
            Quotes
          </h1>
          <p className="mt-1 text-[var(--rq-muted)]">
            Search, filter and reopen past quotes
          </p>
        </div>
        <Button
          onClick={handleNew}
          className="h-11 bg-[var(--rq-navy)] hover:bg-[var(--rq-charcoal)]"
        >
          <Plus className="h-4 w-4" />
          New Quote
        </Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rq-muted)]" />
          <input
            className="rq-input pl-9"
            placeholder="Search quote number, project, client…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="rq-select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="All">All statuses</option>
          {QUOTE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="rq-select"
          value={projectType}
          onChange={(e) => setProjectType(e.target.value)}
        >
          <option value="All">All project types</option>
          {PROJECT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          className="rq-select"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
        >
          <option value="All">All clients</option>
          {clients
            .filter((c) => !c.archived)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {clientFullName(c)}
              </option>
            ))}
        </select>
      </div>

      <div className="flex items-center gap-2 text-sm text-[var(--rq-muted)]">
        <ArrowUpDown className="h-4 w-4" />
        <button
          className={sort === "updated" ? "font-semibold text-[var(--rq-charcoal)]" : ""}
          onClick={() => setSort("updated")}
        >
          Updated date
        </button>
        <span>·</span>
        <button
          className={sort === "value" ? "font-semibold text-[var(--rq-charcoal)]" : ""}
          onClick={() => setSort("value")}
        >
          Quote value
        </button>
      </div>

      <div className="rq-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-[var(--rq-border)] bg-[var(--rq-warm)]/60">
              <tr>
                <th className="px-4 py-3 font-medium">Quote</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rq-border)]">
              {filtered.map((q) => {
                const client = clients.find((c) => c.id === q.clientId);
                const totals = calculateQuoteTotals(q, settings.defaultGstRate);
                return (
                  <tr key={q.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/quotes/${q.id}`}
                        className="font-medium text-[var(--rq-navy)] hover:underline"
                      >
                        {q.quoteNumber}
                      </Link>
                      <p className="text-xs text-[var(--rq-muted)]">
                        {q.projectTitle || "Untitled"} · v{q.version}
                      </p>
                    </td>
                    <td className="px-4 py-3">{clientFullName(client)}</td>
                    <td className="px-4 py-3">{q.projectType}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={q.status as QuoteStatus} />
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums">
                      {formatAud(totals.totalIncGst)}
                    </td>
                    <td className="px-4 py-3">{formatDateAU(q.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const id = duplicateQuote(q.id);
                            if (id) {
                              toast.success("Quote duplicated as a new draft.");
                              router.push(`/quotes/${id}`);
                            }
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        {q.status !== "Archived" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (confirm(`Archive ${q.quoteNumber}?`)) {
                                archiveQuote(q.id);
                                toast.success("Quote archived.");
                              }
                            }}
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                        {q.status === "Draft" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (
                                confirm(
                                  `Permanently delete draft ${q.quoteNumber}? This cannot be undone.`
                                )
                              ) {
                                if (deleteDraftQuote(q.id)) {
                                  toast.success("Draft deleted.");
                                } else {
                                  toast.error("Only draft quotes can be deleted.");
                                }
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-[var(--rq-muted)]"
                  >
                    No quotes match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function QuotesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--rq-muted)]">Loading…</p>}>
      <QuotesContent />
    </Suspense>
  );
}
