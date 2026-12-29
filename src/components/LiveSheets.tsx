import { useState } from 'react';
import { t } from '../i18n';
import { duration } from '../lib/format';
import type { BillLine } from '../lib/money';
import { waLink } from '../lib/share';
import { playerText } from '../lib/summary';
import type { Item, Player, Session } from '../lib/types';
import { useStore } from '../store';
import { Avatar } from './Avatar';
import { BudgetForm } from './BudgetForm';
import { Dialog } from './Dialog';
import { Icon } from './Icon';

/** The live screen's sheets. Each owns what is typed into it. */

export function PricesDialog({
  session,
  onSave,
  onClose,
}: {
  session: Session;
  onSave: (single: number, multi: number) => void;
  onClose: () => void;
}) {
  const [prices, setPrices] = useState({
    single: String(session.room.singlePrice),
    multi: String(session.room.multiPrice),
  });
  return (
    <Dialog title={t('live.prices')} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(Number(prices.single), Number(prices.multi));
        }}
      >
        {(['single', 'multi'] as const).map((mode) => (
          <label key={mode}>
            {t(`rooms.${mode}Price`)}
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              required
              value={prices[mode]}
              onChange={(e) => setPrices({ ...prices, [mode]: e.target.value })}
            />
          </label>
        ))}
        <button>{t('common.save')}</button>
      </form>
    </Dialog>
  );
}

export function JoinDialog({
  outside,
  onJoin,
  onCreate,
  onClose,
}: {
  outside: Player[];
  onJoin: (player: Player) => void;
  onCreate: (name: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  return (
    <Dialog title={t('live.whoIsIn')} onClose={onClose}>
      <div className="items">
        {outside.map((p) => (
          <button key={p.id} className="ghost" onClick={() => onJoin(p)}>
            <Avatar id={p.id} />+ {p.name}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onCreate(name.trim());
          setName('');
        }}
      >
        <input
          className="flex-1"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('common.newName')}
          aria-label={t('common.newName')}
        />
        <button>{t('common.add')}</button>
      </form>
    </Dialog>
  );
}

export function CustomItemDialog({
  onPick,
  onClose,
}: {
  onPick: (item: Pick<Item, 'name' | 'price'>) => void;
  onClose: () => void;
}) {
  const [custom, setCustom] = useState({ name: '', price: '' });
  return (
    <Dialog title={t('live.customTitle')} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onPick({ name: custom.name.trim(), price: Number(custom.price) });
        }}
      >
        <label>
          {t('rooms.item')}
          <input
            required
            pattern=".*\S.*"
            value={custom.name}
            onChange={(e) => setCustom({ ...custom, name: e.target.value })}
          />
        </label>
        <label>
          {t('rooms.price')}
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            value={custom.price}
            onChange={(e) => setCustom({ ...custom, price: e.target.value })}
          />
        </label>
        <button>{t('live.pickWho')}</button>
      </form>
    </Dialog>
  );
}

export function OrderDialog({
  session,
  item,
  onAdd,
  onRemove,
  onClose,
}: {
  session: Session;
  item: Pick<Item, 'name' | 'price'>;
  onAdd: (playerId: string) => void;
  onRemove: (orderId: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog title={t('live.whoTook', { name: item.name })} onClose={onClose}>
      <div className="items">
        {session.players.map((p) => {
          const taken = session.orders.filter((o) => o.playerId === p.id && o.name === item.name);
          const count = taken.length;
          return (
            <span className="flex gap-1" role="group" aria-label={p.name} key={p.id}>
              <button className={count ? 'toggle on' : 'ghost'} onClick={() => onAdd(p.id)}>
                <Avatar id={p.id} />
                {p.name}
                {count > 0 && (
                  <bdi key={count} className="bump">
                    ×{count}
                  </bdi>
                )}
              </button>
              {count > 0 && (
                <button
                  className="ghost w-tap px-0"
                  aria-label={t('live.removeOne')}
                  onClick={() => onRemove(taken[count - 1].id)}
                >
                  −
                </button>
              )}
            </span>
          );
        })}
      </div>
      <button onClick={onClose}>{t('common.ok')}</button>
    </Dialog>
  );
}

export function PlayerMenu({
  session,
  line,
  live,
  onAdd,
  onClose,
}: {
  session: Session;
  line: BillLine;
  live: boolean;
  onAdd: (item: Item) => void;
  onClose: () => void;
}) {
  const { data } = useStore();
  return (
    <Dialog title={line.name} onClose={onClose}>
      <p>
        {t('live.played', { time: duration(line.singleMs + line.multiMs) })} · {t('live.owes')}{' '}
        <b>{t('money', { n: line.total })}</b> {t('live.soFar')}
      </p>
      <div className="grid2">
        {session.room.items.map((item) => {
          const n = line.items.filter((o) => o.name === item.name).length;
          return (
            <button key={item.id} className={n ? 'toggle on' : 'ghost'} onClick={() => onAdd(item)}>
              {item.name}
              {n > 0 && (
                <bdi key={n} className="bump">
                  ×{n}
                </bdi>
              )}
            </button>
          );
        })}
      </div>
      <BudgetForm session={session} playerId={line.id} />
      <a
        className="button"
        target="_blank"
        rel="noopener"
        href={waLink(
          data.players.find((p) => p.id === line.id)?.phone,
          playerText(session, line, live, false, data.payTo),
        )}
      >
        {t('whatsapp.send')}
      </a>
    </Dialog>
  );
}

export type StaffAlertInfo = { text: string; subs: { in: string[]; out: string[] } };

/** Blocking on purpose: the staff has to be told. */
export function StaffAlert({ alert, onDone }: { alert: StaffAlertInfo; onDone: () => void }) {
  return (
    <Dialog title={alert.text}>
      {(['in', 'out'] as const).map(
        (way) =>
          alert.subs[way].length > 0 && (
            <p className={`subline ${way}`} key={way}>
              <Icon name={way} />
              {t(`common.${way}`)}: <b>{alert.subs[way].join(t('list.comma'))}</b>
            </p>
          ),
      )}
      <button onClick={onDone}>{t('staff.done')}</button>
    </Dialog>
  );
}
