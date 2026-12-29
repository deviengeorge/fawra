import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { buzz } from '../lib/feedback';

const HOLD_MS = 500;

/**
 * Long press. `hold(fn)` gives the handlers for one element; one finger, so one timer serves a whole list.
 * Right click and the keyboard menu key do the same. The tap that follows a hold is swallowed.
 */
export function useHold() {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fired = useRef(false);
  const from = useRef({ x: 0, y: 0 });
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => cancel, []);

  // a press on a button inside a held row is that button's, not the row's
  const inner = (e: MouseEvent) => {
    const control = (e.target as Element).closest('button, a');
    return !!control && control !== e.currentTarget;
  };

  return (fn: () => void) => {
    const fire = () => {
      cancel();
      if (fired.current) return;
      fired.current = true;
      buzz(15);
      fn();
    };
    return {
      'data-hold': true,
      onPointerDown: (e: PointerEvent) => {
        cancel();
        fired.current = false;
        if (e.button !== 0 || inner(e)) return;
        from.current = { x: e.clientX, y: e.clientY };
        timer.current = setTimeout(fire, HOLD_MS);
      },
      // a scrolling finger is not a hold
      onPointerMove: (e: PointerEvent) => {
        if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 10) cancel();
      },
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      onContextMenu: (e: MouseEvent) => {
        e.preventDefault();
        // Android sends this during a touch hold too; `fired` keeps it to once
        if (!inner(e) && (e.button === 2 || !e.button)) fire();
      },
      onClickCapture: (e: MouseEvent) => {
        if (!fired.current) return;
        fired.current = false;
        e.preventDefault();
        e.stopPropagation();
      },
    };
  };
}
