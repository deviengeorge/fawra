import { t } from '../i18n';
import { cue } from '../lib/feedback';
import type { BillLine } from '../lib/money';
import { deleteSession, setPayTo } from '../lib/services/data';
import { markPaid, setActual } from '../lib/services/session';
import type { Session } from '../lib/types';
import { useStore } from '../store';
import { ActualDialog, PayToDialog } from './CheckSheets';
import { Confirm, Dialog, Sheets } from './Dialog';
import { Receipt } from './Receipt';

type Props = {
  session: Session;
  /** Name of the open sheet, if any. */
  sheet: string | null | undefined;
  receiptLine: BillLine | undefined;
  /** Text of the staff alert; empty when there is none. */
  staff: string;
  onStaffDone: () => void;
  onClose: () => void;
};

/** All dialogs of the check screen. */
export function CheckDialogs({ session, sheet, receiptLine, staff, onStaffDone, onClose }: Props) {
  const { data, update, updateSession } = useStore();

  return (
    <>
      <Sheets>
        {sheet === 'actual' && (
          <ActualDialog
            session={session}
            onSave={(actual) => {
              updateSession(session.id, setActual(actual));
              onClose();
            }}
            onClose={onClose}
          />
        )}
      </Sheets>

      <Sheets>
        {sheet === 'payto' && (
          <PayToDialog
            current={data.payTo ?? ''}
            onSave={(payTo) => {
              update(setPayTo(payTo ?? ''));
              onClose();
            }}
            onClose={onClose}
          />
        )}
      </Sheets>

      <Sheets>
        {sheet === 'delete' && (
          <Confirm
            title={t('session.deleteAsk')}
            yes={t('session.delete')}
            onClose={onClose}
            onYes={() => update(deleteSession(session.id))}
          />
        )}
      </Sheets>

      <Sheets>
        {staff && (
          <Dialog title={staff}>
            <button onClick={onStaffDone}>{t('staff.done')}</button>
          </Dialog>
        )}
      </Sheets>

      <Sheets>
        {sheet === 'pay' && (
          <Confirm
            title={t('check.closeAsk')}
            yes={t('check.closeYes')}
            tone="go"
            onClose={onClose}
            onYes={() => {
              cue('paid');
              updateSession(session.id, markPaid);
            }}
          />
        )}
      </Sheets>

      <Sheets>{receiptLine && <Receipt session={session} line={receiptLine} onClose={onClose} />}</Sheets>
    </>
  );
}
