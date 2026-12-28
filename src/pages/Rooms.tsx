import { useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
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
  // home sends the room to edit when its card is held
  const edit = useLocation().state?.edit as string | undefined;
  const [draft, setDraft] = useState<Draft | null>(() => {
    const room = data.rooms.find((r) => r.id === edit);
    return room ? toDraft(room) : null;
  });
  const [removing, setRemoving] = useState<Room | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const d = draft!;
    const room: Room = {
      id: d.id,
      name: d.name.trim(),
      singlePrice: Number(d.singlePrice),
      multiPrice: Number(d.multiPrice),
      items: d.items.map((i) => ({ id: i.id, name: i.name.trim(), price: Number(i.price) })),
    };
    update((data) => ({
      ...data,
      rooms: data.rooms.some((r) => r.id === room.id)
        ? data.rooms.map((r) => (r.id === room.id ? room : r))
        : [...data.rooms, room],
    }));
    setDraft(null);
  };

  const setItem = (id: string, patch: { name?: string; price?: string }) =>
    setDraft({ ...draft!, items: draft!.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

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
              <button className="ghost" onClick={() => setDraft(toDraft(r))}>
                <Icon name="edit" />
                عدّل
              </button>
              <button className="ghost" onClick={() => setRemoving(r)}>
                <Icon name="trash" />
                امسح
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <button onClick={() => setDraft(toDraft())}>+ روم جديدة</button>
      <Sheets>
        {draft && (
          <Dialog title="الروم" onClose={() => setDraft(null)}>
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
        )}
      </Sheets>
      <Sheets>
        {removing && (
          <Confirm
            title={`تمسح ${removing.name}؟`}
            yes="امسح"
            onClose={() => setRemoving(null)}
            onYes={() => update((d) => ({ ...d, rooms: d.rooms.filter((r) => r.id !== removing.id) }))}
          />
        )}
      </Sheets>
    </>
  );
}
