# PlayStation Room Calculator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Offline PWA that splits a PlayStation room check by played time plus personal orders.

**Architecture:** Static React app. All logic is pure functions in `src/lib/` (unit tested). One React context holds the data and writes it to `localStorage`.

**Tech Stack:** Vite 8, React 19, TypeScript, react-router 8, motion 15, vite-plugin-pwa 2, html-to-image, jspdf, @fontsource/cairo, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-27-playstation-room-design.md` (read it first).

**Rules for the implementer**
- UI text: Egyptian Arabic. `<html lang="ar-EG" dir="rtl">`. Western digits.
- CSS logical properties only (`margin-inline-start`, not `margin-left`).
- Money is whole EGP integers. Time is epoch milliseconds.
- UI tasks give behavior and interfaces; write the markup with the `frontend-design` skill (dark "game room" look, large touch targets, motion respects `prefers-reduced-motion`).
- Check library APIs with Context7 before use.

## Files

| File | Job |
|---|---|
| `src/lib/types.ts` | data types |
| `src/lib/money.ts` | bill calculation |
| `src/lib/session.ts` | apply/stop periods, alerts, edit validation |
| `src/lib/storage.ts` | load, save, backup parsing |
| `src/lib/share.ts` | receipt PNG/PDF and share |
| `src/store.tsx` | data context |
| `src/components/` | `Layout`, `Dialog`, `PlayerChip`, `Clock`, `Receipt` |
| `src/pages/` | `Home`, `Players`, `Rooms`, `Live`, `Check`, `History`, `Backup` |

---

### Task 1: Scaffold

**Files:** `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `vercel.json`, `.gitignore`, `src/main.tsx`, `src/index.css`, `public/pwa-192.png`, `public/pwa-512.png`

- [ ] **Step 1: Init**

```bash
git init
npm init -y
npm i react react-dom react-router motion html-to-image jspdf @fontsource/cairo
npm i -D vite @vitejs/plugin-react vite-plugin-pwa vitest typescript @types/react @types/react-dom
npm pkg set type=module scripts.dev=vite scripts.build="tsc --noEmit && vite build" scripts.test="vitest run"
printf 'node_modules\ndist\n' > .gitignore
```

- [ ] **Step 2: Config**

`vite.config.ts`
```ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] },
      manifest: {
        name: 'حساب الروم',
        short_name: 'الروم',
        lang: 'ar-EG',
        dir: 'rtl',
        display: 'standalone',
        theme_color: '#0b0d17',
        background_color: '#0b0d17',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
```

`tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
```

`vercel.json`
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

`index.html`
```html
<!doctype html>
<html lang="ar-EG" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#0b0d17" />
    <title>حساب الروم</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/main.tsx` (temporary)
```tsx
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/700.css';
import { createRoot } from 'react-dom/client';
import './index.css';

createRoot(document.getElementById('root')!).render(<h1>حساب الروم</h1>);
```

`src/index.css`
```css
:root { font-family: Cairo, sans-serif; color-scheme: dark; background: #0b0d17; color: #eef0ff; }
body { margin: 0; }
```

Icons: draw an original icon as SVG and render it to 192 and 512 PNG.

- [ ] **Step 3: Verify** `npm run build` — expected: success, `dist/sw.js` exists.
- [ ] **Step 4: Commit** `git add -A && git commit -m "chore: scaffold PWA"`

### Task 2: Types and money

**Files:** `src/lib/types.ts`, `src/lib/money.ts`, `src/lib/money.test.ts`

- [ ] **Step 1: Types**

```ts
export type Player = { id: string; name: string };
export type Item = { id: string; name: string; price: number };
export type Room = { id: string; name: string; singlePrice: number; multiPrice: number; items: Item[] };
export type Period = { id: string; start: number; end: number | null; playerIds: string[] };
export type Order = { id: string; playerId: string; name: string; price: number };
export type Session = {
  id: string;
  room: Room;
  players: Player[];
  periods: Period[];
  orders: Order[];
  status: 'open' | 'paid';
  createdAt: number;
};
export type Data = { version: 1; players: Player[]; rooms: Room[]; sessions: Session[] };
export type Mode = 'single' | 'multi';
```

- [ ] **Step 2: Failing test**

```ts
import { describe, expect, it } from 'vitest';
import { computeBill } from './money';
import type { Session } from './types';

const min = 60_000;
const session = (over: Partial<Session>): Session => ({
  id: 's',
  room: { id: 'r', name: 'R', singlePrice: 60, multiPrice: 90, items: [] },
  players: ['ali', 'omar', 'sara', 'mo', 'hany'].map((id) => ({ id, name: id })),
  periods: [], orders: [], status: 'open', createdAt: 0, ...over,
});
const p = (start: number, end: number | null, ...playerIds: string[]) =>
  ({ id: `${start}`, start: start * min, end: end === null ? null : end * min, playerIds });
const totals = (s: Session, now = 0) =>
  Object.fromEntries(computeBill(s, now).lines.map((l) => [l.name, l.total]));

describe('computeBill', () => {
  it('splits each mode by player minutes and rounds up once', () => {
    const s = session({
      periods: [p(0, 30, 'ali', 'omar'), p(30, 60, 'ali', 'omar', 'sara', 'mo'), p(60, 90, 'ali')],
      orders: [
        { id: '1', playerId: 'omar', name: 'Pepsi', price: 20 },
        { id: '2', playerId: 'hany', name: 'Tea', price: 15 },
      ],
    });
    expect(totals(s)).toEqual({ ali: 52, omar: 52, sara: 12, mo: 12, hany: 15 });
    expect(computeBill(s, 0).roomCheck).toBe(140);
    expect(computeBill(s, 0).collected).toBe(143);
  });

  it('does not add a pound from float error', () => {
    const s = session({ periods: [p(0, 20, 'ali', 'omar'), p(20, 60, 'ali', 'omar')] });
    expect(totals(s)).toMatchObject({ ali: 30, omar: 30 });
  });

  it('counts a running period up to now; idle members pay 0', () => {
    const s = session({ periods: [p(0, null, 'ali')] });
    expect(totals(s, 30 * min)).toEqual({ ali: 30, omar: 0, sara: 0, mo: 0, hany: 0 });
  });
});
```

- [ ] **Step 3:** `npm test` — expected: FAIL, cannot resolve `./money`.
- [ ] **Step 4: Implement**

```ts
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
      all[mode] += ms;
      mine.get(id)![mode] += ms;
    }
  }

  const cost = {
    single: room.single * BigInt(s.room.singlePrice),
    multi: room.multi * BigInt(s.room.multiPrice),
  };
  // empty mode: divisor 1, its cost and shares are already 0
  const ts = all.single || 1n;
  const tm = all.multi || 1n;

  const lines = s.players.map((player) => {
    const m = mine.get(player.id)!;
    const play = ceilDiv(m.single * cost.single * tm + m.multi * cost.multi * ts, ts * tm * HOUR);
    const items = s.orders.filter((o) => o.playerId === player.id);
    const orders = items.reduce((sum, o) => sum + o.price, 0);
    return {
      id: player.id, name: player.name,
      singleMs: Number(m.single), multiMs: Number(m.multi),
      play, items, orders, total: play + orders,
    };
  });

  const ordersTotal = s.orders.reduce((sum, o) => sum + o.price, 0);
  return {
    lines,
    roomSingleMs: Number(room.single),
    roomMultiMs: Number(room.multi),
    roomCheck: ceilDiv(cost.single + cost.multi, HOUR) + ordersTotal,
    collected: lines.reduce((sum, l) => sum + l.total, 0),
  };
}

export type Bill = ReturnType<typeof computeBill>;
export type BillLine = Bill['lines'][number];
```

- [ ] **Step 5:** `npm test` — expected: 3 passed.
- [ ] **Step 6: Commit** `git add -A && git commit -m "feat: bill calculation"`

### Task 3: Session periods

**Files:** `src/lib/session.ts`, `src/lib/session.test.ts`

- [ ] **Step 1: Failing test**

```ts
import { describe, expect, it } from 'vitest';
import { apply, running, switchAlert, validatePeriods } from './session';
import type { Period } from './types';

const p = (start: number, end: number | null, ...playerIds: string[]): Period =>
  ({ id: `${start}`, start, end, playerIds });

describe('apply', () => {
  it('closes the running period and opens a new one', () => {
    const next = apply([p(0, null, 'a')], ['a', 'b', 'c'], 10);
    expect(next.map((x) => [x.start, x.end])).toEqual([[0, 10], [10, null]]);
    expect(running(next)?.playerIds).toEqual(['a', 'b', 'c']);
  });
  it('stops on empty selection', () => {
    expect(running(apply([p(0, null, 'a')], [], 10))).toBeUndefined();
  });
  it('ignores an unchanged selection', () => {
    const periods = [p(0, null, 'a', 'b')];
    expect(apply(periods, ['b', 'a'], 10)).toBe(periods);
  });
  it('drops zero-length periods', () => {
    expect(apply([p(10, null, 'a')], ['b'], 10)).toHaveLength(1);
  });
});

it('switchAlert only on start, stop or mode change', () => {
  expect(switchAlert(0, 2)).toBe('single');
  expect(switchAlert(2, 3)).toBe('multi');
  expect(switchAlert(4, 1)).toBe('single');
  expect(switchAlert(2, 0)).toBe('stop');
  expect(switchAlert(3, 4)).toBeNull();
});

it('validatePeriods', () => {
  expect(validatePeriods([p(0, 10, 'a'), p(10, 20, 'a')], 30)).toBeNull();
  expect(validatePeriods([p(10, 10, 'a')], 30)).toBe('order');
  expect(validatePeriods([p(0, 40, 'a')], 30)).toBe('future');
  expect(validatePeriods([p(0, 10, 'a'), p(5, 20, 'a')], 30)).toBe('overlap');
  expect(validatePeriods([p(0, 10)], 30)).toBe('players');
});
```

- [ ] **Step 2:** `npm test` — expected: FAIL.
- [ ] **Step 3: Implement**

```ts
import { modeOf } from './money';
import type { Mode, Period } from './types';

export const running = (periods: Period[]) => periods.find((p) => p.end === null);

const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

export function apply(periods: Period[], playerIds: string[], now: number): Period[] {
  const current = running(periods);
  if (sameIds(current?.playerIds ?? [], playerIds)) return periods;
  const closed = periods
    .map((p) => (p.end === null ? { ...p, end: now } : p))
    .filter((p) => p.end! > p.start);
  return playerIds.length
    ? [...closed, { id: crypto.randomUUID(), start: now, end: null, playerIds: playerIds.slice(0, 4) }]
    : closed;
}

/** What to tell the staff when the player count goes from `before` to `after`. */
export function switchAlert(before: number, after: number): Mode | 'stop' | null {
  if (!after) return before ? 'stop' : null;
  return before && modeOf(before) === modeOf(after) ? null : modeOf(after);
}

export type PeriodError = 'order' | 'future' | 'overlap' | 'players';

export function validatePeriods(periods: Period[], now: number): PeriodError | null {
  const sorted = [...periods].sort((a, b) => a.start - b.start);
  for (const [i, p] of sorted.entries()) {
    if (p.playerIds.length < 1 || p.playerIds.length > 4) return 'players';
    if (p.end === null || p.end <= p.start) return 'order';
    if (p.end > now) return 'future';
    if (i && p.start < sorted[i - 1].end!) return 'overlap';
  }
  return null;
}
```

- [ ] **Step 4:** `npm test` — expected: all passed.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: session periods"`

### Task 4: Storage and store

**Files:** `src/lib/storage.ts`, `src/lib/storage.test.ts`, `src/store.tsx`

- [ ] **Step 1: Failing test**

```ts
import { expect, it } from 'vitest';
import { emptyData, parseBackup } from './storage';

it('accepts its own export', () => {
  expect(parseBackup(JSON.stringify(emptyData()))).toEqual(emptyData());
});

it.each([
  'nope',
  '{}',
  '{"version":2,"players":[],"rooms":[],"sessions":[]}',
  '{"version":1,"players":[{"id":1}],"rooms":[],"sessions":[]}',
  '{"version":1,"players":[],"rooms":[{"id":"r","name":"R","singlePrice":"5","multiPrice":1,"items":[]}],"sessions":[]}',
  '{"version":1,"players":[],"rooms":[],"sessions":[{}]}',
])('rejects %s', (bad) => expect(() => parseBackup(bad)).toThrow());
```

- [ ] **Step 2:** `npm test` — expected: FAIL.
- [ ] **Step 3: Implement**

```ts
import type { Data } from './types';

const KEY = 'ps-room';
export const emptyData = (): Data => ({ version: 1, players: [], rooms: [], sessions: [] });

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const money: Check = (v) => Number.isInteger(v) && (v as number) >= 0;
const time: Check = (v) => Number.isInteger(v);
const list = (c: Check): Check => (v) => Array.isArray(v) && v.every(c);
const obj = (shape: Record<string, Check>): Check => (v) =>
  typeof v === 'object' && v !== null &&
  Object.entries(shape).every(([k, c]) => c((v as Record<string, unknown>)[k]));

const player = obj({ id: str, name: str });
const item = obj({ id: str, name: str, price: money });
const room = obj({ id: str, name: str, singlePrice: money, multiPrice: money, items: list(item) });
const session = obj({
  id: str,
  room,
  players: list(player),
  periods: list(obj({ id: str, start: time, end: (v) => v === null || time(v), playerIds: list(str) })),
  orders: list(obj({ id: str, playerId: str, name: str, price: money })),
  status: (v) => v === 'open' || v === 'paid',
  createdAt: time,
});
const data = obj({
  version: (v) => v === 1,
  players: list(player),
  rooms: list(room),
  sessions: list(session),
});

export function parseBackup(json: string): Data {
  const value: unknown = JSON.parse(json);
  if (!data(value)) throw new Error('invalid backup');
  return value as Data;
}

export function load(): Data {
  const raw = localStorage.getItem(KEY);
  if (!raw) return emptyData();
  try {
    return parseBackup(raw);
  } catch {
    localStorage.setItem(`${KEY}-broken`, raw); // keep it recoverable
    return emptyData();
  }
}

export const save = (d: Data) => localStorage.setItem(KEY, JSON.stringify(d));
```

`src/store.tsx`
```tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { load, save } from './lib/storage';
import type { Data, Session } from './lib/types';

type Store = {
  data: Data;
  update: (fn: (d: Data) => Data) => void;
  updateSession: (id: string, fn: (s: Session) => Session) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(load);
  useEffect(() => save(data), [data]);
  const updateSession: Store['updateSession'] = (id, fn) =>
    setData((d) => ({ ...d, sessions: d.sessions.map((s) => (s.id === id ? fn(s) : s)) }));
  return <Ctx value={{ data, update: setData, updateSession }}>{children}</Ctx>;
}

export const useStore = () => useContext(Ctx)!;
```

- [ ] **Step 4:** `npm test` — expected: all passed.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: storage and store"`

### Task 5: Shell, Home, Players, Rooms

**Files:** `src/main.tsx`, `src/index.css`, `src/components/{Layout,Dialog}.tsx`, `src/pages/{Home,Players,Rooms}.tsx`

Routes (`BrowserRouter` from `react-router`, inside `StoreProvider`):
`/`, `/players`, `/rooms`, `/session`, `/check/:id`, `/history`, `/backup`.

- [ ] **Step 1:** `Layout`: header, bottom nav (الرئيسية، اللعيبة، الرومات، السجل، النسخة), page transition with `AnimatePresence` from `motion/react`, wrapped in `MotionConfig reducedMotion="user"`.
- [ ] **Step 2:** `Dialog`: native `<dialog>` with `showModal()`, used for every alert and confirm. No `window.alert`/`confirm`.
- [ ] **Step 3:** `Players`: add, rename, delete (confirm). Reject empty or duplicate names.
- [ ] **Step 4:** `Rooms`: add, edit, delete (confirm) room with name, سعر السنجل and سعر المالتي per hour, and item menu (name, price). Prices are `<input type="number" inputMode="numeric" min="0" step="1">`; reject non-integers and negatives.
- [ ] **Step 5:** `Home`: if an open session exists, big "كمل القعدة" button to `/session`; otherwise room cards, tapping one creates a session (`room: structuredClone(room)`, empty players/periods/orders) and navigates to `/session`. With no rooms, link to `/rooms`.
- [ ] **Step 6:** `npm run build` passes. **Commit** `feat: shell, players, rooms`.

### Task 6: Live session

**Files:** `src/components/{PlayerChip,Clock}.tsx`, `src/pages/Live.tsx`

- [ ] **Step 1:** `Clock`: formats milliseconds as `h:mm:ss`. The page re-renders every second from one `useNow()` interval; values come from `computeBill(session, now)`, never from a counter.
- [ ] **Step 2:** "ضيف للروم" opens a dialog listing saved players not yet in the session (and a field to create a new one). Adding does not start a timer. A player with no periods and no orders can be removed.
- [ ] **Step 3:** `PlayerChip`: name, own timer, playing glow. Tap toggles a local `draft` array, initialised from `running(periods)?.playerIds`. A fifth tap is ignored with a short shake.
- [ ] **Step 4:** Sticky button: `ابدأ` when nothing runs, `طبّق` when draft differs, plus `إيقاف`. Show the draft mode (سنجل/مالتي). On commit:

```ts
const now = Date.now();
const before = running(session.periods)?.playerIds.length ?? 0;
updateSession(session.id, (s) => ({ ...s, periods: apply(s.periods, draft, now) }));
const alert = switchAlert(before, draft.length);
if (alert) setAlert(alert);
```

Alert texts: `single` → "قول للستاف يشغّل سنجل", `multi` → "قول للستاف يحوّل مالتي", `stop` → "قول للستاف يوقف العداد". Blocking dialog, one button "تمام، قولتله".

- [ ] **Step 5:** Orders: tap an item from `session.room.items`, then one player. List orders with remove.
- [ ] **Step 6:** "الحساب": stop (same alert), then go to `/check/:id`. "إلغاء القعدة": confirm, delete session, go to `/`.
- [ ] **Step 7:** `npm run build` passes. **Commit** `feat: live session`.

### Task 7: Check and History

**Files:** `src/pages/{Check,History}.tsx`

- [ ] **Step 1:** `Check`: one row per session player: سنجل minutes, مالتي minutes, play, orders, total. Footer: "تشيك المحل" = `roomCheck`, "المتجمع" = `collected`.
- [ ] **Step 2:** Period editor (open sessions only): `<input type="datetime-local" step="1">` for start and end, player toggles (1-4), add and delete. Keep edits in a draft; save only when `validatePeriods(draft, Date.now())` returns null. Show "تاني يوم" when a time is on a later date than `createdAt`. Messages: `order` "النهاية لازم بعد البداية", `future` "الوقت ده لسه ما جاش", `overlap` "في فترتين داخلين في بعض", `players` "اختار من ١ لـ ٤" (write digits as 1 and 4).

`datetime-local` conversion:
```ts
const toInput = (ms: number) =>
  new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
const fromInput = (v: string) => new Date(v).getTime();
```
Keep the original millisecond value for fields the user did not change.

- [ ] **Step 3:** "تم الدفع": confirm, set `status: 'paid'`. Paid sessions are read-only.
- [ ] **Step 4:** `History`: paid sessions, newest first: date, room, collected. Tap goes to `/check/:id`.
- [ ] **Step 5:** `npm run build` passes. **Commit** `feat: check and history`.

### Task 8: Receipts and share

**Files:** `src/components/Receipt.tsx`, `src/lib/share.ts`, `src/pages/Check.tsx`

- [ ] **Step 1:** `Receipt` (fixed 360px wide, solid background): room, date, name, سنجل and مالتي minutes, play cost, each item with price, total. Shown in a dialog from a row on a paid session with play time or orders.
- [ ] **Step 2: `share.ts`**

```ts
import { toBlob } from 'html-to-image';

export async function receiptFile(node: HTMLElement, name: string, type: 'png' | 'pdf') {
  await document.fonts.ready;
  const png = await toBlob(node, { pixelRatio: 3 });
  if (!png) throw new Error('render failed');
  if (type === 'png') return new File([png], `${name}.png`, { type: 'image/png' });
  const { jsPDF } = await import('jspdf');
  const size: [number, number] = [node.offsetWidth, node.offsetHeight];
  const pdf = new jsPDF({
    unit: 'px',
    format: size,
    orientation: size[0] > size[1] ? 'landscape' : 'portrait',
    hotfixes: ['px_scaling'],
  });
  pdf.addImage(new Uint8Array(await png.arrayBuffer()), 'PNG', 0, 0, ...size);
  return new File([pdf.output('blob')], `${name}.pdf`, { type: 'application/pdf' });
}

export async function shareFile(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
```

Generate the file when the dialog opens, so the share tap calls `navigator.share` immediately (iOS drops the user gesture after slow async work). Show an error message if generation fails.

- [ ] **Step 3:** `npm run build` passes. **Commit** `feat: receipts`.

### Task 9: Backup, final check

**Files:** `src/pages/Backup.tsx`, `README.md`

- [ ] **Step 1:** Export: `shareFile(new File([JSON.stringify(data)], 'ps-room-backup.txt', { type: 'text/plain' }))` (share sheets refuse `.json`).
- [ ] **Step 2:** Import: `<input type="file">`, `parseBackup(await file.text())`, confirm "هيمسح كل البيانات الحالية", then `update(() => parsed)`. On error show "الملف ده مش نسخة سليمة" and change nothing.
- [ ] **Step 3:** `npm test && npm run build`. Expected: all pass.
- [ ] **Step 4:** `README.md`: dev, test, deploy (`npx vercel`, run by the user). **Commit** `feat: backup`.
- [ ] **Step 5:** `npm run dev`, user tries it on the phone: full story from the spec, offline reload, share a receipt to WhatsApp.
