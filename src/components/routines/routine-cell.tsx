"use client";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { Routine, RoutineStatus } from "@/types/domain";

const STATUS_LABEL: Record<RoutineStatus, string> = {
  pending: "Belum",
  done: "Selesai",
  skipped: "Dilewati",
};

const STATUS_TONE: Record<RoutineStatus, string> = {
  pending: "border-[#3f3f46] text-muted",
  done: "border-success bg-success text-[#08130c]",
  skipped: "border-warning bg-warning/15 text-warning",
};

/** One cell: clicking cycles Belum → Selesai → Dilewati → Belum. */
export function StatusCell({
  status,
  label,
  onCycle,
}: {
  status: RoutineStatus;
  label: string;
  onCycle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onCycle}
      aria-label={`${label}: ${STATUS_LABEL[status]}`}
      title={STATUS_LABEL[status]}
      className={cn(
        "mx-auto grid h-6 w-6 place-items-center rounded-full border transition duration-150 hover:border-accent active:scale-90",
        STATUS_TONE[status],
      )}
    >
      {status === "done" ? <Icon name="check" size={12} strokeWidth={3} /> : status === "skipped" ? <span className="h-0.5 w-2 rounded-full bg-warning" /> : null}
    </button>
  );
}

/** Sticky name column content: sequence number, routine name, and the actions trigger. */
export function RoutineNameCell({
  routine,
  index,
  onOpenActions,
}: {
  routine: Routine;
  index: number;
  onOpenActions: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-5 shrink-0 text-right text-[11px] tabular-nums text-muted">{index + 1}</span>
      <span className="min-w-0 flex-1 truncate text-xs text-primary">{routine.title}</span>
      <button
        type="button"
        aria-label={`Options for ${routine.title}`}
        onClick={onOpenActions}
        className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary"
      >
        <Icon name="more" size={14} />
      </button>
    </div>
  );
}