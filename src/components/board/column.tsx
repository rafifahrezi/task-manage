"use client";

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Icon } from "@/components/ui/icon";
import { TaskCard } from "@/components/board/task-card";
import type { Task, TaskList } from "@/types/domain";

export function Column({
  list,
  onOpen,
  onAdd,
}: {
  list: TaskList;
  onOpen: (task: Task) => void;
  onAdd: (listId: string) => void;
}) {
  return (
    <section className="flex w-[272px] shrink-0 flex-col" aria-label={`${list.title} tasks`}>
      <header className="mb-3 flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              list.isDoneColumn
                ? "bg-success"
                : list.id === "in-progress"
                  ? "bg-accent"
                  : list.id === "review"
                    ? "bg-warning"
                    : "bg-[#71717a]"
            }`}
          />
          <h2 className="text-[13px] font-semibold">{list.title}</h2>
          <span className="rounded bg-[#202024] px-1.5 py-0.5 text-[10px] tabular-nums text-muted">{list.tasks.length}</span>
        </div>
        <button aria-label={`More options for ${list.title}`} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary">
          <Icon name="more" size={16} />
        </button>
      </header>
      <SortableContext items={list.tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-[140px] flex-1 flex-col gap-2.5 rounded-md bg-[#101012] p-2">
          {list.tasks.map((task) => (
            <TaskCard key={task.id} task={task} onOpen={onOpen} />
          ))}
        </div>
      </SortableContext>
      <button onClick={() => onAdd(list.id)} className="mt-2 flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-muted transition hover:bg-[#17171a] hover:text-primary">
        <Icon name="plus" size={15} />
        Add task
      </button>
    </section>
  );
}
