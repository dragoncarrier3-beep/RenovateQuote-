"use client";

import { cn } from "@/lib/utils";
import { STATUS_STYLES } from "@/lib/format";
import type { QuoteStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: QuoteStatus }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.Draft;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        style.bg,
        style.text
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
      {status}
    </span>
  );
}
