"use client";

import { useState } from "react";
import Link from "next/link";
import { Topbar, Sidebar } from "@/components/layout/shell";
import { Icon } from "@/components/ui/icon";
import { PriorityDot } from "@/components/ui/priority";
import { RoutineCalendar } from "@/components/routines/routine-calendar";
import { StatusCell } from "@/components/routines/routine-cell";
import { useBoard } from "@/hooks/use-board";
import { useRoutines } from "@/hooks/use-routines";
import { dayCounts, dayProgress, isRoutineActive, logKey } from "@/lib/routine";
import { monthGrid } from "@/lib/calendar";
import { dashboardStats, tasksOnDate, upcomingTasks } from "@/lib/dashboard";
import { formatDueDate, toDateKey } from "@/lib/utils";
import type { Task } from "@/types/domain";

const todayKey = () => toDateKey(new Date());

function StatTile({ label, value, tone }: { label: string; value: number | string; tone: string }) {
  return (
    <div className="rounded-lg border border-hairline bg-[#101012] px-4 py-3.5">
      <p className="text-[10px] text-muted">{label}</p>
      <p className={`mt-1 text-lg font-semibold tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}

export default function Home() {
  const { boards, allTasks, loading, notice } = useBoard();
  const { routines, logs, toggleStatus } = useRoutines();

  const today = todayKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });

  const myTasks = allTasks.filter((task) => task.assignees.includes("RA"));
  const stats = dashboardStats(myTasks, today);
  const dayList = tasksOnDate(myTasks, selectedDate);
  const upcoming = upcomingTasks(myTasks, today, 6);
  const selectedDateLabel = new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });

  const activeRoutines = routines.filter((r) => r.archivedAt === null);
  const routineProgress = dayProgress(routines, logs, today);
  const monthDays = monthGrid(month).map(toDateKey);
  // Pass every routine: archived ones still count on dates before their archive day.
  const routineDays = dayCounts(routines, logs, monthDays);
  const dayRoutines = routines.filter((r) => isRoutineActive(r, selectedDate));
  const selectedRoutineProgress = dayProgress(routines, logs, selectedDate);

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar
        active="home"
        boards={boards.map((entry) => ({ id: entry.id, title: entry.title }))}
        myTaskCount={stats.open}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        <Topbar current="Dashboard" crumb="Workspace" />

        <header className="border-b border-hairline px-5 py-6 md:px-8">
          <p className="text-xs text-muted">Workspace overview</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-xs text-muted">{stats.open} open tasks · {activeRoutines.length} active routines · {routineProgress.percent}% routines done today</p>
        </header>

        {loading ? (
          <div className="flex flex-1 items-center justify-center pb-16 text-xs text-muted">Loading dashboard...</div>
        ) : (
          <div className="flex flex-1 flex-col gap-6 px-5 py-6 md:px-8">
            {/* Card */}
            {/* <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatTile label="Total tasks" value={stats.total} tone="text-primary" />
              <StatTile label="Open" value={stats.open} tone="text-accent" />
              <StatTile label="Due today" value={stats.dueToday} tone="text-warning" />
              <StatTile label="Overdue" value={stats.overdue} tone="text-danger" />
              <StatTile label="Completed" value={`${stats.percentComplete}%`} tone="text-success" />
            </section> */}

            <RoutineCalendar
              month={month}
              onMonthChange={setMonth}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              days={routineDays}
              footer={<p className="text-[11px] text-muted">{activeRoutines.length} active routines</p>}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-lg border border-hairline bg-[#101012] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">{selectedDate === today ? "Today" : selectedDateLabel}</h2>
                    <p className="mt-0.5 text-[11px] text-muted">{dayList.length} tasks · {selectedRoutineProgress.done}/{selectedRoutineProgress.total} routines done</p>
                  </div>
                  <Link href="/my-tasks" className="text-xs text-accent hover:underline">Open in My tasks</Link>
                </div>
                {dayList.length ? (
                  <ul className="divide-y divide-hairline">
                    {dayList.map((task) => <TaskRow key={task.id} task={task} />)}
                  </ul>
                ) : (
                  <div className="py-8 text-center">
                    <div className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-[#1b1b20] text-muted"><Icon name="check" size={17} /></div>
                    <p className="mt-3 text-xs font-medium text-secondary">Nothing scheduled</p>
                    <p className="mt-1 text-[11px] text-muted">Pick another date in the calendar.</p>
                  </div>
                )}
              </section>

              <section className="rounded-lg border border-hairline bg-[#101012] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Routines on {selectedDate === today ? "today" : new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en", { month: "short", day: "numeric" })}</h2>
                    <p className="mt-0.5 text-[11px] text-muted">{selectedRoutineProgress.done}/{selectedRoutineProgress.total} done · {selectedRoutineProgress.percent}%</p>
                  </div>
                  <Link href="/routines" className="text-xs text-accent hover:underline">Open in Routines</Link>
                </div>
                {dayRoutines.length ? (
                  <ul className="grid grid-cols-1 gap-1.5">
                    {dayRoutines.map((routine, index) => (
                      <li key={routine.id} className="flex items-center gap-2 rounded-md border border-hairline px-2.5 py-2">
                        <span className="w-4 shrink-0 text-right text-[10px] tabular-nums text-muted">{index + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-xs text-primary">{routine.title}</span>
                        <StatusCell
                          status={logs[logKey(routine.id, selectedDate)] ?? "pending"}
                          label={routine.title}
                          onCycle={() => void toggleStatus(routine.id, selectedDate, logs[logKey(routine.id, selectedDate)] ?? "pending", routine.title)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-xs text-muted">No active routines.</p>
                )}
              </section>
            </div>

            <section className="rounded-lg border border-hairline bg-[#101012] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Upcoming tasks</h2>
                <Link href="/my-tasks" className="text-xs text-accent hover:underline">View all</Link>
              </div>
              {upcoming.length ? (
                <ul className="divide-y divide-hairline">
                  {upcoming.map((task) => <TaskRow key={task.id} task={task} />)}
                </ul>
              ) : (
                <p className="py-6 text-center text-xs text-muted">No upcoming tasks.</p>
              )}
            </section>
          </div>
        )}

        {notice && (
          <div role="status" className="fixed bottom-5 right-5 z-50 rounded-md border border-hairline bg-[#202024] px-4 py-3 text-xs text-primary shadow-lg">{notice}</div>
        )}
      </main>
    </div>
  );
}

function TaskRow({ task }: { task: Task }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <PriorityDot priority={task.priority} />
      <Link href="/my-tasks" className={`min-w-0 flex-1 truncate text-sm ${task.isCompleted ? "text-muted line-through" : "text-primary hover:text-accent"}`}>
        {task.title}
      </Link>
      <span className="min-w-[82px] text-right text-[11px] text-muted">{task.dueDate ? formatDueDate(task.dueDate) : "No date"}</span>
    </li>
  );
}