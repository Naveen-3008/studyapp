import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Trophy, Sparkles, BookOpen, ArrowRight, Zap, X } from 'lucide-react';
import { LearningGoal } from '../types';

interface TrophyCelebrationProps {
  goal: LearningGoal;
  onClose: () => void;
  onOpenStudyBookPdf: () => void;
}

export const TrophyCelebration: React.FC<TrophyCelebrationProps> = ({
  goal,
  onClose,
  onOpenStudyBookPdf,
}) => {
  const [animatedXp, setAnimatedXp] = useState(0);

  const analysis = goal.completionAnalysis;
  const targetXp = analysis?.xpBreakdown?.totalEarned || 440;
  const masteryScore = analysis?.overallMastery ?? 95;
  const speedStatus = analysis?.speedStatus || 'on_time';

  useEffect(() => {
    // Fire confetti cannon
    const duration = 2.5 * 1000;
    const end = Date.now() + duration;

    const interval: any = setInterval(() => {
      if (Date.now() > end) {
        return clearInterval(interval);
      }
      confetti({
        startVelocity: 30,
        spread: 360,
        ticks: 60,
        origin: { x: Math.random(), y: Math.random() - 0.2 },
        colors: ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#6366f1'],
      });
    }, 250);

    // XP counter animation
    let current = 0;
    const step = Math.ceil(targetXp / 30);
    const xpTimer = setInterval(() => {
      current += step;
      if (current >= targetXp) {
        setAnimatedXp(targetXp);
        clearInterval(xpTimer);
      } else {
        setAnimatedXp(current);
      }
    }, 30);

    return () => {
      clearInterval(interval);
      clearInterval(xpTimer);
    };
  }, [targetXp]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 select-none">
      {/* Skip button in top right */}
      <button
        onClick={onClose}
        className="absolute top-6 right-6 text-xs text-white/80 hover:text-white px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-1 cursor-pointer"
      >
        <span>Skip</span>
        <X className="w-3.5 h-3.5" />
      </button>

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-lg rounded-3xl bg-white border border-[#e4e4e7] p-8 sm:p-10 shadow-2xl text-center relative overflow-hidden"
      >
        {/* Soft decorative background radial glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-72 bg-amber-100/50 rounded-full blur-3xl pointer-events-none -z-10" />

        {/* Rising Trophy */}
        <motion.div
          initial={{ scale: 0.6, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', damping: 12, stiffness: 120, delay: 0.15 }}
          className="mx-auto w-24 h-24 rounded-3xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-amber-500 shadow-xl shadow-amber-200/50 mb-6"
        >
          <Trophy className="w-12 h-12" />
        </motion.div>

        <div className="space-y-2 mb-6">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
            🏆 Subject Mastered
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181b]">
            {goal.subject}
          </h2>
          <p className="text-sm font-semibold text-indigo-600">{goal.topic}</p>
          <p className="text-xs text-[#71717a] max-w-sm mx-auto">
            You conquered all subtopics, completed practice milestones, and verified comprehensive mastery!
          </p>
        </div>

        {/* Breakdown Card */}
        <div className="p-4 rounded-2xl bg-[#fbfbfa] border border-[#f0f0f2] grid grid-cols-3 gap-2 mb-6">
          <div className="p-2">
            <span className="text-[10px] text-[#71717a] uppercase font-bold block">Mastery</span>
            <span className="text-base font-bold text-emerald-600">{masteryScore}%</span>
          </div>
          <div className="p-2 border-x border-[#e4e4e7]">
            <span className="text-[10px] text-[#71717a] uppercase font-bold block">Pacing</span>
            <span className="text-xs font-bold text-[#18181b] capitalize">
              {speedStatus === 'early' ? 'Completed Early' : 'On Schedule'}
            </span>
          </div>
          <div className="p-2">
            <span className="text-[10px] text-[#71717a] uppercase font-bold block">Total XP</span>
            <div className="flex items-center justify-center gap-1 text-base font-bold text-amber-600">
              <Zap className="w-3.5 h-3.5 fill-amber-500" />
              <span>+{animatedXp}</span>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => {
              onClose();
              onOpenStudyBookPdf();
            }}
            className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>Create My Study Book</span>
          </button>
          <button
            onClick={onClose}
            className="w-full sm:flex-1 py-3 px-4 rounded-xl border border-[#d4d4d8] hover:bg-[#f4f4f5] text-xs font-semibold text-[#27272a] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Continue Learning</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};
