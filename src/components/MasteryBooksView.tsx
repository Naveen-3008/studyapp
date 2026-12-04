import React from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Download,
  FileText,
  Sparkles,
  Award,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { LearningGoal, UserProfile } from '../types';

interface MasteryBooksViewProps {
  goals: LearningGoal[];
  user: UserProfile;
  onOpenStudyPdf: (goal: LearningGoal) => void;
  onOpenGoalRoadmap: (goal: LearningGoal) => void;
  onOpenCreateGoal: () => void;
}

export const MasteryBooksView: React.FC<MasteryBooksViewProps> = ({
  goals,
  user,
  onOpenStudyPdf,
  onOpenGoalRoadmap,
  onOpenCreateGoal,
}) => {
  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <header className="space-y-1.5 border-b border-[#f0f0f2] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <BookOpen className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Synthesized Textbooks</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181b]">
              Mastery Books & Guides
            </h1>
            <p className="text-xs sm:text-sm text-[#71717a] mt-1">
              Export comprehensive personalized study guides, revision sheets, and custom textbooks in print-ready PDF.
            </p>
          </div>

          <button
            onClick={onOpenCreateGoal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <span>+ New Study Subject</span>
          </button>
        </div>
      </header>

      {goals.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white border border-[#e4e4e7] text-center space-y-3">
          <BookOpen className="w-10 h-10 text-indigo-400 mx-auto" />
          <h3 className="text-base font-bold text-[#18181b]">No Study Books Yet</h3>
          <p className="text-xs text-[#71717a] max-w-sm mx-auto">
            Create a learning goal and start mastering topics to compile your personalized study book.
          </p>
          <button
            onClick={onOpenCreateGoal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            Create Learning Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal, idx) => {
            const masteredSubtopics = goal.subtopics.filter((s) => s.status === 'Mastered').length;
            const progress =
              goal.subtopics.length > 0
                ? Math.round((masteredSubtopics / goal.subtopics.length) * 100)
                : 0;

            return (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs hover:border-[#d4d4d8] transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>

                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        goal.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                      }`}
                    >
                      {goal.status === 'completed' ? 'Completed Edition' : `${progress}% Mastered`}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold text-[#71717a] uppercase tracking-wider block">
                      {goal.subject}
                    </span>
                    <h3 className="text-lg font-bold text-[#18181b] tracking-tight mt-0.5">
                      {goal.topic} Mastery Guide
                    </h3>
                    <p className="text-xs text-[#71717a] mt-1">
                      Contains {goal.subtopics.length} structured modules, practice solutions, and synthesized revision notes.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#f4f4f5] flex items-center justify-between gap-2">
                  <button
                    onClick={() => onOpenGoalRoadmap(goal)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525b] hover:text-[#18181b]"
                  >
                    <span>Curriculum</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => onOpenStudyPdf(goal)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF Book</span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
