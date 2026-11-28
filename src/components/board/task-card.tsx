"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Icon } from "@/components/ui/icon";
import { AvatarStack } from "@/components/ui/avatar";
import { PriorityDot } from "@/components/ui/priority";
import { formatDueDate } from "@/lib/utils";
import type { Task } from "@/types/domain";

export function TaskCard({ task, onOpen }: { task: Task; onOpen: (task: Task) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <button
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(task)}
      className={`w-full rounded-md border border-hairline bg-[#17171a] p-3.5 text-left transition hover:border-hairline-hover hover:bg-[#1b1b1f] active:scale-[.99] ${isDragging ? "z-10 opacity-60" : ""}`}
    >
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium leading-5 text-primary">{task.title}</p>
        <PriorityDot priority={task.priority} />
      </div>
      <div className="flex min-h-6 items-center justify-between gap-2 text-[11px] text-muted">
        <div className="flex items-center gap-3">
          {task.dueDate && (
            <span className="flex items-center gap-1">
              <Icon name="calendar" size={13} />
              {formatDueDate(task.dueDate)}
            </span>
          )}
          {task.checklist.length > 0 && (
            <span className="flex items-center gap-1">
              <Icon name="check" size={13} />
              {task.checklist.filter((c) => c.done).length}/{task.checklist.length}
            </span>
          )}
        </div>
        {task.assignees.length > 0 && <AvatarStack names={task.assignees} />}
      </div>
    </button>
  );
}
