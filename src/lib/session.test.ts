import { describe, expect, it } from 'vitest';
import { apply, running, switchAlert, validatePeriods, shuffle } from './session';
import type { Period } from './types';

const p = (start: number, end: number | null, ...playerIds: string[]): Period => ({
  id: `${start}`,
  start,
  end,
  playerIds,
});

describe('apply', () => {
  it('closes the running period and opens a new one', () => {
    const next = apply([p(0, null, 'a')], ['a', 'b', 'c'], 10);
    expect(next.map((x) => [x.start, x.end])).toEqual([
      [0, 10],
      [10, null],
    ]);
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

it('shuffle keeps everyone exactly once', () => {
  const all = ['a', 'b', 'c', 'd', 'e', 'f'];
  for (const r of [0, 0.5, 0.999]) expect([...shuffle(all, () => r)].sort()).toEqual(all);
  expect(all).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
});
