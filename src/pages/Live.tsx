import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Clock, useNow } from '../components/Clock';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Leave } from '../components/Leave';
import { Empty } from '../components/Empty';
import {
  CustomItemDialog,
  JoinDialog,
  OrderDialog,
  PlayerMenu,
  PricesDialog,
  StaffAlert,
  type StaffAlertInfo,
} from '../components/LiveSheets';
import { MatchForm } from '../components/Matches';
import { SendButton } from '../components/Transfer';
import { ActionBar } from '../components/ActionBar';
import { MatchTab } from '../components/MatchTab';
import { OrdersTab } from '../components/OrdersTab';
import { Shuffle } from '../components/Shuffle';
import { useSheet } from '../components/useSheet';
import { useStop } from '../components/useStop';
import { cue } from '../lib/feedback';
import { t } from '../i18n';
import { budgetLevel, computeBill, modeOf } from '../lib/money';
import {
  addMatch,
  addOrders,
  addPlayers,
  removeOrders,
  setPrices,
  setQueue,
  switchPlayers,
} from '../lib/services/session';
import { forgotten, newOrder, running, switchAlert } from '../lib/session';
import type { Order, Player, Session } from '../lib/types';
import { uid } from '../lib/uid';
import { addPlayer, deleteSession } from '../lib/services/data';
import { useStore } from '../store';

export function Live() {
  const session = useStore().data.sessions.find((s) => s.status === 'open');
  return session ? <Board session={session} /> : <Leave to="/" />;
}

const tabs = parseAsStringLiteral(['match', 'orders']);

function Board({ session }: { session: Session }) {
  const { data, update, updateSession } = useStore();
  const navigate = useNavigate();
  const current = running(session.periods)?.playerIds ?? [];
  const now = useNow(current.length > 0);
  const [draft, setDraft] = useState<string[]>(current);
  const [alert, setAlert] = useState<StaffAlertInfo | null>(null);
  // replaces the entry: switching tabs is not a step to go back through
  const [tab, setTab] = useQueryState('tab', tabs.withDefault('match').withOptions({ shallow: false }));

  // the open sheet is in the URL; the staff alert is apart because it can rise over one
  const { sheet, of, price, open, close } = useSheet();
  const clock = useStop(session);
  const bill = computeBill(session, now);
  // buzz once when someone reaches their limit; those already over on arrival stay quiet
  const over = bill.lines
    .filter((l) => budgetLevel(l.total, session.budgets?.[l.id]) === 'over')
    .map((l) => l.id)
    .join();
  const wasOver = useRef(over);
  useEffect(() => {
    const before = wasOver.current.split(',');
    if (over.split(',').some((id) => id && !before.includes(id))) cue('alarm');
    wasOver.current = over;
  }, [over]);
  const changed = draft.length !== current.length || draft.some((id) => !current.includes(id));
  const patch = (fn: (s: Session) => Session) => updateSession(session.id, fn);

  const commit = (ids: string[]) => {
    // whole seconds, so hand-edited times line up with recorded ones
    const at = Math.floor(Date.now() / 1000) * 1000;
    patch(switchPlayers(ids, at));
    clock.forget();
    const kind = switchAlert(current.length, ids.length);
    // a mode switch mid-match, else a whistle for kick-off and substitutions
    cue(kind && current.length ? 'alarm' : 'kickoff');
    const joined = ids.filter((id) => !current.includes(id));
    const left = current.filter((id) => !ids.includes(id));
    if (kind) setAlert({ text: t(`staff.${kind}`), subs: { in: names(joined), out: names(left) } });
  };

  const join = (...players: Player[]) => {
    cue('kickoff');
    patch(addPlayers(...players));
  };

  const createAndJoin = (value: string) => {
    const existing = data.players.find((p) => p.name === value);
    const player = existing ?? { id: uid(), name: value };
    if (!existing) update(addPlayer(player));
    if (!session.players.some((p) => p.id === player.id)) join(player);
  };

  const names = (ids: string[]) => session.players.filter((p) => ids.includes(p.id)).map((p) => p.name);

  const stop = () => {
    setDraft([]);
    setAlert({ text: clock.stop(), subs: { in: [], out: names(current) } });
  };

  const undoStop = () => {
    const { playerIds, text } = clock.undo();
    setDraft(playerIds);
    setAlert({ text, subs: { in: [], out: [] } });
  };

  const order = (...orders: Order[]) => {
    cue('click');
    patch(addOrders(...orders));
  };

  const ordering = sheet === 'order' && of !== null && price !== null ? { name: of, price } : null;
  const menuLine = bill.lines.find((l) => sheet === 'player' && l.id === of);

  const toCheck = () => navigate(`/check/${session.id}`); // looking must not stop the clock

  const crew =
    data.sessions
      .filter((s) => s.id !== session.id && s.players.length > 0)
      .sort((a, b) => b.createdAt - a.createdAt)[0]
      ?.players.flatMap((p) => data.players.filter((x) => x.id === p.id)) ?? []; // current names, deleted ones left out

  const outside = data.players.filter((p) => !session.players.some((x) => x.id === p.id));
  const picked = bill.lines.filter((l) => draft.includes(l.id)).length;

  return (
    <>
      <header className="bug">
        <div>
          <h1>{session.room.name}</h1>
          <span className={`badge ${current.length ? modeOf(current.length) : ''}`}>
            {current.length ? t('clock.running', { mode: t(`mode.${modeOf(current.length)}`) }) : t('clock.stopped')}
          </span>
        </div>
        <div className="time">
          <Clock ms={bill.roomSingleMs + bill.roomMultiMs} />
        </div>
      </header>

      {session.startedBy && <p className="muted">{t('transfer.startedBy', { name: session.startedBy })}</p>}

      {forgotten(session.periods, now) && (
        <p className="error" role="alert">
          {t('live.forgot')}
        </p>
      )}

      <button className="ghost small" onClick={() => open('prices')}>
        {t('mode.single')} {t('money', { n: session.room.singlePrice })} · {t('mode.multi')}{' '}
        {t('money', { n: session.room.multiPrice })} · {t('common.edit')}
      </button>

      {session.players.length === 0 ? (
        <Empty icon="players" title={t('live.emptyRoom')}>
          <p className="muted">{t('live.emptyHint')}</p>
          {crew.length > 0 && (
            <button className="go w-full" onClick={() => join(...crew)}>
              {t('live.sameCrew', { names: crew.map((p) => p.name).join(t('list.comma')) })}
            </button>
          )}
          <button className={crew.length ? 'ghost w-full' : 'go w-full'} onClick={() => open('join')}>
            {t('match.addToRoom')}
          </button>
        </Empty>
      ) : (
        <>
          <div className="tabs">
            <button aria-pressed={tab === 'match'} onClick={() => setTab('match')}>
              {t('live.matchTab')} <bdi>{picked}</bdi>
            </button>
            <button aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>
              {t('orders.title')}{' '}
              <bdi key={session.orders.length} className="bump">
                {session.orders.length}
              </bdi>
            </button>
          </div>

          {tab === 'match' && (
            <MatchTab
              session={session}
              lines={bill.lines}
              draft={draft}
              current={current}
              onDraft={setDraft}
              patch={patch}
            />
          )}
          <OrdersTab
            session={session}
            shown={tab === 'orders'}
            playing={current.length ? current : draft}
            onAdd={order}
            patch={patch}
          />
        </>
      )}
      <div className="stack mt-6">
        {!(current.length > 0 && !changed) && <button onClick={toCheck}>{t('actions.check')}</button>}
        <SendButton session={session} />
        <button className="ghost danger" onClick={() => open('discard')}>
          {t('session.discard')}
        </button>
      </div>

      <ActionBar
        picked={draft.length}
        running={current.length > 0}
        changed={changed}
        canUndo={clock.canUndo}
        onApply={() => commit(draft)}
        onUndo={undoStop}
        onStop={stop}
        onCheck={toCheck}
      />

      <Sheets>
        {sheet === 'prices' && (
          <PricesDialog
            session={session}
            onSave={(singlePrice, multiPrice) => {
              patch(setPrices(singlePrice, multiPrice));
              close();
            }}
            onClose={close}
          />
        )}
      </Sheets>
      <Sheets>
        {sheet === 'join' && <JoinDialog outside={outside} onJoin={join} onCreate={createAndJoin} onClose={close} />}
      </Sheets>
      <Sheets>
        {sheet === 'custom' && (
          <CustomItemDialog
            onPick={(item) => {
              open('order', { of: item.name, price: item.price }, true);
            }}
            onClose={close}
          />
        )}
      </Sheets>
      <Sheets>
        {ordering && (
          <OrderDialog
            session={session}
            item={ordering}
            onAdd={(playerId) => order(newOrder(playerId, ordering))}
            onRemove={(id) => patch(removeOrders([id]))}
            onClose={close}
          />
        )}
      </Sheets>
      <Sheets>{alert && <StaffAlert alert={alert} onDone={() => setAlert(null)} />}</Sheets>
      <Sheets>
        {menuLine && (
          <PlayerMenu
            session={session}
            line={menuLine}
            live={current.length > 0}
            onAdd={(item) => order(newOrder(menuLine.id, item))}
            onClose={close}
          />
        )}
      </Sheets>
      <Sheets>
        {sheet === 'shuffle' && (
          <Dialog title={t('shuffle.title')} onClose={close}>
            <Shuffle
              players={session.players}
              onClose={close}
              onApply={(playing, waiting) => {
                // only lines them up: the clock still starts from the button
                setDraft(playing);
                patch(setQueue(waiting));
                close();
              }}
            />
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {sheet === 'score' && (
          <Dialog title={t('results.whoWon')} onClose={close}>
            <MatchForm
              players={session.players.filter((p) => current.includes(p.id))}
              onSave={(winnerIds, loserIds, goals) => {
                cue('cheer');
                patch(addMatch({ id: uid(), winnerIds, loserIds, goals }));
                close();
              }}
            />
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {sheet === 'discard' && (
          <Confirm
            title={t('session.discardAsk')}
            yes={t('session.delete')}
            onClose={close}
            onYes={() => update(deleteSession(session.id))}
          />
        )}
      </Sheets>
    </>
  );
}
