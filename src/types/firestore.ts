import type { Priority, RoutineStatus } from "@/types/domain";

/** Firestore documents follow the ERD in docs/perencanaan_dashboard_task_management_kanban.md. */
export const DEMO_USER = "RA";
export const DEFAULT_BOARD_ID = "website-relaunch";

export type WithId<T> = T & { id: string };

export type BoardDoc = {
  title: string;
  owner_id: string;
  visibility: "private" | "team" | "public";
  created_at: string;
};

export type ListDoc = {
  board_id: string;
  title: string;
  position: number;
  is_done: boolean;
};

/** `board_id` is denormalized from the parent list so one filtered query returns a whole board. */
export type CardDoc = {
  board_id: string;
  list_id: string;
  title: string;
  description: string;
  position: number;
  priority: Priority;
  due_date: string | null;
  is_completed: boolean;
};

export type ChecklistDoc = {
  board_id: string;
  card_id: string;
  title: string;
  is_done: boolean;
  position: number;
};

export type CommentDoc = {
  board_id: string;
  card_id: string;
  user_id: string;
  body: string;
  created_at: string;
};

export type AssigneeDoc = {
  board_id: string;
  card_id: string;
  user_id: string;
};

/**
 * Recurring-routine matrix (separate from boards).
 * A routine is a permanent list item; a log records one status per routine+date.
 * `archived_at` is the date key it was archived on, so history before it stays visible.
 */
export type RoutineDoc = {
  title: string;
  position: number;
  archived_at: string | null;
  created_at: string;
};

export type RoutineLogDoc = {
  routine_id: string;
  date: string;
  status: RoutineStatus;
  /** Title snapshot at write time, so renaming a routine never rewrites its history. */
  title?: string;
  updated_at: string;
};

export type BoardSummary = { id: string; title: string };
