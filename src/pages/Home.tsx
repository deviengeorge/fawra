import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import { uid } from '../lib/uid';
import type { Room } from '../lib/types';
import { useStore } from '../store';

export function Home() {
  const { data, update } = useStore();
  const navigate = useNavigate();
  const open = data.sessions.find((s) => s.status === 'open');

  const start = (room: Room) => {
    const session = {
      id: uid(), room: structuredClone(room), players: [], periods: [], orders: [],
      status: 'open' as const, createdAt: Date.now(),
    };
    update((d) => ({ ...d, sessions: [...d.sessions, session] }));
    navigate('/session');
  };

  return (
    <>
      <h1 className="hero">حساب الروم</h1>
      <p className="muted">كل واحد يدفع على قد ما لعب</p>
      {open ? (
        <Link className="card big" to="/session">
          <strong>كمّل القعدة</strong>
          <span>{open.room.name}</span>
        </Link>
      ) : (
        <>
          <h2>إنتو في أنهي روم؟</h2>
          {data.rooms.length === 0 && <Link className="card" to="/rooms">ضيف أول روم ←</Link>}
          {data.rooms.map((room, i) => (
            <motion.button
              key={room.id} className="card"
              initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
              whileTap={{ scale: 0.97 }} onClick={() => start(room)}
            >
              <strong>{room.name}</strong>
              <span>سنجل {room.singlePrice} ج · مالتي {room.multiPrice} ج</span>
            </motion.button>
          ))}
        </>
      )}
    </>
  );
}
