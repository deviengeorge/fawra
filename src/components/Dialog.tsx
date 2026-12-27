import * as Radix from '@radix-ui/react-dialog';
import { useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type Props = {
  title: string;
  /** Without it the dialog is blocking: only a button inside can dismiss it. */
  onClose?: () => void;
  alert?: boolean;
  /** Set false when the content brings its own close button. */
  x?: boolean;
  children: ReactNode;
};

/** Mounted means open. Radix handles focus trap, Escape, outside tap, scroll lock and ARIA. */
export function Dialog({ title, onClose, alert = !onClose, x = true, children }: Props) {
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
          <div className="sheet-head">
            <Radix.Title>{title}</Radix.Title>
            {onClose && x && <Radix.Close className="icon" aria-label="إقفل"><Icon name="close" /></Radix.Close>}
          </div>
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

export function Confirm({ title, yes, tone = 'danger', onYes, onClose }: { title: string; yes: string; tone?: 'danger' | 'go'; onYes: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose} alert x={false}>
      <div className="confirm">
        <button className={tone} onClick={() => { onClose(); onYes(); }}>{yes}</button>
        <Radix.Close className="ghost">إقفل</Radix.Close>
      </div>
    </Dialog>
  );
}
