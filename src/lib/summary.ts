import type { Bill } from './money';
import type { Session } from './types';

/** One WhatsApp message for the whole group. */
export const summaryText = (session: Session, bill: Bill) =>
  [
    `حساب الروم · ${session.room.name}`,
    ...bill.lines.filter((l) => l.total > 0).map((l) => `${l.name}: ${l.total} ج`),
    `الإجمالي: ${bill.collected} ج`,
  ].join('\n');
