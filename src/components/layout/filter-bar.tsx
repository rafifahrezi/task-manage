"use client";

import { Icon } from "@/components/ui/icon";
import type { BoardFilters, Priority } from "@/types/domain";

export function FilterBar({ filters, onChange }: { filters: BoardFilters; onChange: (next: BoardFilters) => void }) {
  const priorities: Priority[] = ["low", "medium", "high"];
  const dueOptions = [
    { value: "all", label: "All dates" },
    { value: "today", label: "Due today" },
    { value: "overdue", label: "Overdue" },
  ] as const;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-8">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 rounded-md border border-hairline bg-[#111113] px-2.5 py-1.5 text-muted">
          <Icon name="search" size={14} />
          <input
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Search tasks"
            aria-label="Search tasks"
            className="w-28 bg-transparent text-xs text-primary outline-none placeholder:text-muted sm:w-40"
          />
        </label>
        <select
          value={filters.priority ?? ""}
          onChange={(e) => onChange({ ...filters, priority: (e.target.value || null) as Priority | null })}
          aria-label="Filter by priority"
          className="rounded-md border border-hairline bg-[#111113] px-2.5 py-1.5 text-xs text-secondary outline-none"
        >
          <option value="">All priorities</option>
          {priorities.map((p) => <option key={p} value={p} className="capitalize">{p}</option>)}
        </select>
        <select
          value={filters.due}
          onChange={(e) => onChange({ ...filters, due: e.target.value as BoardFilters["due"] })}
          aria-label="Filter by due date"
          className="rounded-md border border-hairline bg-[#111113] px-2.5 py-1.5 text-xs text-secondary outline-none"
        >
          {dueOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-1 rounded-md border border-hairline bg-[#111113] p-1" role="group" aria-label="View mode">
        <button
          aria-pressed={filters.assignee === "RA"}
          onClick={() => onChange({ ...filters, assignee: filters.assignee === "RA" ? null : "RA" })}
          className={`rounded px-2.5 py-1.5 text-[11px] transition ${filters.assignee === "RA" ? "bg-[#28282d] text-primary" : "text-muted hover:text-primary"}`}
        >
          My tasks
        </button>
      </div>
    </div>
  );
}

export function ViewSwitcher({ view, onChange }: { view: "board" | "list"; onChange: (view: "board" | "list") => void }) {
  return (
    <div className="flex items-center gap-1 rounded-md border border-hairline bg-[#111113] p-1" role="group" aria-label="View mode">
      <button
        aria-pressed={view === "board"}
        onClick={() => onChange("board")}
        className={`flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px] ${view === "board" ? "bg-[#28282d] text-primary" : "text-muted hover:text-primary"}`}
      >
        <Icon name="board" size={14} />Board
      </button>
      <button
        aria-pressed={view === "list"}
        onClick={() => onChange("list")}
        className={`flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px] ${view === "list" ? "bg-[#28282d] text-primary" : "text-muted hover:text-primary"}`}
      >
        <Icon name="list" size={14} />List
      </button>
    </div>
  );
}
