"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { AddBoardButton } from "@/components/layout/add-board";
import { BoardMenu } from "@/components/layout/board-menu";
import type { BoardSummary } from "@/types/firestore";

export function Topbar({ current = "Website relaunch", crumb = "Boards" }: { current?: string; crumb?: string }) {
  return (
    <header className="flex h-[58px] shrink-0 items-center justify-between border-b border-hairline px-5 md:px-8">
      <div className="flex items-center gap-2 text-xs text-muted">
        <span>{crumb}</span><Icon name="chevron" size={13} /><span className="text-primary">{current}</span>
      </div>
      <div className="flex items-center gap-3">
        <button aria-label="Notifications" className="rounded-md p-2 text-muted hover:bg-[#1b1b20] hover:text-primary"><Icon name="bell" size={17} /></button>
        <div className="grid h-7 w-7 place-items-center rounded-full bg-[#476a62] text-[10px] font-semibold">RA</div>
      </div>
    </header>
  );
}

export function Sidebar({
  myTaskCount = 0,
  active = "boards",
  boards = [],
  activeBoardId,
  onSelectBoard,
  onAddBoard,
}: {
  myTaskCount?: number;
  active?: "home" | "boards" | "my-tasks" | "routines";
  boards?: BoardSummary[];
  activeBoardId?: string;
  onSelectBoard?: (id: string) => void;
  onAddBoard?: (title: string) => Promise<boolean>;
}) {
  return (
    <aside className="hidden w-[224px] shrink-0 flex-col border-r border-hairline bg-[#0d0d0f] px-4 py-5 md:flex">
      <div className="mb-9 flex items-center gap-2.5 px-2">
        <div className="grid h-7 w-7 place-items-center rounded-md bg-accent text-accent-foreground"><Icon name="board" size={16} /></div>
        <span className="text-sm font-semibold tracking-tight">workroom</span>
        <button className="ml-auto rounded p-1 text-muted hover:bg-[#202024]" aria-label="Workspace options"><Icon name="chevron" size={14} /></button>
      </div>
      <div className="mb-2 px-2 text-[10px] font-medium uppercase tracking-[.14em] text-muted">Workspace</div>
      <nav className="space-y-1" aria-label="Main navigation">
        <Link href="/" aria-current={active === "home" ? "page" : undefined} className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium ${active === "home" ? "bg-[#1b1b20] text-primary" : "text-secondary hover:bg-[#17171a] hover:text-primary"}`}><Icon name="board" size={16} />Dashboard</Link>
        <Link href="/routines" aria-current={active === "routines" ? "page" : undefined} className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium ${active === "routines" ? "bg-[#1b1b20] text-primary" : "text-secondary hover:bg-[#17171a] hover:text-primary"}`}><Icon name="calendar" size={16} />Routines</Link>

        {/* Next features   */}

        {/* <Link href="/my-tasks" aria-current={active === "my-tasks" ? "page" : undefined} className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium ${active === "my-tasks" ? "bg-[#1b1b20] text-primary" : "text-secondary hover:bg-[#17171a] hover:text-primary"}`}><Icon name="check" size={16} />My tasks<span className="ml-auto rounded bg-[#252529] px-1.5 py-0.5 text-[10px] tabular-nums">{myTaskCount}</span></Link>
        <Link href="/" aria-current={active === "boards" ? "page" : undefined} className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium ${active === "boards" ? "bg-[#1b1b20] text-primary" : "text-secondary hover:bg-[#17171a] hover:text-primary"}`}><Icon name="board" size={16} />Boards</Link>
       */}
      </nav>
      {/* Next features   */}

      {/* <div className="mb-2 mt-8 flex items-center justify-between px-2 text-[10px] font-medium uppercase tracking-[.14em] text-muted">
        <span>Your boards</span>
        {onAddBoard && <AddBoardButton onCreate={onAddBoard} />}
      </div>
      <nav className="space-y-1" aria-label="Boards">
        {boards.map((board) => (
          <button
            key={board.id}
            onClick={() => onSelectBoard?.(board.id)}
            aria-current={active === "boards" && board.id === activeBoardId ? "page" : undefined}
            className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs ${active === "boards" && board.id === activeBoardId ? "bg-[#1b1b20] text-primary" : "text-secondary hover:bg-[#17171a] hover:text-primary"}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${board.id === activeBoardId ? "bg-accent" : "bg-[#71717a]"}`} />
            <span className="truncate">{board.title}</span>
          </button>
        ))}
      </nav> */}

      <div className="mt-auto flex items-center gap-2.5 border-t border-hairline px-2 pt-4">
        <div className="grid h-7 w-7 place-items-center rounded-full bg-[#476a62] text-[10px] font-semibold">RA</div>
        <div><p className="text-xs font-medium">Nur Kamalia</p><p className="mt-0.5 text-[10px] text-muted">Admin Panel</p></div>
        <button className="ml-auto text-muted" aria-label="Account options"><Icon name="more" size={16} /></button>
      </div>
    </aside>
  );
}

export function BoardHeader({
  title,
  onAdd,
  boardId,
  onRenameBoard,
  onDeleteBoard,
}: {
  title: string;
  onAdd: () => void;
  boardId: string;
  onRenameBoard: (boardId: string, title: string) => Promise<boolean>;
  onDeleteBoard: (boardId: string) => Promise<boolean>;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline px-5 py-5 md:px-8">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <BoardMenu boardId={boardId} title={title} onRename={onRenameBoard} onDelete={onDeleteBoard} />
        </div>
        <p className="mt-1.5 text-xs text-muted">Product team · Updated just now</p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="secondary" className="hidden sm:flex"><Icon name="filter" size={15} />Filter</Button>
        <Button variant="primary" onClick={onAdd}><Icon name="plus" size={15} />Add task</Button>
      </div>
    </div>
  );
}

export function SummaryMetrics({ stats }: { stats: { total: number; inProgress: number; overdue: number; completed: number; percentComplete: number } }) {
  const items = [
    { label: "Total tasks", value: stats.total, color: "text-primary" },
    { label: "In progress", value: stats.inProgress, color: "text-accent" },
    { label: "Overdue", value: stats.overdue, color: "text-danger" },
    { label: "Completed", value: `${stats.percentComplete}%`, color: "text-success" },
  ];
  return (
    <section className="grid grid-cols-2 gap-px border-b border-hairline bg-hairline sm:grid-cols-4" aria-label="Board summary">
      {items.map((item) => (
        <div key={item.label} className="bg-canvas px-5 py-3.5 md:px-8">
          <p className="text-[10px] text-muted">{item.label}</p>
          <p className={`mt-1 text-lg font-semibold tabular-nums ${item.color}`}>{item.value}</p>
        </div>
      ))}
    </section>
  );
}
