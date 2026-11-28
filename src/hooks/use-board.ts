"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createBoardDoc,
  createCard,
  createComment,
  describeFirestoreError,
  emptyWorkspace,
  patchBoard,
  patchCard,
  patchChecklistItem,
  removeBoard,
  removeCard,
  subscribeWorkspace,
  type Workspace,
} from "@/lib/firestore/board";
import { assembleBoards, resolveTaskTarget } from "@/lib/firestore/assemble";
import { isFirebaseConfigured } from "@/lib/firebase";
import { demoBoards } from "@/data/demo-board";
import { nextPosition } from "@/lib/utils";
import type { Board, Priority, Task } from "@/types/domain";

export type AddTaskInput = {
  title: string;
  dueDate: string | null;
  priority: Priority;
  boardId?: string;
  listId?: string;
  /** Used only when the workspace has no columns yet; creates the board first. */
  newBoardTitle?: string;
};

export function useBoard() {
  const [workspace, setWorkspace] = useState<Workspace>(emptyWorkspace);
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [pending, setPending] = useState<Board | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const flash = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4500);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // Fallback: show demo boards in memory, no persistence
      setWorkspace(emptyWorkspace);
      setLoading(false);
      return;
    }
    return subscribeWorkspace(
      (next) => {
        setWorkspace(next);
        setLoading(false);
      },
      (message) => {
        setLoading(false);
        flash(message);
      },
    );
  }, [flash]);

  const boards = useMemo(() => (isFirebaseConfigured ? assembleBoards(workspace) : demoBoards), [workspace]);
  const displayedBoards = useMemo(() => boards.map((entry) => entry.id === pending?.id ? pending : entry), [boards, pending]);

  // Drop the optimistic overlay as soon as Firestore pushes the real snapshot.
  useEffect(() => setPending(null), [workspace]);

  // Board ids come from Firestore, so the selection is derived: fall back to the first board
  // whenever the stored id is gone (initial load, deletion, or a stale selection).
  const activeBoardId = useMemo(
    () => (selectedBoardId && displayedBoards.some((entry) => entry.id === selectedBoardId) ? selectedBoardId : displayedBoards[0]?.id ?? ""),
    [displayedBoards, selectedBoardId],
  );

  const board: Board = useMemo(
    () => displayedBoards.find((entry) => entry.id === activeBoardId) ?? { id: "", title: "Board", lists: [] },
    [displayedBoards, activeBoardId],
  );

  const setActiveBoardId = useCallback((id: string) => setSelectedBoardId(id), []);

  const allTasks = useMemo(() => displayedBoards.flatMap((b) => b.lists.flatMap((list) => list.tasks)), [displayedBoards]);

  const taskById = useCallback((id: string) => allTasks.find((task) => task.id === id), [allTasks]);

  const boardOf = useCallback((taskId: string) => displayedBoards.find((b) => b.lists.some((l) => l.tasks.some((t) => t.id === taskId))), [displayedBoards]);

  // --- CRUD ---

  const addTask = useCallback(
    async (input: AddTaskInput): Promise<Task | null> => {
      const title = input.title.trim();
      if (!title || title.length > 120) return null;

      const target = resolveTaskTarget(boards, { boardId: input.boardId, listId: input.listId, fallbackBoardId: activeBoardId });
      if (!target) {
        flash("Pilih board dan kolom yang valid.");
        return null;
      }

      try {
        await createCard({
          boardId: target.board.id,
          listId: target.list.id,
          title,
          description: "",
          priority: input.priority,
          dueDate: input.dueDate,
          position: nextPosition(target.list.tasks.at(-1)?.position),
        });
        return null; // real data arrives via onSnapshot
      } catch (error) {
        flash(describeFirestoreError(error));
        return null;
      }
    },
    [activeBoardId, boards, flash],
  );

  /** Creates the board and its first card atomically — the empty-workspace path. */
  const addTaskToNewBoard = useCallback(
    async (input: AddTaskInput & { newBoardTitle: string }): Promise<boolean> => {
      const title = input.title.trim();
      const boardTitle = input.newBoardTitle.trim();
      if (!title || title.length > 120 || !boardTitle || boardTitle.length > 80) return false;
      try {
        const { boardId } = await createBoardDoc(boardTitle, {
          title,
          description: "",
          priority: input.priority,
          dueDate: input.dueDate,
          position: nextPosition(),
        });
        setActiveBoardId(boardId);
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash, setActiveBoardId],
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<Pick<Task, "title" | "description" | "dueDate" | "priority">> & { listId?: string }) => {
      if (patch.title !== undefined && (!patch.title.trim() || patch.title.length > 120)) return false;

      const targetList = patch.listId ? boards.flatMap((b) => b.lists).find((l) => l.id === patch.listId) : undefined;
      const targetBoard = targetList ? boards.find((b) => b.lists.some((l) => l.id === targetList.id)) : undefined;
      const current = taskById(taskId);
      const moved = targetList && current && targetList.id !== current.listId;

      try {
        await patchCard(taskId, {
          ...(patch.title !== undefined && { title: patch.title.trim() }),
          ...(patch.description !== undefined && { description: patch.description }),
          ...(patch.dueDate !== undefined && { due_date: patch.dueDate }),
          ...(patch.priority !== undefined && { priority: patch.priority }),
          ...(targetList && {
            list_id: targetList.id,
            is_completed: targetList.isDoneColumn,
            ...(targetBoard && { board_id: targetBoard.id }),
            // Moving to another column puts the card at the end of that column.
            ...(moved && { position: nextPosition(targetList.tasks.at(-1)?.position) }),
          }),
        });
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [boards, flash, taskById],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      try {
        await removeCard(taskId);
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash],
  );

  const toggleTask = useCallback(
    async (taskId: string, completed: boolean) => {
      const task = taskById(taskId);
      const sourceBoard = boardOf(taskId);
      const targetList = sourceBoard?.lists.find((l) => l.isDoneColumn === completed);
      if (!task || !sourceBoard || !targetList) return false;
      const position = nextPosition(targetList.tasks.at(-1)?.position);
      try {
        await patchCard(taskId, { list_id: targetList.id, position, is_completed: completed, board_id: sourceBoard.id });
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [boardOf, flash, taskById],
  );

  const toggleChecklist = useCallback(
    async (taskId: string, itemId: string) => {
      const item = taskById(taskId)?.checklist.find((entry) => entry.id === itemId);
      if (!item) return;
      try {
        await patchChecklistItem(itemId, !item.done);
      } catch (error) {
        flash(describeFirestoreError(error));
      }
    },
    [flash, taskById],
  );

  const addComment = useCallback(
    async (taskId: string, body: string) => {
      const boardId = boardOf(taskId)?.id;
      if (!boardId || !body.trim() || body.length > 2000) return;
      try {
        await createComment({ boardId, cardId: taskId, body: body.trim() });
      } catch (error) {
        flash(describeFirestoreError(error));
      }
    },
    [boardOf, flash],
  );

  /**
   * Persist optimistic drag-and-drop moves. Diffs old vs new and writes only changed cards.
   * Caller must already have applied the optimistic update in a local copy; the real board
   * state comes from onSnapshot and will reconcile any error automatically.
   */
  const persist = useCallback(
    async (next: Board) => {
      const prior = boards.find((b) => b.id === next.id);
      if (!prior) return;
      setPending(next);
      const priorMap = new Map(prior.lists.flatMap((l) => l.tasks.map((t) => [t.id, t])));
      const changes: Promise<void>[] = [];
      for (const list of next.lists) {
        for (const task of list.tasks) {
          const old = priorMap.get(task.id);
          if (!old || (old.listId === task.listId && old.position === task.position && old.isCompleted === task.isCompleted)) continue;
          changes.push(patchCard(task.id, { list_id: task.listId, position: task.position, is_completed: task.isCompleted, board_id: next.id }));
        }
      }
      try {
        await Promise.all(changes);
      } catch {
        setPending(null);
        flash("Perubahan posisi gagal disimpan. Muat ulang untuk menyinkronkan.");
      }
    },
    [boards, flash],
  );

  const createBoard = useCallback(
    async (title: string): Promise<boolean> => {
      const clean = title.trim();
      if (!clean || clean.length > 80) return false;
      try {
        const { boardId } = await createBoardDoc(clean);
        setActiveBoardId(boardId);
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash, setActiveBoardId],
  );

  const renameBoard = useCallback(
    async (boardId: string, title: string): Promise<boolean> => {
      const clean = title.trim();
      if (!clean || clean.length > 80) return false;
      try {
        await patchBoard(boardId, clean);
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash],
  );

  const deleteBoard = useCallback(
    async (boardId: string): Promise<boolean> => {
      try {
        await removeBoard(boardId);
        if (boardId === activeBoardId) {
          setActiveBoardId(boards.find((entry) => entry.id !== boardId)?.id ?? "");
        }
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [activeBoardId, boards, flash, setActiveBoardId],
  );

  return {
    board,
    boards: displayedBoards,
    allTasks,
    activeBoardId,
    setActiveBoardId,
    notice,
    loading,
    addTask,
    addTaskToNewBoard,
    updateTask,
    deleteTask,
    toggleTask,
    toggleChecklist,
    addComment,
    taskById,
    boardOf,
    persist,
    createBoard,
    renameBoard,
    deleteBoard,
  };
}
