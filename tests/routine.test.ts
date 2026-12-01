import assert from "node:assert/strict";
import test from "node:test";
import { addDays, dateRange, dayCounts, dayProgress, isRoutineActive, logDocId, logKey, nextStatus } from "../src/lib/routine";
import type { RoutineStatus } from "../src/types/domain";

const routine = (id: string, archivedAt: string | null = null) => ({ id, archivedAt });

test("dateRange returns ascending days ending at the anchor", () => {
  assert.deepEqual(dateRange("2026-11-30", 2), ["2026-11-29", "2026-11-30"]);
  assert.deepEqual(dateRange("2026-12-01", 3), ["2026-11-29", "2026-11-30", "2026-12-01"]);
});

test("addDays crosses month and year boundaries", () => {
  assert.equal(addDays("2026-01-31", 1), "2026-02-01");
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
});

test("nextStatus cycles Belum -> Selesai -> Dilewati -> Belum", () => {
  assert.equal(nextStatus("pending"), "done");
  assert.equal(nextStatus("done"), "skipped");
  assert.equal(nextStatus("skipped"), "pending");
});

test("one routine+date pair maps to exactly one document id", () => {
  // Guarantees a refresh or reopen overwrites instead of duplicating a row.
  assert.equal(logDocId("r1", "2026-11-30"), logKey("r1", "2026-11-30"));
  assert.notEqual(logDocId("r1", "2026-11-30"), logDocId("r1", "2026-12-01"));
  assert.notEqual(logDocId("r1", "2026-11-30"), logDocId("r2", "2026-11-30"));
});

test("archived routines stay active on dates before the archive day", () => {
  const archived = routine("r1", "2026-11-30");
  assert.ok(isRoutineActive(archived, "2026-11-29"));
  assert.ok(!isRoutineActive(archived, "2026-11-30"));
  assert.ok(!isRoutineActive(archived, "2026-12-01"));
  assert.ok(isRoutineActive(routine("r2"), "2026-12-01"));
});

test("dayProgress counts only Selesai toward completion", () => {
  const routines = [routine("r1"), routine("r2"), routine("r3")];
  const logs: Record<string, RoutineStatus> = {
    [logKey("r1", "2026-11-30")]: "done",
    [logKey("r2", "2026-11-30")]: "skipped",
    [logKey("r3", "2026-11-30")]: "pending",
  };
  const progress = dayProgress(routines, logs, "2026-11-30");
  assert.equal(progress.done, 1);
  assert.equal(progress.total, 3);
  assert.equal(progress.percent, 33);
});

test("dayProgress excludes archived routines from the denominator", () => {
  const routines = [routine("r1"), routine("r2", "2026-11-30")];
  const logs: Record<string, RoutineStatus> = { [logKey("r1", "2026-11-29")]: "done" };
  assert.equal(dayProgress(routines, logs, "2026-11-29").total, 2);
  assert.equal(dayProgress(routines, logs, "2026-11-30").total, 1);
  assert.equal(dayProgress(routines, logs, "2026-11-30").percent, 0);
});

test("dayProgress on a day with no routines is zero, not NaN", () => {
  const progress = dayProgress([], {}, "2026-11-30");
  assert.equal(progress.total, 0);
  assert.equal(progress.percent, 0);
});

test("dayCounts summarizes each date for a month grid", () => {
  const routines = [routine("r1"), routine("r2"), routine("r3")];
  const logs: Record<string, RoutineStatus> = {
    [logKey("r1", "2026-11-29")]: "done",
    [logKey("r2", "2026-11-29")]: "skipped",
    [logKey("r1", "2026-11-30")]: "done",
    [logKey("r2", "2026-11-30")]: "done",
    [logKey("r3", "2026-11-30")]: "done",
  };
  const counts = dayCounts(routines, logs, ["2026-11-29", "2026-11-30"]);
  assert.deepEqual(counts["2026-11-29"], { done: 1, total: 3, percent: 33, statuses: ["done", "skipped", "pending"] });
  assert.deepEqual(counts["2026-11-30"], { done: 3, total: 3, percent: 100, statuses: ["done", "done", "done"] });
  // Archived routines leave the count from their archive day onward.
  const archived = [routine("r1"), routine("r2", "2026-11-30")];
  assert.equal(dayCounts(archived, logs, ["2026-11-30"])["2026-11-30"]!.total, 1);
});
