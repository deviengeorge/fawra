import { Avatar } from '../components/Avatar';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Clock, useNow } from '../components/Clock';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { Empty } from '../components/Empty';
import { MatchForm, MatchList } from '../components/Matches';
import { OrderLog } from '../components/OrderLog';
import { PlayerChip } from '../components/PlayerChip';
import { Shuffle } from '../components/Shuffle';
import { useHold } from '../components/useHold';
import { cue } from '../lib/feedback';
import { duration, MODE } from '../lib/format';
import { waLink } from '../lib/share';
import { playerText } from '../lib/summary';
import { computeBill, modeOf, type BillLine } from '../lib/money';
import { apply, forgotten, running, switchAlert } from '../lib/session';
import type { Item, Order, Period, Player, Session } from '../lib/types';
import { uid } from '../lib/uid';
import { useStore } from '../store';

const ALERTS = { single: 'قول للستاف يشغّل سنجل', multi: 'قول للستاف يحوّل مالتي', stop: 'قول للستاف يوقف العداد' };

export function Live() {
  const session = useStore().data.sessions.find((s) => s.status === 'open');
  return session ? <Board session={session} /> : <Navigate to="/" replace />;
}

function Board({ session }: { session: Session }) {
  const { data, update, updateSession } = useStore();
  const navigate = useNavigate();
  const now = useNow();
  const current = running(session.periods)?.playerIds ?? [];
  const [draft, setDraft] = useState<string[]>(current);
  const [shake, setShake] = useState({ id: '', n: 0 });
  const [alert, setAlert] = useState<{ text: string; subs: { in: string[]; out: string[] } } | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [ordering, setOrdering] = useState<Item | null>(null);
  const [custom, setCustom] = useState<{ name: string; price: string } | null>(null);
  const [prices, setPrices] = useState<{ single: string; multi: string } | null>(null);
  const [beforeStop, setBeforeStop] = useState<Period[] | null>(null);
  const [removed, setRemoved] = useState<Order | null>(null);
  const [scoring, setScoring] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [tab, setTab] = useState<'match' | 'orders'>('match');

  const hold = useHold();
  const [menu, setMenu] = useState('');
  const [round, setRound] = useState<{ name: string; ids: string[] } | null>(null);
  const [holdHint, setHoldHint] = useState(false);
  const bill = computeBill(session, now);
  const changed = draft.length !== current.length || draft.some((id) => !current.includes(id));
  // while the match runs and nothing is pending, the check sits in the thumb bar
  const checkInBar = current.length > 0 && !changed;
  // the shop's number covers only what was played and ordered when it was typed
  const patch = (fn: (s: Session) => Session) =>
    updateSession(session.id, (s) => {
      const next = fn(s);
      return next.periods === s.periods && next.orders === s.orders ? next : { ...next, actual: undefined };
    });

  const tap = (id: string) => {
    if (draft.includes(id)) setDraft(draft.filter((x) => x !== id));
    else if (draft.length < 4) setDraft([...draft, id]);
    else setShake({ id, n: shake.n + 1 });
  };

  const commit = (ids: string[]) => {
    // whole seconds, so hand-edited times line up with recorded ones
    const at = Math.floor(Date.now() / 1000) * 1000;
    patch((s) => ({ ...s, periods: apply(s.periods, ids, at) }));
    setBeforeStop(null);
    const kind = switchAlert(current.length, ids.length);
    const names = (list: string[], not: string[]) =>
      session.players.filter((p) => list.includes(p.id) && !not.includes(p.id)).map((p) => p.name);
    // full time, a mode switch mid-match, else a whistle for kick-off and substitutions
    cue(!ids.length ? 'fulltime' : kind && current.length ? 'alarm' : 'kickoff');
    if (kind) setAlert({ text: ALERTS[kind], subs: { in: names(ids, current), out: names(current, ids) } });
  };

  const join = (...players: Player[]) => {
    cue('kickoff');
    patch((s) => ({ ...s, players: [...s.players, ...players.map((p) => ({ ...p }))] }));
  };

  const createAndJoin = (e: FormEvent) => {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    const existing = data.players.find((p) => p.name === value);
    const player = existing ?? { id: uid(), name: value };
    if (!existing) update((d) => ({ ...d, players: [...d.players, player] }));
    if (!session.players.some((p) => p.id === player.id)) join(player);
    setName('');
  };

  const savePrices = (e: FormEvent) => {
    e.preventDefault();
    patch((s) => ({
      ...s,
      room: { ...s.room, singlePrice: Number(prices!.single), multiPrice: Number(prices!.multi) },
    }));
    setPrices(null);
  };

  const stop = () => {
    const before = session.periods;
    setDraft([]);
    commit([]);
    setBeforeStop(before);
  };

  // as if stop was never pressed: the clock also counts the seconds in between
  const undoStop = () => {
    const before = beforeStop!;
    const ids = running(before)!.playerIds;
    patch((s) => ({ ...s, periods: before }));
    setDraft(ids);
    setBeforeStop(null);
    cue('alarm');
    setAlert({ text: ALERTS[modeOf(ids.length)], subs: { in: [], out: [] } });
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

  const menuLine = bill.lines.find((l) => l.id === menu);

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
          holding={hold(() => setMenu(line.id))}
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

      <button
        className="ghost small"
        onClick={() => setPrices({ single: String(session.room.singlePrice), multi: String(session.room.multiPrice) })}
      >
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
          <button className={crew.length ? 'ghost w-full' : 'go w-full'} onClick={() => setAdding(true)}>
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
                <button className="chip add" onClick={() => setAdding(true)}>
                  + ضيف للروم
                </button>
              </div>
              {queue.length > 0 && (
                <p className="muted">الدور: {queue.map((l, i) => `${i + 1}. ${l.name}`).join('، ')}</p>
              )}
              <p className="muted">دوس مطوّل على زبون للاختصارات</p>
              {session.players.length > 1 && (
                <button className="ghost" onClick={() => setShuffling(true)}>
                  قرعة: مين يلعب؟
                </button>
              )}
              {(current.length > 1 || !!session.matches?.length) && <h2>الماتشات</h2>}
              {current.length > 1 && (
                <button className="ghost" onClick={() => setScoring(true)}>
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
                    onClick={() => setOrdering(item)}
                    {...hold(() => buyRound(item))}
                  >
                    {item.name} <span className="text-soft">{item.price} ج</span>
                  </button>
                ))}
                <button className="ghost" onClick={() => setCustom({ name: '', price: '' })}>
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
        <button className="ghost" onClick={() => setDiscarding(true)}>
          إلغاء القعدة
        </button>
      </div>

      <AnimatePresence>
        {(changed || current.length > 0 || beforeStop) && (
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
            {beforeStop && !changed && (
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
        {prices && (
          <Dialog title="أسعار القعدة دي" onClose={() => setPrices(null)}>
            <form onSubmit={savePrices}>
              {(['single', 'multi'] as const).map((mode) => (
                <label key={mode}>
                  سعر ال{MODE[mode]} في الساعة
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    required
                    value={prices[mode]}
                    onChange={(e) => setPrices({ ...prices, [mode]: e.target.value })}
                  />
                </label>
              ))}
              <button>احفظ</button>
            </form>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {adding && (
          <Dialog title="مين في الروم؟" onClose={() => setAdding(false)}>
            <div className="items">
              {outside.map((p) => (
                <button key={p.id} className="ghost" onClick={() => join(p)}>
                  <Avatar id={p.id} />+ {p.name}
                </button>
              ))}
            </div>
            <form className="row" onSubmit={createAndJoin}>
              <input
                className="flex-1"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم جديد"
                aria-label="اسم جديد"
              />
              <button>ضيف</button>
            </form>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {custom && (
          <Dialog title="طلب مش في المنيو" onClose={() => setCustom(null)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setOrdering({ id: uid(), name: custom.name.trim(), price: Number(custom.price) });
                setCustom(null);
              }}
            >
              <label>
                الصنف
                <input
                  required
                  pattern=".*\S.*"
                  value={custom.name}
                  onChange={(e) => setCustom({ ...custom, name: e.target.value })}
                />
              </label>
              <label>
                السعر
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  required
                  value={custom.price}
                  onChange={(e) => setCustom({ ...custom, price: e.target.value })}
                />
              </label>
              <button>اختار مين أخده</button>
            </form>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {ordering && (
          <Dialog title={`مين أخد ${ordering.name}؟`} onClose={() => setOrdering(null)}>
            <div className="items">
              {session.players.map((p) => {
                const taken = session.orders.filter((o) => o.playerId === p.id && o.name === ordering.name);
                const count = taken.length;
                return (
                  <span className="flex gap-1" role="group" aria-label={p.name} key={p.id}>
                    <button className={count ? 'toggle on' : 'ghost'} onClick={() => addOrder(p.id, ordering)}>
                      <Avatar id={p.id} />
                      {p.name}
                      {count > 0 && (
                        <bdi key={count} className="bump">
                          ×{count}
                        </bdi>
                      )}
                    </button>
                    {count > 0 && (
                      <button
                        className="ghost w-tap px-0"
                        aria-label="شيل واحد"
                        onClick={() =>
                          patch((s) => ({ ...s, orders: s.orders.filter((o) => o.id !== taken[count - 1].id) }))
                        }
                      >
                        −
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
            <button onClick={() => setOrdering(null)}>تمام</button>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {alert && (
          <Dialog title={alert.text}>
            {(['in', 'out'] as const).map(
              (way) =>
                alert.subs[way].length > 0 && (
                  <p className={`subline ${way}`} key={way}>
                    <Icon name={way} />
                    {way === 'in' ? 'داخل' : 'خارج'}: <b>{alert.subs[way].join('، ')}</b>
                  </p>
                ),
            )}
            <button onClick={() => setAlert(null)}>تمام، قولتله</button>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {menuLine && (
          <Dialog title={menuLine.name} onClose={() => setMenu('')}>
            <p>
              {duration(menuLine.singleMs + menuLine.multiMs)} لعب · عليه <b>{menuLine.total} ج</b> لحد دلوقتي
            </p>
            <div className="grid2">
              {session.room.items.map((item) => {
                const n = menuLine.items.filter((o) => o.name === item.name).length;
                return (
                  <button
                    key={item.id}
                    className={n ? 'toggle on' : 'ghost'}
                    onClick={() => addOrder(menuLine.id, item)}
                  >
                    {item.name}
                    {n > 0 && (
                      <bdi key={n} className="bump">
                        ×{n}
                      </bdi>
                    )}
                  </button>
                );
              })}
            </div>
            <a
              className="button"
              target="_blank"
              rel="noopener"
              href={waLink(
                data.players.find((p) => p.id === menuLine.id)?.phone,
                playerText(session, menuLine, current.length > 0, false, data.payTo),
              )}
            >
              ابعتله واتساب
            </a>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {shuffling && (
          <Dialog title="القرعة" onClose={() => setShuffling(false)}>
            <Shuffle
              players={session.players}
              onClose={() => setShuffling(false)}
              onApply={(playing, waiting) => {
                // only lines them up: the clock still starts from the button
                setDraft(playing);
                patch((s) => ({ ...s, queue: waiting }));
                setShuffling(false);
              }}
            />
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {scoring && (
          <Dialog title="مين كسب؟" onClose={() => setScoring(false)}>
            <MatchForm
              players={session.players.filter((p) => current.includes(p.id))}
              onSave={(winnerIds, loserIds, goals) => {
                cue('cheer');
                patch((s) => ({ ...s, matches: [...(s.matches ?? []), { id: uid(), winnerIds, loserIds, goals }] }));
                setScoring(false);
              }}
            />
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {discarding && (
          <Confirm
            title="تلغي القعدة وتمسحها؟"
            yes="امسح القعدة"
            onClose={() => setDiscarding(false)}
            onYes={() => update((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== session.id) }))}
          />
        )}
      </Sheets>
    </>
  );
}
