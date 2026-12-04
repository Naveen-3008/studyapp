import React from 'react';
import { motion } from 'motion/react';
import {
  Layers,
  CheckCircle2,
  Clock,
  Zap,
  BookOpen,
  Award,
  Download,
  PlusCircle,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { LearningGoal, UserProfile, UserStats, Subtopic } from '../types';
import { generateLearningPortfolioPdf } from '../lib/pdfGenerator';

interface SubjectsViewProps {
  goals: LearningGoal[];
  user: UserProfile;
  stats: UserStats;
  onOpenCreateGoal: () => void;
  onOpenGoalRoadmap: (goal: LearningGoal) => void;
  onOpenStudyBookPdf: (goal: LearningGoal) => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  goals,
  user,
  stats,
  onOpenCreateGoal,
  onOpenGoalRoadmap,
  onOpenStudyBookPdf,
}) => {
  const activeSubjects = goals.filter((g) => g.status !== 'completed');
  const completedSubjects = goals.filter((g) => g.status === 'completed');

  const handleDownloadCombinedPortfolio = () => {
    generateLearningPortfolioPdf(goals, user, stats);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f0f0f2] pb-5">
        <div>
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
            Curriculum Portfolio
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">
            Subjects & Mastery Archive
          </h1>
          <p className="text-xs text-[#71717a] mt-0.5">
            Active learning journeys, completed subject books, and certified skill portfolios.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {goals.length > 0 && (
            <button
              onClick={handleDownloadCombinedPortfolio}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#d4d4d8] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#27272a] shadow-2xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              <span>Export Learning Portfolio (.PDF)</span>
            </button>
          )}

          <button
            onClick={onOpenCreateGoal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ New Subject</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {goals.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-[#d4d4d8] bg-white">
          <Layers className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#18181b]">No Subjects Enrolled</h3>
          <p className="text-xs text-[#71717a] mt-1 mb-5">
            Create your first learning goal to build an AI-directed curriculum.
          </p>
          <button
            onClick={onOpenCreateGoal}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            + Create Learning Goal
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Active Subjects */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-600" />
              <h2 className="text-sm font-bold text-[#18181b] uppercase tracking-wider">
                Active Subjects ({activeSubjects.length})
              </h2>
            </div>

            {activeSubjects.length === 0 ? (
              <p className="text-xs text-[#71717a] italic">No currently active subjects.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeSubjects.map((g) => {
                  const masteredCount = g.subtopics.filter((s) => s.status === 'Mastered').length;
                  const progress = Math.round((masteredCount / g.subtopics.length) * 100);

                  return (
                    <div
                      key={g.id}
                      className="p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs hover:shadow-xs transition-all space-y-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider">
                            {g.skillLevel}
                          </span>
                          <span className="text-xs font-bold text-[#18181b]">{progress}%</span>
                        </div>
                        <h3 className="text-base font-bold text-[#18181b]">{g.subject}</h3>
                        <p className="text-xs text-[#71717a]">{g.topic}</p>

                        <div className="w-full bg-[#f4f4f5] h-1.5 rounded-full overflow-hidden mt-3">
                          <div
                            className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#f4f4f5] flex items-center justify-between">
                        <span className="text-[11px] text-[#71717a]">
                          {masteredCount}/{g.subtopics.length} Subtopics Mastered
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onOpenStudyBookPdf(g)}
                            title="Export Progress PDF"
                            className="p-1.5 rounded-lg border border-[#e4e4e7] text-[#71717a] hover:bg-[#f4f4f5]"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onOpenGoalRoadmap(g)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            <span>Open Roadmap</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Completed Subjects */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <h2 className="text-sm font-bold text-[#18181b] uppercase tracking-wider">
                Completed & Mastered Subjects ({completedSubjects.length})
              </h2>
            </div>

            {completedSubjects.length === 0 ? (
              <p className="text-xs text-[#71717a] italic">
                No subjects completed yet. Conquer all subtopics to earn your Subject Master certificate.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completedSubjects.map((g) => {
                  const analysis = g.completionAnalysis;
                  return (
                    <div
                      key={g.id}
                      className="p-5 rounded-2xl bg-white border border-emerald-200 bg-emerald-50/10 shadow-2xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-xs">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Mastered</span>
                          </div>
                          <h3 className="text-base font-bold text-[#18181b] mt-1">{g.subject}</h3>
                          <p className="text-xs text-[#71717a]">{g.topic}</p>
                        </div>

                        <div className="text-right">
                          <span className="text-base font-bold text-emerald-600">
                            {analysis?.overallMastery ?? 95}%
                          </span>
                          <span className="text-[10px] text-[#71717a] block">Mastery Score</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-white border border-[#e4e4e7] grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-[#71717a] block">XP Awarded:</span>
                          <span className="font-bold text-amber-600">
                            +{analysis?.xpBreakdown?.totalEarned || 440} XP
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#71717a] block">Completion:</span>
                          <span className="font-bold text-[#18181b] capitalize">
                            {analysis?.speedStatus === 'early' ? 'Finished Early' : 'On Schedule'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          onClick={() => onOpenStudyBookPdf(g)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Download Mastery Book</span>
                        </button>

                        <button
                          onClick={() => onOpenGoalRoadmap(g)}
                          className="text-xs font-medium text-[#71717a] hover:text-[#18181b]"
                        >
                          Review Curriculum
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
