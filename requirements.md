# Broiler Farm Records — Requirements

## Product requirements (carried over, unchanged)
- Owner-scoped persistent records with Manus sign-in; every read/edit/delete scoped to the signed-in owner. Local-browser ledger mode with JSON backup export/import when no account backend is configured.
- Batch register is the anchor: unique Batch ID links daily log, feed stock, expenses, mortality, health, weight samples and sales to the correct flock. Batch IDs never mix flocks.
- Registers: batch, daily flock log, feed stock & usage, expense tracking (fixed vs batch, categories, paid/outstanding, CSV export), mortality & culls, health/vaccination/treatments (record-only, never a prescription; withdrawal end derived), weight samples (average derived, labelled a sample), sales & receivables (gross/net/due derived; cash received kept separate from amount due), equipment & assets.
- Derived fields are calculated, never typed: closing live birds, feed purchase value & closing stock, expense totals/outstanding, withdrawal end date, sample average weight, sale gross/net/due, asset total cost.
- Dashboard shows batch-level chicks placed, deaths, culls, birds sold, live weight sold, feed purchased/used, expenses, sales gross value, cash received, buyer amount due, and the simple result (sales gross − recorded expenses) clearly labelled as not final profit.
- 35-day management plan: per-batch daily morning/afternoon/evening checklists, day guidance, crop-fill checks, pre-arrival and equipment checklists, persisted per batch.
- In-app guide preserving workbook rules (separate batches, record observations, log deaths/culls same day, separate feed purchase/issue, separate cash/due, follow qualified vet/label instructions, consistent units).
- Responsive phone + desktop entry/view/edit with search and batch filters; delete confirmation; required-field and numeric validation.

## Redesign requirements (2026-12-23)
- Overall industry-grade redesign: engaging, organized, professional product feel across every screen (shell, dashboard, registers, expenses, plan, guide, auth, forms, empty/loading/error states).
- Collapsible sidebar with grouped navigation and per-register record counts; topbar with breadcrumb, global search (⌘K command palette), active-batch switcher, language toggle (EN/BN) and light/dark theme toggle.
- Mobile: bottom navigation bar with centre quick-add and slide-over drawer for all registers (replacing the cramped popover menu).
- Dashboard: batch hero with cycle day + progress, KPI cards (live-bird estimate, mortality rate, feed per bird / FCR when computable, latest sample weight), weight-growth and feed charts, expense breakdown, actionable alerts (buyer dues, outstanding expenses, active medicine withdrawals, low/negative feed stock, missing today's daily log), recent activity, quick actions. Estimates must be labelled as estimates; unavailable values show "—", never invented numbers.
- Registers: summary stat strip per register, status pills for paid/outstanding/due/withdrawal states, sticky toolbar with search + batch filter + clear, polished desktop tables and mobile cards.
- Forms: grouped, readable fields with live computed previews and sticky footer; same fields, validation and derivation as before.
- Design tokens with light + dark themes; tabular numerals; Bengali + English for every new string; short functional motion; keyboard-accessible focus states.
- Preserve all existing data, calculations, storage keys, backup format and backend contracts. No schema changes. Demo preview only — do not publish permanently.
