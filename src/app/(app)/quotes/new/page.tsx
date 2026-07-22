"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";

export default function NewQuotePage() {
  const router = useRouter();
  const createQuote = useAppStore((s) => s.createQuote);

  useEffect(() => {
    const id = createQuote();
    router.replace(`/quotes/${id}`);
  }, [createQuote, router]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <p className="text-sm text-[var(--rq-muted)]">Creating new quote…</p>
    </div>
  );
}
