# RenovateQuote — Kitchen & Bathroom Quoting System

Production-quality demo for an Australian residential kitchen & bathroom renovation business.

## Demo login

- **Email:** `owner@renovatequote.com.au`
- **Password:** `Demo123!`

## Features

- Secure demo authentication
- Dashboard with live quote metrics
- Client management
- Saved price list with cost snapshots
- Step-by-step quote builder (client → scope → costing → summary)
- Gross margin **and** markup (different formulas)
- Australian GST (exclusive / inclusive / free)
- Internal cost view vs client preview (costs never leak to PDF)
- Auto-save + offline draft recovery
- Branded PDF download / preview / print
- Business settings for branding and defaults
- Realistic Harbourline sample data

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Tests

```bash
npm test
```

## Deploy to Vercel

1. Push this repo to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Deploy (no environment variables required for this demo)

Data is stored in the browser (localStorage) so the demo works immediately with zero backend setup. Use **Business Settings → Reset demo data** to restore sample quotes anytime.

## Tech

- Next.js App Router + TypeScript
- Tailwind CSS + shadcn/ui
- Zustand (persisted store)
- @react-pdf/renderer
- Vitest calculation tests
