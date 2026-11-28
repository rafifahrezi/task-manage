import assert from "node:assert/strict";
import test from "node:test";
import { nextPosition, isSameDay, toDateKey, isOverdue, formatDueDate } from "../src/lib/utils";
import { assembleBoards, resolveTaskTarget } from "../src/lib/firestore/assemble";

test("fractional indexing inserts without shifting neighbors", () => {
  assert.equal(nextPosition(1000, 2000), 1500);
  assert.equal(nextPosition(undefined, 1000), 500);
  assert.equal(nextPosition(2000), 3000);
});

test("toDateKey produces zero-padded ISO date", () => {
  assert.equal(toDateKey(new Date(2026, 0, 5)), "2026-01-05");
});

test("isSameDay compares calendar days only", () => {
  assert.ok(isSameDay(new Date(2026, 0, 5, 8, 0), new Date(2026, 0, 5, 23, 0)));
  assert.ok(!isSameDay(new Date(2026, 0, 5), new Date(2026, 0, 6)));
});

test("overdue only for past dates and open tasks", () => {
  assert.ok(isOverdue("2020-01-01", false));
  assert.ok(!isOverdue("2020-01-01", true));
  assert.ok(!isOverdue(null, false));
});

test("formatDueDate labels near days", () => {
  assert.equal(formatDueDate(null), "No date");
  assert.equal(formatDueDate(toDateKey(new Date())), "Today");
});

test("assembleBoards maps ERD collections to view model", () => {
  const boards = assembleBoards({
    boards: [{ id: "b1", title: "Demo", owner_id: "RA", visibility: "private", created_at: "" }],
    lists: [{ id: "l1", board_id: "b1", title: "Backlog", position: 1000, is_done: false }],
    cards: [{ id: "c1", board_id: "b1", list_id: "l1", title: "Task A", description: "", position: 1000, priority: "medium", due_date: null, is_completed: false }],
    checklists: [{ id: "cl1", board_id: "b1", card_id: "c1", title: "Step 1", is_done: true, position: 1000 }],
    comments: [{ id: "cm1", board_id: "b1", card_id: "c1", user_id: "RA", body: "Done!", created_at: "2026-01-01T00:00:00Z" }],
    assignees: [{ id: "a1", board_id: "b1", card_id: "c1", user_id: "RA" }],
  });

  assert.equal(boards.length, 1);
  const board = boards[0]!;
  assert.equal(board.id, "b1");
  assert.equal(board.lists.length, 1);
  const list = board.lists[0]!;
  assert.equal(list.id, "l1");
  assert.equal(list.tasks.length, 1);
  const task = list.tasks[0]!;
  assert.equal(task.id, "c1");
  assert.equal(task.priority, "medium");
  assert.deepEqual(task.assignees, ["RA"]);
  assert.equal(task.checklist.length, 1);
  assert.equal(task.checklist[0]!.done, true);
  assert.equal(task.comments.length, 1);
  assert.equal(task.comments[0]!.author, "RA");
});

test("assembleBoards assigns tasks to correct list by position", () => {
  const boards = assembleBoards({
    boards: [{ id: "b1", title: "Demo", owner_id: "RA", visibility: "private", created_at: "" }],
    lists: [
      { id: "l1", board_id: "b1", title: "Backlog", position: 1000, is_done: false },
      { id: "l2", board_id: "b1", title: "Done", position: 2000, is_done: true },
    ],
    cards: [
      { id: "c2", board_id: "b1", list_id: "l2", title: "Shipped", description: "", position: 1000, priority: "low", due_date: null, is_completed: true },
      { id: "c1", board_id: "b1", list_id: "l1", title: "Active", description: "", position: 1000, priority: "high", due_date: null, is_completed: false },
    ],
    checklists: [],
    comments: [],
    assignees: [],
  });

  const board = boards[0]!;
  const firstList = board.lists[0]!;
  const secondList = board.lists[1]!;
  assert.equal(firstList.id, "l1"); // sorted by position
  assert.equal(firstList.tasks[0]!.title, "Active");
  assert.equal(secondList.id, "l2");
  assert.equal(secondList.tasks[0]!.title, "Shipped");
});

const boardFixture = (id: string, listIds: string[]) => ({
  id,
  title: id,
  lists: listIds.map((listId, i) => ({
    id: listId,
    title: listId,
    position: (i + 1) * 1000,
    isDoneColumn: listId.endsWith("done"),
    tasks: [],
  })),
});

test("resolveTaskTarget falls back to the first board when the active id is stale", () => {
  // Regression: a hardcoded active board id that no longer exists used to fail the guard.
  const boards = [boardFixture("3HnFgt3fRzvIfqVY8jUi", ["a-backlog", "a-done"])];
  const target = resolveTaskTarget(boards, { boardId: "website-relaunch", fallbackBoardId: "website-relaunch" });
  assert.ok(target);
  assert.equal(target.board.id, "3HnFgt3fRzvIfqVY8jUi");
  assert.equal(target.list.id, "a-backlog");
});

test("resolveTaskTarget trusts a listId and derives its board", () => {
  const boards = [boardFixture("b1", ["b1-backlog", "b1-done"]), boardFixture("b2", ["b2-inbox", "b2-done"])];
  const target = resolveTaskTarget(boards, { boardId: "b1", listId: "b2-inbox", fallbackBoardId: "b1" });
  assert.ok(target);
  assert.equal(target.board.id, "b2");
  assert.equal(target.list.id, "b2-inbox");
});

test("resolveTaskTarget is null only for an empty workspace", () => {
  assert.equal(resolveTaskTarget([], { fallbackBoardId: "x" }), null);
});
