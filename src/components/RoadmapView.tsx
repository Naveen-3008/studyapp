import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  Lock,
  Circle,
  Clock,
  Sparkles,
  ArrowRight,
  BookOpen,
  Award,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Hourglass,
  Calendar,
  Layers,
  ExternalLink,
  Target,
} from 'lucide-react';
import { LearningGoal, Subtopic, StudySessionItem, UserProfile, UserStats } from '../types';
import { getPriorityBadge, formatDuration } from '../lib/studySchedule';
import { getStudyPulseAction, StudyPulseAction } from '../lib/studyPulseEngine';
import { StudyPulse } from './StudyPulse';
import { useLayoutMode } from '../context/LayoutContext';

interface RoadmapViewProps {
  goal: LearningGoal | null;
  user?: UserProfile;
  stats?: UserStats;
  onOpenSubtopic: (subtopic: Subtopic) => void;
  onOpenSubtopicWithTab?: (subtopic: Subtopic, tab: 'learn' | 'practice' | 'assessment') => void;
  onStartFocusSession: (session: StudySessionItem, subtopic: Subtopic) => void;
  onOpenCreateGoal: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  goal,
  user,
  stats,
  onOpenSubtopic,
  onOpenSubtopicWithTab,
  onStartFocusSession,
  onOpenCreateGoal,
  onNavigateTab,
}) => {
  // State for expanded rows (progressive disclosure)
  const [expandedSubtopics, setExpandedSubtopics] = useState<Record<string, boolean>>({});
  const { isMobile } = useLayoutMode();

  const toggleExpand = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedSubtopics((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  if (!goal) {
    return (
      <div className="max-w-3xl mx-auto py-12 text-center">
        <div className="p-8 rounded-2xl border border-dashed border-[#d4d4d8] bg-white">
          <BookOpen className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-[#18181b]">No Active Roadmap</h3>
          <p className="text-xs text-[#71717a] mt-1 mb-5">
            Create a learning goal to generate your personalized AI curriculum roadmap.
          </p>
          <button
            onClick={onOpenCreateGoal}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-xs hover:bg-indigo-700 cursor-pointer"
          >
            + Create Learning Goal
          </button>
        </div>
      </div>
    );
  }

  // Sort subtopics chronologically by assigned Day
  const sortedSubtopics = useMemo(() => {
    return [...goal.subtopics].sort((a, b) => {
      const aDay = a.sessions[0]?.scheduledDayNumber || (a as any).startDayNumber || a.order;
      const bDay = b.sessions[0]?.scheduledDayNumber || (b as any).startDayNumber || b.order;
      if (aDay !== bDay) return aDay - bDay;
      return a.order - b.order;
    });
  }, [goal.subtopics]);

  const studyPulseAction = useMemo(() => {
    if (!user || !stats) return null;
    return getStudyPulseAction(goal, user, stats);
  }, [goal, user, stats]);

  const handlePulseAction = (action: StudyPulseAction) => {
    if (action.type === 'all_caught_up') {
      if (onNavigateTab) onNavigateTab('viva');
      return;
    }
    if (!action.subtopic) {
      if (goal?.subtopics[0]) {
        onOpenSubtopic(goal.subtopics[0]);
      }
      return;
    }
    if (action.targetMode === 'practice') {
      if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(action.subtopic, 'practice');
      } else {
        onOpenSubtopic(action.subtopic);
      }
    } else if (action.targetMode === 'assessment') {
      if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(action.subtopic, 'assessment');
      } else {
        onOpenSubtopic(action.subtopic);
      }
    } else if (action.targetMode === 'learn') {
      if (action.targetSession) {
        onStartFocusSession(action.targetSession, action.subtopic);
      } else if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(action.subtopic, 'learn');
      } else {
        onOpenSubtopic(action.subtopic);
      }
    } else {
      onOpenSubtopic(action.subtopic);
    }
  };

  let foundCurrent = false;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* ⚡ STUDY PULSE */}
      {studyPulseAction && (
        <StudyPulse
          action={studyPulseAction}
          onSelectAction={handlePulseAction}
        />
      )}

      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                Visual Roadmap
              </span>
              <span className="text-xs text-[#71717a]">• {goal.skillLevel}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">
              {goal.subject} → {goal.topic}
            </h1>
            <p className="text-xs text-[#71717a] mt-1">
              Structured progressive curriculum. Click any row to expand details.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <span className="text-xs text-[#71717a] block">Progress</span>
              <span className="text-sm font-bold text-[#18181b]">
                {goal.subtopics.filter((s) => s.status === 'Mastered').length} / {goal.subtopics.length} Mastered
              </span>
            </div>
          </div>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-4 pt-3 mt-3 border-t border-[#f0f0f2] text-xs text-[#71717a]">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Mastered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 ring-2 ring-indigo-100" />
            <span>In Progress</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Circle className="w-3.5 h-3.5 text-[#a1a1aa]" />
            <span>Upcoming</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#a1a1aa]" />
            <span>Locked</span>
          </div>
        </div>
      </div>

      {/* Table Header: Visible on Laptop / Desktop view */}
      {!isMobile && (
        <div className="grid grid-cols-12 items-center px-5 py-3 bg-[#fafaf9] border border-[#e4e4e7] rounded-xl text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
          <div className="col-span-5">Subtopic</div>
          <div className="col-span-2">Priority</div>
          <div className="col-span-2">Time</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1 text-right">Action</div>
        </div>
      )}

      {/* Curriculum Rows: Responsive Desktop Grid / Mobile Compact Card */}
      <div className="space-y-2.5">
        {sortedSubtopics.map((sub, idx) => {
          const isMastered = sub.status === 'Mastered';
          let state: 'completed' | 'current' | 'upcoming' | 'locked' = 'upcoming';

          if (isMastered) {
            state = 'completed';
          } else if (!foundCurrent) {
            state = 'current';
            foundCurrent = true;
          } else {
            state = idx > 2 && sub.status === 'Not Started' ? 'locked' : 'upcoming';
          }

          const isExpanded = !!expandedSubtopics[sub.id];
          const priorityInfo = getPriorityBadge(sub.priority || 'MEDIUM');
          const totalMins =
            sub.estimatedMinutes ||
            sub.sessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0) ||
            60;
          const formattedTotalTime = formatDuration(totalMins);
          const completedSessions = sub.sessions.filter((s) => s.completed).length;

          return (
            <motion.div
              key={sub.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className={`rounded-2xl border transition-all overflow-hidden ${
                state === 'current'
                  ? 'border-indigo-300 bg-white shadow-xs ring-1 ring-indigo-100'
                  : state === 'completed'
                  ? 'border-emerald-200 bg-emerald-50/10 shadow-2xs'
                  : 'border-[#e4e4e7] bg-white hover:border-[#d4d4d8] shadow-2xs'
              }`}
            >
              {/* DESKTOP ROW */}
              {!isMobile && (
                <div
                  onClick={() => toggleExpand(sub.id)}
                  className="grid grid-cols-12 items-center px-5 py-4 cursor-pointer select-none hover:bg-[#fafaf9]/80 transition-colors"
                >
                {/* 1. Subtopic Title & Indicator (Col 1-5) */}
                <div className="col-span-5 flex items-center gap-3 min-w-0 pr-3">
                  <div className="shrink-0">
                    {state === 'completed' && (
                      <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    )}
                    {state === 'current' && (
                      <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center ring-4 ring-indigo-100">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      </div>
                    )}
                    {state === 'upcoming' && (
                      <div className="w-7 h-7 rounded-full bg-[#f4f4f5] border border-[#d4d4d8] text-[#71717a] flex items-center justify-center text-xs font-semibold">
                        {idx + 1}
                      </div>
                    )}
                    {state === 'locked' && (
                      <div className="w-7 h-7 rounded-full bg-[#f4f4f5] border border-[#e4e4e7] text-[#a1a1aa] flex items-center justify-center">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#18181b] truncate">
                        {sub.title}
                      </h3>
                      {sub.isOptional && (
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                          Optional
                        </span>
                      )}
                    </div>
                    {sub.sessions[0]?.scheduledDayNumber && (
                      <span className="text-[10px] text-indigo-600 font-medium block">
                        Day {sub.sessions[0].scheduledDayNumber}
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Priority (Col 6-7) */}
                <div className="col-span-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityInfo.bg}`}
                  >
                    <span>{priorityInfo.emoji}</span>
                    <span>{priorityInfo.label}</span>
                  </span>
                </div>

                {/* 3. Time (Col 8-9) */}
                <div className="col-span-2 text-xs font-medium text-[#52525b] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#71717a]" />
                  <span>{formattedTotalTime}</span>
                </div>

                {/* 4. Status (Col 10-11) */}
                <div className="col-span-2">
                  {state === 'completed' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Completed</span>
                    </span>
                  )}
                  {state === 'current' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                      <span>In Progress</span>
                    </span>
                  )}
                  {state === 'upcoming' && (
                    <span className="text-[11px] font-medium text-[#71717a]">
                      Up Next
                    </span>
                  )}
                  {state === 'locked' && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#a1a1aa]">
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </span>
                  )}
                </div>

                {/* 5. Action (Col 12) */}
                <div className="col-span-1 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenSubtopic(sub);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={(e) => toggleExpand(sub.id, e)}
                    className="p-1 rounded-lg hover:bg-[#f4f4f5] text-[#71717a] cursor-pointer"
                    title={isExpanded ? 'Collapse details' : 'Expand details'}
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              )}

              {/* MOBILE COMPACT ROW */}
              {isMobile && (
                <div
                  onClick={() => toggleExpand(sub.id)}
                  className="p-4 space-y-2.5 cursor-pointer select-none hover:bg-[#fafaf9]/80 transition-colors"
                >
                {/* Title */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#18181b] leading-tight">
                    {sub.title}
                  </h3>
                  <div className="p-1 text-[#71717a] shrink-0">
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </div>

                {/* Priority • Time */}
                <div className="flex items-center gap-2 text-xs text-[#52525b]">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityInfo.bg}`}
                  >
                    <span>{priorityInfo.emoji}</span>
                    <span>{priorityInfo.label}</span>
                  </span>
                  <span className="text-[#d4d4d8]">•</span>
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <Clock className="w-3 h-3 text-[#71717a]" />
                    <span>{formattedTotalTime}</span>
                  </span>
                </div>

                {/* Status & [View] Action */}
                <div className="flex items-center justify-between pt-2 border-t border-[#f0f0f2]">
                  <div>
                    {state === 'completed' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>✓ Completed</span>
                      </span>
                    )}
                    {state === 'current' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                        <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                        <span>In Progress</span>
                      </span>
                    )}
                    {state === 'upcoming' && (
                      <span className="text-xs text-[#71717a]">
                        Up Next
                      </span>
                    )}
                    {state === 'locked' && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#a1a1aa]">
                        <Lock className="w-3 h-3" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenSubtopic(sub);
                    }}
                    className="min-h-[44px] min-w-[64px] px-4 py-2 rounded-xl bg-indigo-600 active:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center justify-center cursor-pointer"
                  >
                    View
                  </button>
                </div>
              </div>
              )}

              {/* Expandable Progressive Details (Tap a row to expand) */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t border-[#f0f0f2] bg-[#fafaf9]/50 p-4 sm:p-5 space-y-4 text-xs"
                  >
                    {/* 1. Description */}
                    <div>
                      <span className="font-bold text-[#27272a] uppercase text-[10px] tracking-wider block mb-1">
                        Description
                      </span>
                      <p className="text-[#52525b] leading-relaxed">{sub.description}</p>
                    </div>

                    {/* 2. Learning Objectives */}
                    {sub.learningObjectives && sub.learningObjectives.length > 0 && (
                      <div>
                        <span className="font-bold text-[#27272a] uppercase text-[10px] tracking-wider block mb-1.5">
                          Learning Objectives
                        </span>
                        <ul className="space-y-1 text-[#52525b]">
                          {sub.learningObjectives.map((obj, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-indigo-600 font-bold">•</span>
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 3. Resources, 4. Practice, 5. Assessment, 6. Mastery */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#f0f0f2]">
                      {/* Resources */}
                      <div className="p-3 rounded-xl bg-white border border-[#e4e4e7] space-y-1.5">
                        <span className="text-[10px] font-bold uppercase text-[#71717a] block">
                          Resources ({completedSessions}/{sub.sessions.length} done)
                        </span>
                        <div className="space-y-1">
                          {sub.sessions.slice(0, 2).map((s) => (
                            <div
                              key={s.id}
                              className="flex items-center justify-between text-[11px] text-[#52525b]"
                            >
                              <span className="truncate max-w-[120px]">{s.title}</span>
                              <span>{s.durationMinutes}m</span>
                            </div>
                          ))}
                          {sub.resources && sub.resources.length > 0 && (
                            <span className="text-[10px] text-indigo-600 block">
                              +{sub.resources.length} video lessons
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Practice */}
                      <div className="p-3 rounded-xl bg-white border border-[#e4e4e7] space-y-1.5">
                        <span className="text-[10px] font-bold uppercase text-[#71717a] block">
                          Practice
                        </span>
                        <p className="text-[11px] text-[#52525b]">
                          {sub.practiceExercises?.length || 0} interactive problem sets ready.
                        </p>
                      </div>

                      {/* Assessment */}
                      <div className="p-3 rounded-xl bg-white border border-[#e4e4e7] space-y-1.5">
                        <span className="text-[10px] font-bold uppercase text-[#71717a] block">
                          Assessment
                        </span>
                        <p className="text-[11px] text-[#52525b]">
                          {sub.assessmentQuestions?.length || 0} diagnostic quiz items.
                        </p>
                      </div>

                      {/* Mastery */}
                      <div className="p-3 rounded-xl bg-white border border-[#e4e4e7] space-y-1.5">
                        <span className="text-[10px] font-bold uppercase text-[#71717a] block">
                          Mastery Level
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-[#f4f4f5] h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full transition-all"
                              style={{ width: `${sub.masteryScore || 0}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-[#18181b]">{sub.masteryScore || 0}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="pt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSubtopic(sub)}
                        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 active:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                      >
                        <span>Open Complete Learning Module</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
