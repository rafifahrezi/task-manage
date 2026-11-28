"use client";

import { useMemo, useState } from "react";
import { Topbar, Sidebar } from "@/components/layout/shell";
import { Icon } from "@/components/ui/icon";
import { PriorityDot } from "@/components/ui/priority";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TaskForm, type TaskFormValues } from "@/components/board/task-form";
import { useBoard } from "@/hooks/use-board";
import { playCompleteSound } from "@/lib/sound";
import { formatDueDate, isSameDay, toDateKey } from "@/lib/utils";
import type { Task } from "@/types/domain";

/** Circular completion control: fills green and ticks when done, with a soft chime. */
function CompleteToggle({ task, onToggle }: { task: Task; onToggle: (completed: boolean) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={task.isCompleted}
      aria-label={`${task.isCompleted ? "Reopen" : "Complete"} ${task.title}`}
      onClick={() => {
        if (!task.isCompleted) playCompleteSound();
        onToggle(!task.isCompleted);
      }}
      className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition duration-150 active:scale-90 ${
        task.isCompleted
          ? "border-success bg-success text-[#08130c]"
          : "border-[#3f3f46] text-transparent hover:border-success hover:bg-success/10"
      }`}
    >
      <Icon name="check" size={11} strokeWidth={3} />
    </button>
  );
}

export function MyTasks() {
  const { boards, allTasks, notice, loading, addTask, addTaskToNewBoard, updateTask, deleteTask, toggleTask, createBoard } = useBoard();
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()));
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const [modal, setModal] = useState<"new" | Task | null>(null);

  const myTasks = allTasks.filter((task) => task.assignees.includes("RA"));
  const selected = new Date(`${selectedDate}T00:00:00`);

  const todaysTasks = myTasks.filter((task) => task.dueDate === selectedDate).sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted));
  const noDateTasks = myTasks.filter((task) => !task.dueDate && !task.isCompleted);
  const overdueTasks = myTasks.filter((task) => task.dueDate && new Date(`${task.dueDate}T23:59:59`) < new Date() && !task.isCompleted);
  const todayOpenCount = myTasks.filter((task) => task.dueDate && isSameDay(new Date(`${task.dueDate}T00:00:00`), new Date()) && !task.isCompleted).length;

  const monthLabel = month.toLocaleDateString("en", { month: "long", year: "numeric" });
  const days = useMemo(() => {
    const start = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (start.getDay() + 6) % 7;
    const first = new Date(start.getFullYear(), start.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  }, [month]);
  const datesWithTasks = new Set(myTasks.filter((task) => task.dueDate).map((task) => task.dueDate));

  async function saveForm(values: TaskFormValues) {
    if (modal && typeof modal === "object") {
      await updateTask(modal.id, { title: values.title, description: values.description, dueDate: values.dueDate, priority: values.priority, listId: values.listId });
    } else if (values.newBoardTitle) {
      await addTaskToNewBoard({
        title: values.title,
        dueDate: values.dueDate,
        priority: values.priority,
        newBoardTitle: values.newBoardTitle,
      });
    } else {
      await addTask({ title: values.title, dueDate: values.dueDate, priority: values.priority, listId: values.listId });
    }
    if (values.dueDate) setSelectedDate(values.dueDate);
    setModal(null);
  }

  function taskRow(task: Task) {
    return (
      <div key={task.id} className="group flex items-center gap-3 border-b border-hairline py-3 last:border-0">
        <CompleteToggle task={task} onToggle={(completed) => { void toggleTask(task.id, completed); }} />
        <button
          onClick={() => setModal(task)}
          className={`min-w-0 flex-1 truncate text-left text-sm ${task.isCompleted ? "text-muted line-through" : "text-primary hover:text-accent"}`}
        >
          {task.title}
        </button>
        <PriorityDot priority={task.priority} />
        <span className="hidden min-w-[82px] text-right text-[11px] text-muted sm:block">{task.dueDate ? formatDueDate(task.dueDate) : "No date"}</span>
        <button
          onClick={() => setModal(task)}
          aria-label={`Edit ${task.title}`}
          className="rounded p-1.5 text-muted opacity-0 hover:bg-[#202024] hover:text-primary focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Icon name="pencil" size={14} />
        </button>
        <button
          onClick={() => { if (window.confirm(`Delete "${task.title}"?`)) void deleteTask(task.id); }}
          aria-label={`Delete ${task.title}`}
          className="rounded p-1.5 text-muted opacity-0 hover:bg-[#2a1719] hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Icon name="trash" size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar
        active="my-tasks"
        boards={boards.map((entry) => ({ id: entry.id, title: entry.title }))}
        onAddBoard={createBoard}
        myTaskCount={myTasks.filter((task) => !task.isCompleted).length}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        <Topbar current="My tasks" crumb="Workspace" />
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline px-5 py-6 md:px-8">
          <div>
            <p className="text-xs text-muted">Personal workspace</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight">My tasks</h1>
            <p className="mt-1 text-xs text-muted">{todayOpenCount} open {todayOpenCount === 1 ? "task" : "tasks"} due today</p>
          </div>
          <Button variant="primary" onClick={() => setModal("new")}><Icon name="plus" size={15} />Add task</Button>
        </header>

        {loading ? (
          <div className="flex flex-1 items-center justify-center pb-16 text-xs text-muted">Loading tasks…</div>
        ) : (
          <div className="mx-auto grid w-full max-w-[1240px] flex-1 grid-cols-1 gap-6 px-5 py-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-8">
            <section className="min-w-0">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">{isSameDay(selected, new Date()) ? "Today's tasks" : selected.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</h2>
                  <p className="mt-1 text-[11px] text-muted">{todaysTasks.length} scheduled</p>
                </div>
                <button
                  onClick={() => { const today = new Date(); setSelectedDate(toDateKey(today)); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); }}
                  className="text-xs text-accent hover:underline"
                >
                  Today
                </button>
              </div>
              <div className="rounded-lg border border-hairline bg-[#101012] px-4">
                {todaysTasks.length ? (
                  todaysTasks.map(taskRow)
                ) : (
                  <div className="py-10 text-center">
                    <div className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-[#1b1b20] text-muted"><Icon name="check" size={17} /></div>
                    <p className="mt-3 text-xs font-medium text-secondary">Nothing scheduled</p>
                    <p className="mt-1 text-[11px] text-muted">Choose a date or add a task for this day.</p>
                  </div>
                )}
                <button onClick={() => setModal("new")} className="flex w-full items-center gap-2 border-t border-hairline py-3 text-xs text-muted hover:text-primary">
                  <Icon name="plus" size={14} />Add a task for this day
                </button>
              </div>

              {overdueTasks.length > 0 && (
                <section className="mt-7">
                  <h2 className="mb-2 text-xs font-semibold text-danger">Overdue <span className="ml-1 font-normal text-muted">{overdueTasks.length}</span></h2>
                  <div className="rounded-lg border border-hairline bg-[#101012] px-4">{overdueTasks.map(taskRow)}</div>
                </section>
              )}

              {noDateTasks.length > 0 && (
                <section className="mt-7">
                  <h2 className="mb-2 text-xs font-semibold text-secondary">No due date <span className="ml-1 font-normal text-muted">{noDateTasks.length}</span></h2>
                  <div className="rounded-lg border border-hairline bg-[#101012] px-4">{noDateTasks.map(taskRow)}</div>
                </section>
              )}
            </section>

            <aside className="h-fit rounded-lg border border-hairline bg-[#101012] p-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xs font-semibold">Calendar</h2>
                <div className="flex gap-1">
                  <button aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary">
                    <Icon name="chevron-left" size={15} />
                  </button>
                  <button aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary">
                    <Icon name="chevron" size={15} />
                  </button>
                </div>
              </div>
              <p className="mb-3 text-xs text-secondary">{monthLabel}</p>
              <div className="grid grid-cols-7 text-center text-[10px] text-muted">
                {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => <span key={`${day}-${i}`} className="py-2">{day}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-y-1">
                {days.map((day) => {
                  const key = toDateKey(day);
                  const currentMonth = day.getMonth() === month.getMonth();
                  const active = key === selectedDate;
                  const today = isSameDay(day, new Date());
                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedDate(key)}
                      aria-label={`${day.toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}${datesWithTasks.has(key) ? ", has tasks" : ""}`}
                      aria-pressed={active}
                      className={`relative mx-auto grid h-8 w-8 place-items-center rounded-full text-[11px] tabular-nums transition ${active ? "bg-accent font-semibold text-accent-foreground" : today ? "border border-accent text-primary" : currentMonth ? "text-secondary hover:bg-[#222226]" : "text-[#52525b] hover:bg-[#1b1b20]"}`}
                    >
                      {day.getDate()}
                      {datesWithTasks.has(key) && <span className={`absolute bottom-1 h-1 w-1 rounded-full ${active ? "bg-white" : "bg-accent"}`} />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 border-t border-hairline pt-3">
                <p className="text-[11px] text-muted">{myTasks.length} tasks tracked across all boards</p>
              </div>
            </aside>
          </div>
        )}
      </main>

      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 rounded-md border border-hairline bg-[#202024] px-4 py-3 text-xs text-primary shadow-lg">{notice}</div>
      )}

      {modal && (
        <Modal title={modal === "new" ? "Add task" : "Edit task"} onClose={() => setModal(null)}>
          <TaskForm
            key={modal === "new" ? "new" : modal.id}
            boards={boards}
            initial={typeof modal === "object" ? modal : undefined}
            initialListId={typeof modal === "object" ? modal.listId : undefined}
            onSave={saveForm}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
    </div>
  );
}
