import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { StudyPulseAction } from '../lib/studyPulseEngine';
import { useLayoutMode } from '../context/LayoutContext';

interface StudyPulseProps {
  action: StudyPulseAction | null;
  onSelectAction: (action: StudyPulseAction) => void;
  className?: string;
  variant?: 'compact' | 'standard';
}

export const StudyPulse: React.FC<StudyPulseProps> = ({
  action,
  onSelectAction,
  className = '',
  variant = 'standard',
}) => {
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [successMessage, setSuccessMessage] = useState("Nice! You're back on track.");

  // Listen for completed sessions / xp events to show feedback
  useEffect(() => {
    const handleActionCompleted = (e: Event) => {
      const customEvent = e as CustomEvent<{ message?: string }>;
      if (customEvent.detail?.message) {
        setSuccessMessage(customEvent.detail.message);
      } else {
        setSuccessMessage("Nice! You're back on track.");
      }
      setShowSuccessToast(true);
      const timer = setTimeout(() => {
        setShowSuccessToast(false);
      }, 7000);
      return () => clearTimeout(timer);
    };

    window.addEventListener('studyos:action-completed', handleActionCompleted);
    window.addEventListener('studyos:session-completed', handleActionCompleted);

    return () => {
      window.removeEventListener('studyos:action-completed', handleActionCompleted);
      window.removeEventListener('studyos:session-completed', handleActionCompleted);
    };
  }, []);

  if (!action) {
    return null;
  }

  const isAllCaughtUp = action.type === 'all_caught_up';

  return (
    <div
      id="study-pulse-card"
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-white to-[#fcfcfd] border border-[#e4e4e7] p-4 sm:p-5 shadow-xs transition-all ${className}`}
    >
      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold text-xs">
            <Zap className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#18181b] flex items-center gap-1.5">
            Study Pulse
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </span>
        </div>

        {/* Dynamic Success State or Real-time Badge */}
        <AnimatePresence mode="wait">
          {showSuccessToast ? (
            <motion.span
              key="success-badge"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full"
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{successMessage}</span>
            </motion.span>
          ) : (
            <span className="text-[10px] font-medium text-[#71717a] hidden sm:inline-block">
              AI Next Best Action
            </span>
          )}
        </AnimatePresence>
      </div>

      {/* Animated Action Body */}
      <AnimatePresence mode="wait">
        <motion.div
          key={action.id}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.2 }}
          className="space-y-3"
        >
          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h4 className="text-base sm:text-lg font-bold text-[#18181b] tracking-tight">
                {action.title}
              </h4>
              {action.tagText && (
                <span className="text-xs font-semibold text-[#52525b] flex items-center gap-1 bg-[#f4f4f5] px-2 py-0.5 rounded-md">
                  {action.durationMinutes > 0 && <Clock className="w-3 h-3 text-indigo-500" />}
                  <span>{action.tagText}</span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#52525b] leading-relaxed">
              {action.message}
            </p>
          </div>

          {/* Action Trigger Row */}
          <div className="pt-1 flex items-center justify-between gap-3">
            <button
              id="study-pulse-action-btn"
              type="button"
              onClick={() => onSelectAction(action)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              {isAllCaughtUp ? (
                <Sparkles className="w-3.5 h-3.5" />
              ) : (
                <Zap className="w-3.5 h-3.5 fill-current" />
              )}
              <span>{action.buttonText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <span className="text-[11px] text-[#71717a] font-normal hidden md:inline-block">
              ⚡ What should I do now?
            </span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
