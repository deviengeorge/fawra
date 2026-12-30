import type { Data, Player, Room, Session } from '../types';
import { uid } from '../uid';

/** Changes to the saved data as a whole. Each returns a function for `update`. */
type Change = (d: Data) => Data;

/** Copies the room: later price or menu edits never change this session. */
export const newSession = (room: Room, now: number, startedBy?: string): Session => ({
  id: uid(),
  room: structuredClone(room),
  players: [],
  periods: [],
  orders: [],
  status: 'open',
  createdAt: now,
  startedBy,
});

export const addSession =
  (session: Session): Change =>
  (d) => ({ ...d, sessions: [...d.sessions, session] });

export const deleteSession =
  (id: string): Change =>
  (d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) });

export const addPlayer =
  (player: Player): Change =>
  (d) => ({ ...d, players: [...d.players, player] });

/** The open session follows the fix; paid ones stay as they were. */
export const updatePlayer =
  (player: Player): Change =>
  (d) => {
    const swap = (p: Player) => (p.id === player.id ? player : p);
    return {
      ...d,
      players: d.players.map(swap),
      sessions: d.sessions.map((s) => (s.status === 'open' ? { ...s, players: s.players.map(swap) } : s)),
    };
  };

export const deletePlayer =
  (id: string): Change =>
  (d) => ({ ...d, players: d.players.filter((p) => p.id !== id) });

export const saveRoom =
  (room: Room): Change =>
  (d) => ({
    ...d,
    rooms: d.rooms.some((r) => r.id === room.id)
      ? d.rooms.map((r) => (r.id === room.id ? room : r))
      : [...d.rooms, room],
  });

export const setMyName =
  (myName: string): Change =>
  (d) => ({ ...d, myName: myName.trim() || undefined });

/** Marks the session as waiting on a link, or takes the mark away. */
export const setTransfer =
  (id: string, transfer: string | undefined): Change =>
  (d) => ({ ...d, sessions: d.sessions.map((s) => (s.id === id ? { ...s, transfer } : s)) });

/** Takes in a session from another phone, with the friends this phone does not know yet. */
export const receiveSession =
  (session: Session): Change =>
  (d) => {
    const unknown = session.players.filter((p) => !d.players.some((x) => x.id === p.id || x.name === p.name));
    return { ...d, players: [...d.players, ...unknown], sessions: [...d.sessions, session] };
  };

export const deleteRoom =
  (id: string): Change =>
  (d) => ({ ...d, rooms: d.rooms.filter((r) => r.id !== id) });

export const setPayTo =
  (payTo: string): Change =>
  (d) => ({ ...d, payTo: payTo.trim() || undefined });
