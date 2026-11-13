import { test } from "node:test";
import assert from "node:assert/strict";
import { directoryStats } from "./directory-stats";

test("active communities sum approved groups and channels", () => {
  assert.equal(directoryStats(247, 176, 20)[0].value, 423);
});

test("member estimate restores the previous 6200 per community calculation", () => {
  assert.equal(directoryStats(247, 176, 20)[1].value, 2622600);
});

test("access estimate restores recorded views plus 7100 per community", () => {
  assert.equal(directoryStats(247, 176, 20, 400000)[2].value, 3403300);
});

test("an empty directory does not invent activity", () => {
  assert.deepEqual(directoryStats(0, 0, 0).map((stat) => stat.value), [0, 0, 0, 0]);
});