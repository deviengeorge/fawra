import { clock } from './format';
import type { Bill, BillLine } from './money';
import type { Session } from './types';

/** "لعب 1:00:00، بيبسي ×2" */
const detail = (l: BillLine) => {
  const counts = new Map<string, number>();
  for (const o of l.items) counts.set(o.name, (counts.get(o.name) ?? 0) + 1);
  const ms = l.singleMs + l.multiMs;
  return [
    ...(ms ? [`لعب ${clock(ms)}`] : []),
    ...[...counts].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)),
  ].join('، ');
};

/** One WhatsApp message for the whole group. */
export const summaryText = (session: Session, bill: Bill) =>
  [
    `حساب الروم · ${session.room.name}`,
    ...bill.lines.filter((l) => l.total > 0).map((l) => `${l.name}: ${l.total} ج (${detail(l)})${session.paidIds?.includes(l.id) ? ' ✓ دفع' : ''}`),
    `الإجمالي: ${bill.collected} ج`,
  ].join('\n');

/** One player's own share, to send to them alone. */
export const playerText = (session: Session, line: BillLine, live: boolean) =>
  [
    `حساب الروم · ${session.room.name}`,
    `${line.name}، عليك ${line.total} ج${live ? ' لحد دلوقتي' : ''}`,
    detail(line),
  ].join('\n');
