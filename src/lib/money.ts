import type { Mode, Session } from './types';

const HOUR = 3_600_000n;
const ceilDiv = (n: bigint, d: bigint) => Number((n + d - 1n) / d);

export const modeOf = (count: number): Mode => (count <= 2 ? 'single' : 'multi');

export function computeBill(s: Session, now: number) {
  const room = { single: 0n, multi: 0n };
  const all = { single: 0n, multi: 0n };
  const mine = new Map(s.players.map((p) => [p.id, { single: 0n, multi: 0n }]));

  for (const period of s.periods) {
    const ms = BigInt(Math.max(0, (period.end ?? now) - period.start));
    const mode = modeOf(period.playerIds.length);
    room[mode] += ms;
    for (const id of period.playerIds) {
      const m = mine.get(id);
      if (!m) continue;
      all[mode] += ms;
      m[mode] += ms;
    }
  }

  const cost = {
    single: room.single * BigInt(s.room.singlePrice),
    multi: room.multi * BigInt(s.room.multiPrice),
  };
  // empty mode: divisor 1, its cost and shares are already 0
  const ts = all.single || 1n;
  const tm = all.multi || 1n;

  const ordersTotal = s.orders.reduce((sum, o) => sum + o.price, 0);
  const clockCost = cost.single + cost.multi;
  // the shop's number replaces the clock's: orders are fixed, play shares scale to the rest
  const target = s.actual === undefined || !clockCost ? null : BigInt(Math.max(0, s.actual - ordersTotal));

  const lines = s.players.map((player) => {
    const m = mine.get(player.id)!;
    const share = m.single * cost.single * tm + m.multi * cost.multi * ts;
    const play = target === null ? ceilDiv(share, ts * tm * HOUR) : ceilDiv(share * target, ts * tm * clockCost);
    const items = s.orders.filter((o) => o.playerId === player.id);
    const orders = items.reduce((sum, o) => sum + o.price, 0);
    return {
      id: player.id, name: player.name,
      singleMs: Number(m.single), multiMs: Number(m.multi),
      play, items, orders, total: play + orders,
    };
  });

  return {
    lines,
    roomSingleMs: Number(room.single),
    roomMultiMs: Number(room.multi),
    roomCheck: target === null ? ceilDiv(clockCost, HOUR) + ordersTotal : s.actual!,
    collected: lines.reduce((sum, l) => sum + l.total, 0),
  };
}

export type Bill = ReturnType<typeof computeBill>;
export type BillLine = Bill['lines'][number];
