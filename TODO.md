# TODO — Broiler Farm Records

Implementation complete. Verified with TypeScript checking, production build, HTTP health/route checks, and managed database schema inspection. Interactive sign-in/record-entry was not browser-tested in this run.

- [x] **Owner-scoped persistent records and login**
  - Use the starter’s real Manus OAuth session; do not invent a development user or bypass login.
  - Persist records in the selected managed database and associate each record with its signed-in owner.
  - Scope every read, edit, and delete to that owner so the same account sees its data on Android and desktop.
  - Validate fields and preserve data when changing or restarting the app.

- [x] **Batch register**
  - Enter, view, and edit Batch ID, Farm / Shed, Chick arrival date, Source / hatchery, Breed / strain, Chicks placed, Age at placement (days), Purchase price / chick (৳), Transport (৳), Planned sale window, Actual sale date, Final birds sold, Total live weight sold (kg), and Notes.
  - Keep Batch IDs distinct and use them to link records to the correct flock.

- [x] **Daily flock log**
  - Enter, view, and edit Date, Batch ID, Bird age (days), Opening live birds, Deaths today, Culls today, Closing live birds, Feed used (kg), Water used (L), Water appearance / supply, Temperature (°C), Ventilation / air quality, Litter condition, Bird behaviour / activity, Symptoms observed, Action taken / who advised, Checked by, and Notes.
  - Calculate closing live birds from opening birds less deaths and culls; do not replace an explicitly recorded observation with a guess.

- [x] **Feed stock & usage register**
  - Enter, view, and edit Date, Batch ID, Transaction type (Purchase / Issue / Adjustment), Feed type / phase, Supplier, Quantity in (kg), Quantity out / used (kg), Unit price (৳/kg), Total purchase value (৳), Receipt / reference, Closing stock (kg), and Notes.
  - Record purchases and daily issues/usage as separate transactions and calculate purchase value and stock balance.

- [x] **Expense register**
  - Enter, view, and edit Date, Batch ID, Category, Description / item, Supplier / paid to, Quantity, Unit, Unit cost (৳), Total amount (৳), Payment method, Paid?, Receipt / reference, and Notes.
  - Calculate total amount from quantity and unit cost, and preserve paid/unpaid state.

- [x] **Mortality & culls register**
  - Enter, view, and edit Date, Batch ID, Bird age (days), Event (Death / Culling), Number of birds, Observed signs / condition, Suspected cause (unconfirmed), Veterinarian / adviser contacted, Action / disposal, Evidence / photo reference, Recorded by, and Notes.
  - Keep suspected cause clearly unconfirmed and keep mortality/culls separately visible from daily notes.

- [x] **Health, vaccination & treatment register**
  - Enter, view, and edit Date, Batch ID, Bird age (days), Record type, Vaccine / medicine / treatment, Reason / purpose, Product / brand, Dose as prescribed, Route, Given by, Veterinarian / source of instruction, Withdrawal period (days), Withdrawal end date, Cost (৳), Batch / expiry no., Reaction / outcome, and Notes.
  - Record what was actually advised and administered; do not prescribe a medicine schedule.

- [x] **Bird weight samples register**
  - Enter, view, and edit Date, Batch ID, Bird age (days), Sample size (birds), Total sample weight (kg), Average weight (kg/bird), Lowest (kg), Highest (kg), Scale used, Sampling method / location, Recorded by, and Notes.
  - Calculate average weight as total sample weight divided by sample size; identify the value as a sample, not an exact whole-flock weight.

- [x] **Sales & receivables register**
  - Enter, view, and edit Sale date, Batch ID, Buyer / customer, Birds sold, Live weight sold (kg), Price (৳/kg), Gross sale value (৳), Other deductions (৳), Net amount (৳), Cash received (৳), Amount due (৳), Payment date, Market / destination, Receipt / invoice no., and Notes.
  - Calculate gross sale value, net amount, and amount due; keep cash received separate from amounts owed.

- [x] **Equipment & assets register**
  - Enter, view, and edit Purchase date, Item, Category, Quantity, Unit, Unit price (৳), Total cost (৳), Supplier, Useful life / condition, Location, Receipt reference, and Notes.
  - Calculate total cost; keep durable items separate from recurring batch expenses.

- [x] **Batch dashboard and workbook guidance**
  - Show batch-level chicks placed, recorded deaths, recorded culls, birds sold, live weight sold, feed purchased, feed issued/used, recorded expenses, sales gross value, cash received, buyer amount due, and simple result before unrecorded costs.
  - Define the simple result as sales gross value less recorded expenses and show that it is not final profit unless all costs and other factors are accounted for.
  - Preserve the workbook notes: do not mix batches; enter dates as dates, quantities in kg or birds, and money in ৳; keep evidence/receipts; keep the separate 200-bird planning project out of this tracker; follow qualified veterinary instructions.

- [x] **Android and desktop entry, viewing, and editing**
  - Provide a responsive interface for phone-sized Android screens and desktop browsers.
  - Make every register usable for entering new records, viewing/searching existing records, and editing existing records.
  - Use readable, touch-friendly forms on mobile and scannable tables on desktop; keep batch context and filters clear.
