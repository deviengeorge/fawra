import { t } from '../i18n';
import { AnimatePresence, motion } from 'motion/react';
import type { Order, Player } from '../lib/types';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import type { useHold } from './useHold';

type Props = {
  players: Player[];
  orders: Order[];
  hold: ReturnType<typeof useHold>;
  onAdd: (order: Order) => void;
  onRemove: (order: Order) => void;
};

/** What each one ordered: one block per person, one line per item with its count. */
export function OrderLog({ players, orders, hold, onAdd, onRemove }: Props) {
  return (
    <AnimatePresence>
      {players.map((player) => {
        const mine = orders.filter((o) => o.playerId === player.id);
        if (!mine.length) return null;
        const lines = new Map<string, Order[]>();
        for (const o of mine) lines.set(`${o.name}|${o.price}`, [...(lines.get(`${o.name}|${o.price}`) ?? []), o]);
        return (
          <motion.section
            key={player.id}
            aria-label={t('orders.of', { name: player.name })}
            className="rounded-card bg-deep p-3"
            layout
            initial={{ y: 16 }}
            animate={{ y: 0 }}
            exit={{ opacity: 0, x: -60 }}
          >
            <header className="row px-1">
              <span className="flex min-w-0 items-center gap-2">
                <Avatar id={player.id} />
                <strong className="font-display text-title wrap-anywhere">{player.name}</strong>
              </span>
              <b className="money">{t('money', { n: mine.reduce((sum, o) => sum + o.price, 0) })}</b>
            </header>
            <ul className="mt-2 gap-0">
              <AnimatePresence>
                {[...lines].map(([key, list]) => {
                  const last = list[list.length - 1];
                  return (
                    <motion.li
                      key={key}
                      className="flex items-center gap-2 border-t border-line/60 py-1.5 ps-1"
                      {...hold(() => onAdd(last))}
                      layout
                      initial={{ x: 40 }}
                      animate={{ x: 0 }}
                      exit={{ opacity: 0, x: -40 }}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        {last.name}
                        {list.length > 1 && (
                          <bdi key={list.length} className="bump rounded-full bg-clock px-2 font-bold text-ink">
                            ×{list.length}
                          </bdi>
                        )}
                      </span>
                      <span className="text-soft">{t('money', { n: list.length * last.price })}</span>
                      <button className="icon" aria-label={t('orders.delete')} onClick={() => onRemove(last)}>
                        {list.length > 1 ? '−' : <Icon name="trash" />}
                      </button>
                      <button className="icon" aria-label={t('orders.more')} onClick={() => onAdd(last)}>
                        +
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </motion.section>
        );
      })}
    </AnimatePresence>
  );
}
