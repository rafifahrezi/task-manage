import { toDateKey } from "@/lib/utils";
import type { Routine, RoutineStatus } from "@/types/domain";

/** Map key for one routine on one date. */
export const logKey = (routineId: string, date: string) => `${routineId}|${date}`;

/**
 * Deterministic Firestore document id for one routine+date pair.
 * Reusing the same id on every write guarantees a refresh or reopen overwrites the
 * existing row instead of creating a duplicate. shortcut: none.
 */
export const logDocId = logKey;

export function parseDateKey(key: string): Date {
  return new Date(`${key}T00:00:00`);
}

export function addDays(key: string, days: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** Ascending date keys ending at `end` (inclusive), e.g. dateRange("2026-11-30", 2) → [29, 30]. */
export function dateRange(end: string, days: number): string[] {
  return Array.from({ length: Math.max(1, days) }, (_, i) => addDays(end, i - days + 1));
}

/** Belum → Selesai → Dilewati → Belum. */
export function nextStatus(current: RoutineStatus): RoutineStatus {
  return current === "pending" ? "done" : current === "done" ? "skipped" : "pending";
}

/** Active on a date unless archived before it; the archive day itself is already hidden. */
export function isRoutineActive(routine: Pick<Routine, "archivedAt">, date: string): boolean {
  return routine.archivedAt === null || date < routine.archivedAt;
}

/**
 * Done / active routines on that date. Skipped and pending never count as done,
 * and archived routines drop out of the denominator from their archive date onward.
 */
export function dayProgress(
  routines: Array<Pick<Routine, "id" | "archivedAt">>,
  logs: Record<string, RoutineStatus>,
  date: string,
): { done: number; total: number; percent: number } {
  const active = routines.filter((routine) => isRoutineActive(routine, date));
  const done = active.filter((routine) => logs[logKey(routine.id, date)] === "done").length;
  return { done, total: active.length, percent: active.length ? Math.round((done / active.length) * 100) : 0 };
}

/**
 * Per-date summary for a whole month grid: done/total + percent + each day's statuses.
 * Reuses `dayProgress`, so the dashboard never drifts from the /routines numbers.
 */
export function dayCounts(
  routines: Array<Pick<Routine, "id" | "archivedAt">>,
  logs: Record<string, RoutineStatus>,
  dates: string[],
): Record<string, { done: number; total: number; percent: number; statuses: RoutineStatus[] }> {
  const result: Record<string, { done: number; total: number; percent: number; statuses: RoutineStatus[] }> = {};
  for (const date of dates) {
    const { done, total, percent } = dayProgress(routines, logs, date);
    const statuses = routines
      .filter((routine) => isRoutineActive(routine, date))
      .map((routine) => logs[logKey(routine.id, date)] ?? "pending");
    result[date] = { done, total, percent, statuses };
  }
  return result;
}