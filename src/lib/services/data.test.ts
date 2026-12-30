import { expect, it } from 'vitest';
import { emptyData } from '../storage';
import type { Room, Session } from '../types';
import {
  addPlayer,
  addSession,
  deletePlayer,
  deleteRoom,
  deleteSession,
  newSession,
  receiveSession,
  saveRoom,
  setPayTo,
  updatePlayer,
} from './data';

const room: Room = { id: 'r', name: 'R', singlePrice: 60, multiPrice: 90, items: [] };
const ali = { id: 'a', name: 'علي' };

it('a new session copies the room, so later price edits do not reach it', () => {
  const session = newSession(room, 5);
  expect(session).toMatchObject({ status: 'open', createdAt: 5, players: [], periods: [], orders: [] });
  expect(session.room).toEqual(room);
  expect(session.room).not.toBe(room);
  const added = addSession(session)(emptyData());
  expect(added.sessions).toEqual([session]);
  expect(deleteSession(session.id)(added).sessions).toEqual([]);
});

it('a rename follows the open session and leaves paid ones alone', () => {
  const open: Session = { ...newSession(room, 0), id: 'open', players: [ali] };
  const paid: Session = { ...open, id: 'paid', status: 'paid' };
  const data = { ...addPlayer(ali)(emptyData()), sessions: [open, paid] };
  const next = updatePlayer({ ...ali, name: 'علاء' })(data);
  expect(next.players[0].name).toBe('علاء');
  expect(next.sessions.map((s) => s.players[0].name)).toEqual(['علاء', 'علي']);
  expect(deletePlayer('a')(next).players).toEqual([]);
});

it('saveRoom adds a new room and replaces a known one', () => {
  const added = saveRoom(room)(emptyData());
  const edited = saveRoom({ ...room, name: 'S' })(added);
  expect(edited.rooms.map((r) => r.name)).toEqual(['S']);
  expect(deleteRoom('r')(edited).rooms).toEqual([]);
});

it('setPayTo trims, and blank removes it', () => {
  expect(setPayTo(' 010 ')(emptyData()).payTo).toBe('010');
  expect(setPayTo('  ')(emptyData()).payTo).toBeUndefined();
});

it('takes in a session with only the friends this phone does not know', () => {
  const session = {
    ...newSession(room, 0, 'Sara'),
    players: [
      { id: 'x', name: 'Ali' },
      { id: 'y', name: 'Omar' },
    ],
  };
  const next = receiveSession(session)({ ...emptyData(), players: [{ id: 'mine', name: 'Ali' }] });
  expect(next.players.map((p) => p.id)).toEqual(['mine', 'y']);
  expect(next.sessions).toEqual([session]);
});
