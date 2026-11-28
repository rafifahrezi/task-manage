import type { Priority } from "@/types/domain";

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

export type BoardSummary = { id: string; title: string };
