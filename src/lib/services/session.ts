import { apply } from '../session';
import type { Match, Order, Period, Player, Session } from '../types';

/** Changes to one session. Each returns a function for `updateSession`. */
type Change = (s: Session) => Session;

export const switchPlayers =
  (playerIds: string[], at: number): Change =>
  (s) => ({ ...s, periods: apply(s.periods, playerIds, at) });

export const setPeriods =
  (periods: Period[]): Change =>
  (s) => ({ ...s, periods });

export const addPlayers =
  (...players: Player[]): Change =>
  (s) => ({ ...s, players: [...s.players, ...players.map((p) => ({ ...p }))] });

export const removePlayer =
  (id: string): Change =>
  (s) => ({
    ...s,
    players: s.players.filter((p) => p.id !== id),
    payerId: s.payerId === id ? undefined : s.payerId,
  });

export const addOrders =
  (...orders: Order[]): Change =>
  (s) => ({ ...s, orders: [...s.orders, ...orders] });

export const removeOrders =
  (ids: string[]): Change =>
  (s) => ({ ...s, orders: s.orders.filter((o) => !ids.includes(o.id)) });

export const addMatch =
  (match: Match): Change =>
  (s) => ({ ...s, matches: [...(s.matches ?? []), match] });

export const removeMatch =
  (id: string): Change =>
  (s) => ({ ...s, matches: s.matches?.filter((m) => m.id !== id) });

export const setQueue =
  (queue: string[]): Change =>
  (s) => ({ ...s, queue });

export const setPrices =
  (singlePrice: number, multiPrice: number): Change =>
  (s) => ({ ...s, room: { ...s.room, singlePrice, multiPrice } });

export const setActual =
  (actual: number | undefined): Change =>
  (s) => ({ ...s, actual });

/** Picking the same player again takes it back. */
export const togglePayer =
  (playerId: string): Change =>
  (s) => ({ ...s, payerId: s.payerId === playerId ? undefined : playerId });

/** Zero takes the limit away. */
export const setBudget =
  (playerId: string, budget: number): Change =>
  (s) => {
    const { [playerId]: _, ...rest } = s.budgets ?? {};
    return { ...s, budgets: budget > 0 ? { ...rest, [playerId]: budget } : rest };
  };

export const togglePaid =
  (playerId: string): Change =>
  (s) => {
    const ids = s.paidIds ?? [];
    return { ...s, paidIds: ids.includes(playerId) ? ids.filter((x) => x !== playerId) : [...ids, playerId] };
  };

export const markPaid: Change = (s) => ({ ...s, status: 'paid' });
