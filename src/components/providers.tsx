"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/lib/auth";
import { useAppStore, ensureSeeded } from "@/lib/store";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

function finishHydration() {
  ensureSeeded();
  useAuthStore.setState({ hydrated: true });
  useAppStore.setState({ hydrated: true });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Mark stores hydrated as soon as we are on the client
    const mark = () => {
      finishHydration();
      setReady(true);
    };

    if (useAuthStore.persist.hasHydrated() && useAppStore.persist.hasHydrated()) {
      mark();
    } else {
      const unsubAuth = useAuthStore.persist.onFinishHydration(() => {
        if (useAppStore.persist.hasHydrated()) mark();
      });
      const unsubApp = useAppStore.persist.onFinishHydration(() => {
        if (useAuthStore.persist.hasHydrated()) mark();
      });

      // Never leave the UI spinning — hydrate within 100ms regardless
      const t = setTimeout(mark, 100);

      return () => {
        unsubAuth();
        unsubApp();
        clearTimeout(t);
      };
    }
  }, []);

  return (
    <TooltipProvider>
      {children}
      {ready ? <Toaster richColors position="top-right" /> : null}
    </TooltipProvider>
  );
}
