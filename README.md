# PE Portfolio Dashboard

Client-side demo for tracking PE portfolio companies against plan. Next.js (App Router, TypeScript) + Tailwind + Recharts. All data lives in `data/portfolio.json`, imported directly — no DB, API routes, or auth.

## Run

Requires Node 22 (`nvm use`).

```bash
npm install
npm run dev          # http://localhost:3000
```

## Checks

```bash
npm run lint
npm run typecheck
npm run test:coverage   # Vitest; lib/metrics.ts must stay at 100% coverage
npm run build
npx playwright install chromium   # once
npm run test:e2e        # cumulative demo script against `next start` (run build first)
```

`npm run check` runs lint, typecheck, unit tests and build. CI (`.github/workflows/ci.yml`) runs all of the above plus E2E on every PR.

## Layout

| Path | Purpose |
|---|---|
| `lib/types.ts` | `PortfolioCompany` data contract (USD millions) and `AnswerKey` |
| `lib/metrics.ts` | Pure `moic`, `varianceToPlan`, `attainmentPct`, `status` (±5% EBITDA band, edges count as on-track) |
| `lib/data.ts` | Single import point for portfolio data |
| `lib/format.ts` | Currency / % / MOIC formatting |
| `lib/status-style.ts` | Status labels and colors shared by badges, cards and charts |
| `lib/validate.ts` | Runtime contract check used by tests |
| `data/portfolio.json` | Dashboard data (placeholder copy of the sample until the generator lands) |
| `data/portfolio.sample.json` | 2 hand-written companies |
| `data/answer-key.json` | Planted misses/beats and expected status counts; E2E evals assert against it |
| `components/` | `FundSummary`, `ChartsRow`, `PortfolioTable` are placeholders filled by later tickets |
| `e2e/demo.spec.ts` | Cumulative demo script — each ticket adds a step |
