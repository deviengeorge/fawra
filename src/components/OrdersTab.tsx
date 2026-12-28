import { useState } from 'react';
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
        الطلبات{' '}
        {drinks > 0 && (
          <small>
            <bdi>{drinks} ج</bdi>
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
            {item.name} <span className="text-soft">{item.price} ج</span>
          </button>
        ))}
        <button className="ghost" onClick={() => open('custom')}>
          + حاجة تانية
        </button>
      </div>
      <p className="muted">دوس مطوّل على صنف علشان دور للي في الملعب</p>
      {round && round.ids.some((id) => session.orders.some((o) => o.id === id)) && (
        <button
          className="ghost small"
          onClick={() => {
            patch((s) => ({ ...s, orders: s.orders.filter((o) => !round.ids.includes(o.id)) }));
            setRound(null);
          }}
        >
          الغي الدور: {round.name} للي في الملعب
        </button>
      )}
      {session.orders.length === 0 && (
        <Empty icon="cup" title="لسه مفيش طلبات">
          <p className="muted">
            {session.room.items.length ? 'دوس على صنف فوق واختار مين أخده.' : 'دوس على «حاجة تانية» واكتب الصنف.'}
          </p>
        </Empty>
      )}
      <OrderLog
        players={session.players}
        orders={session.orders}
        hold={hold}
        onAdd={(o) => onAdd(newOrder(o.playerId, o))}
        onRemove={(o) => {
          setRemoved(o);
          patch((s) => ({ ...s, orders: s.orders.filter((x) => x.id !== o.id) }));
        }}
      />
      {removed && (
        <button
          className="ghost small"
          onClick={() => {
            patch((s) => ({ ...s, orders: [...s.orders, removed] }));
            setRemoved(null);
          }}
        >
          رجّع {removed.name} اللي اتمسح
        </button>
      )}
    </>
  );
}
