import { useState } from 'react';
import { cue } from '../lib/feedback';
import { MODE } from '../lib/format';
import { modeOf } from '../lib/money';
import { setPeriods, switchPlayers } from '../lib/services/session';
import { running } from '../lib/session';
import type { Period, Session } from '../lib/types';
import { useStore } from '../store';

/** Stopping the clock and taking it back, shared by the match and the check screens. */
export function useStop(session: Session | undefined) {
  const { updateSession } = useStore();
  const [before, setBefore] = useState<Period[] | null>(null);
  return {
    canUndo: !!before,
    /** For when the times changed some other way: the old ones are no longer "before". */
    forget: () => setBefore(null),
    /** Returns what to tell the staff. */
    stop: () => {
      // whole seconds, so hand-edited times line up with recorded ones
      const at = Math.floor(Date.now() / 1000) * 1000;
      setBefore(session!.periods);
      updateSession(session!.id, switchPlayers([], at));
      cue('fulltime');
      return 'قول للستاف يوقف العداد';
    },
    /** As if stop was never pressed: the clock also counts the seconds in between. */
    undo: () => {
      const playerIds = running(before!)!.playerIds;
      updateSession(session!.id, setPeriods(before!));
      setBefore(null);
      cue('alarm');
      return { playerIds, text: `قول للستاف يشغّل ${MODE[modeOf(playerIds.length)]}` };
    },
  };
}
