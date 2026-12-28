import { computeBill } from './money';
import type { Session } from './types';

/** Home tiles, from paid sessions only. Null until there is history. */
export function homeStats(sessions: Session[], now: number) {
  const paid = sessions.filter((s) => s.status === 'paid');
  if (!paid.length) return null;
  const month = (ms: number) => `${new Date(ms).getFullYear()}-${new Date(ms).getMonth()}`;
  let spent = 0;
  const played = new Map<string, { name: string; ms: number }>();
  for (const s of paid) {
    const bill = computeBill(s, now);
    if (month(s.createdAt) === month(now)) spent += bill.collected;
    for (const l of bill.lines) {
      const ms = (played.get(l.id)?.ms ?? 0) + l.singleMs + l.multiMs;
      played.set(l.id, { name: l.name, ms });
    }
  }
  const [id, top] = [...played].sort((a, b) => b[1].ms - a[1].ms)[0] ?? [];
  return { spent, top: top?.ms ? { id: id!, name: top.name } : null };
}

export const BACKUP_KEY = 'ps-room-backup';
/** Three paid sessions that exist nowhere but this phone. */
export const needsBackup = (sessions: Session[], last: number) =>
  sessions.filter((s) => s.status === 'paid' && s.createdAt > last).length >= 3;
