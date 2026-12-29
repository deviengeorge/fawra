import { t } from '../i18n';
import { Count } from './Count';

/** One money box at the top of the check: label and animated amount. */
export function Total({ label, value, wide }: { label: string; value: number; wide?: boolean }) {
  return (
    <div className={wide ? 'wide' : undefined}>
      <span>{label}</span>
      <b>
        <Count value={value} /> {t('egp')}
      </b>
    </div>
  );
}
