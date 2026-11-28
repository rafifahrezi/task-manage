import { isOverdue, startOfToday } from "@/lib/utils";
import type { BoardFilters, Task } from "@/types/domain";

export function applyFilters(tasks: Task[], filters: BoardFilters): Task[] {
  const query = filters.query.trim().toLowerCase();
  const today = startOfToday().getTime();
  return tasks.filter((task) => {
    if (query && !task.title.toLowerCase().includes(query) && !task.description.toLowerCase().includes(query)) return false;
    if (filters.assignee && !task.assignees.includes(filters.assignee)) return false;
    if (filters.priority && task.priority !== filters.priority) return false;
    if (filters.due === "overdue" && !isOverdue(task.dueDate, task.isCompleted)) return false;
    if (filters.due === "today") {
      if (!task.dueDate || task.isCompleted) return false;
      const due = new Date(`${task.dueDate}T00:00:00`).getTime();
      if (due !== today) return false;
    }
    return true;
  });
}

export function boardStats(tasks: Task[]) {
  const completed = tasks.filter((task) => task.isCompleted).length;
  return {
    total: tasks.length,
    inProgress: tasks.filter((task) => !task.isCompleted).length,
    overdue: tasks.filter((task) => isOverdue(task.dueDate, task.isCompleted)).length,
    completed,
    percentComplete: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
  };
}
