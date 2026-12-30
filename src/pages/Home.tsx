import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Avatar } from '../components/Avatar';
import { Clock, useNow } from '../components/Clock';
import { Sheets } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { PasteDialog } from '../components/Transfer';
import { useHold } from '../components/useHold';
import { t } from '../i18n';
import { debts } from '../lib/debts';
import { cue, isMuted, setMuted } from '../lib/feedback';
import { computeBill, modeOf } from '../lib/money';
import { forgotten, running } from '../lib/session';
import { BACKUP_KEY, homeStats, needsBackup } from '../lib/stats';
import type { Room, Session } from '../lib/types';
import { addSession, newSession } from '../lib/services/data';
import { useStore } from '../store';

export function Home() {
  const { data, update } = useStore();
  const navigate = useNavigate();
  const hold = useHold();
  const [muted, showMuted] = useState(isMuted);
  const [pasting, setPasting] = useState(false);
  const toggleSound = () => {
    setMuted(!muted);
    showMuted(!muted);
    if (muted) cue('click'); // hear that it is back
  };
  const open = data.sessions.find((s) => s.status === 'open');
  const stats = homeStats(data.sessions, Date.now());
  const owed = debts(data.sessions).reduce((sum, d) => sum + d.total, 0);

  const start = (room: Room) => {
    update(addSession(newSession(room, Date.now(), data.myName)));
    navigate('/session');
  };

  return (
    <>
      <header className="appbar">
        <h1 className="flex items-center gap-3">
          <img className="size-12 rounded-btn ring-1 ring-line" src="/icon.svg" alt="" />
          {t('app.name')}
        </h1>
        <div className="flex gap-2">
          <button aria-label={t('home.sound')} aria-pressed={!muted} onClick={toggleSound}>
            <Icon name={muted ? 'mute' : 'sound'} />
          </button>
          <Link to="/settings" aria-label={t('home.backup')}>
            <Icon name="backup" />
          </Link>
        </div>
      </header>
      <p className="muted">{t('app.tagline')}</p>
      {open ? (
        <LiveWidget session={open} />
      ) : (
        <>
          <h2>{t('home.whichRoom')}</h2>
          {data.rooms.length === 0 && (
            <Link className="card next" to="/rooms">
              {t('home.firstRoom')} <Icon name="next" />
            </Link>
          )}
          <button className="ghost" onClick={() => setPasting(true)}>
            {t('transfer.paste')}
          </button>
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
                    {t('mode.single')} <b>{t('money', { n: room.singlePrice })}</b>
                  </span>
                  <span>
                    {t('mode.multi')} <b>{t('money', { n: room.multiPrice })}</b>
                  </span>
                </span>
                <span className="kickoff">
                  <Icon name="kickoff" />
                  {t('home.start')}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {owed > 0 && (
        <Link className="card next mt-2" to="/history">
          {t('home.owed', { n: owed })} <Icon name="next" />
        </Link>
      )}
      {needsBackup(data.sessions, Number(localStorage.getItem(BACKUP_KEY))) && (
        <Link className="card next mt-2" to="/settings">
          {t('home.backupHint')} <Icon name="next" />
        </Link>
      )}
      <Sheets>{pasting && <PasteDialog onClose={() => setPasting(false)} />}</Sheets>
      {stats && (
        <div className="tiles mt-2">
          <Link className="card" to="/history">
            <span className="meta">{t('home.monthSpent')}</span>
            <strong>{t('money', { n: stats.spent })}</strong>
          </Link>
          {stats.top && (
            <Link className="card" to="/players">
              <span className="meta">{t('home.topPlayer')}</span>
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
        {ids.length ? t('clock.running', { mode: t(`mode.${modeOf(ids.length)}`) }) : t('clock.stopped')}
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
        <b className="money">{t('money', { n: bill.roomCheck })}</b>
      </div>
      <span>
        {!ids.length && session.periods.length > 0
          ? t('home.stoppedHint')
          : `${forgotten(session.periods, now) ? t('home.forgot') : ''}${t('home.resume')}`}
      </span>
    </Link>
  );
}
