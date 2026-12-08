import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("Özet keeps the day's verified coupons when a background refresh fails", () => {
  const source = readFileSync(join(process.cwd(), "src/components/DailyCouponsOverview.tsx"), "utf8");

  assert.match(source, /const day = query\.data;/);
  assert.doesNotMatch(source, /const day = query\.isError \? undefined/);
  assert.match(source, /\(query\.isError && !query\.data\) \|\| day\?\.status === "UNAVAILABLE"/);
});
