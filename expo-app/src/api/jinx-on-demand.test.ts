import assert from "node:assert/strict";
import test from "node:test";
import { mockMobileApi } from "./mock-mobile-api";
import { jinxInsightSchema } from "./jinx-insights-schema";
import { jinxNotesSchema } from "./jinx-notes-schema";
import { jinxNewsBriefSchema } from "./jinx-news-schema";

/* NXT-OBS-276 (AI budget): the preview data keeps the BFF rule, so the
   on-demand controls behave the same in the mock web export and on device. */
test("a passive read shows facts only; an explicit request writes, and later reads reuse it", async () => {
  const key = "on-demand-story";
  const before = jinxInsightSchema.parse(await mockMobileApi.getJinxMatchStory(key));
  assert.equal(before.source, "FACTS");
  const written = jinxInsightSchema.parse(await mockMobileApi.getJinxMatchStory(key, undefined, true));
  assert.equal(written.source, "MODEL");
  assert.equal((await mockMobileApi.getJinxMatchStory(key)).source, "MODEL");
});

test("notes and news stay unwritten until asked", async () => {
  const key = "on-demand-notes";
  assert.deepEqual(jinxNotesSchema.parse(await mockMobileApi.getJinxNotes(key)).notes, []);
  assert.ok(jinxNotesSchema.parse(await mockMobileApi.getJinxNotes(key, undefined, true)).notes.length > 0);
  assert.ok((await mockMobileApi.getJinxNotes(key)).notes.length > 0);
  const passive = jinxNewsBriefSchema.parse(await mockMobileApi.getJinxNewsBrief("on-demand-news"));
  assert.ok(["NOT_SCANNED", "NO_RECENT_NEWS", "DISABLED"].includes(passive.status));
});
