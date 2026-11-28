import type { Board, Task, TaskList } from "@/types/domain";
import type { AssigneeDoc, BoardDoc, CardDoc, ChecklistDoc, CommentDoc, ListDoc, WithId } from "@/types/firestore";

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

const groupBy = <T, K>(rows: T[], key: (row: T) => K) => {
  const map = new Map<K, T[]>();
  for (const row of rows) {
    const k = key(row);
    const bucket = map.get(k);
    if (bucket) bucket.push(row);
    else map.set(k, [row]);
  }
  return map;
};

/** Merge the ERD collections back into the view model the UI renders. */
export function assembleBoards(input: {
  boards: WithId<BoardDoc>[];
  lists: WithId<ListDoc>[];
  cards: WithId<CardDoc>[];
  checklists: WithId<ChecklistDoc>[];
  comments: WithId<CommentDoc>[];
  assignees: WithId<AssigneeDoc>[];
}): Board[] {
  const checklistsByCard = groupBy(input.checklists, (row) => row.card_id);
  const commentsByCard = groupBy(input.comments, (row) => row.card_id);
  const assigneesByCard = groupBy(input.assignees, (row) => row.card_id);
  const listsByBoard = groupBy(input.lists, (row) => row.board_id);
  const cardsByList = groupBy(input.cards, (row) => row.list_id);

  const toTask = (card: WithId<CardDoc>): Task => ({
    id: card.id,
    listId: card.list_id,
    title: card.title,
    description: card.description,
    position: card.position,
    priority: card.priority,
    dueDate: card.due_date,
    isCompleted: card.is_completed,
    assignees: (assigneesByCard.get(card.id) ?? []).map((row) => row.user_id),
    checklist: (checklistsByCard.get(card.id) ?? []).slice().sort(byPosition).map((row) => ({ id: row.id, title: row.title, done: row.is_done })),
    comments: (commentsByCard.get(card.id) ?? [])
      .slice()
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((row) => ({ id: row.id, author: row.user_id, body: row.body, createdAt: row.created_at })),
  });

  return input.boards.map((board) => {
    const lists: TaskList[] = (listsByBoard.get(board.id) ?? [])
      .slice()
      .sort(byPosition)
      .map((list) => ({
        id: list.id,
        title: list.title,
        position: list.position,
        isDoneColumn: list.is_done,
        tasks: (cardsByList.get(list.id) ?? []).slice().sort(byPosition).map(toTask),
      }));
    return { id: board.id, title: board.title, lists };
  });
}

/**
 * Resolves which board and column a card should land in.
 * The column owns the relation (cards.list_id), so a given listId wins over the
 * active board; the active board is only a fallback for cards without a column.
 */
export function resolveTaskTarget(
  boards: Board[],
  options: { boardId?: string; listId?: string; fallbackBoardId?: string },
): { board: Board; list: TaskList } | null {
  if (boards.length === 0) return null;

  const list = options.listId
    ? boards.flatMap((b) => b.lists).find((l) => l.id === options.listId)
    : undefined;

  const owner = list ? boards.find((b) => b.lists.some((l) => l.id === list.id)) : undefined;
  const board =
    owner ??
    boards.find((b) => b.id === (options.boardId ?? options.fallbackBoardId)) ??
    boards[0]!;

  const target = list ?? board.lists.find((l) => !l.isDoneColumn) ?? board.lists[0];
  return target ? { board, list: target } : null;
}
