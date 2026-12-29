import { t } from '../i18n';
import { setBudget } from '../lib/services/session';
import type { Session } from '../lib/types';
import { useStore } from '../store';

/** What a player can spend tonight. Saved on the button, so half-typed numbers never set off the alarm. */
export function BudgetForm({ session, playerId }: { session: Session; playerId: string }) {
  const { updateSession } = useStore();
  const saved = session.budgets?.[playerId];
  return (
    <form
      className="row items-end"
      key={saved ?? 'none'}
      onSubmit={(e) => {
        e.preventDefault();
        const value = Number(new FormData(e.currentTarget).get('budget'));
        updateSession(session.id, setBudget(playerId, value));
      }}
    >
      <label className="flex-1">
        {t('budget.label')}
        <input name="budget" type="number" inputMode="numeric" min={0} step={1} defaultValue={saved ?? ''} />
      </label>
      <button className="ghost">{t('common.save')}</button>
    </form>
  );
}
