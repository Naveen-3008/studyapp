import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap } from 'lucide-react';

interface XpEvent {
  id: string;
  amount: number;
  reason: string;
}

export const XpNotificationHud: React.FC = () => {
  const [notifications, setNotifications] = useState<XpEvent[]>([]);

  useEffect(() => {
    const handleXp = (e: Event) => {
      const customEvent = e as CustomEvent<{ amount: number; reason: string }>;
      if (!customEvent.detail) return;
      const { amount, reason } = customEvent.detail;

      const newEvent: XpEvent = {
        id: 'xp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5),
        amount,
        reason,
      };

      setNotifications((prev) => [...prev.slice(-2), newEvent]);

      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== newEvent.id));
      }, 2200);
    };

    window.addEventListener('studyos:xp-awarded', handleXp);
    return () => window.removeEventListener('studyos:xp-awarded', handleXp);
  }, []);

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 pointer-events-none flex flex-col items-end gap-2">
      <AnimatePresence>
        {notifications.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.92 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-950 text-white shadow-lg border border-indigo-500/30 backdrop-blur-md"
          >
            <div className="w-5 h-5 rounded-full bg-indigo-500/30 flex items-center justify-center text-amber-300">
              <Zap className="w-3.5 h-3.5 fill-amber-300" />
            </div>
            <span className="text-xs font-bold text-amber-300 tracking-wide">
              +{n.amount} XP
            </span>
            <span className="text-[11px] text-indigo-200/90 max-w-[160px] truncate border-l border-indigo-700/50 pl-2">
              {n.reason}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
