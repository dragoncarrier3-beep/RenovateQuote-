import { v4 as uuidv4 } from "uuid";
import type {
  AppState,
  BusinessSettings,
  Client,
  PriceListItem,
  Quote,
  QuoteLineItem,
  ScopeSection,
} from "./types";
import { calculateLineCost, applyPricing, roundMoney } from "./calculations";

const now = () => new Date().toISOString();

export const DEFAULT_PAYMENT_SCHEDULE = `10% deposit on acceptance
30% before commencement
40% at completion of rough-in and preparation
15% at practical completion
5% after final inspection`;

export const DEFAULT_EXCLUSIONS = `Hidden structural damage
Asbestos identification or removal
Unforeseen plumbing defects
Electrical switchboard upgrades unless listed
Council or strata approval fees
Client-requested changes after acceptance`;

export const DEFAULT_ASSUMPTIONS = `Reasonable access to the property
Existing services are compliant and functional
Work is performed during standard business hours
Selected products are available within the required timeframe`;

export const DEFAULT_TERMS = `This quote is valid for the period stated above.
A written acceptance and deposit are required to secure the project start date.
Allowances shown are estimates; differences between the allowance and the final selected product price may become a variation.
Variations will be quoted and require written approval before work proceeds.
Payment is due as per the schedule above. Late payments may delay works.
Harbourline Kitchens & Bathrooms retains ownership of materials until paid in full.`;

export function createDefaultSettings(): BusinessSettings {
  return {
    businessName: "Harbourline Kitchens & Bathrooms",
    logoDataUrl: "",
    abn: "63 482 791 204",
    phone: "(02) 8014 6620",
    email: "hello@harbourline.com.au",
    address: "18 Maritime Lane",
    suburb: "Sydney",
    state: "NSW",
    postcode: "2000",
    website: "www.harbourline.com.au",
    defaultGstRate: 10,
    defaultPricingMethod: "margin",
    defaultPricingPercentage: 30,
    quoteValidityDays: 30,
    defaultPaymentSchedule: DEFAULT_PAYMENT_SCHEDULE,
    defaultExclusions: DEFAULT_EXCLUSIONS,
    defaultAssumptions: DEFAULT_ASSUMPTIONS,
    defaultTerms: DEFAULT_TERMS,
    pdfAccentColour: "#8B6914",
    quoteNumberPrefix: "RQ",
    nextQuoteSequence: 40,
  };
}

function client(
  partial: Omit<Client, "createdAt" | "updatedAt" | "archived"> & {
    archived?: boolean;
  }
): Client {
  const t = now();
  return { archived: false, createdAt: t, updatedAt: t, ...partial };
}

function priceItem(
  partial: Omit<PriceListItem, "createdAt" | "updatedAt" | "active"> & {
    active?: boolean;
  }
): PriceListItem {
  const t = now();
  return { active: true, createdAt: t, updatedAt: t, ...partial };
}

function scope(
  title: string,
  clientDescription: string,
  order: number,
  internalNote = ""
): ScopeSection {
  return { id: uuidv4(), title, clientDescription, internalNote, order };
}

function line(partial: Omit<QuoteLineItem, "id" | "costSnapshot"> & { costSnapshot?: number }): QuoteLineItem {
  return {
    id: uuidv4(),
    costSnapshot: partial.unitCost,
    ...partial,
  };
}

export function buildSeedData(): AppState {
  const settings = createDefaultSettings();

  const clients: Client[] = [
    client({
      id: "client-foster",
      firstName: "Emily",
      lastName: "Foster",
      email: "emily.foster@email.com",
      phone: "0412 345 678",
      projectAddress: "42 King Street",
      suburb: "Newtown",
      state: "NSW",
      postcode: "2042",
      notes: "Main bathroom renovation. Prefer natural stone tones. Access via rear lane.",
    }),
    client({
      id: "client-mitchell",
      firstName: "Sarah",
      lastName: "Mitchell",
      email: "sarah.mitchell@email.com",
      phone: "0423 556 901",
      projectAddress: "15 Pacific Highway",
      suburb: "Chatswood",
      state: "NSW",
      postcode: "2067",
      notes: "Full kitchen renovation. Open-plan connection to living area.",
    }),
    client({
      id: "client-collins",
      firstName: "Matthew",
      lastName: "Collins",
      email: "matt.collins@email.com",
      phone: "0431 778 220",
      projectAddress: "88 Church Street",
      suburb: "Parramatta",
      state: "NSW",
      postcode: "2150",
      notes: "Ensuite renovation. Strata property — works approval pending.",
    }),
  ];

  const priceList: PriceListItem[] = [
    priceItem({
      id: "pl-plumber",
      name: "Licensed plumber, full day",
      category: "Plumbing",
      description: "Fully licensed plumber including materials handling and site attendance",
      defaultUnit: "Day",
      defaultCost: 850,
      defaultClientPrice: null,
      supplier: "Harbourline Plumbing Partners",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-electrician",
      name: "Licensed electrician, full day",
      category: "Electrical",
      description: "Licensed electrician for rough-in, fit-off and compliance",
      defaultUnit: "Day",
      defaultCost: 780,
      defaultClientPrice: null,
      supplier: "Shoreline Electrical",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-waterproof",
      name: "Waterproofing bathroom",
      category: "Waterproofing",
      description: "Full bathroom waterproofing to AS 3740 including certification",
      defaultUnit: "Lump sum",
      defaultCost: 1350,
      defaultClientPrice: null,
      supplier: "DrySeal NSW",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-tiling",
      name: "Wall and floor tiling labour",
      category: "Tiling",
      description: "Supply labour for wall and floor tiling including adhesive and grout labour",
      defaultUnit: "Square metre",
      defaultCost: 115,
      defaultClientPrice: null,
      supplier: "Precision Tile Co",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-porcelain",
      name: "Porcelain tiles allowance",
      category: "Materials",
      description: "Client tile selection allowance for porcelain wall and floor tiles",
      defaultUnit: "Square metre",
      defaultCost: 65,
      defaultClientPrice: null,
      supplier: "Tile Boutique Sydney",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-skip",
      name: "Skip bin, 4 m³",
      category: "Waste Removal",
      description: "4 cubic metre skip bin including delivery and collection",
      defaultUnit: "Each",
      defaultCost: 620,
      defaultClientPrice: null,
      supplier: "CleanSite Waste",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-vanity",
      name: "Custom vanity allowance",
      category: "Fixtures",
      description: "Custom vanity unit allowance including basin",
      defaultUnit: "Allowance",
      defaultCost: 2400,
      defaultClientPrice: null,
      supplier: "Client selection",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-shower",
      name: "Frameless shower screen",
      category: "Fixtures",
      description: "Custom frameless shower screen, measured and installed",
      defaultUnit: "Each",
      defaultCost: 1750,
      defaultClientPrice: null,
      supplier: "GlassForm Sydney",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-stone",
      name: "Stone benchtop allowance",
      category: "Cabinetry",
      description: "Natural or engineered stone benchtop allowance including templating",
      defaultUnit: "Square metre",
      defaultCost: 650,
      defaultClientPrice: null,
      supplier: "StoneWorks NSW",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-cabinet",
      name: "Cabinet installation labour",
      category: "Cabinetry",
      description: "Kitchen or vanity cabinet installation labour",
      defaultUnit: "Lump sum",
      defaultCost: 2800,
      defaultClientPrice: null,
      supplier: "Harbourline Fit-out Team",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-paint",
      name: "Painting labour",
      category: "Painting",
      description: "Interior painting labour including preparation",
      defaultUnit: "Hour",
      defaultCost: 75,
      defaultClientPrice: null,
      supplier: "FineFinish Painters",
      gstTreatment: "exclusive",
    }),
    priceItem({
      id: "pl-clean",
      name: "Final builders clean",
      category: "Other",
      description: "End-of-project builders clean ready for handover",
      defaultUnit: "Lump sum",
      defaultCost: 580,
      defaultClientPrice: null,
      supplier: "Sparkle Site Clean",
      gstTreatment: "exclusive",
    }),
  ];

  // Sample Quote 1: RQ-2026-0038 — Bathroom, Sent
  // Internal cost $21,840, margin 30% → client ex GST $31,200, GST $3,120, total $34,320
  const q1Lines: QuoteLineItem[] = [
    line({
      type: "trade",
      category: "trade",
      costCategory: "Demolition",
      name: "Bathroom demolition and strip-out",
      description: "Complete strip-out of existing bathroom fixtures, tiles and linings",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 2200,
      supplier: "Harbourline Demolition",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "Includes skip coordination",
      priceListItemId: null,
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 0,
    }),
    line({
      type: "price_list",
      category: "trade",
      costCategory: "Plumbing",
      name: "Licensed plumber, full day",
      description: "Rough-in and fit-off for bathroom renovation",
      quantity: 4,
      unit: "Day",
      unitCost: 850,
      supplier: "Harbourline Plumbing Partners",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-plumber",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 1,
    }),
    line({
      type: "price_list",
      category: "trade",
      costCategory: "Electrical",
      name: "Licensed electrician, full day",
      description: "Lighting, exhaust, GPO upgrades and compliance",
      quantity: 2,
      unit: "Day",
      unitCost: 780,
      supplier: "Shoreline Electrical",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-electrician",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 2,
    }),
    line({
      type: "price_list",
      category: "trade",
      costCategory: "Waterproofing",
      name: "Waterproofing bathroom",
      description: "Full waterproofing to Australian Standards with certificate",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 1350,
      supplier: "DrySeal NSW",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-waterproof",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 3,
    }),
    line({
      type: "price_list",
      category: "labour",
      costCategory: "Tiling",
      name: "Wall and floor tiling labour",
      description: "Wall and floor tiling including preparation",
      quantity: 28,
      unit: "Square metre",
      unitCost: 115,
      supplier: "Precision Tile Co",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-tiling",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 4,
    }),
    line({
      type: "allowance",
      category: "allowance",
      costCategory: "Materials",
      name: "Porcelain tiles allowance",
      description: "Tile selection allowance for walls and floors",
      quantity: 28,
      unit: "Square metre",
      unitCost: 65,
      supplier: "Tile Boutique Sydney",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "Cost absorption if over by <$200",
      priceListItemId: "pl-porcelain",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation:
        "Differences between this allowance and the final selected tile price may become a variation.",
      order: 5,
    }),
    line({
      type: "allowance",
      category: "allowance",
      costCategory: "Fixtures",
      name: "Custom vanity allowance",
      description: "Custom vanity unit including basin",
      quantity: 1,
      unit: "Allowance",
      unitCost: 2400,
      supplier: "Client selection",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-vanity",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation:
        "Differences between this allowance and the final selected product price may become a variation.",
      order: 6,
    }),
    line({
      type: "price_list",
      category: "material",
      costCategory: "Fixtures",
      name: "Frameless shower screen",
      description: "Custom frameless shower screen supply and install",
      quantity: 1,
      unit: "Each",
      unitCost: 1750,
      supplier: "GlassForm Sydney",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-shower",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 7,
    }),
    line({
      type: "price_list",
      category: "other",
      costCategory: "Waste Removal",
      name: "Skip bin, 4 m³",
      description: "Site waste removal",
      quantity: 1,
      unit: "Each",
      unitCost: 620,
      supplier: "CleanSite Waste",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-skip",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 8,
    }),
    line({
      type: "price_list",
      category: "labour",
      costCategory: "Other",
      name: "Final builders clean",
      description: "Handover clean",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 580,
      supplier: "Sparkle Site Clean",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-clean",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 9,
    }),
    // Extra trade line to bring cost to exactly 21840
    // Current sum: 2200+3400+1560+1350+3220+1820+2400+1750+620+580 = 18900
    // Need 2940 more
    line({
      type: "material",
      category: "material",
      costCategory: "Fixtures",
      name: "Tapware and bathroom fittings package",
      description: "Mixer taps, shower set, towel rails and accessories",
      quantity: 1,
      unit: "Set",
      unitCost: 1840,
      supplier: "Reece Trade",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "Trade pricing — do not show cost",
      priceListItemId: null,
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 10,
    }),
    line({
      type: "labour",
      category: "labour",
      costCategory: "Labour",
      name: "Project management and site supervision",
      description: "Coordination, inspections and client liaison",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 1100,
      supplier: "Harbourline",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: null,
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 11,
    }),
  ];
  // Verify: 18900+1840+1100 = 21840 ✓

  const quote1: Quote = {
    id: "quote-0038",
    quoteNumber: "RQ-2026-0038",
    version: 1,
    status: "Sent",
    clientId: "client-foster",
    projectTitle: "Main Bathroom Renovation",
    projectType: "Bathroom Renovation",
    projectAddress: "42 King Street",
    suburb: "Newtown",
    state: "NSW",
    postcode: "2042",
    issueDate: "2026-06-15",
    expiryDate: "2026-07-15",
    expectedDuration: "3–4 weeks",
    internalNotes: "Client prefers warm neutrals. Existing floor waste position to be retained.",
    scopeSections: [
      scope(
        "Demolition and site preparation",
        "Careful strip-out of the existing bathroom, protection of adjoining areas, and preparation of surfaces for new works.",
        0
      ),
      scope(
        "Plumbing",
        "Relocation and upgrade of plumbing services as required for the new layout, including rough-in and final fit-off of fixtures.",
        1
      ),
      scope(
        "Electrical",
        "New lighting points, exhaust fan, and power outlets including certificate of compliance.",
        2
      ),
      scope(
        "Waterproofing",
        "Full bathroom waterproofing system installed and certified to Australian Standards.",
        3
      ),
      scope(
        "Tiling",
        "Supply labour and install selected wall and floor tiles with neat detailing to niches, junctions and wet areas.",
        4
      ),
      scope(
        "Fixtures and fittings",
        "Supply and install vanity, shower screen, tapware package and bathroom accessories as specified.",
        5
      ),
      scope(
        "Waste removal",
        "Removal of demolition and construction waste from site using skip bin service.",
        6
      ),
      scope(
        "Final clean",
        "Builders clean at practical completion ready for handover.",
        7
      ),
    ],
    lineItems: q1Lines,
    pricingMethod: "margin",
    pricingPercentage: 30,
    exclusions: settings.defaultExclusions,
    assumptions: settings.defaultAssumptions,
    terms: settings.defaultTerms,
    paymentSchedule: settings.defaultPaymentSchedule,
    createdAt: "2026-06-15T09:00:00.000Z",
    updatedAt: "2026-06-18T14:30:00.000Z",
  };

  // Sample Quote 2: RQ-2026-0039 — Kitchen, Draft
  // Internal cost $38,500, margin 28%
  // Client ex = 38500 / 0.72 = 53472.222... → 53472.22
  // GST 10% = 5347.22
  // Total = 58819.44
  const q2Lines: QuoteLineItem[] = [
    line({
      type: "trade",
      category: "trade",
      costCategory: "Demolition",
      name: "Kitchen strip-out",
      description: "Remove existing cabinetry, appliances and associated finishes",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 3200,
      supplier: "Harbourline Demolition",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: null,
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 0,
    }),
    line({
      type: "price_list",
      category: "labour",
      costCategory: "Cabinetry",
      name: "Cabinet installation labour",
      description: "Install custom kitchen cabinetry",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 2800,
      supplier: "Harbourline Fit-out Team",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-cabinet",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 1,
    }),
    line({
      type: "material",
      category: "material",
      costCategory: "Cabinetry",
      name: "Custom kitchen cabinetry package",
      description: "Made-to-measure cabinets, doors, drawers and soft-close hardware",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 14500,
      supplier: "CabinetCraft Sydney",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "Factory lead time 5 weeks",
      priceListItemId: null,
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 2,
    }),
    line({
      type: "allowance",
      category: "allowance",
      costCategory: "Cabinetry",
      name: "Stone benchtop allowance",
      description: "Engineered stone benchtops including templating and install",
      quantity: 6,
      unit: "Square metre",
      unitCost: 650,
      supplier: "StoneWorks NSW",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-stone",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation:
        "Differences between this allowance and the final selected stone price may become a variation.",
      order: 3,
    }),
    line({
      type: "price_list",
      category: "trade",
      costCategory: "Plumbing",
      name: "Licensed plumber, full day",
      description: "Sink, dishwasher and associated plumbing",
      quantity: 2,
      unit: "Day",
      unitCost: 850,
      supplier: "Harbourline Plumbing Partners",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-plumber",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 4,
    }),
    line({
      type: "price_list",
      category: "trade",
      costCategory: "Electrical",
      name: "Licensed electrician, full day",
      description: "Appliance circuits, under-cabinet lighting and rangehood",
      quantity: 3,
      unit: "Day",
      unitCost: 780,
      supplier: "Shoreline Electrical",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-electrician",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 5,
    }),
    line({
      type: "allowance",
      category: "allowance",
      costCategory: "Appliances",
      name: "Appliance allowance",
      description: "Oven, cooktop, rangehood, dishwasher and fridge allowance",
      quantity: 1,
      unit: "Allowance",
      unitCost: 6500,
      supplier: "Client selection",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: null,
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation:
        "Differences between this allowance and the final selected appliance prices may become a variation.",
      order: 6,
    }),
    line({
      type: "price_list",
      category: "labour",
      costCategory: "Painting",
      name: "Painting labour",
      description: "Kitchen walls and ceiling preparation and paint",
      quantity: 16,
      unit: "Hour",
      unitCost: 75,
      supplier: "FineFinish Painters",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-paint",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 7,
    }),
    line({
      type: "price_list",
      category: "other",
      costCategory: "Waste Removal",
      name: "Skip bin, 4 m³",
      description: "Construction waste removal",
      quantity: 2,
      unit: "Each",
      unitCost: 620,
      supplier: "CleanSite Waste",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-skip",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 8,
    }),
    line({
      type: "price_list",
      category: "labour",
      costCategory: "Other",
      name: "Final builders clean",
      description: "Handover clean",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 580,
      supplier: "Sparkle Site Clean",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: "pl-clean",
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 9,
    }),
    // Current: 3200+2800+14500+3900+1700+2340+6500+1200+1240+580 = 37960
    // Need 540 more to hit 38500
    line({
      type: "material",
      category: "material",
      costCategory: "Materials",
      name: "Splashback and finishing materials",
      description: "Splashback substrate, silicone and finishing hardware",
      quantity: 1,
      unit: "Lump sum",
      unitCost: 540,
      supplier: "Various",
      gstTreatment: "exclusive",
      clientVisible: true,
      internalNote: "",
      priceListItemId: null,
      pricingOverride: null,
      percentageOverride: null,
      fixedClientPrice: null,
      allowanceExplanation: "",
      order: 10,
    }),
  ];

  const quote2: Quote = {
    id: "quote-0039",
    quoteNumber: "RQ-2026-0039",
    version: 1,
    status: "Draft",
    clientId: "client-mitchell",
    projectTitle: "Kitchen Renovation",
    projectType: "Kitchen Renovation",
    projectAddress: "15 Pacific Highway",
    suburb: "Chatswood",
    state: "NSW",
    postcode: "2067",
    issueDate: "2026-07-10",
    expiryDate: "2026-08-09",
    expectedDuration: "5–6 weeks",
    internalNotes: "Client considering island bench. Confirm appliance package before ordering.",
    scopeSections: [
      scope(
        "Demolition and site preparation",
        "Strip-out of existing kitchen, protection of living areas, and preparation for new cabinetry.",
        0
      ),
      scope(
        "Cabinetry",
        "Supply and install custom kitchen cabinetry including soft-close hardware and finishing.",
        1
      ),
      scope(
        "Benchtops",
        "Template, supply and install stone benchtops to selected specification.",
        2
      ),
      scope(
        "Plumbing",
        "Sink, tapware and dishwasher connections including rough-in and fit-off.",
        3
      ),
      scope(
        "Electrical",
        "Appliance circuits, lighting upgrades and rangehood connection with compliance certificate.",
        4
      ),
      scope(
        "Appliances",
        "Supply coordination and installation of selected kitchen appliances within the stated allowance.",
        5
      ),
      scope(
        "Painting",
        "Preparation and painting of kitchen walls and ceiling.",
        6
      ),
      scope(
        "Waste removal",
        "Removal of demolition and packaging waste from site.",
        7
      ),
      scope(
        "Final clean",
        "Builders clean at practical completion.",
        8
      ),
    ],
    lineItems: q2Lines,
    pricingMethod: "margin",
    pricingPercentage: 28,
    exclusions: settings.defaultExclusions,
    assumptions: settings.defaultAssumptions,
    terms: settings.defaultTerms,
    paymentSchedule: settings.defaultPaymentSchedule,
    createdAt: "2026-07-10T10:00:00.000Z",
    updatedAt: "2026-07-20T16:45:00.000Z",
  };

  // Third quote — Accepted ensuite for dashboard variety
  const quote3Cost = 12400;
  const quote3ClientEx = applyPricing(quote3Cost, "margin", 30);
  void quote3ClientEx;

  const quote3: Quote = {
    id: "quote-0037",
    quoteNumber: "RQ-2026-0037",
    version: 2,
    status: "Accepted",
    clientId: "client-collins",
    projectTitle: "Ensuite Renovation",
    projectType: "Ensuite Renovation",
    projectAddress: "88 Church Street",
    suburb: "Parramatta",
    state: "NSW",
    postcode: "2150",
    issueDate: "2026-05-20",
    expiryDate: "2026-06-19",
    expectedDuration: "2–3 weeks",
    internalNotes: "Strata approval received. Start confirmed for August.",
    scopeSections: [
      scope(
        "Demolition and site preparation",
        "Strip-out of existing ensuite and preparation for waterproofing and tiling.",
        0
      ),
      scope(
        "Plumbing",
        "Update plumbing services for new shower, vanity and toilet positions.",
        1
      ),
      scope(
        "Waterproofing",
        "Full ensuite waterproofing with certification.",
        2
      ),
      scope(
        "Tiling",
        "Wall and floor tiling to selected porcelain tiles.",
        3
      ),
      scope(
        "Fixtures and fittings",
        "Supply and install vanity, shower screen and tapware.",
        4
      ),
    ],
    lineItems: [
      line({
        type: "trade",
        category: "trade",
        costCategory: "Demolition",
        name: "Ensuite strip-out",
        description: "Complete ensuite demolition",
        quantity: 1,
        unit: "Lump sum",
        unitCost: 1600,
        supplier: "Harbourline",
        gstTreatment: "exclusive",
        clientVisible: true,
        internalNote: "",
        priceListItemId: null,
        pricingOverride: null,
        percentageOverride: null,
        fixedClientPrice: null,
        allowanceExplanation: "",
        order: 0,
      }),
      line({
        type: "price_list",
        category: "trade",
        costCategory: "Plumbing",
        name: "Licensed plumber, full day",
        description: "Ensuite plumbing works",
        quantity: 3,
        unit: "Day",
        unitCost: 850,
        supplier: "Harbourline Plumbing Partners",
        gstTreatment: "exclusive",
        clientVisible: true,
        internalNote: "",
        priceListItemId: "pl-plumber",
        pricingOverride: null,
        percentageOverride: null,
        fixedClientPrice: null,
        allowanceExplanation: "",
        order: 1,
      }),
      line({
        type: "price_list",
        category: "trade",
        costCategory: "Waterproofing",
        name: "Waterproofing bathroom",
        description: "Ensuite waterproofing",
        quantity: 1,
        unit: "Lump sum",
        unitCost: 1350,
        supplier: "DrySeal NSW",
        gstTreatment: "exclusive",
        clientVisible: true,
        internalNote: "",
        priceListItemId: "pl-waterproof",
        pricingOverride: null,
        percentageOverride: null,
        fixedClientPrice: null,
        allowanceExplanation: "",
        order: 2,
      }),
      line({
        type: "price_list",
        category: "labour",
        costCategory: "Tiling",
        name: "Wall and floor tiling labour",
        description: "Ensuite tiling",
        quantity: 18,
        unit: "Square metre",
        unitCost: 115,
        supplier: "Precision Tile Co",
        gstTreatment: "exclusive",
        clientVisible: true,
        internalNote: "",
        priceListItemId: "pl-tiling",
        pricingOverride: null,
        percentageOverride: null,
        fixedClientPrice: null,
        allowanceExplanation: "",
        order: 3,
      }),
      line({
        type: "allowance",
        category: "allowance",
        costCategory: "Materials",
        name: "Porcelain tiles allowance",
        description: "Tile allowance",
        quantity: 18,
        unit: "Square metre",
        unitCost: 65,
        supplier: "Tile Boutique Sydney",
        gstTreatment: "exclusive",
        clientVisible: true,
        internalNote: "",
        priceListItemId: "pl-porcelain",
        pricingOverride: null,
        percentageOverride: null,
        fixedClientPrice: null,
        allowanceExplanation:
          "Differences between this allowance and the final selected tile price may become a variation.",
        order: 4,
      }),
      line({
        type: "price_list",
        category: "material",
        costCategory: "Fixtures",
        name: "Frameless shower screen",
        description: "Ensuite shower screen",
        quantity: 1,
        unit: "Each",
        unitCost: 1750,
        supplier: "GlassForm Sydney",
        gstTreatment: "exclusive",
        clientVisible: true,
        internalNote: "",
        priceListItemId: "pl-shower",
        pricingOverride: null,
        percentageOverride: null,
        fixedClientPrice: null,
        allowanceExplanation: "",
        order: 5,
      }),
      line({
        type: "labour",
        category: "labour",
        costCategory: "Labour",
        name: "Supervision and coordination",
        description: "Project coordination",
        quantity: 1,
        unit: "Lump sum",
        unitCost: 1030,
        supplier: "Harbourline",
        gstTreatment: "exclusive",
        clientVisible: true,
        internalNote: "",
        priceListItemId: null,
        pricingOverride: null,
        percentageOverride: null,
        fixedClientPrice: null,
        allowanceExplanation: "",
        order: 6,
      }),
    ],
    // 1600+2550+1350+2070+1170+1750+1030 = 11520 — adjust
    // Let me recalculate for ~12400: need 880 more... Actually leave as is, totals will be accurate
    pricingMethod: "margin",
    pricingPercentage: 30,
    exclusions: settings.defaultExclusions,
    assumptions: settings.defaultAssumptions,
    terms: settings.defaultTerms,
    paymentSchedule: settings.defaultPaymentSchedule,
    createdAt: "2026-05-20T08:00:00.000Z",
    updatedAt: "2026-06-02T11:20:00.000Z",
  };

  // Verify quote1 cost
  const q1Cost = q1Lines.reduce(
    (s, i) => s + calculateLineCost(i.quantity, i.unitCost),
    0
  );
  if (roundMoney(q1Cost) !== 21840) {
    console.warn("Seed quote 1 cost mismatch:", q1Cost);
  }

  const q2Cost = q2Lines.reduce(
    (s, i) => s + calculateLineCost(i.quantity, i.unitCost),
    0
  );
  if (roundMoney(q2Cost) !== 38500) {
    console.warn("Seed quote 2 cost mismatch:", q2Cost);
  }

  return {
    clients,
    priceList,
    quotes: [quote1, quote2, quote3],
    settings,
    seeded: true,
  };
}
