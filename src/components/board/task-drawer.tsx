"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PriorityLabel } from "@/components/ui/priority";
import { formatDueDate, formatTimeAgo } from "@/lib/utils";
import type { Task } from "@/types/domain";

export function TaskDrawer({
  task,
  onClose,
  onSave,
  onToggleChecklist,
  onAddComment,
}: {
  task: Task;
  onClose: () => void;
  onSave: (patch: { title: string; description: string }) => void;
  onToggleChecklist: (itemId: string) => void;
  onAddComment: (body: string) => void;
}) {
  const [comment, setComment] = useState("");
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const doneCount = task.checklist.filter((c) => c.done).length;

  useEffect(() => {
    setTitle(task.title);
    setDescription(task.description);
  }, [task]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const dirty = title !== task.title || description !== task.description;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="task-title" className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-[#121215]">
        <header className="flex h-[58px] shrink-0 items-center justify-between border-b border-hairline px-6">
          <span className="text-xs text-muted">{task.isCompleted ? "Completed" : "Open task"}</span>
          <div className="flex items-center gap-2">
            {dirty && (
              <Button variant="primary" onClick={() => onSave({ title: title.trim() || task.title, description: description.trim() })}>
                Save
              </Button>
            )}
            <button onClick={onClose} aria-label="Close task details" className="rounded p-1.5 text-muted hover:bg-[#202024] hover:text-primary">
              <Icon name="x" size={16} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <input
            id="task-title"
            aria-label="Task title"
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full bg-transparent text-lg font-semibold tracking-tight text-primary outline-none"
          />
          <textarea
            aria-label="Task description"
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add a description…"
            rows={3}
            className="mt-3 w-full resize-none rounded-md bg-transparent text-sm leading-6 text-secondary outline-none placeholder:text-muted"
          />

          <div className="mt-6 grid grid-cols-[100px_1fr] gap-y-4 border-t border-hairline pt-5 text-xs">
            <span className="text-muted">Priority</span>
            <PriorityLabel priority={task.priority} />
            <span className="text-muted">Due date</span>
            <span className="text-secondary">{formatDueDate(task.dueDate)}</span>
            <span className="text-muted">Assignees</span>
            <div className="flex gap-1.5">
              {task.assignees.length ? (
                task.assignees.map((name) => <Avatar key={name} name={name} size="sm" />)
              ) : (
                <span className="text-muted">Unassigned</span>
              )}
            </div>
          </div>

          <div className="mt-7 border-t border-hairline pt-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-medium">Checklist</p>
              {task.checklist.length > 0 && <span className="text-[11px] tabular-nums text-muted">{doneCount}/{task.checklist.length}</span>}
            </div>
            <ul className="space-y-2">
              {task.checklist.map((item) => (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-[#17171a]">
                    <input type="checkbox" checked={item.done} onChange={() => onToggleChecklist(item.id)} className="h-3.5 w-3.5 accent-[#4f8cff]" />
                    <span className={item.done ? "text-muted line-through" : "text-secondary"}>{item.title}</span>
                  </label>
                </li>
              ))}
            </ul>
            {task.checklist.length === 0 && <p className="px-2 text-[11px] text-muted">No subtasks yet.</p>}
          </div>

          <div className="mt-7 border-t border-hairline pt-5">
            <p className="mb-3 text-xs font-medium">Comments</p>
            <ul className="space-y-4">
              {task.comments.map((entry) => (
                <li key={entry.id} className="flex gap-2.5">
                  <Avatar name={entry.author} size="sm" />
                  <div>
                    <p className="text-[11px] text-muted">{entry.author} · {formatTimeAgo(entry.createdAt)}</p>
                    <p className="mt-1 text-xs leading-5 text-secondary">{entry.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            {task.comments.length === 0 && <p className="text-[11px] text-muted">No comments yet.</p>}
          </div>
        </div>

        <footer className="shrink-0 border-t border-hairline p-4">
          {/* <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!comment.trim()) return;
              onAddComment(comment.trim());
              setComment("");
            }}
            className="flex gap-2"
          >
            <input
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Write a comment…"
              aria-label="Write a comment"
              className="min-w-0 flex-1 rounded-md border border-hairline bg-[#17171a] px-3 py-2 text-xs text-primary outline-none placeholder:text-muted"
            />
            <Button type="submit" variant="primary">Send</Button>
          </form> */}
        </footer>
      </section>
    </div>
  );
}
