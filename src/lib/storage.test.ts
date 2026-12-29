import { expect, it } from 'vitest';
import { emptyData, parseBackup } from './storage';

it('accepts its own export', () => {
  expect(parseBackup(JSON.stringify(emptyData()))).toEqual(emptyData());
});

it.each([
  'nope',
  '{}',
  '{"version":8,"players":[],"rooms":[],"sessions":[]}',
  '{"version":1,"players":[{"id":1}],"rooms":[],"sessions":[]}',
  '{"version":1,"players":[],"rooms":[{"id":"r","name":"R","singlePrice":"5","multiPrice":1,"items":[]}],"sessions":[]}',
  '{"version":1,"players":[],"rooms":[],"sessions":[{}]}',
])('rejects %s', (bad) => expect(() => parseBackup(bad)).toThrow());

it('migrates a version 1 save', () => {
  expect(parseBackup('{"version":1,"players":[],"rooms":[],"sessions":[]}')).toEqual(emptyData());
});
