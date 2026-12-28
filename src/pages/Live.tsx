import { AnimatePresence, motion } from 'motion/react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Clock, useNow } from '../components/Clock';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Icon } from '../components/Icon';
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
import { MatchForm, MatchList } from '../components/Matches';
import { OrderLog } from '../components/OrderLog';
import { PlayerChip } from '../components/PlayerChip';
import { Shuffle } from '../components/Shuffle';
import { useHold } from '../components/useHold';
import { useSheet } from '../components/useSheet';
import { useStop } from '../components/useStop';
import { cue } from '../lib/feedback';
import { MODE } from '../lib/format';
import { computeBill, modeOf, type BillLine } from '../lib/money';
import { apply, forgotten, running, switchAlert } from '../lib/session';
import type { Item, Order, Player, Session } from '../lib/types';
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
  const [shake, setShake] = useState({ id: '', n: 0 });
  const [alert, setAlert] = useState<StaffAlertInfo | null>(null);
  const [removed, setRemoved] = useState<Order | null>(null);
  // replaces the entry: switching tabs is not a step to go back through
  const [tab, setTab] = useQueryState('tab', tabs.withDefault('match').withOptions({ shallow: false }));

  // the open sheet is in the URL; the staff alert is apart because it can rise over one
  const { sheet, of, price, open, close } = useSheet();
  const clock = useStop(session);
  const hold = useHold();
  const [round, setRound] = useState<{ name: string; ids: string[] } | null>(null);
  const [holdHint, setHoldHint] = useState(false);
  const bill = computeBill(session, now);
  const changed = draft.length !== current.length || draft.some((id) => !current.includes(id));
  // while the match runs and nothing is pending, the check sits in the thumb bar
  const checkInBar = current.length > 0 && !changed;
  const patch = (fn: (s: Session) => Session) => updateSession(session.id, fn);

  const tap = (id: string) => {
    if (draft.includes(id)) setDraft(draft.filter((x) => x !== id));
    else if (draft.length < 4) setDraft([...draft, id]);
    else setShake({ id, n: shake.n + 1 });
  };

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
  const newOrder = (playerId: string, item: { name: string; price: number }) => ({
    id: uid(),
    playerId,
    name: item.name,
    price: item.price,
  });
  const addOrder = (playerId: string, item: { name: string; price: number }) => addOrders(newOrder(playerId, item));

  // one of this for everyone playing
  const buyRound = (item: Item) => {
    const orders = (current.length ? current : draft).map((playerId) => newOrder(playerId, item));
    if (!orders.length) return;
    addOrders(...orders);
    setRound({ name: item.name, ids: orders.map((o) => o.id) });
  };

  const ordering = sheet === 'order' && of !== null && price !== null ? { name: of, price } : null;
  const menuLine = bill.lines.find((l) => sheet === 'player' && l.id === of);

  const drinks = session.orders.reduce((sum, o) => sum + o.price, 0);

  const toCheck = () => navigate(`/check/${session.id}`); // looking must not stop the clock

  const idle = (id: string) =>
    !draft.includes(id) &&
    !session.periods.some((p) => p.playerIds.includes(id)) &&
    !session.orders.some((o) => o.playerId === id);

  const crew =
    data.sessions
      .filter((s) => s.id !== session.id && s.players.length > 0)
      .sort((a, b) => b.createdAt - a.createdAt)[0]
      ?.players.flatMap((p) => data.players.filter((x) => x.id === p.id)) ?? []; // current names, deleted ones left out

  const outside = data.players.filter((p) => !session.players.some((x) => x.id === p.id));
  const pitch = bill.lines.filter((l) => draft.includes(l.id));
  const bench = bill.lines.filter((l) => !draft.includes(l.id));

  const queue = (session.queue ?? []).flatMap((id) => bench.filter((l) => l.id === id));

  // shared layoutId makes a player slide between bench and pitch
  const player = (line: BillLine) => (
    <motion.div
      className="player"
      key={line.id}
      layoutId={line.id}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      <div>
        <PlayerChip
          line={line}
          selected={draft.includes(line.id)}
          playing={current.includes(line.id)}
          shake={shake.id === line.id ? shake.n : 0}
          onTap={() => tap(line.id)}
          holding={hold(() => open('player', { of: line.id }))}
          change={
            !current.length || draft.includes(line.id) === current.includes(line.id)
              ? undefined
              : draft.includes(line.id)
                ? 'in'
                : 'out'
          }
        />
      </div>
      {idle(line.id) && (
        <button
          className="ghost w-11 px-0"
          aria-label={`شيل ${line.name}`}
          onClick={() => patch((s) => ({ ...s, players: s.players.filter((p) => p.id !== line.id) }))}
        >
          <Icon name="close" />
        </button>
      )}
    </motion.div>
  );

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
              الماتش <bdi>{pitch.length}</bdi>
            </button>
            <button aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>
              الطلبات{' '}
              <bdi key={session.orders.length} className="bump">
                {session.orders.length}
              </bdi>
            </button>
          </div>

          {tab === 'match' ? (
            <>
              <h2>
                في الملعب{' '}
                <small>
                  <bdi>{pitch.length} من 4</bdi>
                </small>
              </h2>
              {pitch.length === 0 && !session.periods.length ? (
                <Empty icon="history" title="العداد لسه ما اشتغلش">
                  <p className="muted">دوس على زبون من الدكة ينزل، وبعدين دوس ابدأ.</p>
                </Empty>
              ) : (
                <div className="pitch">
                  {pitch.map(player)}
                  {pitch.length === 0 && <div className="slot">دوس على زبون من الدكة ينزل</div>}
                </div>
              )}
              <h2>على الدكة</h2>
              <div className="bench">
                {bench.map(player)}
                <button className="chip add" onClick={() => open('join')}>
                  + ضيف للروم
                </button>
              </div>
              {queue.length > 0 && (
                <p className="muted">الدور: {queue.map((l, i) => `${i + 1}. ${l.name}`).join('، ')}</p>
              )}
              <p className="muted">دوس مطوّل على زبون للاختصارات</p>
              {session.players.length > 1 && (
                <button className="ghost" onClick={() => open('shuffle')}>
                  قرعة: مين يلعب؟
                </button>
              )}
              {(current.length > 1 || !!session.matches?.length) && <h2>الماتشات</h2>}
              {current.length > 1 && (
                <button className="ghost" onClick={() => open('score')}>
                  + سجّل نتيجة
                </button>
              )}
              <MatchList
                players={session.players}
                matches={[...(session.matches ?? [])].reverse()}
                onRemove={(id) => patch((s) => ({ ...s, matches: s.matches?.filter((m) => m.id !== id) }))}
              />
            </>
          ) : (
            <>
              <h2>
                الطلبات{' '}
                {drinks > 0 && (
                  <small>
                    <bdi>{drinks} ج</bdi>
                  </small>
                )}
              </h2>
              <div className="grid2">
                {session.room.items.map((item) => (
                  <button
                    key={item.id}
                    className="ghost justify-between"
                    onClick={() => open('order', { of: item.name, price: item.price })}
                    {...hold(() => buyRound(item))}
                  >
                    {item.name} <span className="text-soft">{item.price} ج</span>
                  </button>
                ))}
                <button className="ghost" onClick={() => open('custom')}>
                  + حاجة تانية
                </button>
              </div>
              <p className="muted">دوس مطوّل على صنف علشان دور للي في الملعب</p>
              {round && round.ids.some((id) => session.orders.some((o) => o.id === id)) && (
                <button
                  className="ghost small"
                  onClick={() => {
                    patch((s) => ({ ...s, orders: s.orders.filter((o) => !round.ids.includes(o.id)) }));
                    setRound(null);
                  }}
                >
                  الغي الدور: {round.name} للي في الملعب
                </button>
              )}
              {session.orders.length === 0 && (
                <Empty icon="cup" title="لسه مفيش طلبات">
                  <p className="muted">
                    {session.room.items.length
                      ? 'دوس على صنف فوق واختار مين أخده.'
                      : 'دوس على «حاجة تانية» واكتب الصنف.'}
                  </p>
                </Empty>
              )}
              <OrderLog
                players={session.players}
                orders={session.orders}
                hold={hold}
                onAdd={(o) => addOrder(o.playerId, o)}
                onRemove={(o) => {
                  setRemoved(o);
                  patch((s) => ({ ...s, orders: s.orders.filter((x) => x.id !== o.id) }));
                }}
              />
              {removed && (
                <button
                  className="ghost small"
                  onClick={() => {
                    patch((s) => ({ ...s, orders: [...s.orders, removed] }));
                    setRemoved(null);
                  }}
                >
                  رجّع {removed.name} اللي اتمسح
                </button>
              )}
            </>
          )}
        </>
      )}
      <div className="stack mt-6">
        {!checkInBar && <button onClick={toCheck}>الحساب</button>}
        <button className="ghost" onClick={() => open('discard')}>
          إلغاء القعدة
        </button>
      </div>

      <AnimatePresence>
        {(changed || current.length > 0 || clock.canUndo) && (
          <motion.div className="actions" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '250%' }}>
            {holdHint && current.length > 0 && (
              <p className="hint" role="status">
                دوس مطوّل علشان توقف
              </p>
            )}
            {!current.length && draft.length > 0 && (
              <p className="hint" role="status">
                العداد لسه واقف، دوس ابدأ
              </p>
            )}
            {changed && draft.length > 0 && (
              <motion.button className="go" initial={{ y: 30 }} animate={{ y: 0 }} onClick={() => commit(draft)}>
                {current.length ? 'طبّق' : 'ابدأ'} {MODE[modeOf(draft.length)]}
              </motion.button>
            )}
            {clock.canUndo && !changed && (
              <button className="go" onClick={undoStop}>
                رجّع العداد
              </button>
            )}
            {checkInBar && (
              <button className="go" onClick={toCheck}>
                الحساب
              </button>
            )}
            {current.length > 0 && (
              <button
                className="danger hold"
                {...hold(() => {
                  setHoldHint(false);
                  stop();
                })}
                // a keyboard press has no finger to hold down, so it stops at once
                onClick={(e) => (e.detail ? setHoldHint(true) : stop())}
              >
                إيقاف
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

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
            onAdd={(playerId) => addOrder(playerId, ordering)}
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
            onAdd={(item) => addOrder(menuLine.id, item)}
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
