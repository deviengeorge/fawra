import { useEffect, useState } from 'react';
import { clock } from '../lib/format';

/** Re-renders every second while `ticking`; values are always derived from timestamps. */
export function useNow(ticking: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!ticking) return;
    const tick = () => setNow(Date.now());
    // catch up at once: the clock may have been stopped for a while
    const first = setTimeout(tick);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [ticking]);
  return now;
}

export const Clock = ({ ms }: { ms: number }) => <bdi className="clock">{clock(ms)}</bdi>;
