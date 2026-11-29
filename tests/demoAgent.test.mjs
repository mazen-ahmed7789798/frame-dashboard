import test from "node:test";
import assert from "node:assert/strict";
import { answerDemo } from "../js/agent/demoAgent.js";

test("sample analytics return illustrative rows without presenting fake SQL", () => {
  const result = answerDemo("Who are the most active users?");
  assert.ok(result.rows.length > 0);
  assert.equal("sql" in result, false);
});

test("sample search analytics keep chart data available", () => {
  const result = answerDemo("Show popular search terms");
  assert.ok(result.chart);
  assert.ok(result.rows.length > 0);
  assert.equal("sql" in result, false);
});
