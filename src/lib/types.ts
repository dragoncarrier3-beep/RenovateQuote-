export type ProjectType =
  | "Bathroom Renovation"
  | "Ensuite Renovation"
  | "Kitchen Renovation"
  | "Laundry Renovation"
  | "Combined Renovation"
  | "Other";

export type QuoteStatus =
  | "Draft"
  | "Ready to Send"
  | "Sent"
  | "Viewed"
  | "Accepted"
  | "Declined"
  | "Expired"
  | "Archived";

export type PricingMethod = "margin" | "markup";

export type UnitType =
  | "Each"
  | "Hour"
  | "Day"
  | "Square metre"
  | "Linear metre"
  | "Lump sum"
  | "Allowance"
  | "Set";

export type CostCategory =
  | "Plumbing"
  | "Electrical"
  | "Tiling"
  | "Waterproofing"
  | "Cabinetry"
  | "Fixtures"
  | "Materials"
  | "Labour"
  | "Demolition"
  | "Waste Removal"
  | "Painting"
  | "Appliances"
  | "Other";

export type LineItemType =
  | "price_list"
  | "custom"
  | "trade"
  | "material"
  | "labour"
  | "allowance"
  | "subcontractor";

export type GstTreatment = "exclusive" | "inclusive" | "free";

export type LineItemCategory =
  | "trade"
  | "material"
  | "labour"
  | "allowance"
  | "subcontractor"
  | "other";

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  projectAddress: string;
  suburb: string;
  state: string;
  postcode: string;
  notes: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PriceListItem {
  id: string;
  name: string;
  category: CostCategory;
  description: string;
  defaultUnit: UnitType;
  defaultCost: number;
  defaultClientPrice: number | null;
  supplier: string;
  gstTreatment: GstTreatment;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScopeSection {
  id: string;
  title: string;
  clientDescription: string;
  internalNote: string;
  order: number;
}

export interface QuoteLineItem {
  id: string;
  type: LineItemType;
  category: LineItemCategory;
  costCategory: CostCategory;
  name: string;
  description: string;
  quantity: number;
  unit: UnitType;
  unitCost: number;
  supplier: string;
  gstTreatment: GstTreatment;
  clientVisible: boolean;
  internalNote: string;
  priceListItemId: string | null;
  /** Snapshot of cost when added from price list */
  costSnapshot: number;
  /** Override pricing method for this line (null = use quote default) */
  pricingOverride: PricingMethod | null;
  /** Override percentage (null = use quote default) */
  percentageOverride: number | null;
  /** Fixed client price override (null = calculate) */
  fixedClientPrice: number | null;
  /** For allowances: client explanation */
  allowanceExplanation: string;
  order: number;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  version: number;
  status: QuoteStatus;
  clientId: string;
  projectTitle: string;
  projectType: ProjectType;
  projectAddress: string;
  suburb: string;
  state: string;
  postcode: string;
  issueDate: string;
  expiryDate: string;
  expectedDuration: string;
  internalNotes: string;
  scopeSections: ScopeSection[];
  lineItems: QuoteLineItem[];
  pricingMethod: PricingMethod;
  pricingPercentage: number;
  exclusions: string;
  assumptions: string;
  terms: string;
  paymentSchedule: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessSettings {
  businessName: string;
  logoDataUrl: string;
  abn: string;
  phone: string;
  email: string;
  address: string;
  suburb: string;
  state: string;
  postcode: string;
  website: string;
  defaultGstRate: number;
  defaultPricingMethod: PricingMethod;
  defaultPricingPercentage: number;
  quoteValidityDays: number;
  defaultPaymentSchedule: string;
  defaultExclusions: string;
  defaultAssumptions: string;
  defaultTerms: string;
  pdfAccentColour: string;
  quoteNumberPrefix: string;
  nextQuoteSequence: number;
}

export interface AppState {
  clients: Client[];
  priceList: PriceListItem[];
  quotes: Quote[];
  settings: BusinessSettings;
  seeded: boolean;
}

export const PROJECT_TYPES: ProjectType[] = [
  "Bathroom Renovation",
  "Ensuite Renovation",
  "Kitchen Renovation",
  "Laundry Renovation",
  "Combined Renovation",
  "Other",
];

export const QUOTE_STATUSES: QuoteStatus[] = [
  "Draft",
  "Ready to Send",
  "Sent",
  "Viewed",
  "Accepted",
  "Declined",
  "Expired",
  "Archived",
];

export const COST_CATEGORIES: CostCategory[] = [
  "Plumbing",
  "Electrical",
  "Tiling",
  "Waterproofing",
  "Cabinetry",
  "Fixtures",
  "Materials",
  "Labour",
  "Demolition",
  "Waste Removal",
  "Painting",
  "Appliances",
  "Other",
];

export const UNITS: UnitType[] = [
  "Each",
  "Hour",
  "Day",
  "Square metre",
  "Linear metre",
  "Lump sum",
  "Allowance",
  "Set",
];

export const LINE_ITEM_TYPES: { value: LineItemType; label: string }[] = [
  { value: "price_list", label: "Price list item" },
  { value: "custom", label: "Custom item" },
  { value: "trade", label: "Trade cost" },
  { value: "material", label: "Material cost" },
  { value: "labour", label: "Labour cost" },
  { value: "allowance", label: "Allowance" },
  { value: "subcontractor", label: "Subcontractor cost" },
];

export const DEFAULT_SCOPE_TEMPLATES = [
  "Demolition and site preparation",
  "Plumbing",
  "Electrical",
  "Waterproofing",
  "Tiling",
  "Cabinetry",
  "Benchtops",
  "Fixtures and fittings",
  "Painting",
  "Waste removal",
  "Final clean",
];
