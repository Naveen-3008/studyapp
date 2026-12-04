import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Clock,
  Calendar as CalendarIcon,
  BookOpen,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import { SkillLevel, StudyTimePreference } from '../types';
import { generateCurriculum } from '../lib/api';

interface CreateGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCurriculumGenerated: (curriculum: any, inputData: any) => void;
}

const TEXTBOOK_TOPIC_PRESETS = [
  {
    subject: 'Python',
    topic: 'Object-Oriented Programming',
    goal: 'Master classes, objects, inheritance, and building a clean OOP project',
  },
  {
    subject: 'Python',
    topic: 'Functions',
    goal: 'Understand parameters, return values, scope, and recursion',
  },
  {
    subject: 'Electronics',
    topic: 'Diodes',
    goal: 'Learn diode symbols, P-N junctions, rectifiers, and practical circuits',
  },
  {
    subject: 'Arduino',
    topic: 'Sensors',
    goal: 'Connect analog/digital sensors, read values, and build an alert project',
  },
  {
    subject: 'Computer Networks',
    topic: 'Basics',
    goal: 'Understand IP addresses, ports, protocols, TCP/UDP, and DNS',
  },
  {
    subject: 'SQL',
    topic: 'Relational Databases',
    goal: 'Write SELECT queries, WHERE filters, GROUP BY aggregates, and JOINs',
  },
];

export const CreateGoalModal: React.FC<CreateGoalModalProps> = ({
  isOpen,
  onClose,
  onCurriculumGenerated,
}) => {
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Beginner');
  const [dailyMinutes, setDailyMinutes] = useState(30);
  const [preferredDays, setPreferredDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ]);
  const [preferredTime, setPreferredTime] = useState<StudyTimePreference>('Evening');
  const [targetDate, setTargetDate] = useState('');
  const [goalStatement, setGoalStatement] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deadlineWarning, setDeadlineWarning] = useState<string | null>(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const toggleDay = (day: string) => {
    if (preferredDays.includes(day)) {
      if (preferredDays.length > 1) {
        setPreferredDays(preferredDays.filter((d) => d !== day));
      }
    } else {
      setPreferredDays([...preferredDays, day]);
    }
  };

  // Simple deadline intelligence check
  const checkDeadline = (dateStr: string, minutes: number) => {
    if (!dateStr) {
      setDeadlineWarning(null);
      return;
    }
    const target = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays <= 4 && minutes <= 30) {
      setDeadlineWarning(
        'Your current target may be difficult to complete in the available time with 30 min/day.'
      );
    } else {
      setDeadlineWarning(null);
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTargetDate(val);
    checkDeadline(val, dailyMinutes);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !topic.trim()) {
      setError('Please specify both the Subject and Topic you want to master.');
      return;
    }

    setLoading(true);
    setError('');

    const inputData = {
      subject: subject.trim(),
      topic: topic.trim(),
      skillLevel,
      dailyMinutes,
      preferredDays,
      preferredTime,
      targetCompletionDate: targetDate || undefined,
      goalStatement: goalStatement.trim(),
    };

    try {
      const res = await generateCurriculum(inputData);
      if (res.success && res.curriculum) {
        onCurriculumGenerated(res.curriculum, inputData);
      } else {
        throw new Error(res.error || 'Failed to generate curriculum');
      }
    } catch (err: any) {
      console.error(err);
      setError(
        err?.message || 'Something went wrong while building your learning path. Let’s try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-xl rounded-2xl bg-white border border-[#e4e4e7] shadow-2xl relative my-2 sm:my-6 max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3rem)] flex flex-col overflow-hidden"
      >
        {/* Sticky Header */}
        <div className="shrink-0 px-6 pt-5 pb-4 border-b border-[#f0f0f2] bg-white flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-indigo-600 mb-0.5">
              <Sparkles className="w-4 h-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">AI Learning Architect</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">
              Create Learning Goal
            </h2>
            <p className="text-xs text-[#71717a] mt-0.5">
              Tell StudyOS what you want to learn. Our AI will analyze prerequisites and build an adaptive roadmap.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-[#71717a] hover:text-[#18181b] hover:bg-[#f4f4f5] transition-colors cursor-pointer shrink-0"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {/* Subject & Topic */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#27272a] mb-1.5">
                Subject <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. React, Python, Node.js, TypeScript"
                disabled={loading}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4d4d8] bg-white text-sm text-[#18181b] placeholder:text-[#a1a1aa] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#27272a] mb-1.5">
                Specific Topic / Focus <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Object-Oriented Programming, Diodes, Sensors"
                disabled={loading}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4d4d8] bg-white text-sm text-[#18181b] placeholder:text-[#a1a1aa] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>

          {/* Quick-Pick: Popular Course & Textbook Topics */}
          <div className="pt-0.5">
            <div className="flex items-center gap-1.5 mb-2 text-[#71717a]">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Popular Course & Textbook Topics (Click to prefill)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TEXTBOOK_TOPIC_PRESETS.map((preset) => {
                const isSelected = subject === preset.subject && topic === preset.topic;
                return (
                  <button
                    key={preset.topic}
                    type="button"
                    onClick={() => {
                      setSubject(preset.subject);
                      setTopic(preset.topic);
                      setGoalStatement(preset.goal);
                      if (error) setError('');
                    }}
                    disabled={loading}
                    className={`px-2.5 py-1 text-xs rounded-lg border transition-all cursor-pointer text-left ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white font-medium shadow-2xs'
                        : 'bg-[#fafafa] border-[#e4e4e7] text-[#52525b] hover:border-indigo-300 hover:bg-white hover:text-indigo-600'
                    }`}
                  >
                    <span className={isSelected ? 'text-indigo-100' : 'text-[#71717a]'}>
                      {preset.subject}:
                    </span>{' '}
                    <span>{preset.topic}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Goal Statement */}
          <div>
            <label className="block text-xs font-semibold text-[#27272a] mb-1.5">
              Personal Learning Objective <span className="text-[#a1a1aa] font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={goalStatement}
              onChange={(e) => setGoalStatement(e.target.value)}
              placeholder="e.g. Master core fundamentals and complete a practical hands-on project"
              disabled={loading}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4d4d8] bg-white text-sm text-[#18181b] placeholder:text-[#a1a1aa] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>

          {/* Skill Level & Daily Study Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-[#27272a] mb-1.5">
                Current Skill Level
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#f4f4f5] rounded-xl">
                {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSkillLevel(lvl)}
                    disabled={loading}
                    className={`py-1.5 text-xs font-medium rounded-lg transition-all ${
                      skillLevel === lvl
                        ? 'bg-white text-indigo-600 shadow-xs font-semibold'
                        : 'text-[#71717a] hover:text-[#18181b]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#27272a] mb-1.5">
                Daily Study Time
              </label>
              <div className="flex items-center gap-1.5">
                {[20, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setDailyMinutes(mins);
                      checkDeadline(targetDate, mins);
                    }}
                    disabled={loading}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-xl border transition-all ${
                      dailyMinutes === mins
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-600 font-semibold'
                        : 'border-[#e4e4e7] text-[#52525b] hover:bg-[#fafafa]'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Deadline intelligence banner if flagged */}
          {deadlineWarning && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Deadline Intelligence Warning</span>
                <p className="mt-0.5 text-amber-800">{deadlineWarning}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDailyMinutes(60)}
                    className="px-2 py-1 rounded-md bg-white border border-amber-300 font-medium text-[11px] text-amber-900 hover:bg-amber-100/50"
                  >
                    Increase daily time to 60 min
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextWeek = new Date();
                      nextWeek.setDate(nextWeek.getDate() + 14);
                      setTargetDate(nextWeek.toISOString().split('T')[0]);
                      setDeadlineWarning(null);
                    }}
                    className="px-2 py-1 rounded-md bg-white border border-amber-300 font-medium text-[11px] text-amber-900 hover:bg-amber-100/50"
                  >
                    Extend deadline (+2 weeks)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Advanced Collapsible Preferences */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs text-[#71717a] hover:text-[#18181b] font-medium flex items-center gap-1 cursor-pointer"
            >
              <span>{showAdvanced ? 'Hide study schedule preferences' : '+ Customize schedule & target deadline'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
            </button>

            {showAdvanced && (
              <div className="mt-3 p-4 rounded-xl border border-[#e4e4e7] bg-[#fbfbfa] space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#52525b] mb-1.5">
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={handleDateChange}
                    min={new Date().toISOString().split('T')[0]}
                    disabled={loading}
                    className="w-full px-3 py-2 rounded-lg border border-[#d4d4d8] bg-white text-xs text-[#18181b]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#52525b] mb-1.5">
                    Preferred Study Days
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {daysOfWeek.map((day) => {
                      const isSelected = preferredDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          disabled={loading}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-all ${
                            isSelected
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-[#d4d4d8] text-[#52525b] hover:bg-[#f4f4f5]'
                          }`}
                        >
                          {day.substring(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#52525b] mb-1.5">
                    Preferred Time of Day
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['Morning', 'Afternoon', 'Evening', 'Night'] as StudyTimePreference[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPreferredTime(t)}
                        disabled={loading}
                        className={`py-1 text-[11px] font-medium rounded-lg border text-center transition-all ${
                          preferredTime === t
                            ? 'bg-white border-indigo-600 text-indigo-600 font-semibold shadow-2xs'
                            : 'bg-white border-[#e4e4e7] text-[#71717a]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-200 flex items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={handleSubmit}
                className="text-xs font-semibold text-rose-700 hover:text-rose-900 underline shrink-0 cursor-pointer"
              >
                Try again
              </button>
            </div>
          )}
          </div>

          {/* Sticky Footer */}
          <div className="shrink-0 px-6 py-3.5 border-t border-[#f0f0f2] bg-[#fafaf9] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#52525b] hover:text-[#18181b] transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold text-xs transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>AI is designing your curriculum...</span>
                </>
              ) : (
                <>
                  <span>Analyze Goal & Build Curriculum</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
