import assert from "node:assert/strict";
import test from "node:test";
import { dashboardStats, tasksOnDate, upcomingTasks } from "../src/lib/dashboard";
import type { Task } from "../src/types/domain";

const task = (id: string, dueDate: string | null, isCompleted = false, priority: Task["priority"] = "medium"): Task => ({
  id,
  listId: "l1",
  title: id,
  description: "",
  position: 1000,
  priority,
  dueDate,
  isCompleted,
  assignees: ["RA"],
  checklist: [],
  comments: [],
});

test("tasksOnDate lists tasks due that date, completed last", () => {
  const tasks = [task("t1", "2026-12-01", true), task("t2", "2026-12-01"), task("t3", "2026-12-02")];
  const result = tasksOnDate(tasks, "2026-12-01");
  assert.deepEqual(result.map((t) => t.id), ["t2", "t1"]);
});

test("upcomingTasks keeps only open tasks from today onward, soonest first", () => {
  const tasks = [
    task("past", "2026-11-01"),
    task("done", "2026-12-05", true),
    task("far", "2026-12-10"),
    task("soon", "2026-12-02"),
    task("noDate", null),
  ];
  const result = upcomingTasks(tasks, "2026-12-01", 2);
  assert.deepEqual(result.map((t) => t.id), ["soon", "far"]);
});

test("dashboardStats counts open, overdue, dueToday and completion", () => {
  const tasks = [
    task("open", "2026-12-01"),
    task("done", "2026-11-01", true),
    task("overdue", "2026-11-30"),
    task("today", "2026-12-01"),
  ];
  const stats = dashboardStats(tasks, "2026-12-01");
  assert.equal(stats.total, 4);
  assert.equal(stats.open, 3);
  assert.equal(stats.completed, 1);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.dueToday, 2);
  assert.equal(stats.percentComplete, 25);
});
