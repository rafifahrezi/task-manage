"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function AddBoardButton({ onCreate }: { onCreate: (title: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return setError("Enter a board name.");
    if (clean.length > 80) return setError("Keep the name under 80 characters.");
    setBusy(true);
    const ok = await onCreate(clean);
    setBusy(false);
    if (ok) {
      setOpen(false);
      setTitle("");
    } else {
      setError("Board gagal dibuat. Coba lagi.");
    }
  }

  return (
    <>
      <button aria-label="Add board" onClick={() => setOpen(true)} className="hover:text-primary">
        <Icon name="plus" size={14} />
      </button>
      {open && (
        <Modal title="New board" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-xs text-secondary">
              Board name
              <input
                autoFocus
                maxLength={80}
                value={title}
                onChange={(event) => { setTitle(event.target.value); setError(""); }}
                placeholder="e.g. Marketing site"
                className="mt-1.5 w-full rounded-md border border-hairline bg-[#111113] px-3 py-2.5 text-sm text-primary outline-none placeholder:text-muted focus-visible:border-accent"
              />
              {error && <span role="alert" className="mt-1 block text-[11px] text-danger">{error}</span>}
            </label>
            <p className="text-[11px] text-muted">Starts with Backlog, In progress, and Done columns.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={busy}>{busy ? "Creating…" : "Create board"}</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
