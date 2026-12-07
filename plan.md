# Broiler Farm Records — Implementation Plan

## Product and implementation

Build a responsive web application for recording, viewing, and editing the operational registers in `Broiler_Farm_Record_Tracker.xlsx`. The workbook is a blank record template: it has register headers and formula columns, but no flock transactions to import. Do not seed invented farm data. Include a batch-focused dashboard and clearly label its simple recorded result as sales gross value less recorded expenses, not final profit.

Use the initialized React/Express/tRPC/Drizzle stack and the selected managed MySQL database. Reuse the starter’s Manus OAuth session and protected tRPC procedure; store each record with its owner ID so signed-in users can access their own farm data across Android and desktop. The app has a generic typed register row model (record type, owner, batch ID, date, JSON payload, timestamps), validated CRUD procedures, and client-side register metadata that defines field labels, input types, and display values. Enforce per-owner batch ID uniqueness. Validate required fields and numeric values; derive workbook formula fields in the UI and backend-safe calculations rather than asking users to type totals. Read records through owner-scoped queries and preserve workbook distinctions (e.g., cash received vs amount due, suspected causes vs diagnoses, sampled bird weights vs full-flock estimates).

Implement the workbook’s batch register, daily flock log, feed stock & usage, expenses, mortality & culls, health & treatments, weight samples, sales & receivables, equipment & assets, and batch dashboard. Add an in-app guide that preserves the workbook’s important operating notes: keep flock IDs separate, record observations rather than guesses, log deaths/culls when they occur, separate feed purchases and issues, capture cash received apart from amounts owed, and follow qualified veterinary/product-label instructions without prescribing treatment. Provide search/filter by batch and date where it is meaningful, readable register tables on desktop, and compact cards/forms on mobile. Include edit and delete controls with confirmation for deletion. Include an export of the current user’s records to CSV only if it fits without displacing complete register CRUD.

## Design

Use the confirmed **Shedline Industrial** direction: an equipment-console aesthetic with slate surfaces, restrained copper highlights, and precise sans-serif labels.

- **Design movement:** Contemporary workshop instrumentation, adapted for practical farm recordkeeping.
- **Core principles:** Legibility at a glance; dense information without cramped touch targets; trustworthy arithmetic; consistent batch context.
- **Color philosophy:** Slate surfaces signal dependable equipment and reduce glare; copper is reserved for emphasis and primary actions; muted neutrals keep long record lists calm.
- **Layout paradigm:** Desktop uses a persistent narrow navigation rail and an expansive workbench area; mobile collapses navigation into a compact top bar and thumb-friendly bottom/overflow navigation, with forms in single-column flow.
- **Signature elements:** Small copper status/selection indicators; monospaced-style numeric totals; compact register labels that echo instrument markings.
- **Interaction philosophy:** Fast, explicit entry with derived fields visible before saving; preserve filters when editing; confirm destructive actions; never imply an unrecorded value.
- **Animation:** Restrained, short opacity/position transitions for dialogs and navigation only; no looping motion or ornamental movement.
- **Typography system:** IBM Plex Sans (with system sans fallback); clear title/section/body/label hierarchy; tabular numerals for amounts and counts.
- **Brand essence:** A straightforward flock ledger for small broiler-farm operators; dependable, clear, practical.
- **Brand voice:** Headings and actions are concise and operational. Example: “Record today’s flock check.” “Cash received and amount due stay separate.”
- **Wordmark & logo:** A simple line-art ledger mark paired with a minimal shed-roof/fowl silhouette; render as a small inline SVG or CSS mark, not a stock illustration.
- **Signature brand color:** Copper `#C9824A`, used sparingly against slate `#34424D`.

## Project structure

- `client/src/pages/Home.tsx`: responsive dashboard and register workspace, including register navigation, search/filter controls, record lists/cards, entry/edit forms, deletion confirmation, and workbook guidance.
- `shared/farmRecords.ts`: shared workbook-aligned register definitions, field metadata, display helpers, and derived-value calculations.
- `client/src/index.css`: Shedline Industrial palette, typography, touch-friendly controls, and responsive phone/desktop layouts.
- `server/routers.ts`: authenticated owner-scoped record listing, saving, deletion, Batch ID validation, and database conflict translation.
- `drizzle/schema.ts` and `drizzle/`: durable `farm_records` schema, SQL migrations, and snapshots, including owner-scoped unique Batch IDs.
- `client/public/manus-routes.json` and `client/public/brand-mark.svg`: served route manifest and custom app mark; `app.config.ts` holds the project logo metadata.

## Delivery approach

Keep the starter’s Web/TypeScript runtime and database configuration. Complete the module in the initialized project, run the database migration, TypeScript check and production build, then run the platform-managed dev service and verify the local preview responds. Save the finished work to the canonical project Git remote as a Webdev checkpoint; do not publish the app unless asked.
