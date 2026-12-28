import type { Mode, Session } from './types';

const HOUR = 3_600_000n;
const ceilDiv = (n: bigint, d: bigint) => Number((n + d - 1n) / d);

export const modeOf = (count: number): Mode => (count <= 2 ? 'single' : 'multi');

export function computeBill(s: Session, now: number) {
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

  const ordersTotal = s.orders.reduce((sum, o) => sum + o.price, 0);
  // the shop's number replaces the clock's: orders are fixed, play shares scale to the rest
  const target = s.actual === undefined || !clockCost ? null : BigInt(Math.max(0, s.actual - ordersTotal));

  const lines = s.players.map((player) => {
    const m = mine.get(player.id)!;
    const play = target === null ? ceilDiv(m.share, 12n * HOUR) : ceilDiv(m.share * target, 12n * clockCost);
    const items = s.orders.filter((o) => o.playerId === player.id);
    const orders = items.reduce((sum, o) => sum + o.price, 0);
    return {
      id: player.id,
      name: player.name,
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
