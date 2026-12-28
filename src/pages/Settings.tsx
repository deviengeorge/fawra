import { useState, type ChangeEvent } from 'react';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useSheet } from '../components/useSheet';
import { cue, isMuted, setMuted } from '../lib/feedback';
import { shareFile } from '../lib/share';
import { emptyData, parseBackup } from '../lib/storage';
import { BACKUP_KEY } from '../lib/stats';
import type { Data } from '../lib/types';
import { setPayTo } from '../lib/services/data';
import { useStore } from '../store';

export function Settings() {
  const { data, update } = useStore();
  const [muted, showMuted] = useState(isMuted);
  const [payTo, setTyped] = useState(data.payTo ?? '');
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
      setMessage('الملف ده مش نسخة سليمة');
    }
    input.value = '';
  };

  const erase = () => {
    update(emptyData);
    localStorage.removeItem(BACKUP_KEY);
    localStorage.removeItem('ps-room-broken'); // the copy kept when the data would not load
    setTyped('');
    close();
    setMessage('كل البيانات اتمسحت');
  };

  return (
    <>
      <h1>الإعدادات</h1>
      {message && <p role="status">{message}</p>}

      <h2>الصوت</h2>
      <button className="ghost" aria-pressed={!muted} onClick={toggleSound}>
        <Icon name={muted ? 'mute' : 'sound'} />
        {muted ? 'الصوت والاهتزاز مقفولين' : 'الصوت والاهتزاز شغالين'}
      </button>

      <h2>التحويل</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update(setPayTo(payTo));
          setMessage('الرقم اتحفظ');
        }}
      >
        <label>
          إنستاباي أو رقم محفظة (بيتكتب في الرسايل والإيصال)
          <input
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
            value={payTo}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
        <button>احفظ الرقم</button>
      </form>

      <h2>النسخة الاحتياطية</h2>
      <p className="muted">كل البيانات على الموبايل ده بس. احفظ نسخة كل فترة.</p>
      {/* .txt: phone share sheets refuse .json */}
      <button onClick={save}>احفظ نسخة</button>
      <label className="file">
        استرجع نسخة
        <input type="file" accept=".txt,.json" onChange={pick} />
      </label>

      <h2>مسح البيانات</h2>
      <button className="danger" onClick={() => open('erase')}>
        <Icon name="trash" />
        امسح كل البيانات
      </button>

      <Sheets>
        {sheet === 'restore' && incoming && (
          <Confirm
            title="ده هيمسح كل البيانات الحالية"
            yes="استرجع"
            onClose={close}
            onYes={() => {
              update(() => incoming);
              setTyped(incoming.payTo ?? '');
              backedUp();
              setMessage('البيانات رجعت');
            }}
          />
        )}
      </Sheets>
      <Sheets>
        {sheet === 'erase' && (
          <Dialog title="تمسح كل حاجة؟" onClose={close} alert>
            <p>الزباين والرومات والسجل هيتمسحوا، ومش هيرجعوا من غير نسخة.</p>
            <div className="confirm">
              <button onClick={save}>احفظ نسخة الأول</button>
              <button className="danger" onClick={erase}>
                امسح كل حاجة
              </button>
            </div>
          </Dialog>
        )}
      </Sheets>
    </>
  );
}
