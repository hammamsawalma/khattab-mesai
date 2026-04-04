import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Calendar, FileText, Settings } from 'lucide-react';
import { tr } from '../i18n/tr';

const tabs = [
  { path: '/', icon: Clock, label: tr.nav.daily },
  { path: '/calendar', icon: Calendar, label: tr.nav.calendar },
  { path: '/report', icon: FileText, label: tr.nav.report },
  { path: '/holidays', icon: Settings, label: tr.nav.holidays },
];

export function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-border z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 8px)' }}>
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto px-2">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.path;
          const Icon = tab.icon;
          return (
            <motion.button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              whileTap={{ scale: 0.9 }}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 rounded-xl transition-colors min-w-[64px] ${
                isActive ? 'text-primary' : 'text-text-muted'
              }`}
            >
              <div className="relative">
                <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8} />
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-0.5 bg-primary rounded-full"
                  />
                )}
              </div>
              <span className={`text-[10px] font-medium ${isActive ? 'font-semibold' : ''}`}>
                {tab.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
