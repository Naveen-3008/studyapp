import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  ArrowRight,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Edit2,
  RotateCcw,
  Zap,
  Clock,
  Award,
  Layers,
  Calendar,
  Loader2,
  Sliders,
} from 'lucide-react';
import { Subtopic, LearningGoal } from '../types';
import { simplifyCurriculum } from '../lib/api';
import {
  calculateSchedule,
  formatDuration,
  getPriorityBadge,
  inferSubtopicDefaults,
  buildSubtopicSessions,
  sortSubtopicsByDayOrder,
  TopicPriority,
} from '../lib/studySchedule';

interface CurriculumSubtopicItem {
  order: number;
  title: string;
  description: string;
  isOptional: boolean;
  priority?: TopicPriority;
  estimatedMinutes?: number;
  prerequisites?: string[];
}

interface CurriculumEditorProps {
  curriculum: {
    subject: string;
    topic: string;
    overallDifficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    estimatedHours: number;
    prerequisites: string[];
    learningObjectives: string[];
    subtopics: CurriculumSubtopicItem[];
  };
  inputData: any;
  onFinalize: (finalGoal: LearningGoal) => void;
  onCancel: () => void;
}

export const CurriculumEditor: React.FC<CurriculumEditorProps> = ({
  curriculum,
  inputData,
  onFinalize,
  onCancel,
}) => {
  // Daily study hours state (allows real-time recalculation)
  const initialDailyMinutes = inputData.dailyMinutes ? Number(inputData.dailyMinutes) : 120;
  const [dailyMinutes, setDailyMinutes] = useState<number>(initialDailyMinutes);

  const [isAiSimplifying, setIsAiSimplifying] = useState(false);
  const [isBuildingRoadmap, setIsBuildingRoadmap] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBuildingRoadmap) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBuildingRoadmap, onCancel]);
  const [subtopics, setSubtopics] = useState<CurriculumSubtopicItem[]>(() => {
    const raw = curriculum.subtopics || [];
    const normalized = raw.map((item, idx) => {
      let priority: TopicPriority = item.priority || 'MEDIUM';
      let estMin = item.estimatedMinutes;
      if (!estMin || estMin <= 0 || !item.priority) {
        const defaults = inferSubtopicDefaults(item.title, idx, raw.length);
        if (!item.priority) priority = defaults.priority;
        if (!estMin || estMin <= 0) estMin = defaults.estimatedMinutes;
      }
      return {
        ...item,
        order: item.order || idx + 1,
        priority,
        estimatedMinutes: estMin,
        prerequisites: item.prerequisites || [],
      };
    });

    // Sort strictly by Day 1, Day 2, Day 3 order right from the start
    return sortSubtopicsByDayOrder(
      normalized,
      initialDailyMinutes,
      inputData.preferredDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      inputData.targetCompletionDate,
      new Date(),
      true
    );
  });

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState<TopicPriority>('MEDIUM');
  const [editMinutes, setEditMinutes] = useState<number>(60);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState<TopicPriority>('MEDIUM');
  const [newMinutes, setNewMinutes] = useState<number>(60);
  const [showAddForm, setShowAddForm] = useState(false);

  // Dynamic schedule calculation: pack sequentially so learning order strictly matches Day 1, Day 2, Day 3
  const calculatedSchedule = useMemo(() => {
    return calculateSchedule(
      subtopics,
      dailyMinutes,
      inputData.preferredDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      inputData.targetCompletionDate,
      new Date(),
      { prioritizeHigh: false }
    );
  }, [subtopics, dailyMinutes, inputData.preferredDays, inputData.targetCompletionDate]);

  // Sort subtopics explicitly by Day 1, Day 2, Day 3
  const handleSortByDay = () => {
    const sorted = sortSubtopicsByDayOrder(
      subtopics,
      dailyMinutes,
      inputData.preferredDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      inputData.targetCompletionDate,
      new Date(),
      true
    );
    setSubtopics(sorted);
  };

  // Map scheduled result by subtopic order
  const scheduleByOrder = useMemo(() => {
    const map = new Map<number, (typeof calculatedSchedule.subtopics)[0]>();
    for (const sub of calculatedSchedule.subtopics) {
      map.set(sub.order, sub);
    }
    return map;
  }, [calculatedSchedule]);

  // Move up
  const moveUp = (index: number) => {
    if (index === 0) return;
    const items = [...subtopics];
    const temp = items[index - 1];
    items[index - 1] = items[index];
    items[index] = temp;
    reindex(items);
  };

  // Move down
  const moveDown = (index: number) => {
    if (index === subtopics.length - 1) return;
    const items = [...subtopics];
    const temp = items[index + 1];
    items[index + 1] = items[index];
    items[index] = temp;
    reindex(items);
  };

  const reindex = (items: CurriculumSubtopicItem[]) => {
    const updated = items.map((item, idx) => ({ ...item, order: idx + 1 }));
    setSubtopics(updated);
  };

  // Delete
  const deleteSubtopic = (index: number) => {
    const filtered = subtopics.filter((_, idx) => idx !== index);
    reindex(filtered);
  };

  // Toggle optional
  const toggleOptional = (index: number) => {
    const updated = [...subtopics];
    updated[index].isOptional = !updated[index].isOptional;
    setSubtopics(updated);
  };

  // Update Priority directly
  const handlePriorityChange = (index: number, newP: TopicPriority) => {
    const updated = [...subtopics];
    updated[index].priority = newP;
    setSubtopics(updated);
  };

  // Adjust estimated minutes
  const handleMinutesChange = (index: number, deltaMinutes: number) => {
    const updated = [...subtopics];
    const current = updated[index].estimatedMinutes || 60;
    updated[index].estimatedMinutes = Math.max(15, Math.min(360, current + deltaMinutes));
    setSubtopics(updated);
  };

  // Start edit
  const startEditing = (index: number) => {
    setEditingIndex(index);
    setEditTitle(subtopics[index].title);
    setEditDesc(subtopics[index].description || '');
    setEditPriority(subtopics[index].priority || 'MEDIUM');
    setEditMinutes(subtopics[index].estimatedMinutes || 60);
  };

  // Save edit
  const saveEditing = () => {
    if (editingIndex === null) return;
    const updated = [...subtopics];
    updated[editingIndex].title = editTitle.trim() || updated[editingIndex].title;
    updated[editingIndex].description = editDesc.trim();
    updated[editingIndex].priority = editPriority;
    updated[editingIndex].estimatedMinutes = Math.max(15, editMinutes);
    setSubtopics(updated);
    setEditingIndex(null);
  };

  // Add custom subtopic
  const handleAddSubtopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newItem: CurriculumSubtopicItem = {
      order: subtopics.length + 1,
      title: newTitle.trim(),
      description: newDesc.trim() || 'Custom learner-added subtopic.',
      isOptional: false,
      priority: newPriority,
      estimatedMinutes: Math.max(15, newMinutes),
    };
    setSubtopics([...subtopics, newItem]);
    setNewTitle('');
    setNewDesc('');
    setNewPriority('MEDIUM');
    setNewMinutes(60);
    setShowAddForm(false);
  };

  // Ask AI to simplify
  const handleSimplify = async (action: 'simplify' | 'regenerate') => {
    setIsAiSimplifying(true);
    try {
      const res = await simplifyCurriculum({
        subject: curriculum.subject,
        topic: curriculum.topic,
        currentSubtopics: subtopics,
        action,
      });
      if (res.success && Array.isArray(res.subtopics)) {
        const normalized = res.subtopics.map((item: any, idx: number) => {
          let p: TopicPriority = item.priority;
          if (!['HIGH', 'MEDIUM', 'LOW'].includes(p)) {
            p = idx === 0 || idx === 1 ? 'HIGH' : idx >= res.subtopics.length - 1 ? 'LOW' : 'MEDIUM';
          }
          let m = parseInt(item.estimatedMinutes, 10);
          if (isNaN(m) || m <= 0) {
            m = p === 'HIGH' ? 45 : p === 'MEDIUM' ? 60 : 120;
          }
          return {
            ...item,
            priority: p,
            estimatedMinutes: m,
          };
        });
        reindex(normalized);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiSimplifying(false);
    }
  };

  // Finalize & Build My Learning Path with real scheduled sessions
  const handleBuildLearningPath = () => {
    setIsBuildingRoadmap(true);

    const goalId = 'goal_' + Date.now();

    const mappedSubtopics: Subtopic[] = subtopics.map((sub, idx) => {
      const subtopicId = `sub_${goalId}_${idx + 1}`;
      const scheduledInfo = scheduleByOrder.get(sub.order);

      const sessions = scheduledInfo
        ? buildSubtopicSessions(goalId, subtopicId, sub.title, scheduledInfo.sessions)
        : [
            {
              id: `sess_${goalId}_${idx + 1}_1`,
              subtopicId,
              title: `Core Study: ${sub.title}`,
              durationMinutes: sub.estimatedMinutes || 45,
              completed: false,
              scheduledDayNumber: 1,
              type: 'concepts' as const,
            },
          ];

      return {
        id: subtopicId,
        goalId,
        order: idx + 1,
        title: sub.title,
        description: sub.description,
        isOptional: sub.isOptional || false,
        priority: sub.priority || 'MEDIUM',
        estimatedMinutes: sub.estimatedMinutes || 60,
        scheduledScheduleText: scheduledInfo?.formattedScheduleText || '📅 Day 1',
        status: idx === 0 ? 'Learning' : 'Not Started',
        masteryScore: 0,
        learningObjectives: [
          `Understand core principles of ${sub.title}`,
          `Apply mechanisms and practical syntax`,
          `Solve scenario-based challenges`,
        ],
        keyConcepts: [
          `${sub.title} foundational mechanisms`,
          `Practical use cases and common edge-cases`,
          `Industry best practices and mental models`,
        ],
        detailedContent: '',
        sessions,
        resources: [],
        practiceExercises: [],
        assessmentQuestions: [],
      };
    });

    const finalGoal: LearningGoal = {
      id: goalId,
      subject: curriculum.subject,
      topic: curriculum.topic,
      goalStatement: inputData.goalStatement,
      skillLevel: inputData.skillLevel || 'Beginner',
      dailyMinutes,
      preferredDays: inputData.preferredDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      preferredTime: inputData.preferredTime || 'Evening',
      targetCompletionDate:
        inputData.targetCompletionDate || calculatedSchedule.completionDate,
      createdAt: new Date().toISOString(),
      status: 'active',
      prerequisites: curriculum.prerequisites || [],
      overallDifficulty: curriculum.overallDifficulty || 'Beginner',
      estimatedHours: Math.max(1, Math.round(calculatedSchedule.totalMinutes / 60)),
      learningObjectives: curriculum.learningObjectives || [],
      subtopics: mappedSubtopics,
    };

    onFinalize(finalGoal);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBuildingRoadmap) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-4xl rounded-2xl bg-white border border-[#e4e4e7] p-6 sm:p-8 shadow-2xl relative my-2 sm:my-6 max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3rem)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#f0f0f2] shrink-0">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">AI Curriculum & Study Plan</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">
              {curriculum.subject} — {curriculum.topic}
            </h2>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[#71717a]">
              <span className="inline-flex items-center gap-1 bg-[#f4f4f5] px-2 py-0.5 rounded-md font-medium text-[#52525b]">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                {subtopics.length} Subtopics
              </span>
              <span className="inline-flex items-center gap-1 bg-[#f4f4f5] px-2 py-0.5 rounded-md font-medium text-[#52525b]">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                ~{calculatedSchedule.formattedTotalTime} Total
              </span>
              <span className="inline-flex items-center gap-1 bg-[#f4f4f5] px-2 py-0.5 rounded-md font-medium text-[#52525b]">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                {calculatedSchedule.totalStudyDays} Study Days
              </span>
              <span className="inline-flex items-center gap-1 bg-[#f4f4f5] px-2 py-0.5 rounded-md font-medium text-[#52525b]">
                <Award className="w-3.5 h-3.5 text-indigo-500" />
                {curriculum.overallDifficulty || 'Beginner'}
              </span>
            </div>
          </div>

          <button
            onClick={onCancel}
            className="text-xs text-[#71717a] hover:text-[#18181b] px-3 py-1.5 rounded-lg border border-[#e4e4e7] hover:bg-[#f4f4f5] transition-colors"
          >
            Cancel
          </button>
        </div>

        {/* Dynamic Study Pace Bar with interactive recalculation */}
        <div className="py-3 px-4 my-3 rounded-xl border border-indigo-100 bg-indigo-50/40 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                <span>Daily Study Pace</span>
                <span className="text-[10px] font-normal text-indigo-700 bg-indigo-100/70 px-1.5 py-0.2 rounded">
                  Dynamic Schedule Recalculation
                </span>
              </div>
              <p className="text-[11px] text-indigo-900/80">
                Adjusting daily hours recalculates session distribution across days without changing topic learning time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { label: '30m', mins: 30 },
              { label: '1 hr', mins: 60 },
              { label: '1.5 hrs', mins: 90 },
              { label: '2 hrs', mins: 120 },
              { label: '3 hrs', mins: 180 },
            ].map((pace) => {
              const isSelected = dailyMinutes === pace.mins;
              return (
                <button
                  key={pace.mins}
                  type="button"
                  onClick={() => setDailyMinutes(pace.mins)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-[#3f3f46] border-[#d4d4d8] hover:border-indigo-400 hover:bg-white'
                  }`}
                >
                  {pace.label}/day
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Quick Tuning Toolbar */}
        <div className="py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#f0f0f2] bg-[#fbfbfa] -mx-6 sm:-mx-8 px-6 sm:px-8 shrink-0">
          <span className="text-xs text-[#71717a]">
            Review estimated learning time, priority order, and scheduled day sessions below.
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleSortByDay}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors shadow-2xs"
              title="Sort learning order strictly by Day 1, Day 2, Day 3"
            >
              <Calendar className="w-3 h-3 text-indigo-600" />
              <span>Sort by Day (Day 1 → Day 2...)</span>
            </button>
            <button
              onClick={() => handleSimplify('simplify')}
              disabled={isAiSimplifying}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[#d4d4d8] bg-white text-[#3f3f46] hover:bg-[#f4f4f5] transition-colors"
            >
              {isAiSimplifying ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3 text-indigo-600" />}
              <span>Simplify Curriculum</span>
            </button>
            <button
              onClick={() => handleSimplify('regenerate')}
              disabled={isAiSimplifying}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[#d4d4d8] bg-white text-[#3f3f46] hover:bg-[#f4f4f5] transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-indigo-600" />
              <span>Regenerate Sequence</span>
            </button>
          </div>
        </div>

        {/* Table Header Columns */}
        <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-4 py-2 text-[11px] font-bold text-[#71717a] uppercase tracking-wider border-b border-[#f0f0f2] shrink-0">
          <div className="col-span-5">Subtopic</div>
          <div className="col-span-2">Priority</div>
          <div className="col-span-2">Time Required</div>
          <div className="col-span-3 text-right">Schedule / Sessions</div>
        </div>

        {/* Scrollable Subtopics List */}
        <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
          {subtopics.map((item, idx) => {
            const isEditing = editingIndex === idx;
            const scheduledInfo = scheduleByOrder.get(item.order);
            const priorityInfo = getPriorityBadge(item.priority || 'MEDIUM');
            const formattedTotalTime = formatDuration(item.estimatedMinutes || 60);

            const startDay = scheduledInfo?.startDayNumber || 1;
            const prevScheduled = idx > 0 ? scheduleByOrder.get(subtopics[idx - 1].order) : null;
            const prevStartDay = prevScheduled?.startDayNumber || 1;
            const isNewDay = idx === 0 || startDay !== prevStartDay;

            return (
              <React.Fragment key={idx}>
                {isNewDay && (
                  <div className={`flex items-center gap-2 ${idx > 0 ? 'pt-4' : 'pt-1'} pb-1`}>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold shadow-2xs">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Day {startDay}</span>
                      {scheduledInfo?.dayName && (
                        <span className="text-[11px] font-normal text-indigo-600">
                          • {scheduledInfo.dayName}{scheduledInfo.dayDateStr ? `, ${scheduledInfo.dayDateStr}` : ''}
                        </span>
                      )}
                    </div>
                    <div className="h-px bg-indigo-100 flex-1" />
                    <span className="text-[10px] font-medium text-[#71717a]">
                      Scheduled Learning
                    </span>
                  </div>
                )}

                <div
                  className={`p-3.5 rounded-xl border transition-all ${
                    item.isOptional
                      ? 'border-dashed border-[#d4d4d8] bg-[#fbfbfa]'
                      : 'border-[#e4e4e7] bg-white shadow-2xs hover:border-[#d4d4d8]'
                  }`}
                >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold uppercase text-[#71717a] block mb-1">
                          Subtopic Title
                        </label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-3 py-1.5 text-sm font-semibold border border-indigo-400 rounded-lg focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-[#71717a] block mb-1">
                          Priority
                        </label>
                        <select
                          value={editPriority}
                          onChange={(e) => setEditPriority(e.target.value as TopicPriority)}
                          className="w-full px-3 py-1.5 text-xs font-semibold border border-indigo-400 rounded-lg focus:outline-none bg-white"
                        >
                          <option value="HIGH">🔴 HIGH (Core Foundation)</option>
                          <option value="MEDIUM">🟡 MEDIUM (Intermediate)</option>
                          <option value="LOW">🟢 LOW (Project / Capstone)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold uppercase text-[#71717a] block mb-1">
                          Description
                        </label>
                        <textarea
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          rows={2}
                          className="w-full px-3 py-1.5 text-xs text-[#52525b] border border-indigo-300 rounded-lg focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-[#71717a] block mb-1">
                          Total Study Time (Minutes)
                        </label>
                        <input
                          type="number"
                          step={15}
                          min={15}
                          max={360}
                          value={editMinutes}
                          onChange={(e) => setEditMinutes(parseInt(e.target.value, 10) || 60)}
                          className="w-full px-3 py-1.5 text-xs font-semibold border border-indigo-400 rounded-lg focus:outline-none bg-white"
                        />
                        <span className="text-[10px] text-[#71717a] mt-1 block">
                          Preview: {formatDuration(editMinutes)}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1 border-t border-[#f0f0f2]">
                      <button
                        onClick={() => setEditingIndex(null)}
                        className="px-2.5 py-1 text-xs text-[#71717a] hover:bg-[#f4f4f5] rounded-md"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={saveEditing}
                        className="px-3 py-1 text-xs bg-indigo-600 text-white rounded-md font-medium"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {/* Main Row layout */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Left: Order and title */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600 shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-semibold text-[#18181b]">{item.title}</h4>
                            {item.isOptional && (
                              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                Optional
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#71717a] mt-0.5 line-clamp-2">
                            {item.description}
                          </p>

                          {/* EXACT USER SPECIFIED UI BADGE LINE */}
                          {/* e.g. "🔴 HIGH | ⏱ 1 hr total | 📅 Day 1 — 1 hr" */}
                          <div className="flex items-center gap-2 flex-wrap mt-2">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${priorityInfo.bg}`}
                            >
                              <span>{priorityInfo.emoji}</span>
                              <span>{priorityInfo.label}</span>
                            </span>

                            <span className="text-[#d4d4d8] text-xs font-light">|</span>

                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#27272a] bg-[#f4f4f5] px-2 py-0.5 rounded-md border border-[#e4e4e7]">
                              <span>⏱</span>
                              <span>{formattedTotalTime} total</span>
                            </span>

                            <span className="text-[#d4d4d8] text-xs font-light">|</span>

                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/70 px-2 py-0.5 rounded-md border border-indigo-100">
                              <span>{scheduledInfo?.formattedScheduleText || '📅 Day 1'}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Quick adjustment and Action buttons */}
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {/* Quick Priority Toggle Dropdown */}
                        <div className="relative">
                          <select
                            value={item.priority || 'MEDIUM'}
                            onChange={(e) => handlePriorityChange(idx, e.target.value as TopicPriority)}
                            title="Change Priority"
                            className="text-[11px] font-bold bg-[#fbfbfa] border border-[#d4d4d8] rounded-lg px-2 py-1 text-[#3f3f46] hover:border-indigo-400 focus:outline-none cursor-pointer"
                          >
                            <option value="HIGH">🔴 HIGH</option>
                            <option value="MEDIUM">🟡 MEDIUM</option>
                            <option value="LOW">🟢 LOW</option>
                          </select>
                        </div>

                        {/* Quick Minutes Stepper */}
                        <div className="flex items-center rounded-lg border border-[#d4d4d8] bg-[#fbfbfa] overflow-hidden text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleMinutesChange(idx, -15)}
                            title="Decrease 15 min"
                            className="px-1.5 py-1 hover:bg-[#e4e4e7] text-[#52525b]"
                          >
                            -
                          </button>
                          <span className="px-2 py-1 font-semibold text-[#18181b] min-w-[50px] text-center">
                            {item.estimatedMinutes || 60}m
                          </span>
                          <button
                            type="button"
                            onClick={() => handleMinutesChange(idx, 15)}
                            title="Increase 15 min"
                            className="px-1.5 py-1 hover:bg-[#e4e4e7] text-[#52525b]"
                          >
                            +
                          </button>
                        </div>

                        {/* Reorder and management buttons */}
                        <div className="flex items-center gap-0.5 border-l border-[#e4e4e7] pl-2">
                          <button
                            onClick={() => moveUp(idx)}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1 text-[#a1a1aa] hover:text-[#18181b] disabled:opacity-30 rounded hover:bg-[#f4f4f5]"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => moveDown(idx)}
                            disabled={idx === subtopics.length - 1}
                            title="Move Down"
                            className="p-1 text-[#a1a1aa] hover:text-[#18181b] disabled:opacity-30 rounded hover:bg-[#f4f4f5]"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => toggleOptional(idx)}
                            title={item.isOptional ? 'Mark Required' : 'Mark Optional'}
                            className="px-1.5 py-0.5 text-[10px] font-medium text-[#71717a] hover:text-[#18181b] rounded hover:bg-[#f4f4f5] border border-transparent hover:border-[#e4e4e7]"
                          >
                            {item.isOptional ? 'Require' : 'Optional'}
                          </button>
                          <button
                            onClick={() => startEditing(idx)}
                            title="Edit Subtopic"
                            className="p-1 text-[#a1a1aa] hover:text-[#18181b] rounded hover:bg-[#f4f4f5]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteSubtopic(idx)}
                            title="Delete"
                            className="p-1 text-[#a1a1aa] hover:text-rose-600 rounded hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}

          {/* Add Subtopic Button or Inline Form */}
          {showAddForm ? (
            <form onSubmit={handleAddSubtopic} className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/20 space-y-3">
              <span className="text-xs font-semibold text-indigo-900 block">Add Custom Subtopic</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Subtopic title (e.g. Recursion)"
                  className="sm:col-span-2 px-3 py-1.5 text-xs border border-[#d4d4d8] bg-white rounded-lg focus:outline-none"
                  autoFocus
                />
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as TopicPriority)}
                  className="px-2 py-1.5 text-xs font-semibold border border-[#d4d4d8] bg-white rounded-lg focus:outline-none"
                >
                  <option value="HIGH">🔴 HIGH Priority</option>
                  <option value="MEDIUM">🟡 MEDIUM Priority</option>
                  <option value="LOW">🟢 LOW Priority</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Brief description of what student learns"
                  className="sm:col-span-2 px-3 py-1.5 text-xs border border-[#d4d4d8] bg-white rounded-lg focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#71717a] shrink-0">Total Time:</span>
                  <select
                    value={newMinutes}
                    onChange={(e) => setNewMinutes(parseInt(e.target.value, 10))}
                    className="flex-1 px-2 py-1.5 text-xs font-semibold border border-[#d4d4d8] bg-white rounded-lg focus:outline-none"
                  >
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>1 hr (60 min)</option>
                    <option value={75}>1 hr 15 min</option>
                    <option value={90}>1 hr 30 min</option>
                    <option value={120}>2 hrs</option>
                    <option value={180}>3 hrs</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-2.5 py-1 text-xs text-[#71717a] hover:bg-[#f4f4f5] rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-xs bg-indigo-600 text-white rounded-md font-medium"
                >
                  Add Subtopic
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="w-full py-2.5 rounded-xl border border-dashed border-[#d4d4d8] text-xs font-semibold text-[#71717a] hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50/20 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Subtopic</span>
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#f0f0f2] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#71717a] flex items-center gap-2 flex-wrap">
            <span>
              {subtopics.filter((s) => !s.isOptional).length} required subtopics
            </span>
            <span>•</span>
            <span className="font-semibold text-[#18181b]">
              {calculatedSchedule.totalStudyDays} study days at {formatDuration(dailyMinutes)}/day
            </span>
            <span>•</span>
            <span>Finish by {calculatedSchedule.completionDate}</span>
          </div>

          <button
            onClick={handleBuildLearningPath}
            disabled={isBuildingRoadmap || subtopics.length === 0}
            className="w-full sm:w-auto py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {isBuildingRoadmap ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Building Roadmap & Schedule...</span>
              </>
            ) : (
              <>
                <span>Build My Learning Path</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
