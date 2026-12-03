import test from "node:test";
import assert from "node:assert/strict";
import { aggregateByMonth, aggregateTopProgressVideos, aggregateTopSearches, aggregateTopUsers } from "../js/utils/analytics.js";

test("search analytics count equivalent queries case-insensitively", () => {
  assert.deepEqual(
    aggregateTopSearches([{ query: "Ambient" }, { term: "ambient" }, { query: "Jazz" }]),
    [{ label: "Ambient", count: 2 }, { label: "Jazz", count: 1 }],
  );
});

test("monthly analytics ignore missing and invalid timestamps", () => {
  assert.deepEqual(
    aggregateByMonth([{ created_at: "2026-03-05" }, { created_at: "2026-03-27" }, { created_at: "bad" }, {}]),
    [{ label: "2026-03", count: 2 }],
  );
});

test("user and progress analytics aggregate only records with real identifiers", () => {
  assert.deepEqual(
    aggregateTopUsers(
      [{ user_id: "u-1" }, { profile_id: "u-1" }, {}, { user_id: "u-2" }],
      [{ id: "u-1", display_name: "Mina" }],
    ),
    [{ label: "Mina", count: 2 }, { label: "u-2", count: 1 }],
  );
  assert.deepEqual(
    aggregateTopProgressVideos([{ video_id: "video-long-identifier" }, { video_id: "video-long-identifier" }, {}]),
    [{ label: "video-lo…", count: 2 }],
  );
});
