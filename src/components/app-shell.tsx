"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FilePlus2,
  Files,
  ListChecks,
  Users,
  Settings,
  Menu,
  LogOut,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/auth";
import { useAppStore, ensureSeeded } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/quotes/new", label: "New Quote", icon: FilePlus2 },
  { href: "/quotes", label: "Quotes", icon: Files },
  { href: "/price-list", label: "Price List", icon: ListChecks },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/settings", label: "Business Settings", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" &&
            item.href !== "/quotes/new" &&
            pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[var(--rq-navy)] text-white"
                : "text-[var(--rq-charcoal)]/80 hover:bg-[var(--rq-warm)]"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authHydrated = useAuthStore((s) => s.hydrated);
  const appHydrated = useAppStore((s) => s.hydrated);
  const settings = useAppStore((s) => s.settings);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    ensureSeeded();
  }, []);

  useEffect(() => {
    if (authHydrated && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authHydrated, isAuthenticated, router]);

  if (!authHydrated || !appHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--rq-warm)]">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-[var(--rq-navy)] border-t-transparent" />
          <p className="text-sm text-[var(--rq-muted)]">Loading RenovateQuote…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--rq-warm)]">
        <p className="text-sm text-[var(--rq-muted)]">Redirecting to login…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--rq-warm)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--rq-border)] bg-white px-4 py-5 lg:flex">
        <div className="mb-8 px-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--rq-charcoal)] text-[var(--rq-brass)]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-[family-name:var(--font-display)] text-lg leading-tight text-[var(--rq-charcoal)]">
                RenovateQuote
              </p>
              <p className="text-[11px] text-[var(--rq-muted)] truncate max-w-[160px]">
                {settings.businessName}
              </p>
            </div>
          </div>
        </div>
        <NavLinks />
        <div className="mt-auto border-t border-[var(--rq-border)] pt-4">
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 text-[var(--rq-muted)]"
            onClick={() => {
              logout();
              router.push("/login");
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--rq-border)] bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={
                  <Button variant="outline" size="icon" aria-label="Open menu" />
                }
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-4">
                <SheetHeader className="mb-4">
                  <SheetTitle className="font-[family-name:var(--font-display)]">
                    RenovateQuote
                  </SheetTitle>
                </SheetHeader>
                <NavLinks onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <span className="font-[family-name:var(--font-display)] text-base">
              RenovateQuote
            </span>
          </div>
          <div className="hidden text-sm text-[var(--rq-muted)] lg:block">
            Kitchen & bathroom quoting
          </div>
          <div className="text-sm text-[var(--rq-charcoal)]">
            {useAuthStore.getState().email}
          </div>
        </header>
        <main className="px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
