import type { Mode, Session } from './types';

const HOUR = 3_600_000n;
const ceilDiv = (n: bigint, d: bigint) => Number((n + d - 1n) / d);

/** Price mode for a number of players: 1-2 is single, 3-4 is multi. */
export const modeOf = (count: number): Mode => (count <= 2 ? 'single' : 'multi');

/** Adds up the periods: room time per mode, clock cost, and each player's time and share of it. */
function tallyPeriods(s: Session, now: number) {
  const room = { single: 0n, multi: 0n };
  const price = { single: BigInt(s.room.singlePrice), multi: BigInt(s.room.multiPrice) };
  // shares are kept in twelfths so a split by 1, 2, 3 or 4 stays a whole number
  const mine = new Map(s.players.map((p) => [p.id, { single: 0n, multi: 0n, share: 0n }]));
  let clockCost = 0n;

  for (const period of s.periods) {
    const ms = BigInt(Math.max(0, (period.end ?? now) - period.start));
    const mode = modeOf(period.playerIds.length);
    const on = period.playerIds.flatMap((id) => mine.get(id) ?? []);
    room[mode] += ms;
    clockCost += ms * price[mode];
    for (const m of on) {
      m[mode] += ms;
      m.share += (ms * price[mode] * 12n) / BigInt(on.length);
    }
  }

  return { room, mine, clockCost };
}

/** One player's orders and their sum. */
function ordersOf(s: Session, playerId: string) {
  const items = s.orders.filter((o) => o.playerId === playerId);
  return { items, orders: sumPrices(items) };
}

const sumPrices = (orders: Session['orders']) => orders.reduce((sum, o) => sum + o.price, 0);

/**
 * Play money the players must cover when the shop gave its own number: that number minus orders.
 * Null means keep the clock's prices.
 */
function shopPlayTarget(s: Session, ordersTotal: number, clockCost: bigint) {
  if (s.actual === undefined || !clockCost) return null;
  return BigInt(Math.max(0, s.actual - ordersTotal));
}

/** A share in whole pounds, rounded up once; scaled to the shop's target when there is one. */
function playPounds(share: bigint, target: bigint | null, clockCost: bigint) {
  return target === null ? ceilDiv(share, 12n * HOUR) : ceilDiv(share * target, 12n * clockCost);
}

/** Works out the whole check: each player's play and orders, plus room totals. `now` ends a running period. */
export function computeBill(s: Session, now: number) {
  const { room, mine, clockCost } = tallyPeriods(s, now);
  const ordersTotal = sumPrices(s.orders);
  const target = shopPlayTarget(s, ordersTotal, clockCost);

  const lines = s.players.map(({ id, name }) => {
    const m = mine.get(id)!;
    const play = playPounds(m.share, target, clockCost);
    const { items, orders } = ordersOf(s, id);
    return {
      id,
      name,
      singleMs: Number(m.single),
      multiMs: Number(m.multi),
      play,
      items,
      orders,
      total: play + orders,
    };
  });

  return {
    lines,
    /** How far the shop's number moved the clock's prices; 1 when it did not. */
    scale: target === null ? 1 : Number(target * HOUR) / Number(clockCost),
    roomSingleMs: Number(room.single),
    roomMultiMs: Number(room.multi),
    roomCheck: target === null ? ceilDiv(clockCost, HOUR) + ordersTotal : s.actual!,
    collected: lines.reduce((sum, l) => sum + l.total, 0),
  };
}

export type Bill = ReturnType<typeof computeBill>;
export type BillLine = Bill['lines'][number];

/** True when the player has something on the check: playing time or an order. */
export const hasCharges = (line: BillLine) => line.singleMs + line.multiMs > 0 || line.items.length > 0;

/** How close a total is to what the player can spend: from 80% it is near. */
export function budgetLevel(total: number, budget?: number) {
  if (!budget || total < budget * 0.8) return undefined;
  return total < budget ? ('near' as const) : ('over' as const);
}

/** Money still to collect: totals of players not marked paid. */
export const unpaidTotal = (lines: BillLine[], paidIds: string[] = []) =>
  lines.filter((l) => !paidIds.includes(l.id)).reduce((sum, l) => sum + l.total, 0);
