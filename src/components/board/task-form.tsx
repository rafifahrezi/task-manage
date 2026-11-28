"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toDateKey } from "@/lib/utils";
import type { Board, Priority, Task } from "@/types/domain";

export type TaskFormValues = {
  title: string;
  description: string;
  dueDate: string | null;
  priority: Priority;
  listId: string;
  /** Set only when the workspace has no board column yet. */
  newBoardTitle?: string;
};

const field = "mt-1.5 w-full rounded-md border border-hairline bg-[#111113] px-2.5 py-2 text-xs text-primary outline-none placeholder:text-muted focus-visible:border-accent";

/**
 * One form for both the Kanban board and My Tasks.
 * `listId` is the relation that moves a card between boards/columns (cards.list_id).
 * When no board exists, the form asks for a board name and creates one with the task.
 */
export function TaskForm({
  boards,
  initial,
  initialListId,
  onSave,
  onCancel,
}: {
  boards: Board[];
  initial?: Task;
  initialListId?: string;
  onSave: (values: TaskFormValues) => void;
  onCancel: () => void;
}) {
  const hasColumns = boards.some((board) => board.lists.length > 0);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [date, setDate] = useState(initial?.dueDate ?? toDateKey(new Date()));
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "medium");
  const [listId, setListId] = useState(initialListId ?? boards[0]?.lists[0]?.id ?? "");
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const clean = title.trim();
        if (!clean) return setError("Enter a task title.");
        if (clean.length > 120) return setError("Keep the title under 120 characters.");
        if (hasColumns && !listId) return setError("Choose a board column.");
        if (!hasColumns && !newBoardTitle.trim()) return setError("Name the board this task belongs to.");
        onSave({
          title: clean,
          description: description.trim(),
          dueDate: date || null,
          priority,
          listId,
          ...(hasColumns ? {} : { newBoardTitle: newBoardTitle.trim() }),
        });
      }}
      className="space-y-4"
    >
      <label className="block text-xs text-secondary">
        Task title
        <input
          autoFocus
          maxLength={120}
          value={title}
          onChange={(event) => { setTitle(event.target.value); setError(""); }}
          placeholder="What needs to get done?"
          className={`${field} text-sm`}
        />
        {error && <span role="alert" className="mt-1 block text-[11px] text-danger">{error}</span>}
      </label>

      <label className="block text-xs text-secondary">
        Description
        <textarea
          rows={2}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional context…"
          className={`${field} resize-none`}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-secondary">
          Date
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={field} />
        </label>
        <label className="text-xs text-secondary">
          Priority
          <select value={priority} onChange={(event) => setPriority(event.target.value as Priority)} className={`${field} capitalize`}>
            {(["low", "medium", "high"] as const).map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      </div>

      {hasColumns ? (
        <label className="block text-xs text-secondary">
          Board &amp; column
          <select value={listId} onChange={(event) => setListId(event.target.value)} className={field}>
            {boards.map((board) => (
              <optgroup key={board.id} label={board.title}>
                {board.lists.map((list) => (
                  <option key={list.id} value={list.id}>{board.title} · {list.title}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <span className="mt-1 block text-[11px] text-muted">Changing this moves the task to that board and column.</span>
        </label>
      ) : (
        <label className="block text-xs text-secondary">
          Board name
          <input
            maxLength={80}
            value={newBoardTitle}
            onChange={(event) => { setNewBoardTitle(event.target.value); setError(""); }}
            placeholder="e.g. Website relaunch"
            className={field}
          />
          <span className="mt-1 block text-[11px] text-muted">No boards yet — this task will start a new board with a Backlog column.</span>
        </label>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">{initial ? "Save changes" : "Add task"}</Button>
      </div>
    </form>
  );
}
