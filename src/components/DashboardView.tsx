import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  PlusCircle,
  ArrowRight,
  Flame,
  Zap,
  BookOpen,
  Award,
  Clock,
  CheckCircle2,
  Hourglass,
  Calendar,
  Bot,
  Target,
  AlertTriangle,
  RotateCcw,
  Trash2,
  HelpCircle,
  TrendingUp,
  Brain,
} from 'lucide-react';
import { UserProfile, UserStats, LearningGoal, Subtopic, StudySessionItem } from '../types';
import { ActiveTab } from './Sidebar';
import {
  getRecommendation,
  getLearningPath,
  getAiInsight,
} from '../lib/recommendationEngine';
import { getStudyPulseAction, StudyPulseAction } from '../lib/studyPulseEngine';
import { StudyPulse } from './StudyPulse';
import { InteractiveLearningPath } from './InteractiveLearningPath';
import { SmartSessionChooserModal, LearningMode } from './SmartSessionChooserModal';

interface DashboardViewProps {
  user: UserProfile;
  stats: UserStats;
  goals: LearningGoal[];
  activeGoal: LearningGoal | null;
  onOpenCreateGoal: () => void;
  onOpenSubtopic: (subtopic: Subtopic) => void;
  onOpenSubtopicWithTab?: (subtopic: Subtopic, tab: 'learn' | 'practice' | 'assessment') => void;
  onStartFocusSession: (session: StudySessionItem, subtopic: Subtopic) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onClearGoal?: (goalId: string) => void;
  onStartPractice?: (subtopic?: Subtopic) => void;
  onStartAssessment?: (subtopic?: Subtopic) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  stats,
  goals,
  activeGoal,
  onOpenCreateGoal,
  onOpenSubtopic,
  onOpenSubtopicWithTab,
  onStartFocusSession,
  onNavigateTab,
  onClearGoal,
  onStartPractice,
  onStartAssessment,
}) => {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [chooserTargetSubtopic, setChooserTargetSubtopic] = useState<Subtopic | null>(null);

  // 1. Dynamic Recommendation based on real user data
  const recommendation = useMemo(() => {
    return getRecommendation(activeGoal, user, stats);
  }, [activeGoal, user, stats]);

  // 2. Interactive Learning Path nodes
  const learningPathNodes = useMemo(() => {
    return getLearningPath(activeGoal, recommendation?.subtopic.id);
  }, [activeGoal, recommendation]);

  // 3. AI Insight of the Day based on real user data
  const aiInsight = useMemo(() => {
    return getAiInsight(activeGoal, user, stats);
  }, [activeGoal, user, stats]);

  // 4. Real-time Study Pulse: Intelligent "Next Best Action"
  const studyPulseAction = useMemo(() => {
    return getStudyPulseAction(activeGoal, user, stats);
  }, [activeGoal, user, stats]);

  // Find next uncompleted session for "Today's Focus" fallback
  const todaysFocus = useMemo(() => {
    if (!activeGoal) return null;
    for (const sub of activeGoal.subtopics) {
      if (sub.status !== 'Mastered') {
        const uncompletedSession = sub.sessions.find((s) => !s.completed);
        if (uncompletedSession) {
          return { subtopic: sub, session: uncompletedSession };
        }
      }
    }
    // If all completed or none
    if (activeGoal.subtopics.length > 0) {
      const firstSub = activeGoal.subtopics[0];
      return { subtopic: firstSub, session: firstSub.sessions[0] || null };
    }
    return null;
  }, [activeGoal]);

  // Subtopic calculation for continue learning
  const currentSubtopic = useMemo(() => {
    if (!activeGoal) return null;
    return (
      activeGoal.subtopics.find((s) => s.status === 'Learning' || s.status === 'Practicing') ||
      activeGoal.subtopics.find((s) => s.status === 'Not Started') ||
      activeGoal.subtopics[0]
    );
  }, [activeGoal]);

  // Overall Goal Progress
  const goalProgress = useMemo(() => {
    if (!activeGoal || activeGoal.subtopics.length === 0) return 0;
    const mastered = activeGoal.subtopics.filter((s) => s.status === 'Mastered').length;
    return Math.round((mastered / activeGoal.subtopics.length) * 100);
  }, [activeGoal]);

  // Completed sessions count
  const completedSessionsCount = useMemo(() => {
    if (!activeGoal) return 0;
    return activeGoal.subtopics.reduce(
      (acc, s) => acc + s.sessions.filter((sess) => sess.completed).length,
      0
    );
  }, [activeGoal]);

  const totalSessionsCount = useMemo(() => {
    if (!activeGoal) return 0;
    return activeGoal.subtopics.reduce((acc, s) => acc + s.sessions.length, 0);
  }, [activeGoal]);

  // Contextual Discovery State Detection
  const contextualTrigger = useMemo(() => {
    if (!activeGoal) return null;

    // 1. Topic completed session, ready for assessment
    const readyForAssessment = activeGoal.subtopics.find(
      (s) => s.sessions.length > 0 && s.sessions.every((sess) => sess.completed) && s.status !== 'Mastered'
    );
    if (readyForAssessment) {
      return {
        type: 'take_assessment',
        title: 'Topic Completed! Ready for Assessment?',
        desc: `You finished all study sessions for "${readyForAssessment.title}". Take the assessment to verify mastery.`,
        actionLabel: 'Take Assessment',
        subtopic: readyForAssessment,
        onAction: () => {
          if (onStartAssessment) onStartAssessment(readyForAssessment);
          else onOpenSubtopic(readyForAssessment);
        },
      };
    }

    // 2. Recent assessment with weak concepts detected
    const subtopicWithWeak = activeGoal.subtopics.find(
      (s) => s.latestAttempt && s.latestAttempt.weakConcepts?.length > 0
    );
    if (subtopicWithWeak) {
      return {
        type: 'review_weak',
        title: 'Targeted Review Recommended',
        desc: `AI Coach identified weak areas in "${subtopicWithWeak.title}": ${subtopicWithWeak.latestAttempt?.weakConcepts.slice(0, 2).join(', ')}. Review now for rapid recall.`,
        actionLabel: 'Review Weak Areas',
        subtopic: subtopicWithWeak,
        onAction: () => onOpenSubtopic(subtopicWithWeak),
      };
    }

    // 3. High overall mastery -> Next mission Viva mode
    if (goalProgress >= 60) {
      return {
        type: 'next_mission',
        title: 'High Mastery Reached! Start Viva Defense',
        desc: `You've achieved ${goalProgress}% curriculum mastery. Test your verbal recall against the AI Oral Examiner in Viva Voce mode.`,
        actionLabel: 'Launch Viva Mode',
        onAction: () => onNavigateTab('viva'),
      };
    }

    return null;
  }, [activeGoal, goalProgress, onOpenSubtopic, onStartAssessment, onNavigateTab]);

  const handleChooseLearningMode = (mode: LearningMode, subtopic: Subtopic) => {
    if (mode === 'learn') {
      if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(subtopic, 'learn');
      } else {
        onOpenSubtopic(subtopic);
      }
    } else if (mode === 'practice') {
      if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(subtopic, 'practice');
      } else if (onStartPractice) {
        onStartPractice(subtopic);
      } else {
        onOpenSubtopic(subtopic);
      }
    } else if (mode === 'quiz') {
      if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(subtopic, 'assessment');
      } else if (onStartAssessment) {
        onStartAssessment(subtopic);
      } else {
        onOpenSubtopic(subtopic);
      }
    } else if (mode === 'mission') {
      onNavigateTab('missions');
    }
  };

  const handleStudyPulseAction = (action: StudyPulseAction) => {
    if (action.type === 'all_caught_up') {
      onNavigateTab('viva');
      return;
    }
    if (!action.subtopic) {
      if (activeGoal?.subtopics[0]) {
        onOpenSubtopic(activeGoal.subtopics[0]);
      }
      return;
    }
    if (action.targetMode === 'practice') {
      if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(action.subtopic, 'practice');
      } else if (onStartPractice) {
        onStartPractice(action.subtopic);
      } else {
        onOpenSubtopic(action.subtopic);
      }
    } else if (action.targetMode === 'assessment') {
      if (onOpenSubtopicWithTab) {
        onOpenSubtopicWithTab(action.subtopic, 'assessment');
      } else if (onStartAssessment) {
        onStartAssessment(action.subtopic);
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

  const hasAnyActivity = goals.length > 0 && activeGoal !== null;

  return (
    <div className="space-y-7 max-w-4xl mx-auto pb-16">
      {/* 1. Personalized Greeting */}
      <header className="space-y-1 border-b border-[#f0f0f2] pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181b]">
              Hi, {user.name || 'Scholar'} 👋
            </h1>
            <p className="text-xs sm:text-sm text-[#71717a] mt-0.5">
              {activeGoal
                ? `Today's learning trajectory for ${activeGoal.subject}. What should you do now?`
                : 'Ready to build new skills? Create your personalized learning goal.'}
            </p>
          </div>

          <button
            onClick={onOpenCreateGoal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Learning Goal</span>
          </button>
        </div>
      </header>

      {/* ⚡ STUDY PULSE: Real-Time Intelligent Next Best Action */}
      {activeGoal && studyPulseAction && (
        <StudyPulse
          action={studyPulseAction}
          onSelectAction={handleStudyPulseAction}
        />
      )}

      {/* Contextual Discovery Alert Banner (Appears only when relevant and no study pulse) */}
      {!studyPulseAction && contextualTrigger && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-indigo-950">
                {contextualTrigger.title}
              </h4>
              <p className="text-xs text-indigo-800/80 mt-0.5 max-w-xl">
                {contextualTrigger.desc}
              </p>
            </div>
          </div>

          <button
            onClick={contextualTrigger.onAction}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <span>{contextualTrigger.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}

      {!hasAnyActivity ? (
        /* Empty State */
        <div className="rounded-2xl border border-dashed border-[#d4d4d8] bg-white p-10 text-center shadow-xs space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#18181b]">No Active Topic Yet</h3>
            <p className="text-xs text-[#71717a] mt-1 max-w-md mx-auto">
              Start by typing any subject or topic you want to master. StudyOS will structure a complete roadmap and schedule for you.
            </p>
          </div>
          <button
            onClick={onOpenCreateGoal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create First Learning Goal</span>
          </button>
        </div>
      ) : (
        <>
          {/* 1. "WHAT SHOULD I STUDY NOW?" (Compact, prominent AI recommendation) */}
          {recommendation && (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base">🎯</span>
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-indigo-900">
                    What should you study now?
                  </h3>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                    recommendation.priority === 'HIGH'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : recommendation.priority === 'LOW'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      recommendation.priority === 'HIGH'
                        ? 'bg-rose-500'
                        : recommendation.priority === 'LOW'
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                  />
                  {recommendation.priority} PRIORITY
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <h4 className="text-xl sm:text-2xl font-black text-[#18181b] tracking-tight">
                    {recommendation.subtopic.title}
                  </h4>

                  <div className="flex items-center gap-3 text-xs text-[#52525b] flex-wrap">
                    <span className="flex items-center gap-1.5 font-semibold text-[#18181b]">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      <span>⏱ {recommendation.durationMinutes} min</span>
                    </span>
                    <span>•</span>
                    <span className="font-medium text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                      {recommendation.timeBreakdown}
                    </span>
                  </div>

                  <p className="text-xs text-[#71717a] mt-0.5 max-w-xl leading-relaxed">
                    {recommendation.reason}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setChooserTargetSubtopic(recommendation.subtopic)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Hourglass className="w-4 h-4" />
                    <span>Start Session</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSubtopic(recommendation.subtopic)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-medium text-[#27272a] transition-colors cursor-pointer"
                  >
                    View Module
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. AI INSIGHT OF THE DAY */}
          {aiInsight && (
            <div className="p-4 rounded-2xl bg-[#fafaf9] border border-[#e4e4e7] flex items-start gap-3 shadow-2xs">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5 border border-indigo-100">
                <Brain className="w-4 h-4" />
              </div>
              <div className="space-y-0.5 text-xs">
                <span className="font-bold text-[#18181b] block">
                  🧠 AI Insight
                </span>
                <p className="text-[#52525b] leading-relaxed">
                  {aiInsight}
                </p>
              </div>
            </div>
          )}

          {/* 3. INTERACTIVE LEARNING PATH */}
          {learningPathNodes.length > 0 && (
            <InteractiveLearningPath
              nodes={learningPathNodes}
              onSelectSubtopic={onOpenSubtopic}
            />
          )}

          {/* 4. Continue Learning */}
          {activeGoal && (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717a]">
                    Continue Learning
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[#18181b] mt-0.5">
                    {activeGoal.subject} — {activeGoal.topic}
                  </h3>
                </div>

                {/* Option to Quit / Clear Topic */}
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#71717a] hover:text-rose-600 transition-colors cursor-pointer px-2.5 py-1 rounded-lg hover:bg-rose-50"
                  title="Quit or clear this learning topic from the dashboard"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Topic</span>
                </button>
              </div>

              {/* Progress Bar & Details */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-[#52525b]">
                  <span>
                    Curriculum Progress ({completedSessionsCount}/{totalSessionsCount} sessions)
                  </span>
                  <span className="font-bold text-[#18181b]">{goalProgress}% Mastered</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#f4f4f5] overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(4, goalProgress)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#f4f4f5]">
                <div className="text-xs text-[#71717a]">
                  Next up:{' '}
                  <span className="font-semibold text-[#18181b]">
                    {currentSubtopic?.title || 'Foundations'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigateTab('roadmap')}
                    className="px-3 py-1.5 rounded-lg border border-[#e4e4e7] hover:bg-[#f4f4f5] text-xs font-medium text-[#52525b]"
                  >
                    View Roadmap
                  </button>
                  {currentSubtopic && (
                    <button
                      onClick={() => onOpenSubtopic(currentSubtopic)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      <span>Continue Module</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. Quick Actions */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-[#71717a] uppercase tracking-wider block">
              Quick Actions
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Practice */}
              <button
                onClick={() => {
                  if (onStartPractice && currentSubtopic) onStartPractice(currentSubtopic);
                  else if (currentSubtopic) onOpenSubtopic(currentSubtopic);
                  else onNavigateTab('roadmap');
                }}
                className="p-3.5 rounded-xl bg-white border border-[#e4e4e7] hover:border-indigo-300 hover:bg-indigo-50/20 text-left transition-all shadow-2xs group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Target className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-[#18181b]">Practice</h4>
                <p className="text-[10px] text-[#71717a] mt-0.5">Solve interactive exercises</p>
              </button>

              {/* Ask AI */}
              <button
                onClick={() => onNavigateTab('coach')}
                className="p-3.5 rounded-xl bg-white border border-[#e4e4e7] hover:border-purple-300 hover:bg-purple-50/20 text-left transition-all shadow-2xs group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Bot className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-[#18181b]">Ask AI Coach</h4>
                <p className="text-[10px] text-[#71717a] mt-0.5">Instant explanations</p>
              </button>

              {/* Take Assessment */}
              <button
                onClick={() => {
                  if (onStartAssessment && currentSubtopic) onStartAssessment(currentSubtopic);
                  else if (currentSubtopic) onOpenSubtopic(currentSubtopic);
                  else onNavigateTab('roadmap');
                }}
                className="p-3.5 rounded-xl bg-white border border-[#e4e4e7] hover:border-emerald-300 hover:bg-emerald-50/20 text-left transition-all shadow-2xs group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Award className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-[#18181b]">Take Assessment</h4>
                <p className="text-[10px] text-[#71717a] mt-0.5">Diagnostic test & score</p>
              </button>

              {/* Start Mission */}
              <button
                onClick={() => onNavigateTab('missions')}
                className="p-3.5 rounded-xl bg-white border border-[#e4e4e7] hover:border-amber-300 hover:bg-amber-50/20 text-left transition-all shadow-2xs group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Zap className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-[#18181b]">Start Mission</h4>
                <p className="text-[10px] text-[#71717a] mt-0.5">Quests & bonus XP</p>
              </button>
            </div>
          </div>

          {/* 5. Progress Summary */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-[#71717a] uppercase tracking-wider block">
              Progress Summary
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Study Time */}
              <div className="p-4 rounded-xl bg-white border border-[#e4e4e7] shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs text-[#71717a] mb-1">
                  <Clock className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Study Time</span>
                </div>
                <span className="text-lg sm:text-xl font-bold text-[#18181b]">
                  {(stats.totalStudyMinutes / 60).toFixed(1)} hrs
                </span>
              </div>

              {/* Current Streak */}
              <div className="p-4 rounded-xl bg-white border border-[#e4e4e7] shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs text-[#71717a] mb-1">
                  <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>Current Streak</span>
                </div>
                <span className="text-lg sm:text-xl font-bold text-[#18181b]">
                  {stats.currentStreakDays} {stats.currentStreakDays === 1 ? 'day' : 'days'}
                </span>
              </div>

              {/* Mastery */}
              <div className="p-4 rounded-xl bg-white border border-[#e4e4e7] shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs text-[#71717a] mb-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Curriculum Mastery</span>
                </div>
                <span className="text-lg sm:text-xl font-bold text-[#18181b]">
                  {goalProgress}%
                </span>
              </div>

              {/* Total XP */}
              <div className="p-4 rounded-xl bg-white border border-[#e4e4e7] shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs text-[#71717a] mb-1">
                  <Zap className="w-3.5 h-3.5 text-indigo-600 fill-indigo-600" />
                  <span>Total XP</span>
                </div>
                <span className="text-lg sm:text-xl font-bold text-[#18181b]">
                  {stats.totalXp} XP
                </span>
              </div>
            </div>
          </div>

          {/* 6. AI Insight Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
              <Brain className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 block">
                AI Recommendation
              </span>
              <p className="text-xs text-[#3f3f46]">
                {goalProgress > 50
                  ? "You've built strong foundational momentum! Reinforce long-term retention by solving 2 practice problems before starting the next module."
                  : stats.currentStreakDays > 0
                  ? "Consistency beats intensity. One 20-minute session today will preserve your streak and deepen neuro-retention."
                  : "Start with high-priority subtopics first to build an unshakeable conceptual framework."}
              </p>
            </div>
          </div>
        </>
      )}

      {/* Confirmation Dialog for Quitting / Clearing Topic */}
      {confirmClearOpen && activeGoal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmClearOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto cursor-pointer"
        >
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4 border border-[#e4e4e7] cursor-default">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#18181b]">Clear this Learning Topic?</h3>
                <p className="text-xs text-[#71717a]">
                  Are you sure you want to quit and clear <strong>"{activeGoal.subject}"</strong>? The current roadmap will be removed from your active dashboard.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f0f0f2]">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#52525b]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onClearGoal) {
                    onClearGoal(activeGoal.id);
                  }
                  setConfirmClearOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                Clear & Quit Topic
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smart Session Chooser Modal */}
      {chooserTargetSubtopic && (
        <SmartSessionChooserModal
          isOpen={!!chooserTargetSubtopic}
          onClose={() => setChooserTargetSubtopic(null)}
          subtopic={chooserTargetSubtopic}
          recommendation={recommendation}
          onSelectMode={(mode, sub) => {
            setChooserTargetSubtopic(null);
            handleChooseLearningMode(mode, sub);
          }}
        />
      )}
    </div>
  );
};
