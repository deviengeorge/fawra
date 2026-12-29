import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { t } from '../i18n';
import { modeOf } from '../lib/money';
import { useHold } from './useHold';

type Props = {
  picked: number;
  running: boolean;
  /** The picked players differ from the ones the clock is running for. */
  changed: boolean;
  canUndo: boolean;
  onApply: () => void;
  onUndo: () => void;
  onStop: () => void;
  onCheck: () => void;
};

/** The thumb bar: start, switch, stop, take a stop back. */
export function ActionBar({ picked, running, changed, canUndo, onApply, onUndo, onStop, onCheck }: Props) {
  const hold = useHold();
  const [holdHint, setHoldHint] = useState(false);
  const stop = () => {
    setHoldHint(false);
    onStop();
  };

  return (
    <AnimatePresence>
      {(changed || running || canUndo) && (
        <motion.div className="actions" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '250%' }}>
          {holdHint && running && (
            <p className="hint" role="status">
              {t('actions.holdToStop')}
            </p>
          )}
          {!running && picked > 0 && (
            <p className="hint" role="status">
              {t('actions.notStarted')}
            </p>
          )}
          {changed && picked > 0 && (
            <motion.button className="go" initial={{ y: 30 }} animate={{ y: 0 }} onClick={onApply}>
              {t(running ? 'actions.apply' : 'actions.start', { mode: t(`mode.${modeOf(picked)}`) })}
            </motion.button>
          )}
          {canUndo && !changed && (
            <button className="go" onClick={onUndo}>
              {t('clock.undo')}
            </button>
          )}
          {/* while the match runs and nothing is pending, the check sits here */}
          {running && !changed && (
            <button className="go" onClick={onCheck}>
              {t('actions.check')}
            </button>
          )}
          {running && (
            <button
              className="danger hold"
              {...hold(stop)}
              // a keyboard press has no finger to hold down, so it stops at once
              onClick={(e) => (e.detail ? setHoldHint(true) : stop())}
            >
              {t('actions.stop')}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
