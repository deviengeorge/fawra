import * as Radix from '@radix-ui/react-dialog';
import { useState, type ReactNode } from 'react';

type Props = {
  title: string;
  /** Without it the dialog is blocking: only a button inside can dismiss it. */
  onClose?: () => void;
  alert?: boolean;
  children: ReactNode;
};

/** Mounted means open. Radix handles focus trap, Escape, outside tap, scroll lock and ARIA. */
export function Dialog({ title, onClose, alert = !onClose, children }: Props) {
  // no Radix trigger here, so remember who opened us to give focus back
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  const block = (e: Event) => { if (!onClose) e.preventDefault(); };

  return (
    <Radix.Root open onOpenChange={(open) => { if (!open) onClose?.(); }}>
      <Radix.Portal>
        <Radix.Overlay className="backdrop" />
        <Radix.Content
          className="sheet"
          role={alert ? 'alertdialog' : 'dialog'}
          aria-describedby={undefined}
          onEscapeKeyDown={block}
          onInteractOutside={block}
          onCloseAutoFocus={(e) => { e.preventDefault(); opener?.focus(); }}
        >
          <Radix.Title>{title}</Radix.Title>
          {children}
          {onClose && <Radix.Close className="ghost">إقفل</Radix.Close>}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

export function Confirm({ title, yes, onYes, onClose }: { title: string; yes: string; onYes: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose} alert>
      <button className="danger" onClick={() => { onClose(); onYes(); }}>{yes}</button>
    </Dialog>
  );
}
