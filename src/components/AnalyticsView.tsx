import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  Clock,
  Flame,
  Award,
  BookOpen,
  CheckCircle2,
  TrendingUp,
  Target,
} from 'lucide-react';
import { LearningGoal, UserStats, StudyHistoryItem } from '../types';

interface AnalyticsViewProps {
  stats: UserStats;
  goals: LearningGoal[];
  studyHistory: StudyHistoryItem[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  stats,
  goals,
  studyHistory,
}) => {
  const totalSubtopics = goals.reduce((acc, g) => acc + g.subtopics.length, 0);
  const masteredSubtopics = goals.reduce(
    (acc, g) => acc + g.subtopics.filter((s) => s.status === 'Mastered').length,
    0
  );
  const totalSessionsCompleted = goals.reduce(
    (acc, g) =>
      acc +
      g.subtopics.reduce((sAcc, s) => sAcc + s.sessions.filter((sess) => sess.completed).length, 0),
    0
  );

  // Assessment score average
  const assessmentScores: number[] = [];
  goals.forEach((g) => {
    g.subtopics.forEach((s) => {
      if (s.latestAttempt?.score !== undefined) {
        assessmentScores.push(s.latestAttempt.score);
      }
    });
  });

  const avgAssessmentScore =
    assessmentScores.length > 0
      ? Math.round(assessmentScores.reduce((a, b) => a + b, 0) / assessmentScores.length)
      : 0;

  // Last 7 days minutes chart
  const weeklyDays = useMemo(() => {
    const days: { dayName: string; dateStr: string; minutes: number }[] = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = d.toISOString().split('T')[0];
      const dName = dayNames[d.getDay()];

      const minutesOnDay = studyHistory
        .filter((h) => h.date === dStr)
        .reduce((sum, h) => sum + h.minutesSpent, 0);

      days.push({ dayName: dName, dateStr: dStr, minutes: minutesOnDay });
    }
    return days;
  }, [studyHistory]);

  const maxDailyMinutes = Math.max(...weeklyDays.map((d) => d.minutes), 60);

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="border-b border-[#f0f0f2] pb-4">
        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
          Telemetry & Learning Velocity
        </span>
        <h1 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">
          Study Analytics
        </h1>
        <p className="text-xs text-[#71717a] mt-0.5">
          Real-time metrics tracking your study consistency, mastery velocity, and assessment accuracy.
        </p>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs">
          <div className="flex items-center gap-1.5 text-indigo-600 mb-1">
            <Clock className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Time</span>
          </div>
          <span className="text-xl font-bold text-[#18181b] block">
            {(stats.totalStudyMinutes / 60).toFixed(1)} hrs
          </span>
          <span className="text-[10px] text-[#71717a] mt-0.5 block">
            {stats.totalStudyMinutes} active minutes
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs">
          <div className="flex items-center gap-1.5 text-amber-600 mb-1">
            <Flame className="w-4 h-4 fill-amber-500" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Current Streak</span>
          </div>
          <span className="text-xl font-bold text-[#18181b] block">
            {stats.currentStreakDays} days
          </span>
          <span className="text-[10px] text-[#71717a] mt-0.5 block">Daily consistency</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs">
          <div className="flex items-center gap-1.5 text-emerald-600 mb-1">
            <Award className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Avg Assessment</span>
          </div>
          <span className="text-xl font-bold text-[#18181b] block">
            {avgAssessmentScore}%
          </span>
          <span className="text-[10px] text-[#71717a] mt-0.5 block">
            {assessmentScores.length} tests taken
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs">
          <div className="flex items-center gap-1.5 text-purple-600 mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Completed Sessions</span>
          </div>
          <span className="text-xl font-bold text-[#18181b] block">
            {totalSessionsCompleted}
          </span>
          <span className="text-[10px] text-[#71717a] mt-0.5 block">Deep focus units</span>
        </div>
      </div>

      {/* Weekly Study Time Activity Chart */}
      <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#18181b]">7-Day Study Time Activity</h3>
            <p className="text-xs text-[#71717a]">Focus minutes completed per day this week.</p>
          </div>
        </div>

        <div className="h-44 flex items-end justify-between gap-2 pt-6 pb-2 px-2 border-b border-[#f0f0f2]">
          {weeklyDays.map((d, i) => {
            const barHeight = Math.max(8, Math.round((d.minutes / maxDailyMinutes) * 100));
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[10px] font-mono text-[#71717a]">{d.minutes > 0 ? `${d.minutes}m` : ''}</span>
                <div className="w-full max-w-[36px] bg-[#f4f4f5] rounded-t-lg overflow-hidden h-full flex items-end">
                  <div
                    className="w-full bg-indigo-600 rounded-t-lg transition-all duration-500"
                    style={{ height: `${barHeight}%` }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-[#52525b]">{d.dayName}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Subtopic Mastery Distribution */}
      <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-[#18181b]">Subtopic Mastery Distribution</h3>
        {totalSubtopics === 0 ? (
          <p className="text-xs text-[#71717a] italic">
            Create a learning goal to track subtopic mastery distribution.
          </p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#71717a]">
              <span>Mastered: {masteredSubtopics}</span>
              <span>Total Subtopics: {totalSubtopics}</span>
            </div>
            <div className="w-full bg-[#f4f4f5] h-3 rounded-full overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${(masteredSubtopics / totalSubtopics) * 100}%` }}
                title="Mastered"
              />
              <div
                className="bg-indigo-400 h-full transition-all duration-500"
                style={{
                  width: `${
                    (goals.reduce(
                      (acc, g) =>
                        acc +
                        g.subtopics.filter((s) => s.status === 'Learning' || s.status === 'Practicing')
                          .length,
                      0
                    ) /
                      totalSubtopics) *
                    100
                  }%`,
                }}
                title="In Progress"
              />
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#71717a] pt-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Mastered ({masteredSubtopics})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                <span>Active Learning</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e4e4e7]" />
                <span>Not Started</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
