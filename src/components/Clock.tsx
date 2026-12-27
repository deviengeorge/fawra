import { useEffect, useState } from 'react';
import { clock } from '../lib/format';

/** Re-renders every second; values are always derived from timestamps. */
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export const Clock = ({ ms }: { ms: number }) => <bdi className="clock">{clock(ms)}</bdi>;
