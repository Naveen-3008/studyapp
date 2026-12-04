import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Brain,
  CheckCircle2,
  Lock,
  ChevronRight,
  Layers,
  Sparkles,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { LearningGoal, Subtopic } from '../types';

interface KnowledgeGraphViewProps {
  activeGoal: LearningGoal | null;
  onOpenSubtopic: (subtopic: Subtopic) => void;
}

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({
  activeGoal,
  onOpenSubtopic,
}) => {
  const [selectedNode, setSelectedNode] = useState<Subtopic | null>(
    activeGoal?.subtopics[0] || null
  );

  if (!activeGoal || activeGoal.subtopics.length === 0) {
    return (
      <div className="max-w-3xl mx-auto p-12 text-center bg-white rounded-2xl border border-[#e4e4e7]">
        <Brain className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-[#18181b]">No Active Knowledge Graph</h3>
        <p className="text-xs text-[#71717a] mt-1">
          Create or select a learning goal to explore its concept graph and prerequisite dependencies.
        </p>
      </div>
    );
  }

  const subtopics = activeGoal.subtopics;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <header className="space-y-1.5 border-b border-[#f0f0f2] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <Brain className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Concept Architecture</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181b]">
              Knowledge Graph
            </h1>
            <p className="text-xs sm:text-sm text-[#71717a] mt-1">
              Interactive topological prerequisite tree for {activeGoal.subject} ({activeGoal.topic}).
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-[#52525b]">Mastered</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              <span className="text-[#52525b]">Learning</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d4d4d8]" />
              <span className="text-[#52525b]">Upcoming</span>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Graph Canvas / Tree */}
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-[#f0f0f2]">
            <span className="text-xs font-bold uppercase text-[#71717a] tracking-wider">
              Concept Progression Hierarchy
            </span>
            <span className="text-xs font-medium text-indigo-600">
              {subtopics.length} Interconnected Nodes
            </span>
          </div>

          <div className="relative space-y-4 before:absolute before:left-5 before:top-4 before:bottom-4 before:w-0.5 before:bg-[#e4e4e7]">
            {subtopics.map((sub, idx) => {
              const isMastered = sub.status === 'Mastered';
              const isCurrent = sub.status === 'Learning' || sub.status === 'Practicing';
              const isSelected = selectedNode?.id === sub.id;

              return (
                <div
                  key={sub.id}
                  onClick={() => setSelectedNode(sub)}
                  className={`relative pl-10 cursor-pointer transition-all`}
                >
                  {/* Graph Node Dot */}
                  <div
                    className={`absolute left-3 top-3.5 -translate-x-1/2 w-4 h-4 rounded-full border-2 transition-all flex items-center justify-center ${
                      isMastered
                        ? 'bg-emerald-500 border-emerald-300 ring-2 ring-emerald-100'
                        : isCurrent
                        ? 'bg-indigo-600 border-indigo-400 ring-4 ring-indigo-100'
                        : 'bg-white border-[#d4d4d8]'
                    }`}
                  />

                  {/* Node Card */}
                  <div
                    className={`p-4 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/20 shadow-xs ring-1 ring-indigo-200'
                        : 'border-[#e4e4e7] bg-white hover:border-[#d4d4d8] hover:bg-[#fafaf9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#71717a] uppercase">
                          Node {idx + 1}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-[#18181b]">{sub.title}</h4>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            isMastered
                              ? 'bg-emerald-100 text-emerald-800'
                              : isCurrent
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-[#f4f4f5] text-[#71717a]'
                          }`}
                        >
                          {sub.masteryScore}%
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#a1a1aa]" />
                      </div>
                    </div>

                    {idx > 0 && (
                      <div className="text-[10px] text-[#71717a] mt-1.5 flex items-center gap-1">
                        <span>Prerequisite:</span>
                        <span className="font-semibold text-[#52525b]">
                          {subtopics[idx - 1].title}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Node Details Panel */}
        <div className="lg:col-span-4 space-y-4">
          {selectedNode ? (
            <div className="p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs space-y-4 sticky top-6">
              <div className="space-y-1 pb-3 border-b border-[#f0f0f2]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  Concept Node Details
                </span>
                <h3 className="text-base font-bold text-[#18181b]">{selectedNode.title}</h3>
                <p className="text-xs text-[#71717a]">{selectedNode.description}</p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold text-[#27272a] uppercase tracking-wider block">
                  Learning Objectives:
                </span>
                <ul className="space-y-1 text-xs text-[#52525b]">
                  {selectedNode.learningObjectives?.slice(0, 3).map((obj, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-indigo-600">•</span>
                      <span>{obj}</span>
                    </li>
                  )) || <li>Core foundational mastery</li>}
                </ul>
              </div>

              {selectedNode.keyConcepts && selectedNode.keyConcepts.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#27272a] uppercase tracking-wider block">
                    Key Terminology:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedNode.keyConcepts.map((kc, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-[#f4f4f5] border border-[#e4e4e7] text-[10px] font-semibold text-[#3f3f46]"
                      >
                        {kc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#f0f0f2] flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#71717a] block">
                    Mastery Level
                  </span>
                  <span className="text-sm font-bold text-[#18181b]">
                    {selectedNode.masteryScore}%
                  </span>
                </div>

                <button
                  onClick={() => onOpenSubtopic(selectedNode)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <span>Study Node</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] text-center text-xs text-[#71717a]">
              Select any concept node to inspect its objectives and prerequisites.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
