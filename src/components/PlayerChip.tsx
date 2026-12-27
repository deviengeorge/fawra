import { Avatar } from './Avatar';
import { motion } from 'motion/react';
import type { BillLine } from '../lib/money';
import { Clock } from './Clock';
import { Icon } from './Icon';

type Props = { line: BillLine; selected: boolean; playing: boolean; shake: number; change?: 'in' | 'out'; onTap: () => void };

export function PlayerChip({ line, selected, playing, shake, change, onTap }: Props) {
  return (
    <motion.button
      key={shake}
      className={`chip${selected ? ' selected' : ''}${playing ? ' playing' : ''}`}
      aria-pressed={selected}
      animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
      onClick={onTap}
    >
      <Avatar id={line.id} />
      <strong>{line.name}</strong>
      {change && (
        <span className={`sub ${change}`}><Icon name={change} />{change === 'in' ? 'داخل' : 'خارج'}</span>
      )}
      <Clock ms={line.singleMs + line.multiMs} />
      <small>{line.total} ج</small>
    </motion.button>
  );
}
