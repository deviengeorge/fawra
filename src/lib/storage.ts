import type { Data } from './types';

const KEY = 'ps-room';
export const emptyData = (): Data => ({ version: 2, players: [], rooms: [], sessions: [] });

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
  actual: (v) => v === undefined || money(v),
  paidIds: (v) => v === undefined || list(str)(v),
});
const data = obj({
  version: (v) => v === 1 || v === 2,
  players: list(player),
  rooms: list(room),
  sessions: list(session),
});

export function parseBackup(json: string): Data {
  const value: unknown = JSON.parse(json);
  if (!data(value)) throw new Error('invalid backup');
  // v1 to v2 only added optional session fields
  return { ...(value as Data), version: 2 };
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
