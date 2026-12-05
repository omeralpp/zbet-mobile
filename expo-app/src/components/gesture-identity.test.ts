import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

/**
 * Guard for the 2026-12-04 Android crash (RNGH 3.3.0): a gesture built in
 * useMemo must keep one identity while data refreshes. A dependency on a
 * render-scoped callback (a useCallback result or an `on…` prop) rebuilds the
 * gesture, and RNGH can then cancel a reset handler and throw. Gestures read
 * such callbacks through useLatestCallback instead.
 */
const SOURCE_ROOTS = ["src/components", "app"];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** The dependency names of every useMemo whose body builds a Gesture. */
function gestureMemoDeps(source: string): string[][] {
  const found: string[][] = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf("useMemo(", from);
    if (start < 0) return found;
    let depth = 0, end = start + "useMemo".length;
    for (; end < source.length; end += 1) {
      const char = source[end];
      if (char === "(") depth += 1;
      else if (char === ")") { depth -= 1; if (depth === 0) break; }
    }
    const call = source.slice(start, end + 1);
    from = end + 1;
    if (!call.includes("Gesture.")) continue;
    const deps = call.slice(call.lastIndexOf("[") + 1, call.lastIndexOf("]"));
    found.push(deps.split(",").map((name) => name.trim()).filter(Boolean));
  }
}

test("memoized gestures depend on no render-scoped callback", () => {
  const offenders: string[] = [];
  let gestures = 0;
  for (const file of SOURCE_ROOTS.flatMap(sourceFiles)) {
    const source = readFileSync(file, "utf8");
    for (const deps of gestureMemoDeps(source)) {
      gestures += 1;
      for (const name of deps) {
        const callback = source.includes(`const ${name} = useCallback(`);
        if (callback || /^on[A-Z]/.test(name)) offenders.push(`${file}: ${name}`);
      }
    }
  }
  assert.ok(gestures >= 2, "the scan found the Screen and MatchPathCard gestures");
  assert.deepEqual(offenders, []);
});
