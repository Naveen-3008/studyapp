import React from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Zap,
  Lock,
  CheckCircle2,
  Sparkles,
  Flame,
  Clock,
  BookOpen,
  Trophy,
} from 'lucide-react';
import { Achievement, XPTransaction, UserStats } from '../types';
import { LEVEL_THRESHOLDS } from '../lib/storage';

interface AchievementsViewProps {
  stats: UserStats;
  achievements: Achievement[];
  xpTransactions: XPTransaction[];
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  stats,
  achievements,
  xpTransactions,
}) => {
  const currentLevelIndex = LEVEL_THRESHOLDS.findIndex((t) => t.level === stats.level);
  const currentThreshold = LEVEL_THRESHOLDS[currentLevelIndex] || LEVEL_THRESHOLDS[0];
  const nextThreshold = LEVEL_THRESHOLDS[currentLevelIndex + 1];

  const xpInLevel = stats.totalXp - currentThreshold.minXp;
  const xpNeeded = nextThreshold ? nextThreshold.minXp - currentThreshold.minXp : 1000;
  const progressPercent = nextThreshold
    ? Math.min(100, Math.round((xpInLevel / xpNeeded) * 100))
    : 100;

  const unlockedCount = achievements.filter((a) => a.isUnlocked).length;

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Sparkles':
        return Sparkles;
      case 'Flame':
        return Flame;
      case 'CheckCircle2':
        return CheckCircle2;
      case 'Award':
        return Award;
      case 'Clock':
        return Clock;
      case 'Trophy':
        return Trophy;
      case 'BookOpen':
        return BookOpen;
      default:
        return Award;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Level Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#e4e4e7] shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
              Level {stats.level} Progression
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#18181b] tracking-tight">
              {stats.levelTitle}
            </h1>
            <p className="text-xs text-[#71717a] mt-1">
              Earn XP by completing focused sessions (+10), practice (+20), assessments (+30), and subjects (+250).
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#fbfbfa] border border-[#f0f0f2] flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Zap className="w-5 h-5 fill-amber-500" />
            </div>
            <div>
              <span className="text-[10px] text-[#71717a] uppercase font-bold block">Total XP</span>
              <span className="text-lg font-bold text-[#18181b]">{stats.totalXp} XP</span>
            </div>
          </div>
        </div>

        {/* Level Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#71717a] font-medium">
            <span>
              {stats.totalXp} / {nextThreshold ? nextThreshold.minXp : stats.totalXp} XP
            </span>
            <span>
              {nextThreshold
                ? `${nextThreshold.minXp - stats.totalXp} XP to Level ${nextThreshold.level} (${nextThreshold.title})`
                : 'Maximum Rank Achieved!'}
            </span>
          </div>
          <div className="w-full bg-[#f4f4f5] h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Level Path Badges */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 pt-2 border-t border-[#f0f0f2]">
          {LEVEL_THRESHOLDS.map((lvl) => {
            const isReached = stats.level >= lvl.level;
            const isCurrent = stats.level === lvl.level;

            return (
              <div
                key={lvl.level}
                className={`p-2 rounded-xl text-center border transition-all ${
                  isCurrent
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs'
                    : isReached
                    ? 'border-[#e4e4e7] bg-white text-[#27272a]'
                    : 'border-[#f0f0f2] bg-[#fafafa] text-[#a1a1aa] opacity-60'
                }`}
              >
                <span className="text-[9px] uppercase font-bold block">Lvl {lvl.level}</span>
                <span className="text-xs font-bold block truncate">{lvl.title}</span>
                <span className="text-[9px] text-[#a1a1aa] block font-mono">{lvl.minXp} XP</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real Achievements List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#18181b]">
              Achievements ({unlockedCount}/{achievements.length} Unlocked)
            </h2>
            <p className="text-xs text-[#71717a]">
              Verifiable skill milestones awarded automatically upon real mastery accomplishments.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {achievements.map((ach) => {
            const Icon = getIcon(ach.icon);

            return (
              <div
                key={ach.id}
                className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                  ach.isUnlocked
                    ? 'border-[#e4e4e7] bg-white shadow-2xs'
                    : 'border-[#f0f0f2] bg-[#fbfbfa] opacity-65'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    ach.isUnlocked
                      ? 'bg-amber-50 border border-amber-200 text-amber-600 shadow-2xs'
                      : 'bg-[#f4f4f5] text-[#a1a1aa]'
                  }`}
                >
                  {ach.isUnlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#18181b]">{ach.title}</h3>
                    {ach.isUnlocked && (
                      <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Unlocked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#71717a] mt-0.5 leading-relaxed">
                    {ach.description}
                  </p>
                  {ach.unlockedAt && (
                    <span className="text-[9px] text-[#a1a1aa] block mt-1">
                      Awarded {new Date(ach.unlockedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent XP Activity Log */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#18181b]">XP Activity Log</h2>
        {xpTransactions.length === 0 ? (
          <p className="text-xs text-[#71717a] italic">
            No XP transactions recorded yet. Complete your first study session to gain XP!
          </p>
        ) : (
          <div className="p-2 rounded-2xl bg-white border border-[#e4e4e7] divide-y divide-[#f0f0f2] shadow-2xs">
            {xpTransactions.slice(0, 10).map((tx) => (
              <div key={tx.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-[#18181b] block">{tx.reason}</span>
                  <span className="text-[10px] text-[#71717a]">
                    {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(tx.timestamp).toLocaleDateString()}
                  </span>
                </div>
                <span className="font-bold text-amber-600 font-mono">+{tx.amount} XP</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
