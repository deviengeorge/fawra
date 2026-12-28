import { useState } from 'react';
import type { Session } from '../lib/types';
import { Dialog } from './Dialog';

/** The check screen's two forms. Each owns what is typed into it. */

export function ActualDialog({
  session,
  onSave,
  onClose,
}: {
  session: Session;
  onSave: (actual: number | undefined) => void;
  onClose: () => void;
}) {
  const [actual, setActual] = useState(String(session.actual ?? ''));
  return (
    <Dialog title="المحل حسب كام؟" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(actual === '' ? undefined : Number(actual));
        }}
      >
        <label>
          التشيك كله بالطلبات (سيبه فاضي لحساب العداد)
          <input
            type="number"
            inputMode="numeric"
            min={session.orders.reduce((sum, o) => sum + o.price, 0)}
            step={1}
            value={actual}
            onChange={(e) => setActual(e.target.value)}
          />
        </label>
        <button>احفظ</button>
      </form>
    </Dialog>
  );
}

export function PayToDialog({
  current,
  onSave,
  onClose,
}: {
  current: string;
  onSave: (payTo: string | undefined) => void;
  onClose: () => void;
}) {
  const [payTo, setPayTo] = useState(current);
  return (
    <Dialog title="التحويل على إيه؟" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(payTo.trim() || undefined);
        }}
      >
        <label>
          إنستاباي أو رقم محفظة (بيتكتب في الرسايل والإيصال)
          <input
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
            value={payTo}
            onChange={(e) => setPayTo(e.target.value)}
          />
        </label>
        <button>احفظ</button>
      </form>
    </Dialog>
  );
}
