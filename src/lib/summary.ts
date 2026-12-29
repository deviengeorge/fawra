import type { Debt } from './debts';
import { dir, t } from '../i18n';
import { date, duration, time } from './format';
import { computeBill, modeOf, type Bill, type BillLine } from './money';
import type { Mode, Session } from './types';

export type Stretch = { start: number; end: number; mode: Mode; others: string[]; price: number };

/** A player's time in order: who was on with them, and when. */
export function timeline(session: Session, playerId: string, now: number) {
  const out: Stretch[] = [];
  const { scale } = computeBill(session, now);
  const hourly = { single: session.room.singlePrice, multi: session.room.multiPrice };
  for (const p of [...session.periods].sort((a, b) => a.start - b.start)) {
    if (!p.playerIds.includes(playerId)) continue;
    const end = p.end ?? now;
    const mode = modeOf(p.playerIds.length);
    const next = {
      start: p.start,
      end,
      mode,
      // this player's part: the stretch's room cost divided by who was on it
      price: (Math.max(0, end - p.start) * hourly[mode] * scale) / p.playerIds.length / 3_600_000,
      others: session.players.filter((x) => x.id !== playerId && p.playerIds.includes(x.id)).map((x) => x.name),
    };
    const last = out.at(-1);
    // someone on the other side of the room changing nothing for this player is one stretch
    if (last && last.end === next.start && last.mode === next.mode && last.others.join() === next.others.join()) {
      last.end = next.end;
      last.price += next.price;
    } else out.push(next);
  }
  return out;
}

export const company = (s: Stretch) =>
  s.others.length ? t('message.with', { names: s.others.join(t('list.comma')) }) : t('message.alone');
/** Unrounded, so the stretches add up to the play cost before its one round-up. */
export const pounds = (n: number) => t('money', { n: Math.round(n * 100) / 100 });
export const span = (s: Stretch) => t('message.span', { from: time(s.start), to: time(s.end) });

/** "لعب ساعة، بيبسي ×2" */
const detail = (l: BillLine, time = true) => {
  const counts = new Map<string, number>();
  for (const o of l.items) counts.set(o.name, (counts.get(o.name) ?? 0) + 1);
  const ms = l.singleMs + l.multiMs;
  return [
    ...(time && ms ? [t('message.played', { time: duration(ms) })] : []),
    ...[...counts].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)),
  ].join(t('list.comma'));
};

// chat apps take a line's direction from its first letter: the mark keeps Latin names and digits from flipping it
const rtl = (lines: string[]) =>
  lines
    .filter(Boolean)
    .map((l) => (dir === 'rtl' ? `\u200F${l}` : l))
    .join('\n');

const transfer = (payTo?: string) => (payTo ? t('message.payTo', { payTo }) : '');

/** One WhatsApp message for the whole group. */
export const summaryText = (session: Session, bill: Bill, payTo?: string) =>
  rtl([
    `${t('app.name')} · ${session.room.name}`,
    ...bill.lines
      .filter((l) => l.total > 0)
      .map(
        (l) =>
          `${t('message.line', { name: l.name, total: l.total, detail: detail(l) })}${session.paidIds?.includes(l.id) ? t('message.paid') : ''}`,
      ),
    t('message.total', { total: bill.collected }),
    transfer(payTo),
  ]);

/** One player's own share, to send to them alone. `detailed` adds each stretch they played. */
export const playerText = (session: Session, line: BillLine, live: boolean, detailed = false, payTo?: string) =>
  rtl([
    `${t('app.name')} · ${session.room.name}`,
    `${t('message.youOwe', { name: line.name, total: line.total })}${live ? t('message.soFar') : ''}`,
    // the stretches carry the time, so only the orders are left to list
    detailed ? (line.items.length ? t('message.orders', { items: detail(line, false) }) : '') : detail(line),
    ...(detailed
      ? timeline(session, line.id, Date.now()).map((s) =>
          t('message.stretch', {
            span: span(s),
            time: duration(s.end - s.start),
            mode: t(`mode.${s.mode}`),
            company: company(s),
            price: pounds(s.price),
          }),
        )
      : []),
    transfer(payTo),
  ]);

/** A reminder for money left over from earlier sessions. */
export const debtText = (debt: Debt, payTo?: string) =>
  rtl([
    t('message.debt', { name: debt.name, total: debt.total }),
    debt.to ? t('message.owedTo', { name: debt.to.name }) : '',
    ...debt.items.map((i) => `${i.room} · ${date(i.createdAt)}: ${t('money', { n: i.amount })}`),
    debt.to ? '' : transfer(payTo),
  ]);
