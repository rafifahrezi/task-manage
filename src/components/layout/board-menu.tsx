"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

function RenameDialog({
  boardId,
  initialTitle,
  onRename,
  onClose,
}: {
  boardId: string;
  initialTitle: string;
  onRename: (boardId: string, title: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return setError("Enter a board name.");
    if (clean.length > 80) return setError("Keep the name under 80 characters.");
    setBusy(true);
    const ok = await onRename(boardId, clean);
    setBusy(false);
    if (ok) onClose();
    else setError("Board gagal diubah. Coba lagi.");
  }

  return (
    <Modal title="Rename board" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-xs text-secondary">
          Board name
          <input
            autoFocus
            maxLength={80}
            value={title}
            onChange={(event) => { setTitle(event.target.value); setError(""); }}
            placeholder="Board name"
            className="mt-1.5 w-full rounded-md border border-hairline bg-[#111113] px-3 py-2.5 text-sm text-primary outline-none placeholder:text-muted focus-visible:border-accent"
          />
          {error && <span role="alert" className="mt-1 block text-[11px] text-danger">{error}</span>}
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteDialog({
  boardId,
  title,
  onDelete,
  onClose,
}: {
  boardId: string;
  title: string;
  onDelete: (boardId: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    const ok = await onDelete(boardId);
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Modal title="Delete board" onClose={onClose}>
      <p className="text-xs text-secondary">
        Are you sure you want to delete <strong className="text-primary">{title}</strong>? This will remove all lists, tasks, comments, and checklists on this board.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="button" variant="danger" onClick={confirm} disabled={busy}>{busy ? "Deleting…" : "Delete"}</Button>
      </div>
    </Modal>
  );
}

/**
 * "Board options" menu: Rename (by id) and Delete.
 * Menu closes on Escape or outside click; the dialogs stay in the parent
 * so save/delete logic lives in one place (useBoard).
 */
export function BoardMenu({
  boardId,
  title,
  onRename,
  onDelete,
}: {
  boardId: string;
  title: string;
  onRename: (boardId: string, title: string) => Promise<boolean>;
  onDelete: (boardId: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"none" | "rename" | "delete">("none");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onClick); };
  }, [open]);

  function close() { setDialog("none"); setOpen(false); }

  // No board selected yet (empty workspace) — nothing to rename or delete.
  if (!boardId) return null;

  return (
    <div ref={menuRef} className="relative">
      <button
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Board options"
        onClick={() => setOpen(!open)}
        className="rounded p-1 text-muted hover:bg-[#202024] hover:text-primary"
      >
        <Icon name="more" size={18} />
      </button>

      {open && (
        <div role="menu" className="absolute left-0 top-8 z-30 w-36 rounded-md border border-hairline bg-[#202024] py-1 text-xs shadow-xl">
          <button
            role="menuitem"
            onClick={() => setDialog("rename")}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-secondary hover:bg-[#2a2a30] hover:text-primary"
          >
            <Icon name="pencil" size={14} />Rename board
          </button>
          <button
            role="menuitem"
            onClick={() => setDialog("delete")}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-secondary hover:bg-[#2a1719] hover:text-danger"
          >
            <Icon name="trash" size={14} />Delete board
          </button>
        </div>
      )}

      {dialog === "rename" && <RenameDialog boardId={boardId} initialTitle={title} onRename={onRename} onClose={close} />}
      {dialog === "delete" && <DeleteDialog boardId={boardId} title={title} onDelete={onDelete} onClose={close} />}
    </div>
  );
}
