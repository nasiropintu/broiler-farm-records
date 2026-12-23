import type { FarmRecord } from "@shared/farmRecords";

/**
 * Pure derived insights for the batch dashboard.
 * Everything here is computed from already-enriched records.
 * Values that cannot be computed honestly are returned as null
 * so the UI can show "—" instead of inventing numbers.
 */

export type InsightAlertKind =
  | "due"
  | "outstanding"
  | "withdrawal"
  | "feedLow"
  | "logMissing"
  | "mortality";

export interface InsightAlert {
  kind: InsightAlertKind;
  severity: "warn" | "danger" | "info";
  value: number;
  meta?: string;
}

export interface WeightPoint {
  age: number | null;
  avg: number;
  date: string;
}

export interface DailyPoint {
  date: string;
  age: number | null;
  feed: number;
  deaths: number;
  culls: number;
  closing: number | null;
}

export interface BatchInsights {
  batchRecord: FarmRecord | undefined;
  placed: number;
  deaths: number;
  culls: number;
  mortalityRate: number | null;
  survivalRate: number | null;
  soldBirds: number;
  liveWeightSold: number;
  liveEstimate: number | null;
  feedPurchasedKg: number;
  feedUsedKg: number;
  feedPerBirdKg: number | null;
  fcr: number | null;
  feedStockLatestKg: number | null;
  latestWeight: WeightPoint | null;
  adgKgPerDay: number | null;
  currentDay: number | null;
  cyclePercent: number;
  gross: number;
  cashReceived: number;
  amountDue: number;
  expenses: number;
  outstandingExpenses: number;
  simpleResult: number;
  hasTodayLog: boolean;
  alerts: InsightAlert[];
  recentActivity: FarmRecord[];
  weightSeries: WeightPoint[];
  dailySeries: DailyPoint[];
  closingSeries: number[];
  deathsSeries: number[];
  expenseBreakdown: { name: string; value: number }[];
}

const num = (value: unknown) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
};

const sum = (rows: FarmRecord[], key: string) =>
  rows.reduce((total, row) => total + num(row.data[key]), 0);

const todayIso = () => new Date().toISOString().slice(0, 10);

export function computeBatchInsights(
  records: FarmRecord[],
  batchId: string,
): BatchInsights {
  const rows = records.filter(record => record.batchId === batchId);
  const batchRecord = records.find(
    record => record.recordType === "batch" && record.data.batchId === batchId,
  );

  const placed = num(batchRecord?.data.chicksPlaced);
  const mortalityRows = rows.filter(r => r.recordType === "mortality");
  const deaths = mortalityRows
    .filter(r => r.data.event === "Death")
    .reduce((t, r) => t + num(r.data.numberOfBirds), 0);
  const culls = mortalityRows
    .filter(r => r.data.event === "Culling")
    .reduce((t, r) => t + num(r.data.numberOfBirds), 0);

  const sales = rows.filter(r => r.recordType === "sale");
  const soldBirds = sum(sales, "birdsSold");
  const liveWeightSold = sum(sales, "liveWeightSoldKg");
  const gross = sum(sales, "grossSaleValue");
  const cashReceived = sum(sales, "cashReceivedTaka");
  const amountDue = sum(sales, "amountDue");

  const liveEstimate =
    placed > 0 ? Math.max(placed - deaths - culls - soldBirds, 0) : null;
  const mortalityRate = placed > 0 ? (deaths / placed) * 100 : null;
  const survivalRate =
    placed > 0 && liveEstimate !== null
      ? (liveEstimate / placed) * 100
      : null;

  const daily = rows
    .filter(r => r.recordType === "dailyLog")
    .sort((a, b) => (a.recordDate ?? "").localeCompare(b.recordDate ?? ""));
  const feedUsedDaily = sum(daily, "feedUsedKg");

  const feedRows = rows
    .filter(r => r.recordType === "feedStock")
    .sort((a, b) => (a.recordDate ?? "").localeCompare(b.recordDate ?? ""));
  const feedPurchasedKg = sum(feedRows, "quantityInKg");
  const feedOutKg = sum(feedRows, "quantityOutKg");
  const feedUsedKg = feedOutKg > 0 ? feedOutKg : feedUsedDaily;
  // Closing stock is calculated across the entire farm.
  const allFeedRows = records.filter(r => r.recordType === "feedStock")
    .sort((a, b) => (a.recordDate ?? "").localeCompare(b.recordDate ?? "") || a.id - b.id);
  const lastFeed = allFeedRows[allFeedRows.length - 1];
  const feedStockLatestKg =
    lastFeed && lastFeed.data.closingStockKg !== undefined
      ? num(lastFeed.data.closingStockKg)
      : null;

  const hasFeedUsage = feedOutKg > 0 || daily.some(r => r.data.feedUsedKg !== undefined);
  const feedPerBirdKg = placed > 0 && hasFeedUsage ? feedUsedKg / placed : null;
  const fcr =
    liveWeightSold > 0 && feedUsedKg > 0 ? feedUsedKg / liveWeightSold : null;

  const weightSeries: WeightPoint[] = rows
    .filter(r => r.recordType === "weightSample")
    .map(r => ({
      age: r.data.birdAgeDays === undefined ? null : num(r.data.birdAgeDays),
      avg: num(r.data.averageWeightKg),
      date: r.recordDate ?? "",
    }))
    .filter(p => p.avg > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.age ?? 0) - (b.age ?? 0));

  const latestWeight = weightSeries[weightSeries.length - 1] ?? null;
  let adgKgPerDay: number | null = null;
  if (weightSeries.length >= 2) {
    const first = weightSeries[0];
    const last = weightSeries[weightSeries.length - 1];
    if (first.age !== null && last.age !== null) {
      const ageSpan = last.age - first.age;
      if (ageSpan > 0) adgKgPerDay = (last.avg - first.avg) / ageSpan;
    }
  }

  const arrival =
    typeof batchRecord?.data.chickArrivalDate === "string"
      ? batchRecord.data.chickArrivalDate
      : "";
  let currentDay: number | null = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(arrival)) {
    const start = new Date(`${arrival}T00:00:00Z`).getTime();
    currentDay = Math.floor((Date.now() - start) / 86_400_000) + 1;
  }
  const cyclePercent =
    currentDay === null
      ? 0
      : Math.min(100, Math.max(0, (currentDay / 35) * 100));

  const expensesRows = rows.filter(r => r.recordType === "expense");
  const expenses = sum(expensesRows, "totalAmount");
  const outstandingExpenses = sum(expensesRows, "outstandingTaka");

  const dailySeries: DailyPoint[] = daily.map(r => ({
    date: r.recordDate ?? "",
    age:
      r.data.birdAgeDays === undefined ? null : num(r.data.birdAgeDays),
    feed: num(r.data.feedUsedKg),
    deaths: num(r.data.deathsToday),
    culls: num(r.data.cullsToday),
    closing:
      r.data.closingLiveBirds === undefined
        ? null
        : num(r.data.closingLiveBirds),
  }));

  const today = todayIso();
  const hasTodayLog = daily.some(r => r.recordDate === today);

  const alerts: InsightAlert[] = [];
  if (amountDue > 0) {
    alerts.push({ kind: "due", severity: "warn", value: amountDue });
  }
  if (outstandingExpenses > 0) {
    alerts.push({
      kind: "outstanding",
      severity: "warn",
      value: outstandingExpenses,
    });
  }
  const activeWithdrawals = rows.filter(r => {
    if (r.recordType !== "health") return false;
    const end = r.data.withdrawalEndDate;
    return typeof end === "string" && end >= today &&
      typeof r.recordDate === "string" && r.recordDate <= today;
  });
  if (activeWithdrawals.length > 0) {
    alerts.push({
      kind: "withdrawal",
      severity: "danger",
      value: activeWithdrawals.length,
      meta: String(activeWithdrawals[0].data.treatment ?? ""),
    });
  }
  if (
    feedStockLatestKg !== null &&
    allFeedRows.some(r => Number(r.data.quantityInKg ?? 0) > 0) &&
    feedStockLatestKg <= 50
  ) {
    alerts.push({
      kind: "feedLow",
      severity: feedStockLatestKg <= 0 ? "danger" : "warn",
      value: feedStockLatestKg,
    });
  }
  const latestDaily = daily[daily.length - 1];
  const latestDeaths = latestDaily ? num(latestDaily.data.deathsToday) : 0;
  if (
    latestDeaths > 0 &&
    placed > 0 &&
    latestDeaths / placed > 0.02
  ) {
    alerts.push({
      kind: "mortality",
      severity: "danger",
      value: latestDeaths,
      meta: latestDaily?.recordDate ?? undefined,
    });
  }
  if (currentDay !== null && currentDay >= 1 && currentDay <= 35 && !hasTodayLog) {
    alerts.push({ kind: "logMissing", severity: "info", value: currentDay });
  }

  const recentActivity = [...rows]
    .sort(
      (a, b) =>
        (b.recordDate ?? "").localeCompare(a.recordDate ?? "") ||
        b.updatedAt.getTime() - a.updatedAt.getTime() ||
        b.id - a.id,
    )
    .slice(0, 8);

  const breakdownMap = new Map<string, number>();
  for (const row of expensesRows) {
    const name = String(row.data.category || "Other");
    breakdownMap.set(name, (breakdownMap.get(name) ?? 0) + num(row.data.totalAmount));
  }
  const expenseBreakdown = [...breakdownMap.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  return {
    batchRecord,
    placed,
    deaths,
    culls,
    mortalityRate,
    survivalRate,
    soldBirds,
    liveWeightSold,
    liveEstimate,
    feedPurchasedKg,
    feedUsedKg,
    feedPerBirdKg,
    fcr,
    feedStockLatestKg,
    latestWeight,
    adgKgPerDay,
    currentDay,
    cyclePercent,
    gross,
    cashReceived,
    amountDue,
    expenses,
    outstandingExpenses,
    simpleResult: gross - expenses,
    hasTodayLog,
    alerts,
    recentActivity,
    weightSeries,
    dailySeries,
    closingSeries: dailySeries
      .map(p => p.closing)
      .filter((v): v is number => v !== null),
    deathsSeries: dailySeries.map(p => p.deaths),
    expenseBreakdown,
  };
}
