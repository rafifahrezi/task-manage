"use client";

import { useCallback, useState } from "react";
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { Sidebar, Topbar, BoardHeader, SummaryMetrics } from "@/components/layout/shell";
import { FilterBar, ViewSwitcher } from "@/components/layout/filter-bar";
import { Column } from "@/components/board/column";
import { TaskTable } from "@/components/board/task-table";
import { TaskDrawer } from "@/components/board/task-drawer";
import { TaskForm, type TaskFormValues } from "@/components/board/task-form";
import { Modal } from "@/components/ui/modal";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { useBoard } from "@/hooks/use-board";
import { nextPosition } from "@/lib/utils";
import { applyFilters, boardStats } from "@/lib/filters";
import type { Board, BoardFilters, Task, TaskList } from "@/types/domain";

export function KanbanBoard() {
  const {
    board,
    boards,
    allTasks,
    activeBoardId,
    setActiveBoardId,
    notice,
    loading,
    addTask,
    addTaskToNewBoard,
    updateTask,
    toggleChecklist,
    addComment,
    persist,
    createBoard,
    renameBoard,
    deleteBoard,
  } = useBoard();

  const [view, setView] = useState<"board" | "list">("board");
  const [filters, setFilters] = useState<BoardFilters>({ query: "", assignee: null, priority: null, due: "all" });
  const [selected, setSelected] = useState<Task | null>(null);
  const [composer, setComposer] = useState<{ listId?: string } | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const firstListId = board.lists[0]?.id;
  const stats = boardStats(board.lists.flatMap((list) => list.tasks));

  const openComposer = useCallback((listId?: string) => setComposer({ listId: listId ?? firstListId }), [firstListId]);

  const saveTask = useCallback(
    async (values: TaskFormValues) => {
      if (values.newBoardTitle) {
        await addTaskToNewBoard({ title: values.title, dueDate: values.dueDate, priority: values.priority, newBoardTitle: values.newBoardTitle });
      } else {
        await addTask({ title: values.title, dueDate: values.dueDate, priority: values.priority, boardId: activeBoardId, listId: values.listId });
      }
      setComposer(null);
    },
    [activeBoardId, addTask, addTaskToNewBoard],
  );

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      if (!over || active.id === over.id) return;
      const taskId = String(active.id);
      const overId = String(over.id);
      const source = board.lists.find((list) => list.tasks.some((task) => task.id === taskId));
      const target = board.lists.find((list) => list.id === overId || list.tasks.some((task) => task.id === overId));
      if (!source || !target) return;

      const dragged = source.tasks.find((task) => task.id === taskId);
      if (!dragged) return;

      const targetTasks = target.tasks.filter((task) => task.id !== taskId);
      const overIndex = target.id === overId ? targetTasks.length : targetTasks.findIndex((task) => task.id === overId);
      const index = overIndex < 0 ? targetTasks.length : overIndex;
      const position = nextPosition(targetTasks[index - 1]?.position, targetTasks[index]?.position);

      const optimistic: Board = {
        ...board,
        lists: board.lists.map((list) => {
          const withoutDragged = list.tasks.filter((task) => task.id !== taskId);
          if (list.id !== target.id) return { ...list, tasks: withoutDragged };
          const moved: Task = { ...dragged, listId: target.id, position, isCompleted: target.isDoneColumn };
          return { ...list, tasks: [...withoutDragged.slice(0, index), moved, ...withoutDragged.slice(index)] };
        }),
      };

      void persist(optimistic);
    },
    [board, persist],
  );

  const visibleLists: TaskList[] = board.lists.map((list) => ({ ...list, tasks: applyFilters(list.tasks, filters) }));

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar
        active="boards"
        boards={boards.map((entry) => ({ id: entry.id, title: entry.title }))}
        activeBoardId={board.id}
        onSelectBoard={setActiveBoardId}
        onAddBoard={createBoard}
        myTaskCount={allTasks.filter((task) => !task.isCompleted && task.assignees.includes("RA")).length}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        <Topbar current={board.title} />
        <BoardHeader
          title={board.title}
          boardId={board.id}
          onRenameBoard={renameBoard}
          onDeleteBoard={deleteBoard}
          onAdd={() => openComposer()}
        />

        {loading ? (
          <div className="flex flex-1 items-center justify-center pb-16 text-xs text-muted">Loading board…</div>
        ) : board.lists.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 text-center text-xs text-muted">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#1b1b20]"><Icon name="board" size={18} /></div>
            <p>No boards yet. Add a board from the sidebar, or start with a task.</p>
            <Button variant="primary" onClick={() => openComposer()}><Icon name="plus" size={15} />Add your first task</Button>
          </div>
        ) : (
          <>
            <SummaryMetrics stats={stats} />
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-8">
              <ViewSwitcher view={view} onChange={setView} />
              <FilterBar filters={filters} onChange={setFilters} />
            </div>
            {view === "board" ? (
              <div className="flex-1 overflow-x-auto px-5 pb-8 md:px-8">
                <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                  <div className="flex min-h-[360px] items-start gap-4">
                    {visibleLists.map((list) => (
                      <Column key={list.id} list={list} onOpen={setSelected} onAdd={openComposer} />
                    ))}
                  </div>
                </DndContext>
              </div>
            ) : (
              <div className="overflow-x-auto px-5 pb-8 md:px-8">
                <TaskTable lists={visibleLists} onOpen={setSelected} />
              </div>
            )}
          </>
        )}

        {notice && (
          <div role="status" className="fixed bottom-5 right-5 z-50 rounded-md border border-hairline bg-[#202024] px-4 py-3 text-xs text-primary shadow-lg">
            {notice}
          </div>
        )}

        {composer && (
          <Modal title="Add task" onClose={() => setComposer(null)}>
            <TaskForm
              key={composer.listId ?? "new"}
              boards={boards}
              initialListId={composer.listId}
              onSave={saveTask}
              onCancel={() => setComposer(null)}
            />
          </Modal>
        )}

        {selected && (
          <TaskDrawer
            task={selected}
            onClose={() => setSelected(null)}
            onSave={(patch) => { void updateTask(selected.id, patch); setSelected(null); }}
            onToggleChecklist={(itemId) => toggleChecklist(selected.id, itemId)}
            onAddComment={(body) => addComment(selected.id, body)}
          />
        )}
      </main>
    </div>
  );
}
