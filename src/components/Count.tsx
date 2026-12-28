import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

/** A whole number that rolls to its new value instead of jumping. */
export function Count({ value }: { value: number }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    const controls = animate(last.current, value, {
      duration: 0.5,
      ease: 'easeOut',
      onUpdate: (v) => setShown((last.current = Math.round(v))),
    });
    return () => controls.stop();
  }, [value]);
  return <>{still ? value : shown}</>;
}
