import type { Board, Task } from "@/types/domain";
import { toDateKey } from "@/lib/utils";

const today = toDateKey(new Date());

const task = (id: string, listId: string, position: number, title: string, extra: Partial<Task> = {}): Task => ({
  id,
  listId,
  title,
  description: "",
  position,
  priority: "medium",
  dueDate: null,
  isCompleted: false,
  assignees: ["RA"],
  checklist: [],
  comments: [],
  ...extra,
});

/** Seed records written to Firestore the first time the workspace is opened. */
export const demoBoards: Board[] = [
  {
    id: "website-relaunch",
    title: "Website relaunch",
    lists: [
      {
        id: "web-backlog",
        title: "Backlog",
        position: 1000,
        isDoneColumn: false,
        tasks: [
          task("web-1", "web-backlog", 1000, "Audit existing content", {
            description: "Go through every legacy page and decide what survives the relaunch.",
            dueDate: today,
            checklist: [
              { id: "web-1-a", title: "Inventory pages", done: true },
              { id: "web-1-b", title: "Flag stale content", done: true },
              { id: "web-1-c", title: "Write migration notes", done: false },
            ],
            comments: [{ id: "web-1-m", author: "RA", body: "Half of the blog is still referenced from ads.", createdAt: "2026-11-26T09:00:00.000Z" }],
          }),
          task("web-2", "web-backlog", 2000, "Define analytics events", { priority: "low", assignees: [] }),
        ],
      },
      {
        id: "web-progress",
        title: "In progress",
        position: 2000,
        isDoneColumn: false,
        tasks: [
          task("web-3", "web-progress", 1000, "Create responsive wireframes", {
            description: "Cover the marketing site and the app shell in one pass.",
            priority: "high",
            dueDate: today,
            assignees: ["RA", "NS"],
            checklist: [
              { id: "web-3-a", title: "Marketing pages", done: true },
              { id: "web-3-b", title: "App shell", done: true },
              { id: "web-3-c", title: "Mobile breakpoints", done: true },
            ],
          }),
        ],
      },
      { id: "web-review", title: "Review", position: 3000, isDoneColumn: false, tasks: [task("web-4", "web-review", 1000, "Review navigation labels", { assignees: ["NS"] })] },
      { id: "web-done", title: "Done", position: 4000, isDoneColumn: true, tasks: [task("web-5", "web-done", 1000, "Confirm project scope", { priority: "low", isCompleted: true })] },
    ],
  },
  {
    id: "mobile-app",
    title: "Mobile app",
    lists: [
      { id: "app-ideas", title: "Ideas", position: 1000, isDoneColumn: false, tasks: [task("app-1", "app-ideas", 1000, "Offline mode spike", { dueDate: today })] },
      { id: "app-building", title: "Building", position: 2000, isDoneColumn: false, tasks: [task("app-2", "app-building", 1000, "Push notification opt-in", { priority: "high", dueDate: today })] },
      { id: "app-qa", title: "QA", position: 3000, isDoneColumn: false, tasks: [] },
      { id: "app-shipped", title: "Shipped", position: 4000, isDoneColumn: true, tasks: [] },
    ],
  },
  {
    id: "operations",
    title: "Operations",
    lists: [
      { id: "ops-inbox", title: "Inbox", position: 1000, isDoneColumn: false, tasks: [task("ops-1", "ops-inbox", 1000, "Renew domain and SSL", { priority: "high", dueDate: today })] },
      { id: "ops-doing", title: "Doing", position: 2000, isDoneColumn: false, tasks: [] },
      { id: "ops-waiting", title: "Waiting", position: 3000, isDoneColumn: false, tasks: [] },
      { id: "ops-closed", title: "Closed", position: 4000, isDoneColumn: true, tasks: [] },
    ],
  },
];
