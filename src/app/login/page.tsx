"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { useAuthStore, DEMO_CREDENTIALS } from "@/lib/auth";
import { ensureSeeded } from "@/lib/store";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [email, setEmail] = useState(DEMO_CREDENTIALS.email);
  const [password, setPassword] = useState(DEMO_CREDENTIALS.password);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    ensureSeeded();
  }, []);

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [hydrated, isAuthenticated, router]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = login(email, password);
    setLoading(false);
    if (!result.ok) {
      setError(result.error || "Unable to sign in.");
      return;
    }
    router.push("/dashboard");
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--rq-warm)]">
        <p className="text-sm text-[var(--rq-muted)]">Loading…</p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--rq-warm)] px-4">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse at 20% 20%, rgba(166,124,45,0.18), transparent 45%), radial-gradient(ellipse at 80% 80%, rgba(47,62,78,0.16), transparent 40%)",
        }}
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--rq-charcoal)] text-[var(--rq-brass)]">
            <Building2 className="h-7 w-7" />
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--rq-charcoal)]">
            RenovateQuote
          </h1>
          <p className="mt-2 text-sm text-[var(--rq-muted)]">
            Kitchen & bathroom quoting for Harbourline
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rq-card space-y-4 p-6 sm:p-8"
        >
          <div>
            <label className="rq-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              className="rq-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="rq-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="rq-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {error}
            </div>
          ) : null}

          <Button
            type="submit"
            disabled={loading}
            className="h-11 w-full bg-[var(--rq-navy)] text-base hover:bg-[var(--rq-charcoal)]"
          >
            {loading ? "Signing in…" : "Sign in"}
          </Button>

          <div className="rounded-lg bg-[var(--rq-warm)] px-3 py-3 text-xs text-[var(--rq-muted)]">
            <p className="font-medium text-[var(--rq-charcoal)]">Demo access</p>
            <p className="mt-1">Email: {DEMO_CREDENTIALS.email}</p>
            <p>Password: {DEMO_CREDENTIALS.password}</p>
          </div>
        </form>
      </div>
    </div>
  );
}
