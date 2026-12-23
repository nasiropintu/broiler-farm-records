export const RECORD_TYPES = [
  "batch",
  "dailyLog",
  "feedStock",
  "expense",
  "mortality",
  "health",
  "weightSample",
  "sale",
  "asset",
  "expenseCategory",
] as const;

export type RecordType = (typeof RECORD_TYPES)[number];
export type FarmRecordValue = string | number | boolean;
export type FarmRecordData = Record<string, FarmRecordValue>;

export type FieldDefinition = {
  key: string;
  label: string;
  kind: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  computed?: boolean;
  step?: string;
  placeholder?: string;
  help?: string;
  options?: readonly string[];
};

export type RegisterDefinition = {
  type: RecordType;
  title: string;
  navLabel: string;
  description: string;
  dateKey: string;
  summaryKeys: readonly string[];
  fields: readonly FieldDefinition[];
};

const batchChoices = ["BR-2026-01"] as const;
const eventChoices = ["Death", "Culling"] as const;
const feedTransactions = ["Purchase", "Issue", "Adjustment"] as const;
export const FIXED_EXPENSE_CATEGORIES = ["Rent", "Salaries", "Utilities", "Repairs", "Insurance", "Licenses", "Loan interest", "Other"] as const;
export const BATCH_EXPENSE_CATEGORIES = ["Chicks", "Feed", "Medicine", "Vaccination", "Labor", "Transport", "Utilities", "Bedding", "Disinfection", "Repairs", "Other"] as const;
export const EXPENSE_SCOPES = ["Fixed", "Batch"] as const;
const frequencies = ["One-time", "Daily", "Weekly", "Monthly", "Quarterly", "Yearly"] as const;
const paymentMethods = ["Cash", "Bank transfer", "Mobile payment", "Credit", "Other"] as const;
const healthTypes = ["Vaccination", "Medicine", "Treatment", "Veterinary visit", "Advice"] as const;
const routes = ["Drinking water", "Oral", "Injection", "Spray", "Topical", "Other"] as const;
const yesNo = ["Yes", "No"] as const;
const assetCategories = ["Brooding", "Feeding", "Drinking", "Housing", "Tools", "Other"] as const;
const units = ["kg", "L", "birds", "bag", "piece", "day", "service", "other"] as const;

const f = (
  key: string,
  label: string,
  kind: FieldDefinition["kind"],
  options?: readonly string[],
  rest: Omit<FieldDefinition, "key" | "label" | "kind" | "options"> = {},
): FieldDefinition => ({ key, label, kind, ...(options ? { options } : {}), ...rest });

export const REGISTER_DEFINITIONS: Record<RecordType, RegisterDefinition> = {
  batch: {
    type: "batch",
    title: "Batch register",
    navLabel: "Batches",
    description: "Create one record per flock. Each Batch ID links that flock’s records.",
    dateKey: "chickArrivalDate",
    summaryKeys: ["batchId", "farmShed", "chickArrivalDate", "chicksPlaced", "breedStrain"],
    fields: [
      f("batchId", "Batch ID", "text", undefined, { required: true, placeholder: "e.g. BR-2026-01" }),
      f("farmShed", "Farm / Shed", "text", undefined, { required: true }),
      f("chickArrivalDate", "Chick arrival date", "date", undefined, { required: true }),
      f("sourceHatchery", "Source / hatchery", "text"),
      f("breedStrain", "Breed / strain", "text"),
      f("chicksPlaced", "Chicks placed", "number", undefined, { required: true, step: "1", help: "Enter the starting flock count." }),
      f("ageAtPlacementDays", "Age at placement (days)", "number", undefined, { step: "1" }),
      f("purchasePricePerChick", "Purchase price / chick (৳)", "number", undefined, { step: "0.01" }),
      f("transportTaka", "Transport (৳)", "number", undefined, { step: "0.01" }),
      f("plannedSaleWindow", "Planned sale window", "text"),
      f("actualSaleDate", "Actual sale date", "date"),
      f("finalBirdsSold", "Final birds sold", "number", undefined, { step: "1" }),
      f("totalLiveWeightSoldKg", "Total live weight sold (kg)", "number", undefined, { step: "0.01" }),
      f("notes", "Notes", "textarea"),
    ],
  },
  dailyLog: {
    type: "dailyLog",
    title: "Daily flock log",
    navLabel: "Daily log",
    description: "Record one row per batch per day. Record observations, not guesses.",
    dateKey: "date",
    summaryKeys: ["date", "batchId", "birdAgeDays", "closingLiveBirds", "feedUsedKg"],
    fields: [
      f("date", "Date", "date", undefined, { required: true }),
      f("batchId", "Batch ID", "select", batchChoices, { required: true }),
      f("birdAgeDays", "Bird age (days)", "number", undefined, { step: "1" }),
      f("openingLiveBirds", "Opening live birds", "number", undefined, { step: "1" }),
      f("deathsToday", "Deaths today", "number", undefined, { step: "1" }),
      f("cullsToday", "Culls today", "number", undefined, { step: "1" }),
      f("closingLiveBirds", "Closing live birds", "number", undefined, { computed: true, step: "1", help: "Opening live birds minus deaths and culls." }),
      f("feedUsedKg", "Feed used (kg)", "number", undefined, { step: "0.01" }),
      f("waterUsedL", "Water used (L)", "number", undefined, { step: "0.1" }),
      f("waterAppearance", "Water appearance / supply", "textarea"),
      f("temperatureC", "Temperature (°C)", "number", undefined, { step: "0.1" }),
      f("ventilation", "Ventilation / air quality", "textarea"),
      f("litterCondition", "Litter condition", "textarea"),
      f("birdBehaviour", "Bird behaviour / activity", "textarea"),
      f("symptomsObserved", "Symptoms observed", "textarea"),
      f("actionTaken", "Action taken / who advised", "textarea"),
      f("checkedBy", "Checked by", "text"),
      f("notes", "Notes", "textarea"),
    ],
  },
  feedStock: {
    type: "feedStock",
    title: "Feed stock & usage",
    navLabel: "Feed stock",
    description: "Record purchases and issues/usage as separate transactions.",
    dateKey: "date",
    summaryKeys: ["date", "batchId", "transactionType", "feedType", "quantityInKg", "quantityOutKg", "closingStockKg"],
    fields: [
      f("date", "Date", "date", undefined, { required: true }),
      f("batchId", "Batch ID", "select", batchChoices, { required: true }),
      f("transactionType", "Transaction type", "select", feedTransactions, { required: true }),
      f("feedType", "Feed type / phase", "text", undefined, { required: true }),
      f("supplier", "Supplier", "text"),
      f("quantityInKg", "Quantity in (kg)", "number", undefined, { step: "0.01" }),
      f("quantityOutKg", "Quantity out / used (kg)", "number", undefined, { step: "0.01" }),
      f("unitPricePerKg", "Unit price (৳/kg)", "number", undefined, { step: "0.01" }),
      f("totalPurchaseValue", "Total purchase value (৳)", "number", undefined, { computed: true, step: "0.01" }),
      f("receiptReference", "Receipt / reference", "text"),
      f("closingStockKg", "Closing stock (kg)", "number", undefined, { computed: true, step: "0.01", help: "Farm-wide running stock balance across all feed transactions, matching the workbook formula." }),
      f("notes", "Notes", "textarea"),
    ],
  },
  expense: {
    type: "expense",
    title: "Expense register",
    navLabel: "Expense tracking",
    description: "Track fixed farm overhead and batch costs, including payments and outstanding balances.",
    dateKey: "date",
    summaryKeys: ["date", "expenseScope", "batchId", "category", "description", "totalAmount", "outstandingTaka"],
    fields: [
      f("date", "Expense date", "date", undefined, { required: true }),
      f("expenseScope", "Expense type", "select", EXPENSE_SCOPES, { required: true }),
      f("batchId", "Batch ID", "select"),
      f("category", "Category", "text", undefined, { required: true }),
      f("description", "Description / item", "text", undefined, { required: true }),
      f("supplierPaidTo", "Supplier / paid to", "text"),
      f("frequency", "Frequency", "select", frequencies),
      f("quantity", "Quantity", "number", undefined, { step: "0.01" }),
      f("unit", "Unit", "select", units),
      f("unitCostTaka", "Unit cost (৳)", "number", undefined, { step: "0.01" }),
      f("expenseAmountTaka", "Direct amount (৳)", "number", undefined, { step: "0.01", help: "Enter a direct amount, or leave blank to calculate quantity × unit cost." }),
      f("totalAmount", "Total amount (৳)", "number", undefined, { computed: true, step: "0.01" }),
      f("paid", "Fully paid?", "select", yesNo, { required: true }),
      f("amountPaidTaka", "Amount paid so far (৳)", "number", undefined, { step: "0.01", help: "For a partial payment, enter the amount already paid." }),
      f("outstandingTaka", "Outstanding (৳)", "number", undefined, { computed: true, step: "0.01" }),
      f("dueDate", "Payment due date", "date"),
      f("paymentMethod", "Payment method", "select", paymentMethods),
      f("receiptReference", "Receipt / reference", "text"),
      f("notes", "Notes", "textarea"),
    ],
  },
  expenseCategory: {
    type: "expenseCategory",
    title: "Expense category",
    navLabel: "Expense categories",
    description: "Create a reusable category for fixed or batch expenses.",
    dateKey: "",
    summaryKeys: ["categoryName", "expenseScope"],
    fields: [
      f("categoryName", "Category name", "text", undefined, { required: true }),
      f("expenseScope", "Expense type", "select", EXPENSE_SCOPES, { required: true }),
      f("notes", "Notes", "textarea"),
    ],
  },
  mortality: {
    type: "mortality",
    title: "Mortality & culls",
    navLabel: "Mortality & culls",
    description: "Record each death or cull event. Suspected cause is not a diagnosis.",
    dateKey: "date",
    summaryKeys: ["date", "batchId", "event", "numberOfBirds", "suspectedCause"],
    fields: [
      f("date", "Date", "date", undefined, { required: true }),
      f("batchId", "Batch ID", "select", batchChoices, { required: true }),
      f("birdAgeDays", "Bird age (days)", "number", undefined, { step: "1" }),
      f("event", "Event", "select", eventChoices, { required: true }),
      f("numberOfBirds", "Number of birds", "number", undefined, { required: true, step: "1" }),
      f("observedSigns", "Observed signs / condition", "textarea"),
      f("suspectedCause", "Suspected cause (unconfirmed)", "textarea", undefined, { help: "This is not a diagnosis." }),
      f("veterinarianContacted", "Veterinarian / adviser contacted", "text"),
      f("actionDisposal", "Action / disposal", "textarea"),
      f("evidenceReference", "Evidence / photo reference", "text"),
      f("recordedBy", "Recorded by", "text"),
      f("notes", "Notes", "textarea"),
    ],
  },
  health: {
    type: "health",
    title: "Health & treatments",
    navLabel: "Health & treatments",
    description: "Record what was actually advised and administered; confirm details with a qualified poultry veterinarian or product label.",
    dateKey: "date",
    summaryKeys: ["date", "batchId", "recordType", "treatment", "withdrawalEndDate"],
    fields: [
      f("date", "Date", "date", undefined, { required: true }),
      f("batchId", "Batch ID", "select", batchChoices, { required: true }),
      f("birdAgeDays", "Bird age (days)", "number", undefined, { step: "1" }),
      f("recordType", "Record type", "select", healthTypes, { required: true }),
      f("treatment", "Vaccine / medicine / treatment", "text", undefined, { required: true }),
      f("reasonPurpose", "Reason / purpose", "textarea"),
      f("productBrand", "Product / brand", "text"),
      f("doseAsPrescribed", "Dose as prescribed", "text"),
      f("route", "Route", "select", routes),
      f("givenBy", "Given by", "text"),
      f("instructionSource", "Veterinarian / source of instruction", "text"),
      f("withdrawalPeriodDays", "Withdrawal period (days)", "number", undefined, { step: "1" }),
      f("withdrawalEndDate", "Withdrawal end date", "date", undefined, { computed: true, help: "Calculated from the record date and withdrawal period." }),
      f("costTaka", "Cost (৳)", "number", undefined, { step: "0.01" }),
      f("batchExpiryNumber", "Batch / expiry no.", "text"),
      f("reactionOutcome", "Reaction / outcome", "textarea"),
      f("notes", "Notes", "textarea"),
    ],
  },
  weightSample: {
    type: "weightSample",
    title: "Bird weight samples",
    navLabel: "Weight samples",
    description: "Record sample weights consistently. Average is total sample weight divided by sample size.",
    dateKey: "date",
    summaryKeys: ["date", "batchId", "birdAgeDays", "sampleSizeBirds", "averageWeightKg"],
    fields: [
      f("date", "Date", "date", undefined, { required: true }),
      f("batchId", "Batch ID", "select", batchChoices, { required: true }),
      f("birdAgeDays", "Bird age (days)", "number", undefined, { step: "1" }),
      f("sampleSizeBirds", "Sample size (birds)", "number", undefined, { required: true, step: "1" }),
      f("totalSampleWeightKg", "Total sample weight (kg)", "number", undefined, { required: true, step: "0.001" }),
      f("averageWeightKg", "Average weight (kg/bird)", "number", undefined, { computed: true, step: "0.001", help: "A sample average is not an exact whole-flock weight." }),
      f("lowestWeightKg", "Lowest (kg)", "number", undefined, { step: "0.001" }),
      f("highestWeightKg", "Highest (kg)", "number", undefined, { step: "0.001" }),
      f("scaleUsed", "Scale used", "text"),
      f("samplingMethod", "Sampling method / location", "textarea"),
      f("recordedBy", "Recorded by", "text"),
      f("notes", "Notes", "textarea"),
    ],
  },
  sale: {
    type: "sale",
    title: "Sales & receivables",
    navLabel: "Sales",
    description: "Record each buyer or sale lot separately. Separate gross value, deductions, cash received, and outstanding balance.",
    dateKey: "saleDate",
    summaryKeys: ["saleDate", "batchId", "buyer", "birdsSold", "netAmount", "amountDue"],
    fields: [
      f("saleDate", "Sale date", "date", undefined, { required: true }),
      f("batchId", "Batch ID", "select", batchChoices, { required: true }),
      f("buyer", "Buyer / customer", "text", undefined, { required: true }),
      f("birdsSold", "Birds sold", "number", undefined, { step: "1" }),
      f("liveWeightSoldKg", "Live weight sold (kg)", "number", undefined, { required: true, step: "0.01" }),
      f("pricePerKgTaka", "Price (৳/kg)", "number", undefined, { required: true, step: "0.01" }),
      f("grossSaleValue", "Gross sale value (৳)", "number", undefined, { computed: true, step: "0.01" }),
      f("otherDeductionsTaka", "Other deductions (৳)", "number", undefined, { step: "0.01" }),
      f("netAmount", "Net amount (৳)", "number", undefined, { computed: true, step: "0.01" }),
      f("cashReceivedTaka", "Cash received (৳)", "number", undefined, { step: "0.01" }),
      f("amountDue", "Amount due (৳)", "number", undefined, { computed: true, step: "0.01" }),
      f("paymentDate", "Payment date", "date"),
      f("marketDestination", "Market / destination", "text"),
      f("invoiceNumber", "Receipt / invoice no.", "text"),
      f("notes", "Notes", "textarea"),
    ],
  },
  asset: {
    type: "asset",
    title: "Equipment & assets",
    navLabel: "Equipment & assets",
    description: "Track durable items separately from recurring batch expenses.",
    dateKey: "purchaseDate",
    summaryKeys: ["purchaseDate", "item", "category", "quantity", "totalCostTaka", "condition"],
    fields: [
      f("purchaseDate", "Purchase date", "date", undefined, { required: true }),
      f("item", "Item", "text", undefined, { required: true }),
      f("category", "Category", "select", assetCategories),
      f("quantity", "Quantity", "number", undefined, { required: true, step: "0.01" }),
      f("unit", "Unit", "select", units),
      f("unitPriceTaka", "Unit price (৳)", "number", undefined, { step: "0.01" }),
      f("totalCostTaka", "Total cost (৳)", "number", undefined, { computed: true, step: "0.01" }),
      f("supplier", "Supplier", "text"),
      f("condition", "Useful life / condition", "text"),
      f("location", "Location", "text"),
      f("receiptReference", "Receipt reference", "text"),
      f("notes", "Notes", "textarea"),
    ],
  },
};

export type FarmRecord = {
  id: number;
  ownerId: number;
  recordType: RecordType;
  batchId: string | null;
  recordDate: string | null;
  data: FarmRecordData;
  createdAt: Date;
  updatedAt: Date;
};

function addDays(dateValue: unknown, daysValue: unknown): string {
  if (typeof dateValue !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return "";
  const days = Number(daysValue);
  if (!Number.isFinite(days) || days < 0) return "";
  const date = new Date(`${dateValue}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + Math.floor(days));
  return date.toISOString().slice(0, 10);
}

export function deriveRecordData(type: RecordType, data: FarmRecordData, feedBalance?: number): FarmRecordData {
  const result: FarmRecordData = { ...data };
  const n = (key: string) => {
    const value = result[key];
    return value === undefined || value === "" ? undefined : Number(value);
  };
  const setProduct = (target: string, left: string, right: string) => {
    const a = n(left);
    const b = n(right);
    if (a !== undefined && b !== undefined && Number.isFinite(a * b)) result[target] = a * b;
  };

  switch (type) {
    case "dailyLog": {
      const opening = n("openingLiveBirds");
      const deaths = n("deathsToday");
      const culls = n("cullsToday");
      if (opening !== undefined && deaths !== undefined && culls !== undefined) {
        result.closingLiveBirds = opening - deaths - culls;
      } else {
        delete result.closingLiveBirds;
      }
      break;
    }
    case "feedStock":
      setProduct("totalPurchaseValue", "quantityInKg", "unitPricePerKg");
      if (feedBalance !== undefined) result.closingStockKg = feedBalance;
      break;
    case "expense": {
      if (!result.expenseScope) result.expenseScope = "Batch";
      const direct = n("expenseAmountTaka");
      const quantity = n("quantity");
      const unitCost = n("unitCostTaka");
      const total = direct ?? (quantity !== undefined && unitCost !== undefined ? quantity * unitCost : undefined);
      if (total === undefined || !Number.isFinite(total)) {
        delete result.totalAmount;
        delete result.outstandingTaka;
      } else {
        result.totalAmount = Math.round((total + Number.EPSILON) * 100) / 100;
        const paid = result.paid === "Yes" ? result.totalAmount : (n("amountPaidTaka") ?? 0);
        result.outstandingTaka = Math.round((result.totalAmount - paid) * 100) / 100;
      }
      break;
    }
    case "expenseCategory":
      break;
    case "health": {
      const end = addDays(result.date, result.withdrawalPeriodDays);
      if (end) result.withdrawalEndDate = end;
      else delete result.withdrawalEndDate;
      break;
    }
    case "weightSample": {
      const total = n("totalSampleWeightKg");
      const size = n("sampleSizeBirds");
      if (total !== undefined && size !== undefined && size > 0) result.averageWeightKg = total / size;
      else delete result.averageWeightKg;
      break;
    }
    case "sale": {
      setProduct("grossSaleValue", "liveWeightSoldKg", "pricePerKgTaka");
      const gross = n("grossSaleValue");
      const deductions = n("otherDeductionsTaka") ?? 0;
      const cash = n("cashReceivedTaka") ?? 0;
      if (gross !== undefined) {
        result.netAmount = gross - deductions;
        result.amountDue = gross - deductions - cash;
      } else {
        delete result.netAmount;
        delete result.amountDue;
      }
      break;
    }
    case "asset":
      setProduct("totalCostTaka", "quantity", "unitPriceTaka");
      break;
    case "batch":
      break;
  }
  return result;
}

export function enrichFarmRecords(records: FarmRecord[]): FarmRecord[] {
  const feedRows = records
    .filter(record => record.recordType === "feedStock")
    .slice()
    .sort((a, b) => (a.recordDate ?? "").localeCompare(b.recordDate ?? "") || a.id - b.id);
  let balance = 0;
  const balances = new Map<number, number>();
  for (const record of feedRows) {
    const incoming = Number(record.data.quantityInKg ?? 0) || 0;
    const outgoing = Number(record.data.quantityOutKg ?? 0) || 0;
    balance += incoming - outgoing;
    balances.set(record.id, balance);
  }
  return records
    .map(record => ({ ...record, data: deriveRecordData(record.recordType, record.data, balances.get(record.id)) }))
    .sort((a, b) => (b.recordDate ?? "").localeCompare(a.recordDate ?? "") || b.id - a.id);
}

export const STARTER_BATCH_ID = batchChoices[0];

// Older expense rows were always batch-linked and used quantity and unit cost.
export function expenseScope(data: FarmRecordData): "Fixed" | "Batch" {
  return data.expenseScope === "Fixed" ? "Fixed" : "Batch";
}

export function validateExpenseData(data: FarmRecordData): string | undefined {
  if (expenseScope(data) === "Batch" && !data.batchId) return "Select a batch for this expense.";
  if (expenseScope(data) === "Fixed" && data.batchId) return "Fixed expenses cannot be linked to a batch.";
  const derived = deriveRecordData("expense", data);
  if (typeof derived.totalAmount !== "number" || derived.totalAmount <= 0) {
    return "Enter a positive direct amount or both quantity and unit cost.";
  }
  if (data.paid !== "Yes" && Number(data.amountPaidTaka ?? 0) > derived.totalAmount) {
    return "Amount paid cannot exceed the total expense.";
  }
  return undefined;
}
