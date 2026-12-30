export type Player = { id: string; name: string; phone?: string };
export type Item = { id: string; name: string; price: number };
export type Room = { id: string; name: string; singlePrice: number; multiPrice: number; items: Item[] };
export type Period = { id: string; start: number; end: number | null; playerIds: string[] };
export type Order = { id: string; playerId: string; name: string; price: number };
export type Match = { id: string; winnerIds: string[]; loserIds: string[]; goals: [number, number] };
export type Session = {
  id: string;
  room: Room;
  players: Player[];
  periods: Period[];
  orders: Order[];
  status: 'open' | 'paid';
  createdAt: number;
  /** What the shop really charged, when it differs from the clock. */
  actual?: number;
  /** Players who already handed over their money. */
  paidIds?: string[];
  matches?: Match[];
  /** Who plays next, in order, from the last draw. */
  queue?: string[];
  /** Who paid the shop for everyone: the others owe them. */
  payerId?: string;
  /** What a player said they can spend tonight, by player id. */
  budgets?: Record<string, number>;
  /** Name of whoever started it, kept when it moves to another phone. */
  startedBy?: string;
  /** Id of the link waiting for another phone to take it. */
  transfer?: string;
};
export type Data = {
  version: 8;
  players: Player[];
  rooms: Room[];
  sessions: Session[];
  /** InstaPay address or wallet number people send their share to. */
  payTo?: string;
  /** The owner of this phone. */
  myName?: string;
};
export type Mode = 'single' | 'multi';
