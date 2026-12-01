"use client";

import { Icon } from "@/components/ui/icon";
import { monthGrid } from "@/lib/calendar";
import { cn, isSameDay, toDateKey } from "@/lib/utils";
import type { RoutineStatus } from "@/types/domain";

type DaySummary = { done: number; total: number; percent: number; statuses: RoutineStatus[] };

const STATUS_BAR: Record<RoutineStatus, string> = {
  done: "bg-success",
  skipped: "bg-warning",
  pending: "bg-[#3f3f46]",
};

/**
 * Full month calendar that shows routine records per day (not just a dot):
 * completion bar + done/total, and the day's status distribution as three segments.
 */
export function RoutineCalendar({
  month,
  onMonthChange,
  selectedDate,
  onSelectDate,
  days,
  footer,
}: {
  month: Date;
  onMonthChange: (month: Date) => void;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  days: Record<string, DaySummary>;
  footer?: React.ReactNode;
}) {
  const monthLabel = month.toLocaleDateString("en", { month: "long", year: "numeric" });

  return (
    <section className="rounded-lg border border-hairline bg-[#101012] p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Routine calendar</h2>
          <p className="mt-0.5 text-xs text-muted">{monthLabel}</p>
        </div>
        <div className="flex gap-1">
          <button aria-label="Previous month" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary">
            <Icon name="chevron-left" size={15} />
          </button>
          <button aria-label="Next month" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary">
            <Icon name="chevron" size={15} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => <span key={`${day}-${i}`} className="py-1">{day}</span>)}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {monthGrid(month).map((day) => {
          const key = toDateKey(day);
          const inMonth = day.getMonth() === month.getMonth();
          const isToday = isSameDay(day, new Date());
          const active = key === selectedDate;
          const summary = days[key];
          const total = summary?.total ?? 0;
          return (
            <button
              key={key}
              onClick={() => onSelectDate(key)}
              aria-pressed={active}
              aria-label={`${day.toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}${total ? `, ${summary!.done} of ${total} routines done` : ""}`}
              className={cn(
                "flex min-h-[58px] flex-col rounded-md border p-1.5 text-left transition",
                active ? "border-accent bg-[#1b1b20]" : "border-transparent hover:border-hairline-hover hover:bg-[#17171a]",
                !inMonth && "opacity-40",
              )}
            >
              <span className="flex items-center justify-between">
                <span className={cn("text-[11px] tabular-nums", isToday ? "font-semibold text-accent" : "text-secondary")}>{day.getDate()}</span>
                {total > 0 && <span className="text-[9px] tabular-nums text-muted">{summary!.done}/{total}</span>}
              </span>

              {total > 0 ? (
                <>
                  {/* Distribution of the day's records: green done, amber skipped, grey pending. */}
                  <span className="mt-1 flex h-1 gap-px overflow-hidden rounded-full" aria-hidden>
                    {summary!.statuses.map((status, i) => <span key={i} className={cn("flex-1", STATUS_BAR[status])} />)}
                  </span>
                  <span className={cn("mt-auto text-[9px] tabular-nums", summary!.percent === 100 ? "text-success" : "text-muted")}>{summary!.percent}%</span>
                </>
              ) : (
                <span className="mt-auto text-[9px] text-[#3f3f46]">—</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-3 border-t border-hairline pt-3 text-[10px] text-muted">
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-success" />Selesai</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-warning" />Dilewati</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#3f3f46]" />Belum</span>
      </div>
      {footer && <div className="mt-2">{footer}</div>}
    </section>
  );
}