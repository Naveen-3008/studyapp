import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Code2,
  HelpCircle,
  Target,
  Sparkles,
  X,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Subtopic } from '../types';
import { StudyRecommendation } from '../lib/recommendationEngine';

export type LearningMode = 'learn' | 'practice' | 'quiz' | 'mission';

interface SmartSessionChooserModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtopic: Subtopic;
  recommendation: StudyRecommendation | null;
  onSelectMode: (mode: LearningMode, subtopic: Subtopic) => void;
}

export const SmartSessionChooserModal: React.FC<SmartSessionChooserModalProps> = ({
  isOpen,
  onClose,
  subtopic,
  recommendation,
  onSelectMode,
}) => {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const recommendedMode: LearningMode = recommendation?.recommendedMode || 'learn';
  const recommendedModeTitle =
    recommendedMode === 'learn'
      ? 'Learn'
      : recommendedMode === 'practice'
      ? 'Practice'
      : recommendedMode === 'quiz'
      ? 'Quick Quiz'
      : 'Mission';

  const modes: {
    id: LearningMode;
    title: string;
    icon: React.FC<{ className?: string }>;
    desc: string;
    timeTag: string;
    badge?: string;
  }[] = [
    {
      id: 'learn',
      title: '📖 Learn',
      icon: BookOpen,
      desc: 'Deep dive into clear conceptual explanations, code/theory snippets, and core notes.',
      timeTag: '20–30 min',
    },
    {
      id: 'practice',
      title: '💻 Practice',
      icon: Code2,
      desc: 'Interactive exercises with instant AI grading and solution breakdowns.',
      timeTag: '15–20 min',
    },
    {
      id: 'quiz',
      title: '🧠 Quick Quiz',
      icon: HelpCircle,
      desc: 'Diagnostic multi-question assessment to measure retention and pinpoint weak spots.',
      timeTag: '10–15 min',
    },
    {
      id: 'mission',
      title: '🎯 Mission',
      icon: Target,
      desc: 'Objective-focused challenge to earn bonus XP and advance your learning streak.',
      timeTag: '15 min',
    },
  ];

  return (
    <AnimatePresence>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-2xs p-4 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.15 }}
          className="w-full max-w-lg rounded-2xl bg-white border border-[#e4e4e7] p-6 shadow-2xl relative my-auto space-y-5"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#f0f0f2] pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                Session Chooser
              </span>
              <h2 className="text-xl font-bold text-[#18181b] mt-0.5">
                How do you want to learn?
              </h2>
              <p className="text-xs text-[#71717a] mt-0.5">
                Topic: <strong className="text-[#27272a]">{subtopic.title}</strong>
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#71717a] hover:text-[#18181b] hover:bg-[#f4f4f5] transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* AI Recommendation Highlight Box */}
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-indigo-950">
                  ✨ AI recommends: {recommendedModeTitle}
                </span>
              </div>
              <p className="text-indigo-900/80 leading-relaxed">
                {recommendation?.modeReason ||
                  'Based on your current progress, this action provides optimal concept retention.'}
              </p>
            </div>
          </div>

          {/* Mode Selection Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {modes.map((m) => {
              const isRec = m.id === recommendedMode;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMode(m.id, subtopic)}
                  className={`p-3.5 rounded-xl text-left transition-all relative border cursor-pointer group ${
                    isRec
                      ? 'border-indigo-600 bg-indigo-50/30 shadow-xs ring-2 ring-indigo-600/10'
                      : 'border-[#e4e4e7] bg-white hover:border-[#d4d4d8] hover:bg-[#fafafa]'
                  }`}
                >
                  {isRec && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-bold tracking-wider uppercase">
                      Recommended
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#18181b] group-hover:text-indigo-600 transition-colors">
                      {m.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#71717a] mt-1 line-clamp-2 leading-relaxed">
                    {m.desc}
                  </p>
                  <div className="flex items-center gap-1 text-[10px] text-[#a1a1aa] font-medium mt-2">
                    <Clock className="w-3 h-3" />
                    <span>{m.timeTag}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Actions Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-[#f0f0f2]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#71717a] hover:text-[#18181b] hover:bg-[#f4f4f5] transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => onSelectMode(recommendedMode, subtopic)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <span>Start {recommendedModeTitle}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
