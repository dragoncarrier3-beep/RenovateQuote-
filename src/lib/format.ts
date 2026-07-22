import type { QuoteStatus } from "./types";

export const STATUS_STYLES: Record<
  QuoteStatus,
  { bg: string; text: string; dot: string }
> = {
  Draft: { bg: "bg-slate-100", text: "text-slate-700", dot: "bg-slate-400" },
  "Ready to Send": {
    bg: "bg-sky-50",
    text: "text-sky-800",
    dot: "bg-sky-500",
  },
  Sent: { bg: "bg-blue-50", text: "text-blue-800", dot: "bg-blue-500" },
  Viewed: { bg: "bg-indigo-50", text: "text-indigo-800", dot: "bg-indigo-500" },
  Accepted: {
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    dot: "bg-emerald-500",
  },
  Declined: { bg: "bg-rose-50", text: "text-rose-800", dot: "bg-rose-500" },
  Expired: { bg: "bg-amber-50", text: "text-amber-800", dot: "bg-amber-500" },
  Archived: { bg: "bg-stone-100", text: "text-stone-600", dot: "bg-stone-400" },
};

export function clientFullName(
  client: { firstName?: string; lastName?: string } | null | undefined
): string {
  if (!client) return "No client selected";
  const name = `${client.firstName || ""} ${client.lastName || ""}`.trim();
  return name || "Unnamed client";
}

export function formatAddress(parts: {
  projectAddress?: string;
  suburb?: string;
  state?: string;
  postcode?: string;
}): string {
  return [parts.projectAddress, parts.suburb, parts.state, parts.postcode]
    .filter(Boolean)
    .join(", ");
}

export function formatDateAU(isoDate: string): string {
  if (!isoDate) return "—";
  try {
    const d = new Date(isoDate.includes("T") ? isoDate : `${isoDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return "—";
  }
}
