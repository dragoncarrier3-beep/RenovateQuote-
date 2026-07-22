"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const DEMO_EMAIL = "owner@renovatequote.com.au";
const DEMO_PASSWORD = "Demo123!";

interface AuthState {
  isAuthenticated: boolean;
  email: string | null;
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      email: null,
      hydrated: false,
      setHydrated: (v) => set({ hydrated: v }),
      login: (email, password) => {
        const normalised = email.trim().toLowerCase();
        if (
          normalised === DEMO_EMAIL.toLowerCase() &&
          password === DEMO_PASSWORD
        ) {
          set({ isAuthenticated: true, email: DEMO_EMAIL });
          return { ok: true };
        }
        return {
          ok: false,
          error: "Incorrect email or password. Use the demo credentials shown below.",
        };
      },
      logout: () => set({ isAuthenticated: false, email: null }),
    }),
    {
      name: "renovatequote-auth-v1",
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hydrated: true });
      },
      partialize: (s) => ({
        isAuthenticated: s.isAuthenticated,
        email: s.email,
      }),
    }
  )
);

export const DEMO_CREDENTIALS = {
  email: DEMO_EMAIL,
  password: DEMO_PASSWORD,
};
