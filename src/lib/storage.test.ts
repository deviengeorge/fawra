import { expect, it } from 'vitest';
import { emptyData, parseBackup, parseSession } from './storage';

it('accepts its own export', () => {
  expect(parseBackup(JSON.stringify(emptyData()))).toEqual(emptyData());
});

it.each([
  'nope',
  '{}',
  '{"version":9,"players":[],"rooms":[],"sessions":[]}',
  '{"version":1,"players":[{"id":1}],"rooms":[],"sessions":[]}',
  '{"version":1,"players":[],"rooms":[{"id":"r","name":"R","singlePrice":"5","multiPrice":1,"items":[]}],"sessions":[]}',
  '{"version":1,"players":[],"rooms":[],"sessions":[{}]}',
])('rejects %s', (bad) => expect(() => parseBackup(bad)).toThrow());

it('migrates a version 1 save', () => {
  expect(parseBackup('{"version":1,"players":[],"rooms":[],"sessions":[]}')).toEqual(emptyData());
});

it('loads a version 7 save as version 8', () => {
  expect(parseBackup('{"version":7,"players":[],"rooms":[],"sessions":[]}')).toEqual(emptyData());
});

it.each([null, {}, { id: 's' }, 'text'])('refuses %j as a received session', (bad) =>
  expect(() => parseSession(bad)).toThrow(),
);
