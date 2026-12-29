import { t } from '../i18n';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import * as Radix from '@radix-ui/react-dialog';
import { Fragment, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Wraps a conditionally mounted sheet so it can leave. */
export function Sheets({ children }: { children: ReactNode }) {
  // a fresh key per opening: reopening during an exit must not revive the leaving sheet
  const open = !!children;
  const [last, setLast] = useState({ open: false, key: 0 });
  if (last.open !== open) setLast({ open, key: last.key + Number(open) });
  return <AnimatePresence>{children && <Fragment key={last.key}>{children}</Fragment>}</AnimatePresence>;
}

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
  // false while AnimatePresence plays the exit: Radix lets go of focus and taps then
  const present = useIsPresent();
  const block = (e: Event) => {
    if (!onClose) e.preventDefault();
  };

  return (
    <Radix.Root
      open={present}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
    >
      <Radix.Portal forceMount>
        <Radix.Overlay forceMount asChild>
          <motion.div
            className="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none' }}
          />
        </Radix.Overlay>
        <Radix.Content
          forceMount
          asChild
          role={alert ? 'alertdialog' : 'dialog'}
          aria-describedby={undefined}
          onEscapeKeyDown={block}
          onInteractOutside={block}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener?.focus();
          }}
        >
          <motion.div
            className={onClose ? 'sheet' : 'sheet urgent'}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }}
          >
            <div className="sheet-head">
              <Radix.Title>{title}</Radix.Title>
              {onClose && x && (
                <Radix.Close className="icon" aria-label={t('common.close')}>
                  <Icon name="close" />
                </Radix.Close>
              )}
            </div>
            {children}
          </motion.div>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

export function Confirm({
  title,
  yes,
  tone = 'danger',
  onYes,
  onClose,
}: {
  title: string;
  yes: string;
  tone?: 'danger' | 'go';
  onYes: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose} alert x={false}>
      <div className="confirm">
        <button
          className={tone}
          onClick={() => {
            onClose();
            onYes();
          }}
        >
          {yes}
        </button>
        <Radix.Close className="ghost">{t('common.close')}</Radix.Close>
      </div>
    </Dialog>
  );
}
