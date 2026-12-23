import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveRecordData, expenseScope, validateExpenseData } from "./farmRecords.ts";

test("legacy expenses remain batch costs and calculate their totals", () => {
  const row = deriveRecordData("expense", { batchId: "B1", quantity: 3, unitCostTaka: 12.5, paid: "Yes" });
  assert.equal(expenseScope(row), "Batch");
  assert.equal(row.totalAmount, 37.5);
  assert.equal(row.outstandingTaka, 0);
});

test("fixed expenses support direct amounts and partial payments", () => {
  const data = { expenseScope: "Fixed", expenseAmountTaka: 1200, amountPaidTaka: 500, paid: "No" };
  const row = deriveRecordData("expense", data);
  assert.equal(row.totalAmount, 1200);
  assert.equal(row.outstandingTaka, 700);
  assert.equal(validateExpenseData(data), undefined);
});

test("expense validation requires a batch for batch costs and rejects overpayment", () => {
  assert.ok(validateExpenseData({ expenseScope: "Batch", expenseAmountTaka: 10 }));
  assert.ok(validateExpenseData({ expenseScope: "Fixed", batchId: "B1", expenseAmountTaka: 10 }));
  assert.ok(validateExpenseData({ expenseScope: "Fixed", expenseAmountTaka: 10, paid: "No", amountPaidTaka: 11 }));
  assert.ok(validateExpenseData({ expenseScope: "Fixed" }));
});

test("direct amount takes precedence over quantity calculation", () => {
  const row = deriveRecordData("expense", { quantity: 2, unitCostTaka: 30, expenseAmountTaka: 50, paid: "No" });
  assert.equal(row.totalAmount, 50);
  assert.equal(row.outstandingTaka, 50);
});
