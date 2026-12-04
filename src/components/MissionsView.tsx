import React from 'react';
import { motion } from 'motion/react';
import {
  Target,
  Zap,
  CheckCircle2,
  Clock,
  HelpCircle,
  Hourglass,
  Mic,
  ArrowRight,
  Flame,
  Award,
} from 'lucide-react';
import { LearningGoal, Subtopic, UserStats } from '../types';

interface MissionsViewProps {
  activeGoal: LearningGoal | null;
  stats: UserStats;
  onStartFocus: () => void;
  onStartPractice: (subtopic?: Subtopic) => void;
  onStartAssessment: (subtopic?: Subtopic) => void;
  onStartViva: () => void;
}

export const MissionsView: React.FC<MissionsViewProps> = ({
  activeGoal,
  stats,
  onStartFocus,
  onStartPractice,
  onStartAssessment,
  onStartViva,
}) => {
  const currentSubtopic =
    activeGoal?.subtopics.find((s) => s.status === 'Learning' || s.status === 'Practicing') ||
    activeGoal?.subtopics[0];

  const missions = [
    {
      id: 'mission_focus',
      title: 'Daily Focus Sprint',
      description: 'Complete 1 distraction-free 25-minute Pomodoro study session.',
      rewardXp: 50,
      icon: Hourglass,
      category: 'Focus',
      actionLabel: 'Launch Focus Timer',
      onAction: onStartFocus,
      progress: Math.min(100, Math.round((stats.totalStudyMinutes / 25) * 100)),
      isCompleted: stats.totalStudyMinutes >= 25,
    },
    {
      id: 'mission_practice',
      title: 'Conceptual Practice Sprint',
      description: 'Solve at least 1 interactive problem or code exercise on your current topic.',
      rewardXp: 40,
      icon: Target,
      category: 'Practice',
      actionLabel: 'Open Practice Module',
      onAction: () => onStartPractice(currentSubtopic),
      progress: currentSubtopic?.practiceExercises?.some((p) => p.isCompleted) ? 100 : 0,
      isCompleted: !!currentSubtopic?.practiceExercises?.some((p) => p.isCompleted),
    },
    {
      id: 'mission_assessment',
      title: 'Mastery Assessment',
      description: 'Score 80% or higher on a subtopic diagnostic quiz to confirm retention.',
      rewardXp: 100,
      icon: Award,
      category: 'Mastery',
      actionLabel: 'Take Assessment',
      onAction: () => onStartAssessment(currentSubtopic),
      progress: (currentSubtopic?.masteryScore || 0) >= 80 ? 100 : currentSubtopic?.masteryScore || 0,
      isCompleted: (currentSubtopic?.masteryScore || 0) >= 80,
    },
    {
      id: 'mission_viva',
      title: 'Viva Oral Defense',
      description: 'Simulate an oral defense exam with your AI Coach on key technical concepts.',
      rewardXp: 75,
      icon: Mic,
      category: 'Viva',
      actionLabel: 'Start Oral Exam',
      onAction: onStartViva,
      progress: 0,
      isCompleted: false,
    },
  ];

  const completedCount = missions.filter((m) => m.isCompleted).length;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <header className="space-y-1.5 border-b border-[#f0f0f2] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <Target className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Study Missions</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181b]">
              Daily & Active Missions
            </h1>
            <p className="text-xs sm:text-sm text-[#71717a] mt-1">
              Complete structured learning quests to accelerate retention and earn bonus XP.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>{stats.currentStreakDays} Day Streak</span>
            </div>
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold">
              <Zap className="w-4 h-4 text-indigo-600 fill-indigo-600" />
              <span>{stats.totalXp} Total XP</span>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Banner */}
      <div className="p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#71717a] block">
            Today's Mission Progress
          </span>
          <h3 className="text-base font-bold text-[#18181b] mt-0.5">
            {completedCount} of {missions.length} Missions Completed
          </h3>
        </div>

        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52525b]">
            <span>Completion</span>
            <span>{Math.round((completedCount / missions.length) * 100)}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#f4f4f5] overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-500 rounded-full"
              style={{ width: `${(completedCount / missions.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mission Cards List */}
      <div className="space-y-3.5">
        {missions.map((mission, idx) => {
          const Icon = mission.icon;
          return (
            <motion.div
              key={mission.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`p-5 rounded-2xl border transition-all ${
                mission.isCompleted
                  ? 'border-emerald-200 bg-emerald-50/15 shadow-2xs'
                  : 'border-[#e4e4e7] bg-white hover:border-[#d4d4d8] shadow-2xs'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      mission.isCompleted
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-indigo-50 border border-indigo-100 text-indigo-600'
                    }`}
                  >
                    {mission.isCompleted ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#f4f4f5] text-[#52525b]">
                        {mission.category}
                      </span>
                      <span className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                        <Zap className="w-3 h-3 fill-indigo-600" />
                        +{mission.rewardXp} XP
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-[#18181b]">
                      {mission.title}
                    </h3>
                    <p className="text-xs text-[#71717a] max-w-xl">{mission.description}</p>
                  </div>
                </div>

                <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#f0f0f2]">
                  {mission.isCompleted ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Completed
                    </span>
                  ) : (
                    <button
                      onClick={mission.onAction}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      <span>{mission.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
