import { cn } from "@/lib/utils";
import type { Priority } from "@/types/domain";

const priorityTone: Record<Priority, string> = {
  high: "bg-danger",
  medium: "bg-warning",
  low: "bg-[#71717a]",
};

const priorityText: Record<Priority, string> = {
  high: "text-danger",
  medium: "text-warning",
  low: "text-muted",
};

export function PriorityDot({ priority }: { priority: Priority }) {
  return <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", priorityTone[priority])} aria-label={`${priority} priority`} />;
}

export function PriorityLabel({ priority }: { priority: Priority }) {
  return <span className={cn("text-[11px] capitalize", priorityText[priority])}>{priority}</span>;
}
