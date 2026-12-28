import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { useSheet } from '../components/useSheet';
import type { Item, Room } from '../lib/types';
import { uid } from '../lib/uid';
import { useStore } from '../store';

// inputs keep strings while typing; native validation guarantees whole pounds on submit
type Draft = {
  id: string;
  name: string;
  singlePrice: string;
  multiPrice: string;
  items: { id: string; name: string; price: string }[];
};

const toDraft = (r?: Room): Draft => ({
  id: r?.id ?? uid(),
  name: r?.name ?? '',
  singlePrice: String(r?.singlePrice ?? ''),
  multiPrice: String(r?.multiPrice ?? ''),
  items: (r?.items ?? []).map((i: Item) => ({ ...i, price: String(i.price) })),
});

const price = { type: 'number', inputMode: 'numeric', min: 0, step: 1, required: true } as const;

export function Rooms() {
  const { data, update } = useStore();
  const { sheet, of, open, close } = useSheet();
  const chosen = data.rooms.find((r) => r.id === of);

  const saveRoom = (room: Room) => {
    update((data) => ({
      ...data,
      rooms: data.rooms.some((r) => r.id === room.id)
        ? data.rooms.map((r) => (r.id === room.id ? room : r))
        : [...data.rooms, room],
    }));
    close();
  };

  return (
    <>
      <h1>الرومات</h1>
      {data.rooms.length === 0 && (
        <Empty icon="rooms" title="لسه مفيش رومات">
          <p className="muted">ضيف الروم اللي بتروحوها بأسعارها، وبعدين ابدأ من الرئيسية.</p>
        </Empty>
      )}
      <AnimatePresence>
        {data.rooms.map((r, i) => (
          <motion.div
            className="card"
            key={r.id}
            layout
            initial={{ y: 24 }}
            animate={{ y: 0 }}
            exit={{ opacity: 0, x: 80 }}
            transition={{ delay: i * 0.05 }}
          >
            <div className="row">
              <strong>{r.name}</strong>
              <span className="meta">{r.items.length} صنف</span>
            </div>
            <div className="chips">
              <span>
                سنجل <b>{r.singlePrice} ج</b>
              </span>
              <span>
                مالتي <b>{r.multiPrice} ج</b>
              </span>
            </div>
            <div className="acts">
              <button className="ghost" onClick={() => open('room', { of: r.id })}>
                <Icon name="edit" />
                عدّل
              </button>
              <button className="ghost" onClick={() => open('remove', { of: r.id })}>
                <Icon name="trash" />
                امسح
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <button onClick={() => open('room')}>+ روم جديدة</button>
      <Sheets>{sheet === 'room' && <RoomDialog room={chosen} onSave={saveRoom} onClose={close} />}</Sheets>
      <Sheets>
        {sheet === 'remove' && chosen && (
          <Confirm
            title={`تمسح ${chosen.name}؟`}
            yes="امسح"
            onClose={close}
            onYes={() => update((d) => ({ ...d, rooms: d.rooms.filter((r) => r.id !== chosen.id) }))}
          />
        )}
      </Sheets>
    </>
  );
}

function RoomDialog({ room, onSave, onClose }: { room?: Room; onSave: (room: Room) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(() => toDraft(room));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      id: draft.id,
      name: draft.name.trim(),
      singlePrice: Number(draft.singlePrice),
      multiPrice: Number(draft.multiPrice),
      items: draft.items.map((i) => ({ id: i.id, name: i.name.trim(), price: Number(i.price) })),
    });
  };

  const setItem = (id: string, patch: { name?: string; price?: string }) =>
    setDraft({ ...draft, items: draft.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  return (
    <Dialog title="الروم" onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          الاسم
          <input
            required
            pattern=".*\S.*"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          سعر السنجل في الساعة
          <input
            {...price}
            value={draft.singlePrice}
            onChange={(e) => setDraft({ ...draft, singlePrice: e.target.value })}
          />
        </label>
        <label>
          سعر المالتي في الساعة
          <input
            {...price}
            value={draft.multiPrice}
            onChange={(e) => setDraft({ ...draft, multiPrice: e.target.value })}
          />
        </label>
        <h3>المنيو</h3>
        {draft.items.map((i) => (
          <div className="row" key={i.id}>
            <input
              className="flex-1"
              required
              pattern=".*\S.*"
              placeholder="الصنف"
              aria-label="الصنف"
              value={i.name}
              onChange={(e) => setItem(i.id, { name: e.target.value })}
            />
            <input
              {...price}
              className="w-24 flex-none"
              placeholder="السعر"
              aria-label="السعر"
              value={i.price}
              onChange={(e) => setItem(i.id, { price: e.target.value })}
            />
            <button
              type="button"
              className="icon"
              aria-label="امسح الصنف"
              onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.id !== i.id) })}
            >
              <Icon name="close" />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="ghost"
          onClick={() => setDraft({ ...draft, items: [...draft.items, { id: uid(), name: '', price: '' }] })}
        >
          + صنف
        </button>
        <button>احفظ</button>
      </form>
    </Dialog>
  );
}
