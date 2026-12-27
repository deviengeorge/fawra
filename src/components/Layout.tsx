import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { NavLink, Route, Routes, useLocation } from 'react-router';
import { Backup } from '../pages/Backup';
import { Check } from '../pages/Check';
import { History } from '../pages/History';
import { Home } from '../pages/Home';
import { Live } from '../pages/Live';
import { Players } from '../pages/Players';
import { Rooms } from '../pages/Rooms';

const NAV = [
  ['/', '▲', 'الرئيسية'],
  ['/players', '●', 'اللعيبة'],
  ['/rooms', '■', 'الرومات'],
  ['/history', '✕', 'السجل'],
  ['/backup', '◆', 'النسخة'],
] as const;

export function Layout() {
  const location = useLocation();
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18 }}
        >
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/players" element={<Players />} />
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/session" element={<Live />} />
            <Route path="/check/:id" element={<Check />} />
            <Route path="/history" element={<History />} />
            <Route path="/backup" element={<Backup />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <nav>
        {NAV.map(([to, icon, label]) => (
          <NavLink key={to} to={to} end>
            <span aria-hidden>{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>
    </MotionConfig>
  );
}
