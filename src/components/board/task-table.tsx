"use client";

import { Icon } from "@/components/ui/icon";
import { PriorityLabel } from "@/components/ui/priority";
import { AvatarStack } from "@/components/ui/avatar";
import { formatDueDate } from "@/lib/utils";
import type { Task, TaskList } from "@/types/domain";

export function TaskRow({ task, listTitle, onOpen }: { task: Task; listTitle: string; onOpen: (task: Task) => void }) {
  return (
    <button onClick={() => onOpen(task)} className="grid w-full grid-cols-[1fr_120px_110px_90px_70px] items-center border-b border-hairline px-4 py-3 text-left text-xs last:border-0 hover:bg-[#141416]">
      <span className="truncate pr-3 text-primary">{task.title}</span>
      <span className="text-secondary">{listTitle}</span>
      <span className={task.dueDate ? "text-secondary" : "text-muted"}>{task.dueDate ? formatDueDate(task.dueDate) : "—"}</span>
      <PriorityLabel priority={task.priority} />
      <span>{task.assignees.length > 0 ? <AvatarStack names={task.assignees} /> : <span className="text-muted">—</span>}</span>
    </button>
  );
}

export function TaskTable({ lists, onOpen }: { lists: TaskList[]; onOpen: (task: Task) => void }) {
  return (
    <div className="min-w-[620px] overflow-hidden rounded-lg border border-hairline">
      <div className="grid grid-cols-[1fr_120px_110px_90px_70px] border-b border-hairline bg-[#121215] px-4 py-2.5 text-[10px] font-medium text-muted">
        <span>Task</span><span>Status</span><span>Due date</span><span>Priority</span><span>Team</span>
      </div>
      {lists.flatMap((list) => list.tasks.map((task) => <TaskRow key={task.id} task={task} listTitle={list.title} onOpen={onOpen} />))}
      {lists.every((list) => list.tasks.length === 0) && (
        <p className="flex items-center gap-2 px-4 py-8 text-xs text-muted"><Icon name="search" size={14} />No tasks match your filters.</p>
      )}
    </div>
  );
}
