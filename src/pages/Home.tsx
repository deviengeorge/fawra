import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Avatar } from '../components/Avatar';
import { Clock, useNow } from '../components/Clock';
import { Icon } from '../components/Icon';
import { useHold } from '../components/useHold';
import { MODE } from '../lib/format';
import { debts } from '../lib/debts';
import { cue, isMuted, setMuted } from '../lib/feedback';
import { computeBill, modeOf } from '../lib/money';
import { forgotten, running } from '../lib/session';
import { BACKUP_KEY, homeStats, needsBackup } from '../lib/stats';
import { uid } from '../lib/uid';
import type { Room, Session } from '../lib/types';
import { useStore } from '../store';

export function Home() {
  const { data, update } = useStore();
  const navigate = useNavigate();
  const hold = useHold();
  const [muted, showMuted] = useState(isMuted);
  const toggleSound = () => {
    setMuted(!muted);
    showMuted(!muted);
    if (muted) cue('click'); // hear that it is back
  };
  const open = data.sessions.find((s) => s.status === 'open');
  const stats = homeStats(data.sessions, Date.now());
  const owed = debts(data.sessions).reduce((sum, d) => sum + d.total, 0);

  const start = (room: Room) => {
    const session = {
      id: uid(),
      room: structuredClone(room),
      players: [],
      periods: [],
      orders: [],
      status: 'open' as const,
      createdAt: Date.now(),
    };
    update((d) => ({ ...d, sessions: [...d.sessions, session] }));
    navigate('/session');
  };

  return (
    <>
      <header className="appbar">
        <h1 className="flex items-center gap-3">
          <img className="size-12 rounded-btn ring-1 ring-line" src="/icon.svg" alt="" />
          فورة
        </h1>
        <div className="flex gap-2">
          <button aria-label="الصوت والاهتزاز" aria-pressed={!muted} onClick={toggleSound}>
            <Icon name={muted ? 'mute' : 'sound'} />
          </button>
          <Link to="/settings" aria-label="احفظ نسخة">
            <Icon name="backup" />
          </Link>
        </div>
      </header>
      <p className="muted">كل واحد يدفع على قد ما لعب.</p>
      {open ? (
        <LiveWidget session={open} />
      ) : (
        <>
          <h2>إنتو في أنهي روم؟</h2>
          {data.rooms.length === 0 && (
            <Link className="card next" to="/rooms">
              ضيف أول روم <Icon name="next" />
            </Link>
          )}
          <div className="carousel">
            {data.rooms.map((room) => (
              <button
                key={room.id}
                className="card fixture"
                onClick={() => start(room)}
                {...hold(() => navigate(`/rooms?sheet=room&of=${room.id}`))}
              >
                <strong>{room.name}</strong>
                <span className="chips col-start-1">
                  <span>
                    سنجل <b>{room.singlePrice} ج</b>
                  </span>
                  <span>
                    مالتي <b>{room.multiPrice} ج</b>
                  </span>
                </span>
                <span className="kickoff">
                  <Icon name="kickoff" />
                  ابدأ
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {owed > 0 && (
        <Link className="card next mt-2" to="/history">
          لسه ما اتدفعش: {owed} ج <Icon name="next" />
        </Link>
      )}
      {needsBackup(data.sessions, Number(localStorage.getItem(BACKUP_KEY))) && (
        <Link className="card next mt-2" to="/settings">
          القعدات دي على الموبايل ده بس، احفظ نسخة <Icon name="next" />
        </Link>
      )}
      {stats && (
        <div className="tiles mt-2">
          <Link className="card" to="/history">
            <span className="meta">مصاريف الشلة الشهر ده</span>
            <strong>{stats.spent} ج</strong>
          </Link>
          {stats.top && (
            <Link className="card" to="/players">
              <span className="meta">أكتر واحد لعب</span>
              <strong>
                <Avatar id={stats.top.id} /> {stats.top.name}
              </strong>
            </Link>
          )}
        </div>
      )}
    </>
  );
}

function LiveWidget({ session }: { session: Session }) {
  const ids = running(session.periods)?.playerIds ?? [];
  const now = useNow(ids.length > 0);
  const bill = computeBill(session, now);
  return (
    <Link className="card big widget" to="/session">
      <span className={`badge ${ids.length ? modeOf(ids.length) : ''}`}>
        {ids.length ? `شغال ${MODE[modeOf(ids.length)]}` : 'واقف'}
      </span>
      <div className="row">
        <strong>{session.room.name}</strong>
        <Clock ms={bill.roomSingleMs + bill.roomMultiMs} />
      </div>
      <div className="row">
        <span className="flex gap-1">
          {ids.map((id) => (
            <Avatar key={id} id={id} />
          ))}
        </span>
        <b className="money">{bill.roomCheck} ج</b>
      </div>
      <span>
        {!ids.length && session.periods.length > 0
          ? 'العداد واقف، حاسبوا أو كمّلوا'
          : `${forgotten(session.periods, now) ? 'نسيتوا العداد؟ ' : ''}كمّل الماتش`}
      </span>
    </Link>
  );
}
