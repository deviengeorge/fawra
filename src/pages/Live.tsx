import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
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
import { ActionBar } from '../components/ActionBar';
import { MatchTab } from '../components/MatchTab';
import { OrdersTab } from '../components/OrdersTab';
import { Shuffle } from '../components/Shuffle';
import { useSheet } from '../components/useSheet';
import { useStop } from '../components/useStop';
import { cue } from '../lib/feedback';
import { MODE } from '../lib/format';
import { computeBill, modeOf } from '../lib/money';
import { apply, forgotten, newOrder, running, switchAlert } from '../lib/session';
import type { Order, Player, Session } from '../lib/types';
import { uid } from '../lib/uid';
import { useStore } from '../store';

const ALERTS = { single: 'قول للستاف يشغّل سنجل', multi: 'قول للستاف يحوّل مالتي', stop: 'قول للستاف يوقف العداد' };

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
  const changed = draft.length !== current.length || draft.some((id) => !current.includes(id));
  const patch = (fn: (s: Session) => Session) => updateSession(session.id, fn);

  const commit = (ids: string[]) => {
    // whole seconds, so hand-edited times line up with recorded ones
    const at = Math.floor(Date.now() / 1000) * 1000;
    patch((s) => ({ ...s, periods: apply(s.periods, ids, at) }));
    clock.forget();
    const kind = switchAlert(current.length, ids.length);
    // a mode switch mid-match, else a whistle for kick-off and substitutions
    cue(kind && current.length ? 'alarm' : 'kickoff');
    const joined = ids.filter((id) => !current.includes(id));
    const left = current.filter((id) => !ids.includes(id));
    if (kind) setAlert({ text: ALERTS[kind], subs: { in: names(joined), out: names(left) } });
  };

  const join = (...players: Player[]) => {
    cue('kickoff');
    patch((s) => ({ ...s, players: [...s.players, ...players.map((p) => ({ ...p }))] }));
  };

  const createAndJoin = (value: string) => {
    const existing = data.players.find((p) => p.name === value);
    const player = existing ?? { id: uid(), name: value };
    if (!existing) update((d) => ({ ...d, players: [...d.players, player] }));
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

  const addOrders = (...orders: Order[]) => {
    cue('click');
    patch((s) => ({ ...s, orders: [...s.orders, ...orders] }));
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
            {current.length ? `شغال ${MODE[modeOf(current.length)]}` : 'واقف'}
          </span>
        </div>
        <div className="time">
          <Clock ms={bill.roomSingleMs + bill.roomMultiMs} />
        </div>
      </header>

      {forgotten(session.periods, now) && (
        <p className="error" role="alert">
          العداد شغال بقاله أكتر من 3 ساعات، نسيتوه؟
        </p>
      )}

      <button className="ghost small" onClick={() => open('prices')}>
        سنجل {session.room.singlePrice} ج · مالتي {session.room.multiPrice} ج · عدّل
      </button>

      {session.players.length === 0 ? (
        <Empty icon="players" title="الروم فاضية">
          <p className="muted">ضيف اللي معاك، وبعدين نزّلهم الملعب.</p>
          {crew.length > 0 && (
            <button className="go w-full" onClick={() => join(...crew)}>
              نفس شلة المرة اللي فاتت: {crew.map((p) => p.name).join('، ')}
            </button>
          )}
          <button className={crew.length ? 'ghost w-full' : 'go w-full'} onClick={() => open('join')}>
            + ضيف للروم
          </button>
        </Empty>
      ) : (
        <>
          <div className="tabs">
            <button aria-pressed={tab === 'match'} onClick={() => setTab('match')}>
              الماتش <bdi>{picked}</bdi>
            </button>
            <button aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>
              الطلبات{' '}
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
            onAdd={addOrders}
            patch={patch}
          />
        </>
      )}
      <div className="stack mt-6">
        {!(current.length > 0 && !changed) && <button onClick={toCheck}>الحساب</button>}
        <button className="ghost" onClick={() => open('discard')}>
          إلغاء القعدة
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
              patch((s) => ({ ...s, room: { ...s.room, singlePrice, multiPrice } }));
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
            onAdd={(playerId) => addOrders(newOrder(playerId, ordering))}
            onRemove={(id) => patch((s) => ({ ...s, orders: s.orders.filter((o) => o.id !== id) }))}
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
            onAdd={(item) => addOrders(newOrder(menuLine.id, item))}
            onClose={close}
          />
        )}
      </Sheets>
      <Sheets>
        {sheet === 'shuffle' && (
          <Dialog title="القرعة" onClose={close}>
            <Shuffle
              players={session.players}
              onClose={close}
              onApply={(playing, waiting) => {
                // only lines them up: the clock still starts from the button
                setDraft(playing);
                patch((s) => ({ ...s, queue: waiting }));
                close();
              }}
            />
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {sheet === 'score' && (
          <Dialog title="مين كسب؟" onClose={close}>
            <MatchForm
              players={session.players.filter((p) => current.includes(p.id))}
              onSave={(winnerIds, loserIds, goals) => {
                cue('cheer');
                patch((s) => ({ ...s, matches: [...(s.matches ?? []), { id: uid(), winnerIds, loserIds, goals }] }));
                close();
              }}
            />
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {sheet === 'discard' && (
          <Confirm
            title="تلغي القعدة وتمسحها؟"
            yes="امسح القعدة"
            onClose={close}
            onYes={() => update((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== session.id) }))}
          />
        )}
      </Sheets>
    </>
  );
}
