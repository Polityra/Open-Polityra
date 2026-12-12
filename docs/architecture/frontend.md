# Frontend Architecture — Polityra Atlas Platform

## Technology Stack

- **Framework**: Next.js 16+ with App Router (React Server Components)
- **Language**: TypeScript
- **Styling**: Tailwind CSS with @tailwindcss/turbopack
- **Charts**: Recharts for data visualization
- **Icons**: Lucide React
- **State Management**: React context + useSyncExternalStore patterns

## Application Structure

```
apps/web/src/
├── app/                          # Next.js App Router pages
│   ├── (public)/                 # Public routes (no auth required)
│   │   ├── page.tsx              # Landing page
│   │   ├── about/page.tsx        # Mission and governance
│   │   ├── research/page.tsx     # Research areas overview
│   │   └── methodology/page.tsx  # Research methods documentation
│   ├── (dashboard)/              # Authenticated routes
│   │   ├── layout.tsx            # Sidebar + header layout
│   │   ├── dashboard/page.tsx    # Strategic overview
│   │   ├── economy/geopolitics/security/resilience/...
│   │   ├── analyses/            # History + durable analysis detail routes
│   │   ├── reviews/             # Human claim review queue
│   │   ├── claims/[id]/          # Claim provenance and verification history
│   │   ├── scenarios/page.tsx    # Scenario modeling tools
│   │   ├── forecasting/page.tsx  # Forecast visualization
│   │   ├── reports/page.tsx      # Research report registry
│   │   └── sources/page.tsx      # Source explorer
│   └── api/                      # Next.js route handlers (minimal)
├── components/                   # Reusable UI components
│   ├── layout/Sidebar.tsx        # Navigation sidebar
│   ├── charts/SummaryChart.tsx   # Shared chart wrapper
│   └── common/                   # Buttons, dialogs, loading states
├── features/                     # Feature-specific modules
│   ├── economic-analysis/
│   ├── geopolitical-analysis/
│   ├── risk-analysis/
│   └── scenario-builder/
├── hooks/                        # Shared React hooks
├── lib/                          # API client and utilities
├── stores/                       # Client-side state management
├── types/                        # Frontend TypeScript types
└── styles/                       # Global styles and design tokens
```

## Key Design Decisions

1. **Shared UI via `@polityra-atlas/ui`**: All reusable components live in the shared UI package;
   pages compose them.
2. **Typed API client via `@polityra-atlas/api-client`**: No raw fetch calls in page code — all API
   interactions use the typed client.
3. **Dark navy/blue theme**: Professional visual identity matching Polityra Atlas's design tokens.
4. **Server Components by default**: Pages are server components; only interactive elements use
   `'use client'`.
5. **Durable async workflow**: `AnalysisRunner` queues a request and polls its saved analysis ID. It
   never treats an HTTP timeout as a failed analysis. Users can continue through Analysis History,
   the detail page and Human Review without losing the running job.

## Dashboard workflow

The world overview uses the stored news archive, source registry and recent analyses. Topic filters
apply to the latest 50 news items and reflect the topics configured on their feeds, not independent
event classification. Headlines link to their publishers and are not independently verified. The
globe is an illustrative, static orthographic view using public-domain
[Natural Earth 1:110m land data](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).
News items do not currently have event coordinates, and cyber-attack telemetry is not connected, so
the globe does not plot incidents or live tracks. The separate CISA catalog panel displays stored
vulnerability entries when that optional source is enabled; it is not an attack feed.

The main globe is an interactive local canvas using orthographic 3D projection. It supports pointer
rotation, wheel zoom and visible controls, and plots individual positions from the latest retained
aviation snapshot. Icons do not indicate heading; the observations are delayed and cover only the
provider's military-labelled subset. Natural Earth country polygons are rendered from a
public-domain local geometry file; their outlines remain visible at the poles and inverse projection
supports country hover labels.

1. A domain page explains the selected evidence scope and queues a focused research question.
2. The API returns a `pending` analysis immediately.
3. The analysis runner tracks `pending`, `running`, `completed` and `failed` states.
4. `/dashboard/analyses` provides searchable history and `/dashboard/analyses/:id` shows the saved
   result, evidence, uncertainty, parameters and error details.
5. `/dashboard/reviews` presents claims that require human decisions. Reviews preserve the reviewer,
   decision and note; `/dashboard/claims/:id` exposes the supporting and contradictory evidence
   chain.
