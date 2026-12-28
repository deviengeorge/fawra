import { computeBill } from './money';
import type { Session } from './types';

export type Debt = {
  id: string;
  name: string;
  total: number;
  items: { sessionId: string; room: string; createdAt: number; amount: number }[];
};

/** Who still owes from closed sessions, biggest first. A session where nobody was ticked counts as settled. */
export function debts(sessions: Session[]): Debt[] {
  const out = new Map<string, Debt>();
  for (const s of [...sessions].sort((a, b) => b.createdAt - a.createdAt)) {
    if (s.status !== 'paid' || !s.paidIds?.length) continue;
    for (const l of computeBill(s, 0).lines) {
      if (!l.total || s.paidIds.includes(l.id)) continue;
      const debt = out.get(l.id) ?? { id: l.id, name: l.name, total: 0, items: [] };
      debt.total += l.total;
      debt.items.push({ sessionId: s.id, room: s.room.name, createdAt: s.createdAt, amount: l.total });
      out.set(l.id, debt);
    }
  }
  return [...out.values()].sort((a, b) => b.total - a.total);
}
