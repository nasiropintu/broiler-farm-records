import { test } from "node:test";
import assert from "node:assert/strict";
import { REGISTER_DEFINITIONS } from "./farmRecords.ts";

test("linked batch selectors use the live batch register", () => {
  for (const type of ["dailyLog", "feedStock", "mortality", "health", "weightSample", "sale", "expense"] as const) {
    const field = REGISTER_DEFINITIONS[type].fields.find(item => item.key === "batchId");
    assert.equal(field?.kind, "select");
    assert.equal(field?.options, undefined, type);
  }
});

test("other dropdowns retain their defined choices", () => {
  const event = REGISTER_DEFINITIONS.mortality.fields.find(item => item.key === "event");
  assert.deepEqual(event?.options, ["Death", "Culling"]);
});
