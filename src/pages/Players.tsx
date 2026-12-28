import { Avatar } from '../components/Avatar';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import type { Player } from '../lib/types';
import { uid } from '../lib/uid';
import { useStore } from '../store';

export function Players() {
  const { data, update } = useStore();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<Player | null>(null);
  const [removing, setRemoving] = useState<Player | null>(null);

  const taken = (value: string, id?: string) => data.players.some((p) => p.id !== id && p.name === value.trim());

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || taken(name)) return;
    update((d) => ({ ...d, players: [...d.players, { id: uid(), name: name.trim() }] }));
    setName('');
  };

  const rename = (e: FormEvent) => {
    e.preventDefault();
    const next = editing!.name.trim();
    if (!next || taken(next, editing!.id)) return;
    const renamed = (p: Player) =>
      p.id === editing!.id ? { ...p, name: next, phone: editing!.phone?.trim() || undefined } : p;
    // the open session follows the fix; paid ones stay as they were
    update((d) => ({
      ...d,
      players: d.players.map(renamed),
      sessions: d.sessions.map((s) => (s.status === 'open' ? { ...s, players: s.players.map(renamed) } : s)),
    }));
    setEditing(null);
  };

  return (
    <>
      <h1>الزباين</h1>
      <form className="row" onSubmit={add}>
        <input
          className="flex-1"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="اسم جديد"
          aria-label="اسم جديد"
        />
        <button>ضيف</button>
      </form>
      {taken(name) && <p className="error">الاسم موجود</p>}
      {data.players.length === 0 && (
        <Empty icon="players" title="لسه مفيش زباين">
          <p className="muted">ضيف أسماء صحابك مرة واحدة، وهتلاقيهم في كل قعدة.</p>
        </Empty>
      )}
      <ul>
        <AnimatePresence>
          {data.players.map((p) => (
            <motion.li
              className="flex items-center gap-3 rounded-row bg-deep py-2 ps-4 pe-2"
              key={p.id}
              layout
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ opacity: 0, x: 60 }}
            >
              <Avatar id={p.id} />
              <span className="min-w-0 flex-1 font-display text-title font-bold wrap-anywhere">{p.name}</span>
              <button className="icon" aria-label="عدّل" onClick={() => setEditing(p)}>
                <Icon name="edit" />
              </button>
              <button className="icon trash" aria-label="امسح" onClick={() => setRemoving(p)}>
                <Icon name="trash" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <Sheets>
        {editing && (
          <Dialog title="تعديل الزبون" onClose={() => setEditing(null)}>
            <form onSubmit={rename}>
              <input
                autoFocus
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                aria-label="الاسم"
              />
              {taken(editing.name, editing.id) && <p className="error">الاسم موجود</p>}
              <label>
                رقم الواتساب (اختياري)
                <input
                  type="tel"
                  dir="ltr"
                  value={editing.phone ?? ''}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                />
              </label>
              <button>احفظ</button>
            </form>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {removing && (
          <Confirm
            title={`تمسح ${removing.name}؟`}
            yes="امسح"
            onClose={() => setRemoving(null)}
            onYes={() => update((d) => ({ ...d, players: d.players.filter((p) => p.id !== removing.id) }))}
          />
        )}
      </Sheets>
    </>
  );
}
