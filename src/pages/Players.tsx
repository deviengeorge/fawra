import { t } from '../i18n';
import { Avatar } from '../components/Avatar';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { useHold } from '../components/useHold';
import { useSheet } from '../components/useSheet';
import type { Player } from '../lib/types';
import { uid } from '../lib/uid';
import { addPlayer, deletePlayer, updatePlayer } from '../lib/services/data';
import { useStore } from '../store';

export function Players() {
  const { data, update } = useStore();
  const hold = useHold();
  const [name, setName] = useState('');
  const { sheet, of, open, close } = useSheet();
  const chosen = data.players.find((p) => p.id === of);
  const taken = (value: string, id?: string) => data.players.some((p) => p.id !== id && p.name === value.trim());

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || taken(name)) return;
    update(addPlayer({ id: uid(), name: name.trim() }));
    setName('');
  };

  const rename = (player: Player) => {
    update(updatePlayer(player));
    close();
  };

  return (
    <>
      <h1>{t('players.title')}</h1>
      <form className="row" onSubmit={add}>
        <input
          className="flex-1"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('common.newName')}
          aria-label={t('common.newName')}
        />
        <button>{t('common.add')}</button>
      </form>
      {taken(name) && <p className="error">{t('common.nameTaken')}</p>}
      {data.players.length === 0 && (
        <Empty icon="players" title={t('players.empty')}>
          <p className="muted">{t('players.emptyHint')}</p>
        </Empty>
      )}
      <ul>
        <AnimatePresence>
          {data.players.map((p) => (
            <motion.li
              className="flex items-center gap-3 rounded-row bg-deep py-2 ps-4 pe-2"
              key={p.id}
              {...hold(() => open('edit', { of: p.id }))}
              layout
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ opacity: 0, x: 60 }}
            >
              <Avatar id={p.id} />
              <span className="min-w-0 flex-1 font-display text-title font-bold wrap-anywhere">{p.name}</span>
              <button className="icon" aria-label={t('common.edit')} onClick={() => open('edit', { of: p.id })}>
                <Icon name="edit" />
              </button>
              <button
                className="icon trash"
                aria-label={t('common.delete')}
                onClick={() => open('remove', { of: p.id })}
              >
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
            title={t('rooms.deleteAsk', { name: chosen.name })}
            yes={t('common.delete')}
            onClose={close}
            onYes={() => update(deletePlayer(chosen.id))}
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
    <Dialog title={t('players.editTitle')} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || taken(name)) return;
          onSave({ ...player, name: name.trim(), phone: phone.trim() || undefined });
        }}
      >
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label={t('common.name')} />
        {taken(name) && <p className="error">{t('common.nameTaken')}</p>}
        <label>
          {t('players.phone')}
          <input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <button>{t('common.save')}</button>
      </form>
    </Dialog>
  );
}
