import { useEffect, useRef, type ReactNode } from 'react';

/** Mounted means open. Without onClose it blocks until a button inside dismisses it. */
export function Dialog({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current!.showModal(), []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose?.(); }}>
      <h2>{title}</h2>
      {children}
      {onClose && <button className="ghost" onClick={onClose}>إقفل</button>}
    </dialog>
  );
}

export function Confirm({ title, yes, onYes, onClose }: { title: string; yes: string; onYes: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <button className="danger" onClick={() => { onClose(); onYes(); }}>{yes}</button>
    </Dialog>
  );
}
