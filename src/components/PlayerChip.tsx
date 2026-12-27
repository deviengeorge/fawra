import { motion } from 'motion/react';
import type { BillLine } from '../lib/money';
import { Clock } from './Clock';

type Props = { line: BillLine; selected: boolean; playing: boolean; shake: number; onTap: () => void };

export function PlayerChip({ line, selected, playing, shake, onTap }: Props) {
  return (
    <motion.button
      layout
      key={shake}
      className={`chip${selected ? ' selected' : ''}${playing ? ' playing' : ''}`}
      aria-pressed={selected}
      animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
      whileTap={{ scale: 0.94 }}
      onClick={onTap}
    >
      <strong>{line.name}</strong>
      <Clock ms={line.singleMs + line.multiMs} />
      <small>{line.total} ج</small>
    </motion.button>
  );
}
