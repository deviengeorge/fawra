import type { Match } from './types';

/** الكوز: whoever took the most goals in the matches they lost. Ties share it. */
export function kooz(matches: Match[]) {
  const taken = new Map<string, number>();
  for (const m of matches) for (const id of m.loserIds) taken.set(id, (taken.get(id) ?? 0) + m.goals[0]);
  const goals = Math.max(0, ...taken.values());
  return { ids: [...taken].filter(([, n]) => n === goals).map(([id]) => id), goals };
}
