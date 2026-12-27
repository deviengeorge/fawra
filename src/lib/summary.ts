import { clock, MODE, time } from './format';
import { modeOf, type Bill, type BillLine } from './money';
import type { Mode, Session } from './types';

export type Stretch = { start: number; end: number; mode: Mode; others: string[] };

/** A player's time in order: who was on with them, and when. */
export function timeline(session: Session, playerId: string, now: number) {
  const out: Stretch[] = [];
  for (const p of [...session.periods].sort((a, b) => a.start - b.start)) {
    if (!p.playerIds.includes(playerId)) continue;
    const next = {
      start: p.start,
      end: p.end ?? now,
      mode: modeOf(p.playerIds.length),
      others: session.players.filter((x) => x.id !== playerId && p.playerIds.includes(x.id)).map((x) => x.name),
    };
    const last = out.at(-1);
    // someone on the other side of the room changing nothing for this player is one stretch
    if (last && last.end === next.start && last.mode === next.mode && last.others.join() === next.others.join()) last.end = next.end;
    else out.push(next);
  }
  return out;
}

export const company = (s: Stretch) => (s.others.length ? `مع ${s.others.join('، ')}` : 'لوحدك');
export const span = (s: Stretch) => `${time(s.start)} لـ ${time(s.end)}`;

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
    `فورة · ${session.room.name}`,
    ...bill.lines.filter((l) => l.total > 0).map((l) => `${l.name}: ${l.total} ج (${detail(l)})${session.paidIds?.includes(l.id) ? ' ✓ دفع' : ''}`),
    `الإجمالي: ${bill.collected} ج`,
  ].join('\n');

/** One player's own share, to send to them alone. `detailed` adds each stretch they played. */
export const playerText = (session: Session, line: BillLine, live: boolean, detailed = false) =>
  [
    `فورة · ${session.room.name}`,
    `${line.name}، عليك ${line.total} ج${live ? ' لحد دلوقتي' : ''}`,
    detail(line),
    ...(detailed
      ? timeline(session, line.id, Date.now()).map((s) => `${span(s)}: ${MODE[s.mode]} ${clock(s.end - s.start)} ${company(s)}`)
      : []),
  ].join('\n');
