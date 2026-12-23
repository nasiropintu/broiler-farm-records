# Broiler Farm Records — Architecture & Design (Redesign)

## Existing system (preserved)
- Stack: React 19 + Vite + Tailwind CSS v4 + shadcn/Radix UI primitives, Express/tRPC/Drizzle/MySQL backend, Capacitor Android shell, PWA service worker.
- Data: generic typed register model in `shared/farmRecords.ts` (batch, dailyLog, feedStock, expense, expenseCategory, mortality, health, weightSample, sale, asset) with derived fields computed in `deriveRecordData` / `enrichFarmRecords`. Owner-scoped persistence via tRPC; local-browser ledger mode (`localFarmRecords.ts`) when no OAuth portal is configured. JSON backup export/import and expense CSV export remain.
- i18n: English/Bengali UI strings in `client/src/lib/i18n.ts`; all new strings must ship in both languages.
- Views today are internal state (`activeView` in `client/src/pages/Home.tsx`): dashboard, 35-day plan, expense workspace, guide, and one generic register page driven by register definitions.

## Redesign direction — "Shedline Pro"
Chosen style (from audit): evolve the existing Shedline Industrial identity (slate + copper, IBM Plex Sans) into a modern farm operations console. Alternatives considered: (1) soft consumer fintech look — rejected, wrong trust signal for field data entry; (2) dark-only ops console — rejected, farm use is bright-light/mobile heavy; light theme stays primary with a first-class dark theme.

- **Design Movement:** Contemporary workshop instrumentation / operations console — precise, tabular, calm.
- **Core Principles:** legibility at a glance; one clear primary action per screen; honest arithmetic (derived values always labelled, estimates never presented as facts); batch context always visible.
- **Color Philosophy:** warm paper light theme with deep slate surfaces; copper reserved for primary actions, active states and key highlights; green/blue/rose used semantically (health/feed/money/mortality). Full dark theme with the same tokens inverted.
- **Layout Paradigm:** collapsible icon rail sidebar (desktop) + sticky topbar with batch switcher, global search and theme/language controls; mobile gets a bottom navigation bar with a centre quick-add action and a slide-over drawer for all registers. Dashboard is a layered workbench: hero batch header → KPI band → charts/insights → alerts & activity.
- **Signature Elements:** copper active-nav rail, tabular mono numerals for money/counts, status pills (Paid / Outstanding / Due / Withdrawal), day-progress ring for the active batch.
- **Interaction Philosophy:** fast explicit entry; ⌘K command palette for views and quick-add; filters preserved while editing; destructive actions confirmed; motion short and functional (view fade/slide, card hover lift, progress transitions).
- **Animation:** 150–250ms ease-out transitions only; skeleton loading; no looping ornament. Respect `prefers-reduced-motion`.
- **Typography System:** IBM Plex Sans (UI) + Noto Sans Bengali (Bengali) + IBM Plex Mono for tabular numerals/money. Tight, bold page titles; 9–11px uppercase eyebrows for instrument labels.
- **Brand Essence:** the dependable flock ledger for broiler-farm operators — clear, exact, practical. Adjectives: precise, trustworthy, calm.
- **Brand Voice:** concise operational lines. Examples: "Record today's flock check." / "Cash received and amount due stay separate."
- **Wordmark & Logo:** existing Shedline line-art shed/fowl mark in a copper-tinted rounded square.
- **Signature Brand Color:** copper `#C9824A` (deep `#9D5F35`) against slate `#34424D`.

## Implementation structure (redesign)
- `client/src/index.css` — full design-token system (light/dark), shell, dashboard, register, plan, modal, palette, bottom-nav and responsive styles. Existing class names preserved so register/plan logic is untouched.
- `client/src/lib/insights.ts` — pure derived insights from enriched records: batch KPIs (live-bird estimate, mortality rate, feed per bird, FCR when sales exist, latest weight/ADG), alerts (dues, outstanding expenses, active withdrawals, low/negative feed stock, missing today's log), recent activity, weight series and feed series for charts. No invented data: unavailable metrics render as "—" with an honest note.
- `client/src/components/DashboardPro.tsx` — hero header with day ring, KPI cards with sparklines, Recharts weight-growth and feed charts, expense donut, alerts panel, activity feed, quick actions.
- `client/src/components/CommandPalette.tsx` — ⌘K palette: jump to any view/register, quick-add any record type, switch batch, toggle language/theme.
- `client/src/pages/Home.tsx` — shell wiring: collapsible sidebar with per-register counts, topbar (search, batch switcher, theme, language), mobile bottom nav + drawer, register summary strips and status pills, redesigned auth/empty/loading states. All CRUD, validation and derived-field logic unchanged.
- `client/src/components/ManagementPlanPage.tsx` — restyled through the token system (progress, checklist and calendar cards); logic unchanged.
- `client/src/contexts/ThemeContext.tsx` — enabled as switchable with persistence (light default).
- `client/index.html` — adds IBM Plex Mono; theme-color updated.

## Non-goals
No schema changes, no new record types, no data migration, no seeding of sample farm data, no publishing (demo preview only unless the owner asks).
