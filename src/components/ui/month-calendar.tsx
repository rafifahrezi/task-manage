"use client";

import { Icon } from "@/components/ui/icon";
import { monthGrid } from "@/lib/calendar";
import { isSameDay, toDateKey } from "@/lib/utils";

/** Month grid with task markers; the selected date is one key so callers own the state. */
export function MonthCalendar({
  month,
  onMonthChange,
  selectedDate,
  onSelectDate,
  markedDates,
  footer,
}: {
  month: Date;
  onMonthChange: (month: Date) => void;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  markedDates: Set<string>;
  footer?: React.ReactNode;
}) {
  const monthLabel = month.toLocaleDateString("en", { month: "long", year: "numeric" });
  const days = monthGrid(month);

  return (
    <aside className="h-fit rounded-lg border border-hairline bg-[#101012] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs font-semibold">Calendar</h2>
        <div className="flex gap-1">
          <button aria-label="Previous month" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary">
            <Icon name="chevron-left" size={15} />
          </button>
          <button aria-label="Next month" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary">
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
              onClick={() => onSelectDate(key)}
              aria-label={`${day.toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}${markedDates.has(key) ? ", has tasks" : ""}`}
              aria-pressed={active}
              className={`relative mx-auto grid h-8 w-8 place-items-center rounded-full text-[11px] tabular-nums transition ${active ? "bg-accent font-semibold text-accent-foreground" : today ? "border border-accent text-primary" : currentMonth ? "text-secondary hover:bg-[#222226]" : "text-[#52525b] hover:bg-[#1b1b20]"}`}
            >
              {day.getDate()}
              {markedDates.has(key) && <span className={`absolute bottom-1 h-1 w-1 rounded-full ${active ? "bg-white" : "bg-accent"}`} />}
            </button>
          );
        })}
      </div>
      <div className="mt-4 border-t border-hairline pt-3">{footer}</div>
    </aside>
  );
}