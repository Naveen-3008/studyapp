import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Video,
  FileText,
  Code2,
  HelpCircle,
  Award,
  Sparkles,
  CheckCircle2,
  Play,
  RotateCcw,
  ExternalLink,
  Hourglass,
  Loader2,
  AlertCircle,
  Save,
  Send,
  Zap,
  Pencil,
  X,
} from 'lucide-react';
import {
  Subtopic,
  LearningGoal,
  StudySessionItem,
  YouTubeResource,
  PracticeExercise,
  AssessmentQuestion,
  SessionFeel,
  AssessmentAttempt,
} from '../types';
import {
  generateSubtopicContent,
  searchYouTubeResources,
  evaluatePractice,
  evaluateAssessment,
} from '../lib/api';
import { useLayoutMode } from '../context/LayoutContext';
import {
  completeStudySession,
  completePracticeExercise,
  recordAssessmentResult,
  getStore,
  saveStore,
} from '../lib/storage';

interface SubtopicLearningViewProps {
  subtopic: Subtopic;
  goal: LearningGoal;
  initialTab?: SubtopicTab;
  onBack: () => void;
  onStartFocusSession: (session: StudySessionItem, subtopic: Subtopic) => void;
  onSubtopicUpdated: () => void;
}

type SubtopicTab = 'learn' | 'practice' | 'assessment' | 'mastery';

export const SubtopicLearningView: React.FC<SubtopicLearningViewProps> = ({
  subtopic,
  goal,
  initialTab = 'learn',
  onBack,
  onStartFocusSession,
  onSubtopicUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<SubtopicTab>(initialTab);
  const { isMobile } = useLayoutMode();

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [loadingContent, setLoadingContent] = useState(false);
  const [subtopicData, setSubtopicData] = useState<Subtopic>(subtopic);

  // Secondary actions state
  const [showVideoResources, setShowVideoResources] = useState(false);
  const [showNotesPanel, setShowNotesPanel] = useState(false);

  // Video state
  const [videos, setVideos] = useState<YouTubeResource[]>(
    Array.isArray(subtopic.resources) ? subtopic.resources : []
  );
  const [loadingVideos, setLoadingVideos] = useState(false);

  // Notes & In-Depth Explanation editing state
  const [notes, setNotes] = useState(subtopic.notes || '');
  const [notesSaved, setNotesSaved] = useState(false);
  const [editingExplanation, setEditingExplanation] = useState(false);
  const [explanationDraft, setExplanationDraft] = useState(subtopic.detailedContent || '');
  const [explanationSaved, setExplanationSaved] = useState(false);

  // Practice state
  const [practiceList, setPracticeList] = useState<PracticeExercise[]>(
    Array.isArray(subtopic.practiceExercises) ? subtopic.practiceExercises : []
  );
  const [activePracticeIndex, setActivePracticeIndex] = useState(0);
  const [userPracticeAnswer, setUserPracticeAnswer] = useState('');
  const [evaluatingPractice, setEvaluatingPractice] = useState(false);
  const [practiceFeedback, setPracticeFeedback] = useState<any>(null);

  // Assessment state
  const [assessmentQuestions, setAssessmentQuestions] = useState<AssessmentQuestion[]>(
    Array.isArray(subtopic.assessmentQuestions) ? subtopic.assessmentQuestions : []
  );
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, string>>({});
  const [evaluatingAssessment, setEvaluatingAssessment] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState<any>(subtopic.latestAttempt || null);

  // Session feel modal state
  const [completingSession, setCompletingSession] = useState<StudySessionItem | null>(null);
  const [sessionFeel, setSessionFeel] = useState<SessionFeel>('Good');
  const [sessionTakeaway, setSessionTakeaway] = useState('');

  // Load in-depth content if not already generated
  useEffect(() => {
    async function loadInDepth() {
      const currentPractice = Array.isArray(subtopicData.practiceExercises)
        ? subtopicData.practiceExercises
        : [];
      const currentAssessments = Array.isArray(subtopicData.assessmentQuestions)
        ? subtopicData.assessmentQuestions
        : [];

      if (
        !subtopicData.detailedContent ||
        currentPractice.length === 0 ||
        currentAssessments.length === 0
      ) {
        setLoadingContent(true);
        try {
          const res = await generateSubtopicContent({
            subject: goal.subject,
            topic: goal.topic,
            subtopicTitle: subtopicData.title,
            subtopicDescription: subtopicData.description,
            skillLevel: goal.skillLevel,
          });

          if (res.success) {
            const payload = res.content || res;
            const nextPractice = Array.isArray(payload.practiceExercises)
              ? payload.practiceExercises.map((ex: any, i: number) => ({
                  ...ex,
                  id: ex.id || `practice_${i + 1}`,
                  subtopicId: subtopic.id,
                }))
              : currentPractice;
            const nextAssessments = Array.isArray(payload.assessmentQuestions)
              ? payload.assessmentQuestions.map((q: any, i: number) => ({
                  ...q,
                  id: q.id || `q_${i + 1}`,
                }))
              : currentAssessments;

            const updated: Subtopic = {
              ...subtopicData,
              detailedContent: payload.detailedContent || subtopicData.detailedContent,
              learningObjectives: Array.isArray(payload.learningObjectives)
                ? payload.learningObjectives
                : subtopicData.learningObjectives || [],
              keyConcepts: Array.isArray(payload.keyConcepts)
                ? payload.keyConcepts
                : subtopicData.keyConcepts || [],
              practiceExercises: nextPractice,
              assessmentQuestions: nextAssessments,
            };

            setSubtopicData(updated);
            setExplanationDraft(updated.detailedContent || '');
            setPracticeList(nextPractice);
            setAssessmentQuestions(nextAssessments);

            // Persist to store
            const store = getStore();
            const g = store.goals.find((item) => item.id === goal.id);
            if (g) {
              const subIdx = g.subtopics.findIndex((s) => s.id === subtopic.id);
              if (subIdx !== -1) {
                g.subtopics[subIdx] = updated;
                saveStore(store);
              }
            }
          }
        } catch (err) {
          console.error('Error generating detailed content:', err);
        } finally {
          setLoadingContent(false);
        }
      }
    }

    loadInDepth();
  }, [subtopic.id]);

  // Load YouTube videos when Video Lessons panel is opened
  useEffect(() => {
    async function fetchVideos() {
      if (videos.length === 0) {
        setLoadingVideos(true);
        try {
          const res = await searchYouTubeResources({
            subject: goal.subject,
            subtopic: subtopicData.title,
          });
          const foundVideos = res.videos || res.resources;
          if (res.success && Array.isArray(foundVideos)) {
            setVideos(foundVideos);
            // Save to store
            const store = getStore();
            const g = store.goals.find((item) => item.id === goal.id);
            if (g) {
              const s = g.subtopics.find((item) => item.id === subtopic.id);
              if (s) {
                s.resources = foundVideos;
                saveStore(store);
              }
            }
          }
        } catch (e) {
          console.error(e);
        } finally {
          setLoadingVideos(false);
        }
      }
    }
    if (showVideoResources) {
      fetchVideos();
    }
  }, [showVideoResources]);

  // Save notes
  const handleSaveNotes = () => {
    const store = getStore();
    const g = store.goals.find((item) => item.id === goal.id);
    if (g) {
      const s = g.subtopics.find((item) => item.id === subtopic.id);
      if (s) {
        s.notes = notes;
        saveStore(store);
        setSubtopicData((prev) => ({ ...prev, notes }));
        setNotesSaved(true);
        onSubtopicUpdated();
        setTimeout(() => setNotesSaved(false), 2000);
      }
    }
  };

  // Save edited in-depth explanation
  const handleSaveExplanation = () => {
    const store = getStore();
    const g = store.goals.find((item) => item.id === goal.id);
    if (g) {
      const s = g.subtopics.find((item) => item.id === subtopic.id);
      if (s) {
        s.detailedContent = explanationDraft;
        saveStore(store);
      }
    }
    setSubtopicData((prev) => ({ ...prev, detailedContent: explanationDraft }));
    setEditingExplanation(false);
    setExplanationSaved(true);
    onSubtopicUpdated();
    setTimeout(() => setExplanationSaved(false), 2000);
  };

  // Regenerate in-depth AI explanation
  const handleRegenerateExplanation = async () => {
    setLoadingContent(true);
    try {
      const res = await generateSubtopicContent({
        subject: goal.subject,
        topic: goal.topic,
        subtopicTitle: subtopicData.title,
        subtopicDescription: subtopicData.description,
        skillLevel: goal.skillLevel,
      });
      if (res.success) {
        const payload = res.content || res;
        const newDetailed = payload.detailedContent || subtopicData.detailedContent || '';
        const newObjectives = Array.isArray(payload.learningObjectives)
          ? payload.learningObjectives
          : subtopicData.learningObjectives;
        const newConcepts = Array.isArray(payload.keyConcepts)
          ? payload.keyConcepts
          : subtopicData.keyConcepts;

        const updated: Subtopic = {
          ...subtopicData,
          detailedContent: newDetailed,
          learningObjectives: newObjectives,
          keyConcepts: newConcepts,
        };
        setSubtopicData(updated);
        setExplanationDraft(newDetailed);

        const store = getStore();
        const g = store.goals.find((item) => item.id === goal.id);
        if (g) {
          const subIdx = g.subtopics.findIndex((s) => s.id === subtopic.id);
          if (subIdx !== -1) {
            g.subtopics[subIdx] = updated;
            saveStore(store);
          }
        }
        onSubtopicUpdated();
      }
    } catch (err) {
      console.error('Error regenerating detailed explanation:', err);
    } finally {
      setLoadingContent(false);
    }
  };

  // Complete session flow
  const handleConfirmCompleteSession = () => {
    if (!completingSession) return;
    completeStudySession(goal.id, subtopic.id, completingSession.id, sessionFeel, sessionTakeaway);
    setCompletingSession(null);
    setSessionTakeaway('');
    onSubtopicUpdated();

    // Update local state
    setSubtopicData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === completingSession.id
          ? {
              ...s,
              completed: true,
              completedAt: new Date().toISOString(),
              sessionFeel,
              keyTakeaway: sessionTakeaway,
            }
          : s
      ),
    }));
  };

  // Evaluate Practice
  const handleEvaluatePractice = async () => {
    const currentEx = practiceList[activePracticeIndex];
    if (!currentEx || !userPracticeAnswer.trim()) return;

    setEvaluatingPractice(true);
    setPracticeFeedback(null);

    try {
      const res = await evaluatePractice({
        subject: goal.subject,
        subtopicTitle: subtopicData.title,
        exerciseTitle: currentEx.title,
        problemStatement: currentEx.problemStatement,
        sampleSolution: currentEx.sampleSolution,
        userAnswer: userPracticeAnswer.trim(),
      });

      if (res.success) {
        const evalData = res.evaluation || res;
        const normalizedFeedback = {
          passed:
            evalData.passed ??
            evalData.isCorrect ??
            (evalData.status === 'Correct' || evalData.status === 'Mostly Correct'),
          status: evalData.status,
          feedback: evalData.feedback || 'Solution evaluated.',
          hints:
            evalData.hints ||
            (Array.isArray(evalData.suggestions) && evalData.suggestions.length > 0
              ? evalData.suggestions.join(' ')
              : undefined),
        };
        setPracticeFeedback(normalizedFeedback);
        completePracticeExercise(
          goal.id,
          subtopic.id,
          currentEx.id,
          userPracticeAnswer.trim(),
          normalizedFeedback.feedback
        );
        setPracticeList((prev) =>
          prev.map((ex, idx) =>
            idx === activePracticeIndex
              ? { ...ex, isCompleted: true, userAnswer: userPracticeAnswer.trim(), feedback: normalizedFeedback.feedback }
              : ex
          )
        );
        onSubtopicUpdated();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEvaluatingPractice(false);
    }
  };

  // Evaluate Assessment
  const handleSubmitAssessment = async () => {
    if (assessmentQuestions.length === 0) return;

    setEvaluatingAssessment(true);
    try {
      const res = await evaluateAssessment({
        subject: goal.subject,
        subtopicTitle: subtopicData.title,
        questions: assessmentQuestions,
        userAnswers: assessmentAnswers,
      });

      if (res.success) {
        const evalData = res.evaluation || res;
        const score = typeof evalData.score === 'number' ? evalData.score : 0;
        const attempt: AssessmentAttempt = {
          id: 'att_' + Date.now(),
          subtopicId: subtopic.id,
          attemptedAt: new Date().toISOString(),
          score,
          passed: Boolean(evalData.passed ?? score >= 70),
          totalQuestions: evalData.totalQuestions || assessmentQuestions.length,
          correctCount: evalData.correctCount ?? 0,
          userAnswers: assessmentAnswers,
          weakConcepts: evalData.weakConcepts || evalData.weakAreas || [],
          recommendedRevision: evalData.recommendedRevision || evalData.feedback || '',
        };

        setAssessmentResult(attempt);
        setSubtopicData((prev) => ({
          ...prev,
          latestAttempt: attempt,
          adaptivePlan: evalData.adaptivePlan || prev.adaptivePlan,
          masteryScore: score,
          status: score >= 90 ? 'Mastered' : score >= 70 ? 'Assessed' : score >= 50 ? 'Practicing' : 'Learning',
        }));
        recordAssessmentResult(goal.id, subtopic.id, attempt, evalData.adaptivePlan);
        onSubtopicUpdated();
        setActiveTab('mastery');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEvaluatingAssessment(false);
    }
  };

  const tabs: { id: SubtopicTab; label: string; stepName: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'learn', label: '1. Learn', stepName: 'Learn', icon: BookOpen },
    { id: 'practice', label: '2. Practice', stepName: 'Practice', icon: Code2 },
    { id: 'assessment', label: '3. Assess', stepName: 'Assess', icon: HelpCircle },
    { id: 'mastery', label: '4. Master', stepName: 'Master', icon: Award },
  ];

  const currentStepIndex = tabs.findIndex((t) => t.id === activeTab);

  const handleContinue = () => {
    if (activeTab === 'learn') {
      setActiveTab('practice');
    } else if (activeTab === 'practice') {
      if (activePracticeIndex < practiceList.length - 1) {
        setActivePracticeIndex(activePracticeIndex + 1);
      } else {
        setActiveTab('assessment');
      }
    } else if (activeTab === 'assessment') {
      if (assessmentResult || subtopicData.latestAttempt) {
        setActiveTab('mastery');
      } else {
        const assessCard = document.getElementById('assessment-card');
        if (assessCard) assessCard.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (activeTab === 'mastery') {
      onBack();
    }
  };

  const getContinueLabel = () => {
    if (activeTab === 'learn') return 'Continue to Practice';
    if (activeTab === 'practice') {
      return activePracticeIndex < practiceList.length - 1 ? 'Next Challenge' : 'Continue to Assess';
    }
    if (activeTab === 'assessment') {
      return (assessmentResult || subtopicData.latestAttempt) ? 'View Mastery Results' : 'Take Assessment';
    }
    return 'Return to Roadmap';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24 md:pb-20">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f0f0f2] pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-[#52525b] hover:text-[#18181b] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#71717a] font-medium">
                {goal.subject} → {goal.topic}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  subtopicData.status === 'Mastered'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-indigo-100 text-indigo-800'
                }`}
              >
                {subtopicData.status}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">
              {subtopicData.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-[#71717a] tracking-wider block">
              Subtopic Mastery
            </span>
            <span className="text-base font-bold text-[#18181b]">
              {subtopicData.masteryScore}%
            </span>
          </div>
        </div>
      </div>

      {/* Learning Flow Stepper: Learn → Practice → Assess → Master */}
      <div className="p-2.5 sm:p-3.5 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs">
        <div className="flex items-center justify-between gap-1 sm:gap-2">
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            const isCompleted = currentStepIndex > idx || (idx === 3 && subtopicData.status === 'Mastered');
            return (
              <React.Fragment key={tab.id}>
                <button
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 min-h-[44px] flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-1.5 sm:px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-200'
                      : isCompleted
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70 hover:bg-emerald-100'
                      : 'bg-[#fafaf9] text-[#71717a] border border-[#e4e4e7] hover:text-[#18181b] hover:bg-[#f4f4f5]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isCompleted
                        ? 'bg-emerald-200 text-emerald-800'
                        : 'bg-[#e4e4e7] text-[#52525b]'
                    }`}
                  >
                    {isCompleted ? '✓' : idx + 1}
                  </span>
                  <span className="truncate">{tab.stepName}</span>
                </button>
                {idx < tabs.length - 1 && (
                  <span
                    className={`text-xs font-bold shrink-0 px-0.5 ${
                      currentStepIndex > idx ? 'text-emerald-500' : 'text-[#d4d4d8]'
                    }`}
                  >
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Loading Banner */}
      {loadingContent && (
        <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-900 text-xs flex items-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
          <span>StudyOS AI is preparing comprehensive in-depth learning materials, practice, and assessments...</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1: LEARN                                             */}
      {/* ======================================================== */}
      {activeTab === 'learn' && (
        <div className="space-y-6">
          {/* Objectives & Key Concepts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs">
              <span className="text-xs font-bold text-[#18181b] uppercase tracking-wider block mb-2">
                🎯 Learning Objectives
              </span>
              <ul className="space-y-1.5 text-xs text-[#52525b]">
                {subtopicData.learningObjectives?.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-indigo-500 font-bold">•</span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs">
              <span className="text-xs font-bold text-[#18181b] uppercase tracking-wider block mb-2">
                🔑 Key Concepts & Mechanisms
              </span>
              <ul className="space-y-1.5 text-xs text-[#52525b]">
                {subtopicData.keyConcepts?.map((kc, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{kc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* In-depth Detailed Content & Notes */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0f0f2] pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#18181b] uppercase tracking-wider">
                  📖 In-Depth Explanation
                </span>
                {explanationSaved && (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    Saved ✓
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {!editingExplanation ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setExplanationDraft(subtopicData.detailedContent || '');
                        setEditingExplanation(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#3f3f46] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{subtopicData.detailedContent ? 'Edit Explanation' : 'Write Detailed Notes'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRegenerateExplanation}
                      disabled={loadingContent}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-semibold text-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className={`w-3 h-3 ${loadingContent ? 'animate-spin' : ''}`} />
                      <span>{loadingContent ? 'Generating...' : 'Regenerate AI Guide'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditingExplanation(false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#71717a] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveExplanation}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                    >
                      <Save className="w-3 h-3" />
                      <span>Save Explanation</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {editingExplanation ? (
              <div className="space-y-2">
                <textarea
                  value={explanationDraft}
                  onChange={(e) => setExplanationDraft(e.target.value)}
                  rows={12}
                  placeholder="Write or expand your detailed explanation, step-by-step walkthrough, examples, and formulas here..."
                  className="w-full p-3.5 text-xs sm:text-sm rounded-xl border border-[#d4d4d8] bg-[#fbfbfa] text-[#18181b] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 leading-relaxed font-mono"
                />
                <p className="text-[11px] text-[#71717a]">
                  Supports headings (<code>### Heading</code>), bullet lists (<code>- item</code>), bold text (<code>**bold**</code>), and code blocks (<code>```</code>).
                </p>
              </div>
            ) : subtopicData.detailedContent ? (
              <div className="space-y-3 text-sm text-[#27272a] leading-relaxed">
                {subtopicData.detailedContent.split(/```/).map((segment, segIdx) => {
                  if (segIdx % 2 === 1) {
                    const firstNewline = segment.indexOf('\n');
                    const codeBody = firstNewline !== -1 ? segment.slice(firstNewline + 1) : segment;
                    return (
                      <pre
                        key={segIdx}
                        className="p-3.5 rounded-xl bg-[#18181b] text-emerald-400 font-mono text-xs overflow-x-auto whitespace-pre"
                      >
                        {codeBody.trimEnd()}
                      </pre>
                    );
                  }
                  return (
                    <div key={segIdx} className="space-y-2">
                      {segment.split('\n').map((line, lineIdx) => {
                        const trimmed = line.trim();
                        if (!trimmed) return null;
                        if (trimmed.startsWith('#### ')) {
                          return (
                            <h4 key={lineIdx} className="text-sm font-bold text-[#18181b] pt-2">
                              {trimmed.replace(/^####\s+/, '')}
                            </h4>
                          );
                        }
                        if (trimmed.startsWith('### ')) {
                          return (
                            <h3 key={lineIdx} className="text-base font-bold text-[#18181b] pt-2">
                              {trimmed.replace(/^###\s+/, '')}
                            </h3>
                          );
                        }
                        if (trimmed.startsWith('## ')) {
                          return (
                            <h2 key={lineIdx} className="text-base font-bold text-[#18181b] pt-2">
                              {trimmed.replace(/^##\s+/, '')}
                            </h2>
                          );
                        }
                        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                          const content = trimmed.slice(2);
                          const parts = content.split(/(\*\*[^*]+\*\*)/g);
                          return (
                            <div key={lineIdx} className="flex items-start gap-2 pl-2 text-xs sm:text-sm text-[#3f3f46]">
                              <span className="text-indigo-500 font-bold mt-0.5">•</span>
                              <span>
                                {parts.map((part, pIdx) =>
                                  part.startsWith('**') && part.endsWith('**') ? (
                                    <strong key={pIdx} className="font-semibold text-[#18181b]">
                                      {part.slice(2, -2)}
                                    </strong>
                                  ) : (
                                    <React.Fragment key={pIdx}>{part}</React.Fragment>
                                  )
                                )}
                              </span>
                            </div>
                          );
                        }
                        const parts = trimmed.split(/(\*\*[^*]+\*\*)/g);
                        return (
                          <p key={lineIdx} className="text-xs sm:text-sm text-[#3f3f46] leading-relaxed">
                            {parts.map((part, pIdx) =>
                              part.startsWith('**') && part.endsWith('**') ? (
                                <strong key={pIdx} className="font-semibold text-[#18181b]">
                                  {part.slice(2, -2)}
                                </strong>
                              ) : (
                                <React.Fragment key={pIdx}>{part}</React.Fragment>
                              )
                            )}
                          </p>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#fafaf9] border border-dashed border-[#d4d4d8] space-y-2">
                <p className="text-xs text-[#52525b]">
                  {subtopicData.description || 'No detailed explanation loaded yet.'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setExplanationDraft(subtopicData.description || '');
                      setEditingExplanation(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#e4e4e7] hover:bg-[#f4f4f5] text-xs font-semibold text-[#18181b] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Write Detailed Notes</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRegenerateExplanation}
                    disabled={loadingContent}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Generate Detailed AI Notes</span>
                  </button>
                </div>
              </div>
            )}

            {/* Inline Detailed Study Notes Field */}
            <div className="pt-4 border-t border-[#f0f0f2] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#18181b] uppercase tracking-wider block">
                    📝 Detailed Personal Notes
                  </span>
                  <span className="text-[11px] text-[#71717a]">
                    Add your own detailed notes, examples, or summary here (included in your Mastery Book PDF).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-colors cursor-pointer shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{notesSaved ? 'Saved ✓' : 'Save Notes'}</span>
                </button>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={5}
                placeholder={`Write your detailed notes for ${subtopicData.title} here (definitions, key formulas, examples, code snippets, or takeaways)...`}
                className="w-full p-3.5 text-xs sm:text-sm rounded-xl border border-[#d4d4d8] bg-[#fbfbfa] text-[#18181b] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 leading-relaxed"
              />
            </div>
          </div>

          {/* Study Sessions Checklist */}
          <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-3">
            <span className="text-xs font-bold text-[#18181b] uppercase tracking-wider block">
              ⏱ Scheduled Study Sessions
            </span>
            <div className="space-y-2">
              {(subtopicData.sessions || []).map((sess, idx) => (
                <div
                  key={sess.id}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    sess.completed
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : 'border-[#e4e4e7] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => !sess.completed && setCompletingSession(sess)}
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                        sess.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-[#d4d4d8] hover:border-indigo-600'
                      }`}
                    >
                      {sess.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                    <div>
                      <h4
                        className={`text-xs font-bold ${
                          sess.completed ? 'text-emerald-900 line-through' : 'text-[#18181b]'
                        }`}
                      >
                        {sess.title}
                      </h4>
                      <span className="text-[10px] text-[#71717a]">
                        {sess.durationMinutes} min • {sess.completed ? `Completed (${sess.sessionFeel || 'Good'})` : 'Ready to start'}
                      </span>
                    </div>
                  </div>

                  {!sess.completed && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onStartFocusSession(sess, subtopicData)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
                      >
                        <Hourglass className="w-3.5 h-3.5" />
                        <span>Focus Mode</span>
                      </button>
                      <button
                        onClick={() => setCompletingSession(sess)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#e4e4e7] hover:bg-[#f4f4f5] text-xs font-medium text-[#52525b]"
                      >
                        Mark Done (+10 XP)
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Secondary Actions Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#fafaf9] border border-[#e4e4e7]">
            <span className="text-xs font-semibold text-[#52525b]">
              Supplementary Resources & Personal Scratchpad
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowVideoResources(!showVideoResources)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  showVideoResources
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white border-[#e4e4e7] text-[#3f3f46] hover:bg-[#f4f4f5]'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Video Lessons ({videos.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNotesPanel(!showNotesPanel)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  showNotesPanel
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white border-[#e4e4e7] text-[#3f3f46] hover:bg-[#f4f4f5]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Notes & Scratchpad</span>
              </button>
            </div>
          </div>

          {/* Secondary Action: Video Lessons Panel */}
          {showVideoResources && (
            <div className="p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#18181b]">Curated Video Lessons</h3>
                  <p className="text-xs text-[#71717a]">
                    Verified YouTube tutorials for {subtopicData.title}.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    setLoadingVideos(true);
                    try {
                      const res = await searchYouTubeResources({
                        subject: goal.subject,
                        subtopic: subtopicData.title,
                      });
                      const foundVideos = res.videos || res.resources;
                      if (res.success && Array.isArray(foundVideos)) {
                        setVideos(foundVideos);
                      }
                    } finally {
                      setLoadingVideos(false);
                    }
                  }}
                  disabled={loadingVideos}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5]"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${loadingVideos ? 'animate-spin' : ''}`} />
                  <span>Refresh Videos</span>
                </button>
              </div>

              {loadingVideos ? (
                <div className="p-8 text-center">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600 mx-auto mb-2" />
                  <p className="text-xs text-[#71717a]">Finding the best educational videos on YouTube...</p>
                </div>
              ) : videos.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-[#d4d4d8] rounded-xl bg-white">
                  <p className="text-xs text-[#71717a]">No videos found. Click refresh to query YouTube catalog.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {videos.map((vid) => (
                    <div
                      key={vid.id}
                      className="rounded-2xl border border-[#e4e4e7] bg-white overflow-hidden shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between"
                    >
                      <div className="relative aspect-video bg-black/90">
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <a
                          href={vid.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute inset-0 bg-black/30 hover:bg-black/10 transition-colors flex items-center justify-center group"
                        >
                          <div className="w-10 h-10 rounded-full bg-white/90 text-red-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-red-600 ml-0.5" />
                          </div>
                        </a>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                            {vid.channelTitle}
                          </span>
                          <h4 className="text-xs font-bold text-[#18181b] line-clamp-2 mt-0.5">
                            {vid.title}
                          </h4>
                        </div>

                        <div className="pt-3 mt-3 border-t border-[#f4f4f5] flex items-center justify-between">
                          <span className="text-[10px] text-[#71717a] font-mono">{vid.duration}</span>
                          <a
                            href={vid.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            <span>Watch on YouTube</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Secondary Action: Personal Notes Panel */}
          {showNotesPanel && (
            <div className="p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#18181b] uppercase tracking-wider">
                  📝 Personal Study Notes
                </span>
                <button
                  onClick={handleSaveNotes}
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
                >
                  <Save className="w-3 h-3" />
                  <span>{notesSaved ? 'Saved!' : 'Save Notes'}</span>
                </button>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Record your thoughts, definitions, or code snippets here (these will be included in your StudyOS Mastery Book PDF)..."
                className="w-full p-3 text-xs rounded-xl border border-[#d4d4d8] bg-[#fbfbfa] text-[#18181b] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
              />
            </div>
          )}

          {/* Primary Step Transition Button */}
          <div className="pt-4 border-t border-[#f0f0f2] flex items-center justify-between">
            <div className="text-xs text-[#71717a]">
              Finished reading? Solidify your learning with interactive practice.
            </div>
            <button
              onClick={() => setActiveTab('practice')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <span>Proceed to Practice (Step 2)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: PRACTICE                                          */}
      {/* ======================================================== */}
      {activeTab === 'practice' && (
        <div className="space-y-6">
          {practiceList.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-[#d4d4d8] rounded-2xl bg-white">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600 mx-auto mb-2" />
              <p className="text-xs text-[#71717a]">Generating hands-on practice challenges...</p>
            </div>
          ) : (
            <>
              {/* Exercise Selector Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {practiceList.map((ex, i) => (
                  <button
                    key={ex.id || i}
                    onClick={() => {
                      setActivePracticeIndex(i);
                      setUserPracticeAnswer(ex.userAnswer || '');
                      setPracticeFeedback(ex.feedback ? { feedback: ex.feedback, passed: true } : null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap ${
                      activePracticeIndex === i
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : ex.isCompleted
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-white text-[#52525b] border-[#e4e4e7] hover:bg-[#f4f4f5]'
                    }`}
                  >
                    Challenge {i + 1} {ex.isCompleted ? '✓' : ''}
                  </button>
                ))}
              </div>

              {/* Current Exercise Detail */}
              {practiceList[activePracticeIndex] && (
                <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider">
                        Practice Exercise {activePracticeIndex + 1}
                      </span>
                      <h3 className="text-base font-bold text-[#18181b]">
                        {practiceList[activePracticeIndex].title}
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      +20 XP Reward
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#fbfbfa] border border-[#f0f0f2] text-xs text-[#27272a] leading-relaxed">
                    <p className="font-medium">{practiceList[activePracticeIndex].problemStatement}</p>
                  </div>

                  {(practiceList[activePracticeIndex].starterCodeOrHint ||
                    (practiceList[activePracticeIndex] as any).starterCode) && (
                    <div>
                      <span className="text-[11px] font-semibold text-[#71717a] block mb-1">
                        Starter Template / Hint:
                      </span>
                      <pre className="p-3 rounded-xl bg-[#18181b] text-emerald-400 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                        {practiceList[activePracticeIndex].starterCodeOrHint ||
                          (practiceList[activePracticeIndex] as any).starterCode}
                      </pre>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#18181b] mb-1.5">
                      Your Solution / Answer:
                    </label>
                    <textarea
                      value={userPracticeAnswer}
                      onChange={(e) => setUserPracticeAnswer(e.target.value)}
                      rows={5}
                      placeholder="Write your explanation or code solution here..."
                      className="w-full p-3 rounded-xl border border-[#d4d4d8] bg-white text-xs font-mono text-[#18181b] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      onClick={handleEvaluatePractice}
                      disabled={evaluatingPractice || !userPracticeAnswer.trim()}
                      className="inline-flex items-center gap-2 py-2 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      {evaluatingPractice ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>AI is evaluating...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Evaluate Solution with AI</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Practice Feedback Output */}
                  {practiceFeedback && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-4 rounded-xl border text-xs space-y-2 ${
                        practiceFeedback.passed
                          ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
                          : 'border-amber-200 bg-amber-50/40 text-amber-900'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>AI Tutor Evaluation & Feedback:</span>
                      </div>
                      <p className="leading-relaxed whitespace-pre-line">
                        {practiceFeedback.feedback}
                      </p>
                      {practiceFeedback.hints && (
                        <p className="text-[11px] text-[#52525b] italic pt-1 border-t border-black/5">
                          Tip: {practiceFeedback.hints}
                        </p>
                      )}
                    </motion.div>
                  )}

                  <div className="pt-4 border-t border-[#f0f0f2] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        if (activePracticeIndex > 0) setActivePracticeIndex(activePracticeIndex - 1);
                      }}
                      disabled={activePracticeIndex === 0}
                      className="text-xs text-[#71717a] hover:text-[#18181b] disabled:opacity-40 cursor-pointer"
                    >
                      ← Previous Challenge
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activePracticeIndex < practiceList.length - 1) {
                          setActivePracticeIndex(activePracticeIndex + 1);
                        } else {
                          setActiveTab('assessment');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      <span>{activePracticeIndex < practiceList.length - 1 ? 'Next Challenge →' : 'Proceed to Assess (Step 3) →'}</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: ASSESSMENT                                        */}
      {/* ======================================================== */}
      {activeTab === 'assessment' && (
        <div id="assessment-card" className="space-y-6">
          <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#18181b]">Knowledge Mastery Assessment</h3>
              <p className="text-xs text-[#71717a]">
                Pass this assessment (70%+) to earn mastery credit, XP, and unlock next modules.
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
              <Zap className="w-3.5 h-3.5 fill-indigo-600" />
              <span>+30 to +80 XP</span>
            </div>
          </div>

          {assessmentQuestions.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-[#d4d4d8] rounded-2xl bg-white">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600 mx-auto mb-2" />
              <p className="text-xs text-[#71717a]">Generating dynamic assessment questions...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {assessmentQuestions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600 shrink-0">
                      {idx + 1}
                    </span>
                    <p className="text-xs font-semibold text-[#18181b] flex-1">
                      {q.question}
                    </p>
                    <span className="text-[10px] font-mono text-[#a1a1aa] uppercase">
                      {q.type}
                    </span>
                  </div>

                  {q.type === 'mcq' && q.options ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pl-9">
                      {q.options.map((opt, optIdx) => (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAssessmentAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className={`p-2.5 rounded-xl border text-xs text-left transition-all ${
                            assessmentAnswers[q.id] === opt
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-semibold'
                              : 'border-[#e4e4e7] hover:bg-[#f4f4f5] text-[#3f3f46]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="pl-9 pt-1">
                      <input
                        type="text"
                        value={assessmentAnswers[q.id] || ''}
                        onChange={(e) =>
                          setAssessmentAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Type your answer..."
                        className="w-full px-3 py-2 rounded-xl border border-[#d4d4d8] text-xs"
                      />
                    </div>
                  )}
                </div>
              ))}

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleSubmitAssessment}
                  disabled={evaluatingAssessment || Object.keys(assessmentAnswers).length === 0}
                  className="inline-flex items-center gap-2 py-3 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  {evaluatingAssessment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Grading Assessment with AI...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit & Grade Assessment</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: MASTERY & ADAPTIVE LEARNING                        */}
      {/* ======================================================== */}
      {activeTab === 'mastery' && (
        <div className="space-y-6">
          {/* Status Banner */}
          <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
                  Mastery Verification
                </span>
                <h3 className="text-xl font-bold text-[#18181b]">
                  {subtopicData.title}
                </h3>
                <p className="text-xs text-[#71717a] mt-0.5">
                  Current Status: <span className="font-semibold text-[#18181b]">{subtopicData.status}</span>
                </p>
              </div>

              <div className="w-20 h-20 rounded-full border-4 border-indigo-600 flex flex-col items-center justify-center bg-indigo-50/40 shrink-0">
                <span className="text-xl font-bold text-indigo-900 leading-none">
                  {subtopicData.masteryScore}%
                </span>
                <span className="text-[9px] text-[#71717a] uppercase font-semibold">Mastery</span>
              </div>
            </div>

            {/* Assessment feedback summary */}
            {assessmentResult && (
              <div className="p-4 rounded-xl bg-[#fbfbfa] border border-[#f0f0f2] text-xs space-y-1.5">
                <span className="font-bold text-[#18181b] block">Latest Assessment Result:</span>
                <p className="text-[#52525b]">
                  Scored {assessmentResult.score}% ({assessmentResult.correctCount}/{assessmentResult.totalQuestions} questions correct)
                </p>
                <p className="text-[#71717a] italic">
                  "{assessmentResult.recommendedRevision || assessmentResult.feedback}"
                </p>
              </div>
            )}
          </div>

          {/* Section 12: AI Adaptive Learning Recovery Plan */}
          {subtopicData.adaptivePlan && subtopicData.adaptivePlan.needsReview && (
            <div className="p-6 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-4">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Adaptive Revision Recommended
                </span>
              </div>
              <h4 className="text-sm font-bold text-amber-950">
                Focus Area: {subtopicData.adaptivePlan.weakAreaTitle}
              </h4>
              <p className="text-xs text-amber-900 leading-relaxed">
                {subtopicData.adaptivePlan.simplifiedExplanation}
              </p>

              {subtopicData.adaptivePlan.targetedPractice && (
                <div className="p-3 bg-white rounded-xl border border-amber-200/80 text-xs">
                  <span className="font-semibold text-amber-950 block mb-1">
                    Targeted Recovery Practice:
                  </span>
                  <p className="text-amber-900">{subtopicData.adaptivePlan.targetedPractice}</p>
                </div>
              )}

              <button
                onClick={() => setActiveTab('practice')}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs"
              >
                Retry Practice Challenges
              </button>
            </div>
          )}
        </div>
      )}

      {/* Session Feel Modal (Post-Session Reflection) */}
      {completingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm rounded-2xl bg-white border border-[#e4e4e7] p-6 shadow-xl space-y-4 text-center"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-[#18181b]">Session Completed!</h3>
              <p className="text-xs text-[#71717a] mt-0.5">
                How did that study session feel?
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {(['Easy', 'Good', 'Difficult', 'Very difficult'] as SessionFeel[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setSessionFeel(f)}
                  className={`py-2 px-1 rounded-xl text-[11px] font-semibold border transition-all ${
                    sessionFeel === f
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f5]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={sessionTakeaway}
              onChange={(e) => setSessionTakeaway(e.target.value)}
              placeholder="One key takeaway (optional)..."
              className="w-full px-3 py-2 rounded-xl border border-[#d4d4d8] text-xs"
            />

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setCompletingSession(null)}
                className="flex-1 py-2 rounded-xl border border-[#e4e4e7] text-xs font-semibold text-[#71717a]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmCompleteSession}
                className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xs hover:bg-emerald-700"
              >
                Save & Earn +10 XP
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Accessible Fixed Mobile Continue Action Bar */}
      {isMobile && (
        <div className="fixed bottom-16 left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-[#e4e4e7] z-30 flex items-center justify-between gap-3 shadow-lg">
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-[#71717a] block">
              Step {currentStepIndex + 1} of 4
            </span>
            <span className="text-xs font-bold text-[#18181b] truncate block">
              {tabs[currentStepIndex].stepName}
            </span>
          </div>
          <button
            type="button"
            onClick={handleContinue}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 active:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>{getContinueLabel()}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
