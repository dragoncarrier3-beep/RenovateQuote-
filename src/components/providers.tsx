"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/auth";
import { useAppStore, ensureSeeded } from "@/lib/store";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  const setAuthHydrated = useAuthStore((s) => s.setHydrated);
  const setAppHydrated = useAppStore((s) => s.setHydrated);

  useEffect(() => {
    // Handle cases where persist already rehydrated synchronously
    if (useAuthStore.persist.hasHydrated()) {
      setAuthHydrated(true);
    }
    if (useAppStore.persist.hasHydrated()) {
      ensureSeeded();
      setAppHydrated(true);
    }

    const unsubAuth = useAuthStore.persist.onFinishHydration(() => {
      setAuthHydrated(true);
    });
    const unsubApp = useAppStore.persist.onFinishHydration(() => {
      ensureSeeded();
      setAppHydrated(true);
    });

    // Safety timeout so UI never infinite-loads
    const t = setTimeout(() => {
      ensureSeeded();
      setAuthHydrated(true);
      setAppHydrated(true);
    }, 800);

    return () => {
      unsubAuth();
      unsubApp();
      clearTimeout(t);
    };
  }, [setAuthHydrated, setAppHydrated]);

  return (
    <TooltipProvider>
      {children}
      <Toaster richColors position="top-right" />
    </TooltipProvider>
  );
}
