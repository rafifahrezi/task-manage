"use client";

import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { demoBoards } from "@/data/demo-board";
import type { AssigneeDoc, BoardDoc, CardDoc, ChecklistDoc, CommentDoc, ListDoc, WithId } from "@/types/firestore";

export type Workspace = {
  boards: WithId<BoardDoc>[];
  lists: WithId<ListDoc>[];
  cards: WithId<CardDoc>[];
  checklists: WithId<ChecklistDoc>[];
  comments: WithId<CommentDoc>[];
  assignees: WithId<AssigneeDoc>[];
};

export const emptyWorkspace: Workspace = {
  boards: [],
  lists: [],
  cards: [],
  checklists: [],
  comments: [],
  assignees: [],
};

const ref = (name: string, id: string) => doc(db!, name, id);

/** Turns a Firestore failure into a message that names the cause and the fix. */
export function describeFirestoreError(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
  if (code === "permission-denied") {
    return "Firestore menolak akses (permission-denied). Publish firestore.rules di Firebase Console → Firestore → Rules.";
  }
  if (code === "unavailable") {
    return "Tidak bisa menghubungi Firestore. Periksa koneksi lalu coba lagi.";
  }
  console.error("Firestore error:", code || error);
  return "Terjadi kesalahan saat menyimpan. Coba lagi.";
}

let seedPromise: Promise<void> | null = null;

/** Writes the initial records once so a fresh Firestore project has a usable workspace. */
export function ensureSeed(): Promise<void> {
  seedPromise ??= (async () => {
    if (!db) return;
    const existing = await getDocs(collection(db, "boards"));
    if (!existing.empty) return;

    const batch = writeBatch(db);
    for (const board of demoBoards) {
      batch.set(ref("boards", board.id), {
        title: board.title,
        owner_id: "RA",
        visibility: "private",
        created_at: new Date().toISOString(),
      } satisfies BoardDoc);

      for (const list of board.lists) {
        batch.set(ref("lists", list.id), {
          board_id: board.id,
          title: list.title,
          position: list.position,
          is_done: list.isDoneColumn,
        } satisfies ListDoc);

        for (const task of list.tasks) {
          batch.set(ref("cards", task.id), {
            board_id: board.id,
            list_id: list.id,
            title: task.title,
            description: task.description,
            position: task.position,
            priority: task.priority,
            due_date: task.dueDate,
            is_completed: task.isCompleted,
          } satisfies CardDoc);

          for (const user of task.assignees) {
            batch.set(ref("card_assignees", `${task.id}_${user}`), {
              board_id: board.id,
              card_id: task.id,
              user_id: user,
            } satisfies AssigneeDoc);
          }

          task.checklist.forEach((item, index) => {
            batch.set(ref("card_checklists", item.id), {
              board_id: board.id,
              card_id: task.id,
              title: item.title,
              is_done: item.done,
              position: (index + 1) * 1000,
            } satisfies ChecklistDoc);
          });

          for (const comment of task.comments) {
            batch.set(ref("card_comments", comment.id), {
              board_id: board.id,
              card_id: task.id,
              user_id: comment.author,
              body: comment.body,
              created_at: comment.createdAt,
            } satisfies CommentDoc);
          }
        }
      }
    }
    await batch.commit();
  })().catch((error: unknown) => {
    seedPromise = null;
    throw error;
  });

  return seedPromise;
}

/**
 * Subscribes to the 6 ERD collections. Emits a combined Workspace on any change.
 * shortcut: listens to collections globally without board_id filter because My Tasks needs
 * an aggregated cross-board view. Filter per board once workspaces grow beyond ~1000 cards.
 */
export function subscribeWorkspace(
  onData: (workspace: Workspace) => void,
  onError: (message: string) => void,
): () => void {
  if (!db) return () => {};

  const state: Workspace = { ...emptyWorkspace };
  const unsubs: (() => void)[] = [];
  let cancelled = false;

  void ensureSeed()
    .then(() => {
      if (cancelled || !db) return;

      const stream = <T,>(name: string, key: keyof Workspace) =>
        onSnapshot(
          collection(db!, name),
          (snapshot) => {
            state[key] = snapshot.docs.map((entry) => ({ id: entry.id, ...(entry.data() as T) })) as never;
            onData({ ...state });
          },
          () => onError(`Firestore menolak akses ke koleksi "${name}". Publish firestore.rules di Firebase Console → Firestore → Rules.`),
        );

      unsubs.push(
        stream<BoardDoc>("boards", "boards"),
        stream<ListDoc>("lists", "lists"),
        stream<CardDoc>("cards", "cards"),
        stream<ChecklistDoc>("card_checklists", "checklists"),
        stream<CommentDoc>("card_comments", "comments"),
        stream<AssigneeDoc>("card_assignees", "assignees"),
      );
    })
    .catch((error: unknown) => onError(describeFirestoreError(error)));

  return () => {
    cancelled = true;
    unsubs.forEach((u) => u());
  };
}

// --- Card CRUD ---

export async function createCard(input: {
  boardId: string;
  listId: string;
  title: string;
  description: string;
  priority: CardDoc["priority"];
  dueDate: string | null;
  position: number;
}): Promise<string> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  const cardRef = doc(collection(db, "cards"));
  const batch = writeBatch(db);
  batch.set(cardRef, {
    board_id: input.boardId,
    list_id: input.listId,
    title: input.title,
    description: input.description,
    position: input.position,
    priority: input.priority,
    due_date: input.dueDate,
    is_completed: false,
  } satisfies CardDoc);
  batch.set(ref("card_assignees", `${cardRef.id}_RA`), {
    board_id: input.boardId,
    card_id: cardRef.id,
    user_id: "RA",
  } satisfies AssigneeDoc);
  await batch.commit();
  return cardRef.id;
}

export async function patchCard(
  cardId: string,
  patch: Partial<Omit<CardDoc, "id">>,
): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  await updateDoc(ref("cards", cardId), patch);
}

export async function removeCard(cardId: string): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  const batch = writeBatch(db);
  batch.delete(ref("cards", cardId));
  for (const name of ["card_checklists", "card_comments", "card_assignees"]) {
    const children = await getDocs(query(collection(db, name), where("card_id", "==", cardId)));
    children.forEach((child) => batch.delete(child.ref));
  }
  await batch.commit();
}

// --- Board Update / Delete ---

export async function patchBoard(boardId: string, title: string): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  await updateDoc(ref("boards", boardId), { title });
}

/** Deletes a board and everything hanging off it. Chunks writes because a batch caps at 500 ops. */
export async function removeBoard(boardId: string): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  const refs: DocumentReference[] = [ref("boards", boardId)];

  for (const name of ["lists", "cards", "card_checklists", "card_comments", "card_assignees"]) {
    const children = await getDocs(query(collection(db, name), where("board_id", "==", boardId)));
    children.forEach((child) => refs.push(child.ref));
  }

  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((child) => batch.delete(child));
    await batch.commit();
  }
}

// --- Checklist & Comment ---

export async function patchChecklistItem(itemId: string, done: boolean): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  await updateDoc(ref("card_checklists", itemId), { is_done: done });
}

export async function createComment(input: {
  boardId: string;
  cardId: string;
  body: string;
}): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  await setDoc(doc(collection(db, "card_comments")), {
    board_id: input.boardId,
    card_id: input.cardId,
    user_id: "RA",
    body: input.body,
    created_at: new Date().toISOString(),
  } satisfies CommentDoc);
}

// --- Board Creation ---

/**
 * Creates a board with Backlog/In progress/Done columns in one atomic write.
 * Pass `firstCard` to also create its first card (with the RA assignee) in the same commit,
 * so an empty workspace can start a board and a task without leaving an orphan board.
 */
export async function createBoardDoc(
  title: string,
  firstCard?: {
    title: string;
    description: string;
    priority: CardDoc["priority"];
    dueDate: string | null;
    position: number;
  },
): Promise<{ boardId: string; defaultListId: string; cardId?: string }> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  const boardRef = doc(collection(db, "boards"));
  const boardId = boardRef.id;
  const defaultListId = `${boardId}-backlog`;

  const batch = writeBatch(db);
  batch.set(boardRef, {
    title,
    owner_id: "RA",
    visibility: "private",
    created_at: new Date().toISOString(),
  } satisfies BoardDoc);

  const defaultLists = [
    { id: defaultListId, title: "Inbox", position: 1000, is_done: false },
    { id: `${boardId}-progress`, title: "In progress", position: 2000, is_done: false },
    { id: `${boardId}-waiting`, title: "Waiting", position: 3000, is_done: false },
    { id: `${boardId}-done`, title: "Done", position: 4000, is_done: true },
  ];

  for (const list of defaultLists) {
    batch.set(ref("lists", list.id), {
      board_id: boardId,
      title: list.title,
      position: list.position,
      is_done: list.is_done,
    } satisfies ListDoc);
  }

  let cardId: string | undefined;
  if (firstCard) {
    const cardRef = doc(collection(db, "cards"));
    cardId = cardRef.id;
    batch.set(cardRef, {
      board_id: boardId,
      list_id: defaultListId,
      title: firstCard.title,
      description: firstCard.description,
      position: firstCard.position,
      priority: firstCard.priority,
      due_date: firstCard.dueDate,
      is_completed: false,
    } satisfies CardDoc);
    batch.set(ref("card_assignees", `${cardId}_RA`), {
      board_id: boardId,
      card_id: cardId,
      user_id: "RA",
    } satisfies AssigneeDoc);
  }

  await batch.commit();
  return { boardId, defaultListId, cardId };
}
