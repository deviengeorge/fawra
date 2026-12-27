import { MotionConfig, motion } from 'motion/react';
import { NavLink, Route, Routes, useLocation } from 'react-router';
import { Icon } from './Icon';
import { Backup } from '../pages/Backup';
import { Check } from '../pages/Check';
import { History } from '../pages/History';
import { Home } from '../pages/Home';
import { Live } from '../pages/Live';
import { Players } from '../pages/Players';
import { Rooms } from '../pages/Rooms';

const NAV = [
  ['/', 'home', 'الرئيسية'],
  ['/players', 'players', 'اللعيبة'],
  ['/rooms', 'rooms', 'الرومات'],
  ['/history', 'history', 'السجل'],
  ['/backup', 'backup', 'النسخة'],
] as const;

export function Layout() {
  const location = useLocation();
  return (
    <MotionConfig reducedMotion="user">
      {/* enter animation only: AnimatePresence exit got stuck on the old page */}
      <motion.main key={location.pathname} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        <Routes>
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
      <nav>
        {NAV.map(([to, icon, label]) => (
          <NavLink key={to} to={to} end>
            <Icon name={icon} />
            {label}
          </NavLink>
        ))}
      </nav>
    </MotionConfig>
  );
}
