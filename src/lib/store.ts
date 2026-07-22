import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuidv4 } from "uuid";
import type {
  AppState,
  BusinessSettings,
  Client,
  PriceListItem,
  Quote,
  QuoteLineItem,
  QuoteStatus,
  ScopeSection,
} from "./types";
import { buildSeedData, createDefaultSettings } from "./seed";
import { addDays, format } from "date-fns";

const STORAGE_KEY = "renovatequote-data-v1";

function stamp() {
  return new Date().toISOString();
}

function nextQuoteNumber(settings: BusinessSettings): {
  quoteNumber: string;
  nextSequence: number;
} {
  const year = new Date().getFullYear();
  const seq = settings.nextQuoteSequence;
  const quoteNumber = `${settings.quoteNumberPrefix}-${year}-${String(seq).padStart(4, "0")}`;
  return { quoteNumber, nextSequence: seq + 1 };
}

interface Store extends AppState {
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  resetToSeed: () => void;

  // Clients
  addClient: (data: Omit<Client, "id" | "createdAt" | "updatedAt" | "archived">) => string;
  updateClient: (id: string, data: Partial<Client>) => void;
  archiveClient: (id: string) => void;

  // Price list
  addPriceItem: (
    data: Omit<PriceListItem, "id" | "createdAt" | "updatedAt" | "active">
  ) => string;
  updatePriceItem: (id: string, data: Partial<PriceListItem>) => void;
  archivePriceItem: (id: string) => void;
  duplicatePriceItem: (id: string) => string | null;

  // Quotes
  createQuote: (partial?: Partial<Quote>) => string;
  updateQuote: (id: string, data: Partial<Quote>) => void;
  duplicateQuote: (id: string) => string | null;
  archiveQuote: (id: string) => void;
  deleteDraftQuote: (id: string) => boolean;
  setQuoteStatus: (id: string, status: QuoteStatus) => void;

  // Settings
  updateSettings: (data: Partial<BusinessSettings>) => void;
}

const empty: AppState = {
  clients: [],
  priceList: [],
  quotes: [],
  settings: createDefaultSettings(),
  seeded: false,
};

export const useAppStore = create<Store>()(
  persist(
    (set, get) => ({
      ...empty,
      hydrated: false,
      setHydrated: (v) => set({ hydrated: v }),

      resetToSeed: () => set({ ...buildSeedData(), hydrated: true }),

      addClient: (data) => {
        const id = uuidv4();
        const t = stamp();
        const client: Client = {
          ...data,
          id,
          archived: false,
          createdAt: t,
          updatedAt: t,
        };
        set((s) => ({ clients: [client, ...s.clients] }));
        return id;
      },

      updateClient: (id, data) => {
        set((s) => ({
          clients: s.clients.map((c) =>
            c.id === id ? { ...c, ...data, id, updatedAt: stamp() } : c
          ),
        }));
      },

      archiveClient: (id) => {
        set((s) => ({
          clients: s.clients.map((c) =>
            c.id === id ? { ...c, archived: true, updatedAt: stamp() } : c
          ),
        }));
      },

      addPriceItem: (data) => {
        const id = uuidv4();
        const t = stamp();
        const item: PriceListItem = {
          ...data,
          id,
          active: true,
          createdAt: t,
          updatedAt: t,
        };
        set((s) => ({ priceList: [item, ...s.priceList] }));
        return id;
      },

      updatePriceItem: (id, data) => {
        set((s) => ({
          priceList: s.priceList.map((p) =>
            p.id === id ? { ...p, ...data, id, updatedAt: stamp() } : p
          ),
        }));
      },

      archivePriceItem: (id) => {
        set((s) => ({
          priceList: s.priceList.map((p) =>
            p.id === id ? { ...p, active: false, updatedAt: stamp() } : p
          ),
        }));
      },

      duplicatePriceItem: (id) => {
        const source = get().priceList.find((p) => p.id === id);
        if (!source) return null;
        const t = stamp();
        const copy: PriceListItem = {
          ...source,
          id: uuidv4(),
          name: `${source.name} (copy)`,
          active: true,
          createdAt: t,
          updatedAt: t,
        };
        set((s) => ({ priceList: [copy, ...s.priceList] }));
        return copy.id;
      },

      createQuote: (partial = {}) => {
        const settings = get().settings;
        const { quoteNumber, nextSequence } = nextQuoteNumber(settings);
        const id = uuidv4();
        const t = stamp();
        const today = format(new Date(), "yyyy-MM-dd");
        const expiry = format(
          addDays(new Date(), settings.quoteValidityDays),
          "yyyy-MM-dd"
        );

        const quote: Quote = {
          id,
          quoteNumber,
          version: 1,
          status: "Draft",
          clientId: "",
          projectTitle: "",
          projectType: "Bathroom Renovation",
          projectAddress: "",
          suburb: "",
          state: "NSW",
          postcode: "",
          issueDate: today,
          expiryDate: expiry,
          expectedDuration: "",
          internalNotes: "",
          scopeSections: [],
          lineItems: [],
          pricingMethod: settings.defaultPricingMethod,
          pricingPercentage: settings.defaultPricingPercentage,
          exclusions: settings.defaultExclusions,
          assumptions: settings.defaultAssumptions,
          terms: settings.defaultTerms,
          paymentSchedule: settings.defaultPaymentSchedule,
          createdAt: t,
          updatedAt: t,
          ...partial,
        };

        // Ensure system fields are never overwritten by partial
        quote.id = id;
        quote.quoteNumber = quoteNumber;
        quote.version = 1;
        quote.createdAt = t;
        quote.updatedAt = t;

        set((s) => ({
          quotes: [quote, ...s.quotes],
          settings: { ...s.settings, nextQuoteSequence: nextSequence },
        }));
        return id;
      },

      updateQuote: (id, data) => {
        set((s) => ({
          quotes: s.quotes.map((q) =>
            q.id === id
              ? {
                  ...q,
                  ...data,
                  id: q.id,
                  quoteNumber: q.quoteNumber,
                  updatedAt: stamp(),
                }
              : q
          ),
        }));
      },

      duplicateQuote: (id) => {
        const source = get().quotes.find((q) => q.id === id);
        if (!source) return null;
        const settings = get().settings;
        const { quoteNumber, nextSequence } = nextQuoteNumber(settings);
        const t = stamp();
        const today = format(new Date(), "yyyy-MM-dd");
        const expiry = format(
          addDays(new Date(), settings.quoteValidityDays),
          "yyyy-MM-dd"
        );

        const copy: Quote = {
          ...structuredClone(source),
          id: uuidv4(),
          quoteNumber,
          version: 1,
          status: "Draft",
          projectTitle: `${source.projectTitle} (copy)`,
          issueDate: today,
          expiryDate: expiry,
          createdAt: t,
          updatedAt: t,
          scopeSections: source.scopeSections.map((sec) => ({
            ...sec,
            id: uuidv4(),
          })),
          lineItems: source.lineItems.map((li) => ({
            ...li,
            id: uuidv4(),
            // Preserve cost snapshot — historical prices stay intact
            costSnapshot: li.costSnapshot,
          })),
        };

        set((s) => ({
          quotes: [copy, ...s.quotes],
          settings: { ...s.settings, nextQuoteSequence: nextSequence },
        }));
        return copy.id;
      },

      archiveQuote: (id) => {
        set((s) => ({
          quotes: s.quotes.map((q) =>
            q.id === id ? { ...q, status: "Archived", updatedAt: stamp() } : q
          ),
        }));
      },

      deleteDraftQuote: (id) => {
        const quote = get().quotes.find((q) => q.id === id);
        if (!quote || quote.status !== "Draft") return false;
        set((s) => ({ quotes: s.quotes.filter((q) => q.id !== id) }));
        return true;
      },

      setQuoteStatus: (id, status) => {
        set((s) => ({
          quotes: s.quotes.map((q) =>
            q.id === id ? { ...q, status, updatedAt: stamp() } : q
          ),
        }));
      },

      updateSettings: (data) => {
        set((s) => ({ settings: { ...s.settings, ...data } }));
      },
    }),
    {
      name: STORAGE_KEY,
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!state.seeded) {
          const seed = buildSeedData();
          useAppStore.setState({ ...seed, hydrated: true });
        } else {
          useAppStore.setState({ hydrated: true });
        }
      },
      partialize: (s) => ({
        clients: s.clients,
        priceList: s.priceList,
        quotes: s.quotes,
        settings: s.settings,
        seeded: s.seeded,
      }),
    }
  )
);

export function createEmptyLineItem(
  order: number,
  overrides: Partial<QuoteLineItem> = {}
): QuoteLineItem {
  return {
    id: uuidv4(),
    type: "custom",
    category: "other",
    costCategory: "Other",
    name: "",
    description: "",
    quantity: 1,
    unit: "Each",
    unitCost: 0,
    supplier: "",
    gstTreatment: "exclusive",
    clientVisible: true,
    internalNote: "",
    priceListItemId: null,
    costSnapshot: 0,
    pricingOverride: null,
    percentageOverride: null,
    fixedClientPrice: null,
    allowanceExplanation: "",
    order,
    ...overrides,
  };
}

export function createLineFromPriceList(
  item: PriceListItem,
  order: number
): QuoteLineItem {
  return createEmptyLineItem(order, {
    type: item.category === "Labour" ? "labour" : "price_list",
    category:
      item.category === "Labour"
        ? "labour"
        : item.category === "Materials" || item.category === "Fixtures" || item.category === "Appliances"
          ? "material"
          : item.name.toLowerCase().includes("allowance")
            ? "allowance"
            : "trade",
    costCategory: item.category,
    name: item.name,
    description: item.description,
    quantity: 1,
    unit: item.defaultUnit,
    unitCost: item.defaultCost,
    supplier: item.supplier,
    gstTreatment: item.gstTreatment,
    priceListItemId: item.id,
    costSnapshot: item.defaultCost,
    fixedClientPrice: item.defaultClientPrice,
    allowanceExplanation: item.name.toLowerCase().includes("allowance")
      ? "Differences between this allowance and the final selected product price may become a variation."
      : "",
  });
}

export function createScopeSection(
  title: string,
  order: number,
  clientDescription = ""
): ScopeSection {
  return {
    id: uuidv4(),
    title,
    clientDescription:
      clientDescription ||
      `Works related to ${title.toLowerCase()} as discussed and agreed.`,
    internalNote: "",
    order,
  };
}

/** Ensure seed data exists even before persist rehydration completes */
export function ensureSeeded() {
  const state = useAppStore.getState();
  if (!state.seeded && state.clients.length === 0) {
    useAppStore.setState({ ...buildSeedData(), hydrated: true });
  }
}
