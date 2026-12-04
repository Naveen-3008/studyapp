import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  FileText,
  X,
  Download,
  CheckSquare,
  Square,
  Sparkles,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { LearningGoal, UserProfile } from '../types';
import { generateStudyBookPdf, PdfCustomizationOptions } from '../lib/pdfGenerator';
import { unlockAchievement } from '../lib/storage';

interface StudyPdfModalProps {
  goal: LearningGoal;
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
}

export const StudyPdfModal: React.FC<StudyPdfModalProps> = ({
  goal,
  user,
  isOpen,
  onClose,
}) => {
  const [options, setOptions] = useState<PdfCustomizationOptions>({
    includeOverview: true,
    includeSubtopics: true,
    includeKeyConcepts: true,
    includePersonalNotes: true,
    includeExamples: true,
    includePractice: true,
    includeAssessments: true,
    includeWeakAreas: true,
    includeYouTubeResources: true,
    includeStats: true,
    includeAchievement: true,
  });

  const [generating, setGenerating] = useState(false);

  // Close on Escape key
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !generating) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, generating, onClose]);

  if (!isOpen) return null;

  const toggleOption = (key: keyof PdfCustomizationOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownload = () => {
    setGenerating(true);
    setTimeout(() => {
      try {
        generateStudyBookPdf(goal, user, options);
        unlockAchievement('study_book_generated');
      } catch (err) {
        console.error(err);
      } finally {
        setGenerating(false);
        onClose();
      }
    }, 400);
  };

  const optionList: { key: keyof PdfCustomizationOptions; label: string; desc: string }[] = [
    {
      key: 'includeOverview',
      label: 'Curriculum Overview & Table of Contents',
      desc: 'Table of contents, prerequisites, and overarching learning objectives.',
    },
    {
      key: 'includeSubtopics',
      label: 'All Subtopic Explanations',
      desc: 'Detailed conceptual guides for every subtopic in this curriculum.',
    },
    {
      key: 'includeKeyConcepts',
      label: 'Key Concepts & Principles',
      desc: 'Bullet point takeaways and foundational mental models.',
    },
    {
      key: 'includePersonalNotes',
      label: 'Personal Study Notes',
      desc: 'Your written scratchpad reflections and annotations.',
    },
    {
      key: 'includePractice',
      label: 'Practice Exercises & Answers',
      desc: 'Problem statements and solved solutions.',
    },
    {
      key: 'includeAssessments',
      label: 'Assessment Questions & Scores',
      desc: 'Graded quiz results, percentages, and AI feedback.',
    },
    {
      key: 'includeWeakAreas',
      label: 'Adaptive Recovery Plans',
      desc: 'Specific targeted explanations for areas that needed revision.',
    },
    {
      key: 'includeYouTubeResources',
      label: 'Curated YouTube Reference Links',
      desc: 'Direct video URLs and channel titles for future video review.',
    },
    {
      key: 'includeStats',
      label: 'Final Mastery Report & XP Breakdown',
      desc: 'Overall mastery %, speed rating, total study time, and XP earned.',
    },
    {
      key: 'includeAchievement',
      label: 'Verified Certificate & Achievement Badge',
      desc: 'Official StudyOS completion stamp for your learning portfolio.',
    },
  ];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !generating) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg rounded-2xl bg-white border border-[#e4e4e7] shadow-2xl relative my-2 sm:my-6 max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3rem)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="shrink-0 px-6 pt-5 pb-4 border-b border-[#f0f0f2] bg-white flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-indigo-600 mb-0.5">
              <BookOpen className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                StudyOS Mastery Book
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#18181b] tracking-tight">
              Export Study PDF
            </h2>
            <p className="text-xs text-[#71717a] mt-0.5">
              Generate a beautiful, comprehensive personal revision book for {goal.subject} ({goal.topic}).
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={generating}
            className="p-1.5 rounded-lg text-[#71717a] hover:text-[#18181b] hover:bg-[#f4f4f5] transition-colors cursor-pointer shrink-0"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
          {optionList.map((opt) => {
            const isChecked = options[opt.key];
            return (
              <div
                key={opt.key}
                onClick={() => toggleOption(opt.key)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  isChecked
                    ? 'border-indigo-200 bg-indigo-50/20'
                    : 'border-[#e4e4e7] bg-white opacity-60'
                }`}
              >
                <div className="mt-0.5 text-indigo-600 shrink-0">
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-[#a1a1aa]" />
                  )}
                </div>
                <div className="min-w-0 text-left">
                  <span className="text-xs font-semibold text-[#18181b] block">
                    {opt.label}
                  </span>
                  <p className="text-[11px] text-[#71717a] leading-tight mt-0.5">
                    {opt.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 px-6 py-3.5 border-t border-[#f0f0f2] bg-[#fafaf9] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={generating}
            className="px-4 py-2.5 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#52525b] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={generating}
            className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Vector PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Generate Study Book (.PDF)</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
