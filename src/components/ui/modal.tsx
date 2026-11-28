"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="modal-title" className="w-full max-w-md rounded-lg border border-hairline bg-[#121215] p-5 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="modal-title" className="text-sm font-semibold">{title}</h2>
          <button aria-label="Close dialog" onClick={onClose} className="rounded p-1 text-muted hover:bg-[#222226] hover:text-primary">
            <Icon name="x" size={16} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
