import { t } from '../i18n';
import { Avatar } from './Avatar';
import { motion } from 'motion/react';
import { budgetLevel, type BillLine } from '../lib/money';
import { Clock } from './Clock';
import { Count } from './Count';
import { Icon } from './Icon';
import type { useHold } from './useHold';

type Props = {
  line: BillLine;
  selected: boolean;
  playing: boolean;
  shake: number;
  budget?: number;
  change?: 'in' | 'out';
  onTap: () => void;
  holding: ReturnType<ReturnType<typeof useHold>>;
};

export function PlayerChip({ line, selected, playing, shake, budget, change, onTap, holding }: Props) {
  // never played: just a name, so a full bench does not push orders off screen
  const idle = !selected && !change && line.singleMs + line.multiMs === 0 && line.total === 0;
  const level = budgetLevel(line.total, budget);
  return (
    <motion.button
      key={shake}
      className={`chip${selected ? ' selected' : ''}${playing ? ' playing' : ''}${idle ? ' compact' : ''}`}
      aria-pressed={selected}
      animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
      onClick={onTap}
      {...holding}
    >
      <Avatar id={line.id} />
      <strong>{line.name}</strong>
      {change && (
        <span className={`sub ${change}`}>
          <Icon name={change} />
          {t(`common.${change}`)}
        </span>
      )}
      {level && <span className={`budget ${level}`}>{t(`budget.${level}`)}</span>}
      {!idle && <Clock ms={line.singleMs + line.multiMs} />}
      {!idle && (
        <small>
          <Count value={line.total} /> {t('egp')}
        </small>
      )}
    </motion.button>
  );
}
