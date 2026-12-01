"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { Routine } from "@/types/domain";

/** Name-only modal: adds a new routine, or renames an existing one. */
export function RoutineFormDialog({
  initialTitle,
  onSave,
  onClose,
}: {
  initialTitle?: string;
  onSave: (title: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initialTitle ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return setError("Enter a routine name.");
    if (clean.length > 80) return setError("Keep the name under 80 characters.");
    setBusy(true);
    const ok = await onSave(clean);
    setBusy(false);
    if (ok) onClose();
    else setError("Routine gagal disimpan. Coba lagi.");
  }

  return (
    <Modal title={initialTitle ? "Rename routine" : "New routine"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-xs text-secondary">
          Routine name
          <input
            autoFocus
            maxLength={80}
            value={title}
            onChange={(event) => { setTitle(event.target.value); setError(""); }}
            placeholder="e.g. Report daily"
            className="mt-1.5 w-full rounded-md border border-hairline bg-[#111113] px-3 py-2.5 text-sm text-primary outline-none placeholder:text-muted focus-visible:border-accent"
          />
          {error && <span role="alert" className="mt-1 block text-[11px] text-danger">{error}</span>}
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * One modal for every per-routine action: rename (form), archive, delete.
 * Archive and delete swap the body to an inline confirmation so no nested modal is needed.
 */
export function RoutineActionsDialog({
  routine,
  onRename,
  onArchive,
  onDelete,
  onClose,
}: {
  routine: Routine;
  onRename: (title: string) => Promise<boolean>;
  onArchive: () => Promise<boolean>;
  onDelete: () => Promise<boolean>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(routine.title);
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function rename(event: React.FormEvent) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return setError("Enter a routine name.");
    if (clean.length > 80) return setError("Keep the name under 80 characters.");
    setBusy(true);
    const ok = await onRename(clean);
    setBusy(false);
    if (ok) onClose();
    else setError("Routine gagal disimpan. Coba lagi.");
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    const ok = confirm === "archive" ? await onArchive() : await onDelete();
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Modal title="Routine options" onClose={onClose}>
      <form onSubmit={rename} className="space-y-4">
        <label className="block text-xs text-secondary">
          Routine name
          <input
            autoFocus
            maxLength={80}
            value={title}
            onChange={(event) => { setTitle(event.target.value); setError(""); }}
            className="mt-1.5 w-full rounded-md border border-hairline bg-[#111113] px-3 py-2.5 text-sm text-primary outline-none focus-visible:border-accent"
          />
          {error && <span role="alert" className="mt-1 block text-[11px] text-danger">{error}</span>}
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
        </div>
      </form>

      <div className="my-4 border-t border-hairline" />

      {confirm ? (
        <div className="space-y-3">
          <p className="text-xs text-secondary">
            {confirm === "archive" ? (
              <>Archive <strong className="text-primary">{routine.title}</strong>? It stops appearing for new days, but history before today stays visible.</>
            ) : (
              <>Delete <strong className="text-primary">{routine.title}</strong> permanently? This removes the routine and all of its history logs.</>
            )}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setConfirm(null)}>Back</Button>
            <Button type="button" variant={confirm === "delete" ? "danger" : "primary"} disabled={busy} onClick={runConfirm}>
              {busy ? "Working..." : confirm === "delete" ? "Delete" : "Archive"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirm("archive")}><Icon name="flag" size={14} />Archive</Button>
          <Button type="button" variant="secondary" className="text-danger" onClick={() => setConfirm("delete")}><Icon name="trash" size={14} />Delete</Button>
        </div>
      )}
    </Modal>
  );
}