import { t } from '../i18n';
import { MotionConfig, motion } from 'motion/react';
import { useLayoutEffect } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router';
import { Icon } from './Icon';
import { Transfers } from './Transfer';
import { Check } from '../pages/Check';
import { History } from '../pages/History';
import { Home } from '../pages/Home';
import { Live } from '../pages/Live';
import { Players } from '../pages/Players';
import { Rooms } from '../pages/Rooms';
import { Settings } from '../pages/Settings';

const NAV = [
  ['/', 'home', 'nav.home'],
  ['/players', 'players', 'nav.players'],
  ['/rooms', 'rooms', 'nav.rooms'],
  ['/history', 'history', 'nav.history'],
  ['/settings', 'settings', 'nav.settings'],
] as const;

export function Layout() {
  const location = useLocation();
  // a new screen starts at its top, not where the last one was scrolled to
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <MotionConfig reducedMotion="user">
      {/* enter animation only: AnimatePresence exit got stuck on the old page */}
      <motion.main key={location.pathname} initial={{ y: 18 }} animate={{ y: 0 }} transition={{ duration: 0.2 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/players" element={<Players />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/session" element={<Live />} />
          <Route path="/check/:id" element={<Check />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </motion.main>
      <Transfers />
      <nav>
        {NAV.map(([to, icon, label]) => (
          <NavLink key={to} to={to} end>
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    className="pill"
                    layoutId="nav-pill"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  />
                )}
                <Icon name={icon} />
                {t(label)}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </MotionConfig>
  );
}
