import { Avatar } from '../components/Avatar';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { useSheet } from '../components/useSheet';
import type { Player } from '../lib/types';
import { uid } from '../lib/uid';
import { useStore } from '../store';

export function Players() {
  const { data, update } = useStore();
  const [name, setName] = useState('');
  const { sheet, of, open, close } = useSheet();
  const chosen = data.players.find((p) => p.id === of);
  const taken = (value: string, id?: string) => data.players.some((p) => p.id !== id && p.name === value.trim());

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || taken(name)) return;
    update((d) => ({ ...d, players: [...d.players, { id: uid(), name: name.trim() }] }));
    setName('');
  };

  const rename = (player: Player) => {
    const renamed = (p: Player) => (p.id === player.id ? player : p);
    // the open session follows the fix; paid ones stay as they were
    update((d) => ({
      ...d,
      players: d.players.map(renamed),
      sessions: d.sessions.map((s) => (s.status === 'open' ? { ...s, players: s.players.map(renamed) } : s)),
    }));
    close();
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
              <button className="icon" aria-label="عدّل" onClick={() => open('edit', { of: p.id })}>
                <Icon name="edit" />
              </button>
              <button className="icon trash" aria-label="امسح" onClick={() => open('remove', { of: p.id })}>
                <Icon name="trash" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <Sheets>
        {sheet === 'edit' && chosen && (
          <EditDialog player={chosen} taken={(name) => taken(name, chosen.id)} onSave={rename} onClose={close} />
        )}
      </Sheets>
      <Sheets>
        {sheet === 'remove' && chosen && (
          <Confirm
            title={`تمسح ${chosen.name}؟`}
            yes="امسح"
            onClose={close}
            onYes={() => update((d) => ({ ...d, players: d.players.filter((p) => p.id !== chosen.id) }))}
          />
        )}
      </Sheets>
    </>
  );
}

function EditDialog({
  player,
  taken,
  onSave,
  onClose,
}: {
  player: Player;
  taken: (name: string) => boolean;
  onSave: (player: Player) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(player.name);
  const [phone, setPhone] = useState(player.phone ?? '');
  return (
    <Dialog title="تعديل الزبون" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || taken(name)) return;
          onSave({ ...player, name: name.trim(), phone: phone.trim() || undefined });
        }}
      >
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="الاسم" />
        {taken(name) && <p className="error">الاسم موجود</p>}
        <label>
          رقم الواتساب (اختياري)
          <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <button>احفظ</button>
      </form>
    </Dialog>
  );
}
