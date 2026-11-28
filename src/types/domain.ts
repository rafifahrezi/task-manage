export type Priority = "low" | "medium" | "high";
export type BoardRole = "admin" | "member" | "viewer";

export type ChecklistItem = {
  id: string;
  title: string;
  done: boolean;
};

export type Comment = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
};

export type Task = {
  id: string;
  listId: string;
  title: string;
  description: string;
  position: number;
  priority: Priority;
  dueDate: string | null;
  isCompleted: boolean;
  assignees: string[];
  checklist: ChecklistItem[];
  comments: Comment[];
};

export type TaskList = {
  id: string;
  title: string;
  position: number;
  isDoneColumn: boolean;
  tasks: Task[];
};

export type Board = {
  id: string;
  title: string;
  lists: TaskList[];
};

export type BoardFilters = {
  query: string;
  assignee: string | null;
  priority: Priority | null;
  due: "all" | "overdue" | "today";
};
