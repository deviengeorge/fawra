import type { Data, Session } from './types';

export const KEY = 'ps-room';
export const emptyData = (): Data => ({ version: 8, players: [], rooms: [], sessions: [] });

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const money: Check = (v) => Number.isInteger(v) && (v as number) >= 0;
const time: Check = (v) => Number.isInteger(v);
const list =
  (c: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(c);
const obj =
  (shape: Record<string, Check>): Check =>
  (v) =>
    typeof v === 'object' &&
    v !== null &&
    Object.entries(shape).every(([k, c]) => c((v as Record<string, unknown>)[k]));

const moneyBy: Check = (v) => typeof v === 'object' && v !== null && Object.values(v).every(money);

const player = obj({ id: str, name: str, phone: (v) => v === undefined || str(v) });
const item = obj({ id: str, name: str, price: money });
const room = obj({ id: str, name: str, singlePrice: money, multiPrice: money, items: list(item) });
const match = obj({
  id: str,
  winnerIds: list(str),
  loserIds: list(str),
  goals: (v) => Array.isArray(v) && v.length === 2 && v.every(money),
});
const session = obj({
  id: str,
  room,
  players: list(player),
  periods: list(obj({ id: str, start: time, end: (v) => v === null || time(v), playerIds: list(str) })),
  orders: list(obj({ id: str, playerId: str, name: str, price: money })),
  status: (v) => v === 'open' || v === 'paid',
  createdAt: time,
  actual: (v) => v === undefined || money(v),
  paidIds: (v) => v === undefined || list(str)(v),
  matches: (v) => v === undefined || list(match)(v),
  queue: (v) => v === undefined || list(str)(v),
  payerId: (v) => v === undefined || str(v),
  budgets: (v) => v === undefined || moneyBy(v),
  startedBy: (v) => v === undefined || str(v),
  transfer: (v) => v === undefined || str(v),
});
const data = obj({
  version: (v) => v === 1 || v === 2 || v === 3 || v === 4 || v === 5 || v === 6 || v === 7 || v === 8,
  players: list(player),
  rooms: list(room),
  sessions: list(session),
  payTo: (v) => v === undefined || str(v),
  myName: (v) => v === undefined || str(v),
});

/** A session received from another phone. */
export function parseSession(value: unknown): Session {
  if (!session(value)) throw new Error('invalid session');
  return value as Session;
}

export function parseBackup(json: string): Data {
  const value: unknown = JSON.parse(json);
  if (!data(value)) throw new Error('invalid backup');
  // v2 to v8 only added optional fields
  return { ...(value as Data), version: 8 };
}

export function load(): Data {
  const raw = localStorage.getItem(KEY);
  if (!raw) return emptyData();
  try {
    return parseBackup(raw);
  } catch {
    try {
      localStorage.setItem(`${KEY}-broken`, raw); // keep it recoverable
    } catch {
      // no room for the copy: still start the app
    }
    return emptyData();
  }
}

/** False when the phone refused, usually because its storage is full. */
export function save(d: Data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}
