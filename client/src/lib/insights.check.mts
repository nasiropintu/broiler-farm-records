import { test } from "node:test";
import assert from "node:assert/strict";
import { computeBatchInsights } from "./insights.ts";
import type { FarmRecord } from "../../../shared/farmRecords.ts";

const row = (id: number, recordType: FarmRecord["recordType"], data: FarmRecord["data"], date: string | null = null): FarmRecord => ({
  id, ownerId: 0, recordType, batchId: "B1", recordDate: date, data,
  createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-01T00:00:00Z"),
});

test("batch insights keep costs and outstanding balances within the selected batch", () => {
  const records = [
    row(1, "batch", { batchId: "B1", chicksPlaced: 100 }),
    row(2, "expense", { category: "Feed", totalAmount: 1000, outstandingTaka: 250 }),
    { ...row(3, "expense", { category: "Rent", totalAmount: 5000 }), batchId: null },
  ];
  const result = computeBatchInsights(records, "B1");
  assert.equal(result.expenses, 1000);
  assert.equal(result.outstandingExpenses, 250);
  assert.equal(result.feedPerBirdKg, null);
  assert.equal(result.fcr, null);
});

test("future health entries do not trigger a current withdrawal alert", () => {
  const records = [
    row(1, "batch", { batchId: "B1", chicksPlaced: 100 }),
    row(2, "health", { withdrawalEndDate: "2999-12-31" }, "2999-01-01"),
  ];
  assert.equal(computeBatchInsights(records, "B1").alerts.some(alert => alert.kind === "withdrawal"), false);
});
