import { t } from '../i18n';
import { useState } from 'react';
import { addOrders, removeOrders } from '../lib/services/session';
import { newOrder } from '../lib/session';
import type { Item, Order, Session } from '../lib/types';
import { Empty } from './Empty';
import { OrderLog } from './OrderLog';
import { useHold } from './useHold';
import { useSheet } from './useSheet';

type Props = {
  session: Session;
  /** The tab stays mounted while hidden, so its undo buttons survive a look at the match. */
  shown: boolean;
  /** Who a round is for. */
  playing: string[];
  onAdd: (...orders: Order[]) => void;
  patch: (fn: (s: Session) => Session) => void;
};

/** The menu and who ordered what. */
export function OrdersTab({ session, shown, playing, onAdd, patch }: Props) {
  const { open } = useSheet();
  const hold = useHold();
  const [removed, setRemoved] = useState<Order | null>(null);
  const [round, setRound] = useState<{ name: string; ids: string[] } | null>(null);
  if (!shown) return null;

  const drinks = session.orders.reduce((sum, o) => sum + o.price, 0);

  // one of this for everyone playing
  const buyRound = (item: Item) => {
    const orders = playing.map((playerId) => newOrder(playerId, item));
    if (!orders.length) return;
    onAdd(...orders);
    setRound({ name: item.name, ids: orders.map((o) => o.id) });
  };

  return (
    <>
      <h2>
        {t('orders.title')}{' '}
        {drinks > 0 && (
          <small>
            <bdi>{t('money', { n: drinks })}</bdi>
          </small>
        )}
      </h2>
      <div className="grid2">
        {session.room.items.map((item) => (
          <button
            key={item.id}
            className="ghost justify-between"
            onClick={() => open('order', { of: item.name, price: item.price })}
            {...hold(() => buyRound(item))}
          >
            {item.name} <span className="text-soft">{t('money', { n: item.price })}</span>
          </button>
        ))}
        <button className="ghost" onClick={() => open('custom')}>
          {t('orders.other')}
        </button>
      </div>
      <p className="muted">{t('orders.holdItem')}</p>
      {round && round.ids.some((id) => session.orders.some((o) => o.id === id)) && (
        <button
          className="ghost small"
          onClick={() => {
            patch(removeOrders(round.ids));
            setRound(null);
          }}
        >
          {t('orders.cancelRound', { name: round.name })}
        </button>
      )}
      {session.orders.length === 0 && (
        <Empty icon="cup" title={t('orders.empty')}>
          <p className="muted">{t(session.room.items.length ? 'orders.emptyPick' : 'orders.emptyType')}</p>
        </Empty>
      )}
      <OrderLog
        players={session.players}
        orders={session.orders}
        hold={hold}
        onAdd={(o) => onAdd(newOrder(o.playerId, o))}
        onRemove={(o) => {
          setRemoved(o);
          patch(removeOrders([o.id]));
        }}
      />
      {removed && (
        <button
          className="ghost small"
          onClick={() => {
            patch(addOrders(removed));
            setRemoved(null);
          }}
        >
          {t('orders.restore', { name: removed.name })}
        </button>
      )}
    </>
  );
}
