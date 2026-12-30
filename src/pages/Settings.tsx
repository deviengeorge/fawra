import { lang, switchLanguage, t } from '../i18n';
import { useState, type ChangeEvent } from 'react';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useSheet } from '../components/useSheet';
import { cue, isMuted, setMuted } from '../lib/feedback';
import { shareFile } from '../lib/share';
import { emptyData, parseBackup } from '../lib/storage';
import { BACKUP_KEY } from '../lib/stats';
import type { Data } from '../lib/types';
import { setMyName, setPayTo } from '../lib/services/data';
import { useStore } from '../store';

export function Settings() {
  const { data, update } = useStore();
  const [muted, showMuted] = useState(isMuted);
  const [payTo, setTyped] = useState(data.payTo ?? '');
  const [myName, setName] = useState(data.myName ?? '');
  const [incoming, setIncoming] = useState<Data | null>(null);
  const { sheet, open, close } = useSheet();
  const [message, setMessage] = useState('');

  const toggleSound = () => {
    setMuted(!muted);
    showMuted(!muted);
    if (muted) cue('click'); // hear that it is back
  };

  const backedUp = () => localStorage.setItem(BACKUP_KEY, String(Date.now()));
  const save = async () => {
    if (await shareFile(new File([JSON.stringify(data)], 'ps-room-backup.txt', { type: 'text/plain' }))) backedUp();
  };

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      setIncoming(parseBackup(await file.text()));
      open('restore');
      setMessage('');
    } catch {
      setMessage(t('settings.badFile'));
    }
    input.value = '';
  };

  const erase = () => {
    update(emptyData);
    localStorage.removeItem(BACKUP_KEY);
    localStorage.removeItem('ps-room-broken'); // the copy kept when the data would not load
    setTyped('');
    setName('');
    close();
    setMessage(t('settings.erased'));
  };

  return (
    <>
      <h1>{t('settings.title')}</h1>
      {message && <p role="status">{message}</p>}

      <h2>{t('settings.sound')}</h2>
      <button className="ghost" aria-pressed={!muted} onClick={toggleSound}>
        <Icon name={muted ? 'mute' : 'sound'} />
        {t(muted ? 'settings.soundOff' : 'settings.soundOn')}
      </button>

      <button className="ghost" lang={lang === 'ar' ? 'en' : 'ar'} onClick={switchLanguage}>
        {t('settings.language')}
      </button>

      <h2>{t('settings.you')}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update(setMyName(myName));
          setMessage(t('settings.nameSaved'));
        }}
      >
        <label>
          {t('settings.myName')}
          <input value={myName} onChange={(e) => setName(e.target.value)} />
        </label>
        <button>{t('common.save')}</button>
      </form>

      <h2>{t('settings.transfer')}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update(setPayTo(payTo));
          setMessage(t('settings.numberSaved'));
        }}
      >
        <label>
          {t('payto.label')}
          <input
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
            value={payTo}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
        <button>{t('settings.saveNumber')}</button>
      </form>

      <h2>{t('settings.backupTitle')}</h2>
      <p className="muted">{t('settings.backupNote')}</p>
      {/* .txt: phone share sheets refuse .json */}
      <button onClick={save}>{t('home.backup')}</button>
      <label className="file">
        {t('settings.restoreFile')}
        <input type="file" accept=".txt,.json" onChange={pick} />
      </label>

      <h2>{t('settings.eraseTitle')}</h2>
      <button className="danger" onClick={() => open('erase')}>
        <Icon name="trash" />
        {t('settings.erase')}
      </button>

      <Sheets>
        {sheet === 'restore' && incoming && (
          <Confirm
            title={t('settings.restoreAsk')}
            yes={t('settings.restore')}
            onClose={close}
            onYes={() => {
              update(() => incoming);
              setTyped(incoming.payTo ?? '');
              setName(incoming.myName ?? '');
              backedUp();
              setMessage(t('settings.restored'));
            }}
          />
        )}
      </Sheets>
      <Sheets>
        {sheet === 'erase' && (
          <Dialog title={t('settings.eraseAsk')} onClose={close} alert>
            <p>{t('settings.eraseWarning')}</p>
            <div className="confirm">
              <button onClick={save}>{t('settings.saveFirst')}</button>
              <button className="danger" onClick={erase}>
                {t('settings.eraseAll')}
              </button>
            </div>
          </Dialog>
        )}
      </Sheets>
    </>
  );
}
