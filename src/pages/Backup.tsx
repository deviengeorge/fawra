import { useState, type ChangeEvent } from 'react';
import { Confirm, Sheets } from '../components/Dialog';
import { shareFile } from '../lib/share';
import { parseBackup } from '../lib/storage';
import { BACKUP_KEY } from '../lib/stats';
import type { Data } from '../lib/types';
import { useStore } from '../store';

export function Backup() {
  const { data, update } = useStore();
  const [incoming, setIncoming] = useState<Data | null>(null);
  const [message, setMessage] = useState('');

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
      setMessage('');
    } catch {
      setMessage('الملف ده مش نسخة سليمة');
    }
    input.value = '';
  };

  return (
    <>
      <h1>النسخة الاحتياطية</h1>
      <p className="muted">كل البيانات على الموبايل ده بس. احفظ نسخة كل فترة.</p>
      {/* .txt: phone share sheets refuse .json */}
      <button onClick={save}>احفظ نسخة</button>
      <label className="file">استرجع نسخة<input type="file" accept=".txt,.json" onChange={pick} /></label>
      {message && <p role="status">{message}</p>}
      <Sheets>
        {incoming && (
          <Confirm
            title="ده هيمسح كل البيانات الحالية" yes="استرجع" onClose={() => setIncoming(null)}
            onYes={() => { update(() => incoming); backedUp(); setMessage('البيانات رجعت'); }}
          />
        )}
      </Sheets>
    </>
  );
}
