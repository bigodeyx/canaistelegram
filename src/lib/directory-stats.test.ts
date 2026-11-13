import { test } from "node:test";
import assert from "node:assert/strict";
import { directoryStats } from "./directory-stats";

test("directory counts use recorded totals, not estimated members or accesses", () => {
  assert.deepEqual(directoryStats(12, 7, 4).map((stat) => stat.value), [7, 12, 19, 4]);
});

test("an empty directory does not invent activity", () => {
  assert.deepEqual(directoryStats(0, 0, 0).map((stat) => stat.value), [0, 0, 0, 0]);
});