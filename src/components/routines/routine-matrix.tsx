"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Topbar, Sidebar } from "@/components/layout/shell";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { RoutineNameCell, StatusCell } from "@/components/routines/routine-cell";
import { RoutineFormDialog, RoutineActionsDialog } from "@/components/routines/routine-modal";
import { useRoutines } from "@/hooks/use-routines";
import { useBoard } from "@/hooks/use-board";
import { addDays, dateRange, dayProgress, isRoutineActive, logKey } from "@/lib/routine";
import { cn, toDateKey } from "@/lib/utils";
import type { Routine, RoutineStatus } from "@/types/domain";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const RANGES = [
  { label: "7d", days: 7 },
  { label: "14d", days: 14 },
  { label: "30d", days: 30 },
];
const todayKey = () => toDateKey(new Date());

function weekday(key: string) {
  return WEEKDAYS[(new Date(`${key}T00:00:00`).getDay() + 6) % 7];
}

function fmt(key: string, long = false) {
  const date = new Date(`${key}T00:00:00`);
  return long ? date.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" }) : `${date.getDate()}`;
}

type Dialog = { mode: "new" } | { mode: "actions"; routine: Routine } | null;

export function RoutineMatrix() {
  const router = useRouter();
  // Reuses the kanban workspace subscription purely to render the shared Sidebar's board list.
  // shortcut: full boards/lists/cards subscription on a routines-only page — replace with a
  // lightweight boards-only subscription when /routines load time matters.
  const { boards, activeBoardId, setActiveBoardId } = useBoard();
  const { routines, activeRoutines, logs, logTitles, loading, notice, addRoutine, updateRoutine, archiveRoutine, deleteRoutine, toggleStatus } = useRoutines();

  const [rangeDays, setRangeDays] = useState(14);
  const [anchor, setAnchor] = useState(todayKey);
  const [dialog, setDialog] = useState<Dialog>(null);

  const dates = useMemo(() => dateRange(anchor, rangeDays), [anchor, rangeDays]);

  // Archived routines still show on dates before their archive day, so keep any row active somewhere in range.
  const rows = useMemo(() => routines.filter((routine) => dates.some((date) => isRoutineActive(routine, date))), [routines, dates]);

  const statusOf = (routineId: string, date: string): RoutineStatus => logs[logKey(routineId, date)] ?? "pending";

  function openBoard(id: string) {
    setActiveBoardId(id);
    router.push("/");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      <Sidebar
        active="routines"
        boards={boards.map((entry) => ({ id: entry.id, title: entry.title }))}
        activeBoardId={activeBoardId}
        onSelectBoard={openBoard}
        myTaskCount={0}
      />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar current="Daily routines" crumb="Workspace" />

        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline px-5 py-6 md:px-8">
          <div>
            <p className="text-xs text-muted">Recurring tasks</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight">Daily routines</h1>
            <p className="mt-1 text-xs text-muted">
              {activeRoutines.length} active{routines.length > activeRoutines.length && ` · ${routines.length - activeRoutines.length} archived`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Date range" className="flex rounded-md border border-hairline p-0.5">
              {RANGES.map((option) => (
                <button
                  key={option.days}
                  onClick={() => setRangeDays(option.days)}
                  aria-pressed={rangeDays === option.days}
                  className={cn("rounded px-2.5 py-1 text-[11px] font-medium transition", rangeDays === option.days ? "bg-accent text-accent-foreground" : "text-muted hover:text-primary")}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <Button variant="primary" onClick={() => setDialog({ mode: "new" })}><Icon name="plus" size={15} />Add routine</Button>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-5 py-3 md:px-8">
          <button aria-label="Previous day" onClick={() => setAnchor(addDays(anchor, -1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary"><Icon name="chevron-left" size={15} /></button>
          <button aria-label="Next day" onClick={() => setAnchor(addDays(anchor, 1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary"><Icon name="chevron" size={15} /></button>
          <Button variant="secondary" onClick={() => setAnchor(todayKey())}>Today</Button>
          <Button variant="secondary" onClick={() => setAnchor(addDays(todayKey(), -1))}>Yesterday</Button>
          <label className="ml-1 flex items-center gap-2 text-[11px] text-muted">
            Jump to
            <input
              type="date"
              value={anchor}
              onChange={(event) => event.target.value && setAnchor(event.target.value)}
              className="rounded-md border border-hairline bg-[#111113] px-2 py-1.5 text-xs text-primary outline-none focus-visible:border-accent"
            />
          </label>
          <span className="ml-auto text-xs text-secondary">{fmt(anchor, true)}</span>
        </div>

        {loading ? (
          <div className="flex flex-1 items-center justify-center pb-16 text-xs text-muted">Loading routines...</div>
        ) : rows.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 text-center text-xs text-muted">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#1b1b20]"><Icon name="check" size={18} /></div>
            <p>No routines yet.</p>
            <Button variant="primary" onClick={() => setDialog({ mode: "new" })}><Icon name="plus" size={15} />Add your first routine</Button>
          </div>
        ) : (
          // Vertical + horizontal scroll; routine column and date header stay pinned.
          <div className="min-h-0 flex-1 overflow-auto px-5 pb-8 md:px-8">
            <table className="border-separate border-spacing-0 text-center">
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 top-0 z-30 w-[240px] min-w-[240px] border-b border-r border-hairline bg-[#0d0d0f] px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted">Routine</th>
                  {dates.map((date) => {
                    const isToday = date === todayKey();
                    return (
                      <th key={date} scope="col" className={cn("sticky top-0 z-20 w-[46px] min-w-[46px] border-b border-hairline bg-[#0d0d0f] px-1 py-2 text-[10px] font-medium", isToday ? "text-accent" : "text-muted")}>
                        <div>{weekday(date)}</div>
                        <div className={cn("mt-0.5 text-xs tabular-nums", isToday ? "font-semibold text-accent" : "text-secondary")}>{fmt(date)}</div>
                      </th>
                    );
                  })}
                  <th scope="col" className="sticky right-0 top-0 z-30 w-[64px] min-w-[64px] border-b border-l border-hairline bg-[#0d0d0f] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Done</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((routine, index) => {
                  const activeDates = dates.filter((date) => isRoutineActive(routine, date));
                  const done = activeDates.filter((date) => statusOf(routine.id, date) === "done").length;
                  const archived = routine.archivedAt !== null;
                  return (
                    <tr key={routine.id} className={cn("group", archived && "opacity-50")}>
                      <th scope="row" className="sticky left-0 z-10 w-[240px] min-w-[240px] border-b border-r border-hairline bg-[#0d0d0f] px-3 py-2.5 text-left font-normal">
                        <RoutineNameCell
                          routine={routine}
                          index={index}
                          onOpenActions={() => setDialog({ mode: "actions", routine })}
                        />
                      </th>
                      {dates.map((date) => {
                        const hidden = !isRoutineActive(routine, date);
                        const key = logKey(routine.id, date);
                        const pastTitle = logTitles[key];
                        const label = pastTitle && pastTitle !== routine.title
                          ? `${routine.title} (logged as "${pastTitle}") · ${fmt(date, true)}`
                          : `${routine.title} · ${fmt(date, true)}`;
                        return (
                          <td key={date} className="border-b border-hairline px-1 py-2">
                            {hidden ? (
                              <span aria-hidden className="mx-auto block h-6 w-6" />
                            ) : (
                              <StatusCell
                                status={statusOf(routine.id, date)}
                                label={label}
                                onCycle={() => void toggleStatus(routine.id, date, statusOf(routine.id, date), routine.title)}
                              />
                            )}
                          </td>
                        );
                      })}
                      <td className="sticky right-0 z-10 w-[64px] min-w-[64px] border-b border-l border-hairline bg-[#0d0d0f] px-3 py-2 text-xs tabular-nums text-secondary">{done}/{activeDates.length}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="sticky bottom-0 left-0 z-30 border-r border-t border-hairline bg-[#0d0d0f] px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted">Day %</th>
                  {dates.map((date) => {
                    const progress = dayProgress(rows, logs, date);
                    return (
                      <td key={date} className="sticky bottom-0 z-20 border-t border-hairline bg-[#0d0d0f] px-1 py-2">
                        <div className="mx-auto flex w-10 flex-col items-center leading-tight" title={`${progress.done}/${progress.total} done`}>
                          <span className={cn("text-[10px] font-semibold tabular-nums", progress.percent === 100 ? "text-success" : "text-secondary")}>
                            {progress.total > 0 ? `${progress.percent}%` : "—"}
                          </span>
                          <span className="text-[9px] tabular-nums text-muted">{progress.done}/{progress.total}</span>
                        </div>
                      </td>
                    );
                  })}
                  <td className="sticky bottom-0 right-0 z-30 border-t border-l border-hairline bg-[#0d0d0f] px-3 py-2" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {notice && <div role="status" className="fixed bottom-5 right-5 z-50 rounded-md border border-hairline bg-[#202024] px-4 py-3 text-xs text-primary shadow-lg">{notice}</div>}

        {dialog?.mode === "new" && <RoutineFormDialog onSave={addRoutine} onClose={() => setDialog(null)} />}
        {dialog?.mode === "actions" && (
          <RoutineActionsDialog
            routine={dialog.routine}
            onRename={(title) => updateRoutine(dialog.routine.id, title)}
            onArchive={() => archiveRoutine(dialog.routine.id, todayKey())}
            onDelete={() => deleteRoutine(dialog.routine.id)}
            onClose={() => setDialog(null)}
          />
        )}
      </main>
    </div>
  );
}
