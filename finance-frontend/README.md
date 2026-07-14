# Finance Analytics — Frontend

React 18 + TypeScript + Vite SPA for the Finance Data Analytics & Reporting System.

## Requirements

- Node.js 18+
- The [backend API](../finance-backend) running (or pointed at a remote URL)

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure API URL
cp .env.example .env
# Edit VITE_API_BASE_URL to point at your backend

# 3. Start development server
npm run dev
```

Opens at `http://localhost:5173`.

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL (e.g. `http://localhost:5000`) |

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Development server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build locally |
| `npm test` | Run Vitest test suite (single pass) |
| `npm run test:watch` | Vitest in watch mode |

## Routes

| Path | Description |
|---|---|
| `/login` | Sign in |
| `/register` | Create account |
| `/dashboard` | Overview: hero stats, Sankey cash-flow, charts, recent transactions |
| `/transactions` | Full ledger with search, filters, pagination, add/edit/delete |
| `/budgets` | Budget vs actual by category with progress bars |
| `/goals` | Financial goal tracking with progress |
| `/import` | CSV/Excel upload + "Generate sample data" |
| `/reports` | Date-range reports, PDF/Excel export, 3-month forecast |
| `/settings` | Profile, password, accounts, light/dark mode toggle |

## Design System

Tokens live in `src/index.css` as CSS custom properties and Tailwind theme extensions:

| Token | Value | Usage |
|---|---|---|
| `--color-ink-navy` | `#12172B` | Dark mode background |
| `--color-parchment` | `#F7F5F0` | Light mode background |
| `--color-emerald` | `#1F6F54` | Income, positive, CTAs |
| `--color-rust` | `#B0413E` | Expenses, negative, danger |
| `--color-gold` | `#C9A24B` | Warnings, savings highlight |
| `--color-slate` | `#5B6472` | Secondary text |
| `--font-display` | Fraunces (serif) | Hero stat numbers |
| `--font-sans` | Inter | UI chrome and body |
| `--font-mono` | IBM Plex Mono | Ledger numbers, chart axes |

## Tech Stack

- **Routing**: React Router v7
- **Server state**: TanStack Query v5 (caching, optimistic updates)
- **Forms**: React Hook Form + Zod validation
- **Styling**: Tailwind CSS v4 with design tokens
- **Charts**: Recharts (standard charts) + D3 / d3-sankey (Sankey cash-flow)
- **HTTP**: Axios with JWT interceptor (auto-attaches token, redirects on 401)
- **Tests**: Vitest + React Testing Library

## Key Components

| Component | Location | Purpose |
|---|---|---|
| `SankeyDiagram` | `components/charts/` | D3-powered cash-flow Sankey (signature visualization) |
| `HeroStat` | `components/ui/` | Count-up animated stat numbers |
| `LedgerTable` | `components/ui/` | Statement-styled sortable transaction table |
| `EmptyState` | `components/ui/` | Action-oriented empty states |
| `Skeleton` | `components/ui/` | Layout-matching loading placeholders |
| `Modal` | `components/ui/` | Accessible dialog with focus trap + Esc to close |
| `Toast` | `components/ui/` | Surfaced backend error messages and confirmations |

## Deploy (static, no Docker)

```bash
npm run build
# Serve the dist/ folder from any static host
```

**Vercel**: connect the repo, set `VITE_API_BASE_URL`, deploy.  
**Netlify**: same — connect repo, add env var, publish `dist/`.  
**Manual**: `npx serve dist` or copy `dist/` to any static file server.

> For client-side routing (React Router) to work on Netlify/Vercel, a redirect rule is needed:  
> Netlify: add `_redirects` with `/* /index.html 200`  
> Vercel: `vercel.json` with `{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }`
