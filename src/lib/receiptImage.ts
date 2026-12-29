import { dir, t } from '../i18n';
import { date, duration } from './format';
import type { BillLine } from './money';
import { company, pounds, span, timeline } from './summary';
import type { Session } from './types';

const W = 360;
const SCALE = 3;
const HEAD = 100;
const WHO = 80;
const ROW = 38;
const TALL = 58;
const SUM = 76;
const display = (px: number) => `800 ${px}px 'Num', 'Changa Variable'`;
const body = (px: number, weight = 400) => `${weight} ${px}px 'Num', 'Alexandria Variable'`;

// label, value, and a smaller line under the label
type Row = [string, string, string?];

/** What the image will hold and how tall it is, known before anything is drawn. */
export function receiptLayout(session: Session, line: BillLine, detailed: boolean, payTo?: string) {
  const rows: Row[] = [
    ...(detailed
      ? timeline(session, line.id, Date.now()).map((s): Row => [
          company(s),
          pounds(s.price),
          `${span(s)} · ${duration(s.end - s.start)} ${t(`mode.${s.mode}`)}`,
        ])
      : []),
    [t('receipt.play'), t('money', { n: line.play })],
    ...line.items.map((o): [string, string] => [o.name, t('money', { n: o.price })]),
    ...(payTo ? [[t('receipt.payTo'), payTo] as Row] : []),
  ];
  const height = HEAD + WHO + rows.reduce((sum, r) => sum + (r[2] ? TALL : ROW), 0) + 16 + SUM;
  return { rows, width: W, height };
}

/** Drawn straight on a canvas: DOM screenshots (foreignObject) fail on phone browsers. */
export async function receiptImage(
  session: Session,
  line: BillLine,
  avatar: string,
  detailed: boolean,
  payTo?: string,
) {
  const { rows, height } = receiptLayout(session, line, detailed, payTo);
  // Arabic and Latin are separate font files, each fetched only when asked for its own text
  const sample = `${t('receipt.header')} ${t('receipt.total')} ${session.room.name} ${line.name} ${rows.join(' ')} 0123456789`;
  await Promise.all([display(20), body(14), body(14, 700)].map((f) => document.fonts.load(f, sample)));
  const robot = new Image();
  robot.src = avatar;
  await robot.decode();

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);
  ctx.direction = dir;
  ctx.textBaseline = 'middle';
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue(`--${name}`).trim();
  const box = (y: number, h: number, fill: string) => {
    ctx.fillStyle = color(fill);
    ctx.fillRect(0, y, W, h);
  };
  // distance from the reading start or end, whichever side that is in this language
  const at = (side: 'start' | 'end', inset: number) => ((side === 'start') === (dir === 'rtl') ? W - inset : inset);
  const text = (
    value: string,
    y: number,
    font: string,
    fill: string,
    side: 'start' | 'end' = 'start',
    inset = 20,
    max = W - 40,
  ) => {
    ctx.font = font;
    ctx.fillStyle = color(fill);
    ctx.textAlign = side;
    ctx.fillText(value, at(side, inset), y, max);
  };

  box(0, height, 'strap');
  box(0, HEAD, 'field');
  text(t('receipt.header'), 24, body(13), 'soft');
  text(session.room.name, 53, display(24), 'text');
  text(date(session.createdAt), 80, body(13), 'soft');

  ctx.drawImage(robot, dir === 'rtl' ? W - 68 : 20, HEAD + 16, 48, 48);
  text(line.name, HEAD + 42, display(36), 'ink', 'start', 80, W - 100);

  let y = HEAD + WHO;
  for (const [label, value, under] of rows) {
    const h = under ? TALL : ROW;
    text(label, y + ROW / 2, body(15), 'ink', 'start', 20, 220);
    if (under) text(under, y + 40, body(12), 'ink-soft');
    text(value, y + ROW / 2, body(15, 700), 'ink', 'end');
    box(y + h - 1, 1, 'rule');
    y += h;
  }

  box(height - SUM, SUM, 'field');
  text(t('receipt.total'), height - SUM / 2, body(16, 700), 'text');
  text(t('money', { n: line.total }), height - SUM / 2 + 5, display(40), 'text', 'end');

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('render failed');
  return new File([blob], `receipt-${line.name}.png`, { type: 'image/png' });
}
