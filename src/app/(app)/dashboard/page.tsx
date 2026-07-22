"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  FilePlus2,
  UserPlus,
  ListPlus,
  FileText,
  TrendingUp,
  ClipboardList,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { calculateQuoteTotals, formatAud, formatPercent } from "@/lib/calculations";
import { clientFullName, formatDateAU } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";

function ActionLink({
  href,
  children,
  primary,
}: {
  href: string;
  children: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition ${
        primary
          ? "bg-[var(--rq-navy)] text-white hover:bg-[var(--rq-charcoal)]"
          : "w-full justify-start border border-[var(--rq-border)] bg-white hover:bg-[var(--rq-warm)]"
      }`}
    >
      {children}
    </Link>
  );
}

export default function DashboardPage() {
  const quotes = useAppStore((s) => s.quotes);
  const clients = useAppStore((s) => s.clients);
  const settings = useAppStore((s) => s.settings);

  const stats = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();

    const active = quotes.filter((q) => q.status !== "Archived");
    const thisMonth = active.filter((q) => {
      const d = new Date(q.createdAt);
      return d.getMonth() === month && d.getFullYear() === year;
    });

    let totalQuoted = 0;
    let marginSum = 0;
    let marginCount = 0;

    for (const q of active) {
      const t = calculateQuoteTotals(q, settings.defaultGstRate);
      totalQuoted += t.totalIncGst;
      if (t.subtotalExGst > 0) {
        marginSum += t.effectiveMarginPercent;
        marginCount += 1;
      }
    }

    return {
      quotesThisMonth: thisMonth.length,
      totalQuoted,
      drafts: active.filter((q) => q.status === "Draft").length,
      sent: active.filter((q) => q.status === "Sent" || q.status === "Viewed")
        .length,
      accepted: active.filter((q) => q.status === "Accepted").length,
      avgMargin: marginCount ? marginSum / marginCount : 0,
      recent: [...active]
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )
        .slice(0, 5),
    };
  }, [quotes, settings.defaultGstRate]);

  const cards = [
    {
      label: "Quotes this month",
      value: String(stats.quotesThisMonth),
      icon: ClipboardList,
    },
    {
      label: "Total quoted value",
      value: formatAud(stats.totalQuoted),
      icon: TrendingUp,
    },
    { label: "Draft quotes", value: String(stats.drafts), icon: FileText },
    { label: "Sent quotes", value: String(stats.sent), icon: FileText },
    {
      label: "Accepted quotes",
      value: String(stats.accepted),
      icon: FileText,
    },
    {
      label: "Average gross margin",
      value: formatPercent(stats.avgMargin),
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-[var(--rq-charcoal)]">
            Dashboard
          </h1>
          <p className="mt-1 text-[var(--rq-muted)]">
            Your quoting overview for {settings.businessName}
          </p>
        </div>
        <ActionLink href="/quotes/new" primary>
          <FilePlus2 className="h-4 w-4" />
          Create New Quote
        </ActionLink>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rq-card p-5">
              <div className="flex items-start justify-between">
                <p className="text-sm text-[var(--rq-muted)]">{card.label}</p>
                <Icon className="h-4 w-4 text-[var(--rq-brass)]" />
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--rq-charcoal)]">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rq-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recently edited quotes</h2>
            <Link
              href="/quotes"
              className="text-sm font-medium text-[var(--rq-navy)] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-[var(--rq-border)]">
            {stats.recent.length === 0 ? (
              <p className="py-6 text-sm text-[var(--rq-muted)]">
                No quotes yet. Create your first quote to get started.
              </p>
            ) : (
              stats.recent.map((q) => {
                const client = clients.find((c) => c.id === q.clientId);
                const totals = calculateQuoteTotals(q, settings.defaultGstRate);
                return (
                  <Link
                    key={q.id}
                    href={`/quotes/${q.id}`}
                    className="flex flex-col gap-2 py-3 transition hover:bg-[var(--rq-warm)]/60 sm:flex-row sm:items-center sm:justify-between sm:px-2"
                  >
                    <div>
                      <p className="font-medium text-[var(--rq-charcoal)]">
                        {q.quoteNumber} · {q.projectTitle || "Untitled project"}
                      </p>
                      <p className="text-sm text-[var(--rq-muted)]">
                        {clientFullName(client)} · Updated{" "}
                        {formatDateAU(q.updatedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={q.status} />
                      <span className="text-sm font-semibold tabular-nums">
                        {formatAud(totals.totalIncGst)}
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="rq-card p-5">
          <h2 className="mb-4 text-lg font-semibold">Quick actions</h2>
          <div className="space-y-2">
            <ActionLink href="/quotes/new">
              <FilePlus2 className="h-4 w-4" />
              Create New Quote
            </ActionLink>
            <ActionLink href="/clients?new=1">
              <UserPlus className="h-4 w-4" />
              Add Client
            </ActionLink>
            <ActionLink href="/price-list?new=1">
              <ListPlus className="h-4 w-4" />
              Add Price List Item
            </ActionLink>
            <ActionLink href="/quotes?status=Draft">
              <FileText className="h-4 w-4" />
              View Draft Quotes
            </ActionLink>
          </div>
        </div>
      </div>
    </div>
  );
}
