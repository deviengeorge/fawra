import { computeBill, type BillLine } from './money';
import type { Session } from './types';

export type Debt = {
  /** Who owes. */
  id: string;
  name: string;
  /** Who is owed, when someone paid the shop for the others. */
  to?: { id: string; name: string };
  total: number;
  /** A negative amount is a night that went the other way. */
  items: { sessionId: string; room: string; createdAt: number; amount: number }[];
};

/**
 * Who still has to pay from one session. With a payer, everyone not ticked owes them.
 * Without one, a session where nobody was ticked counts as settled.
 */
export function unsettled(s: Session, lines: BillLine[]) {
  if (!s.payerId && !s.paidIds?.length) return [];
  return lines.filter((l) => l.total > 0 && l.id !== s.payerId && !s.paidIds?.includes(l.id));
}

/** What is still owed from closed sessions, netted between each two people, biggest first. */
export function debts(sessions: Session[]): Debt[] {
  const out = new Map<string, Debt>();
  for (const s of [...sessions].sort((a, b) => b.createdAt - a.createdAt)) {
    if (s.status !== 'paid') continue;
    const payer = s.players.find((p) => p.id === s.payerId);
    for (const l of unsettled(s, computeBill(s, 0).lines)) {
      const key = payer ? [l.id, payer.id].sort().join(' ') : l.id;
      const to = payer && { id: payer.id, name: payer.name };
      const debt = out.get(key) ?? { id: l.id, name: l.name, to, total: 0, items: [] };
      const amount = debt.id === l.id ? l.total : -l.total;
      debt.total += amount;
      debt.items.push({ sessionId: s.id, room: s.room.name, createdAt: s.createdAt, amount });
      out.set(key, debt);
    }
  }
  return [...out.values()]
    .flatMap((d) => {
      if (d.total > 0) return [d];
      if (d.total === 0) return [];
      // the other one ends up owing: turn it around
      const items = d.items.map((i) => ({ ...i, amount: -i.amount }));
      return [{ id: d.to!.id, name: d.to!.name, to: { id: d.id, name: d.name }, total: -d.total, items }];
    })
    .sort((a, b) => b.total - a.total);
}
