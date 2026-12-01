import type { Task } from "@/types/domain";

/** Tasks due on a date, completed ones last. */
export function tasksOnDate(tasks: Task[], date: string): Task[] {
  return tasks
    .filter((task) => task.dueDate === date)
    .sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted));
}

/** Open tasks due from today onwards, soonest first, capped at `limit`. */
export function upcomingTasks(tasks: Task[], today: string, limit = 5): Task[] {
  return tasks
    .filter((task) => !task.isCompleted && task.dueDate !== null && task.dueDate >= today)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .slice(0, limit);
}

/** Counts for the dashboard summary tiles. Overdue is relative to `today`, not the wall clock. */
export function dashboardStats(tasks: Task[], today: string) {
  const open = tasks.filter((task) => !task.isCompleted);
  return {
    total: tasks.length,
    open: open.length,
    completed: tasks.length - open.length,
    overdue: open.filter((task) => task.dueDate !== null && task.dueDate < today).length,
    dueToday: open.filter((task) => task.dueDate === today).length,
    percentComplete: tasks.length ? Math.round(((tasks.length - open.length) / tasks.length) * 100) : 0,
  };
}
