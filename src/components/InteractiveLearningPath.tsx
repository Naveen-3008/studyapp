import React from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
  ChevronRight,
  ArrowDown,
} from 'lucide-react';
import { Subtopic } from '../types';
import { LearningPathNode } from '../lib/recommendationEngine';

interface InteractiveLearningPathProps {
  nodes: LearningPathNode[];
  onSelectSubtopic: (subtopic: Subtopic) => void;
}

export const InteractiveLearningPath: React.FC<InteractiveLearningPathProps> = ({
  nodes,
  onSelectSubtopic,
}) => {
  if (nodes.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-[#71717a] uppercase tracking-wider block">
          Interactive Learning Path
        </span>
        <span className="text-[10px] text-[#a1a1aa] font-medium">
          Click any topic to explore module
        </span>
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-xs">
        {/* Simple vertical connected path */}
        <div className="space-y-1">
          {nodes.map((node, index) => {
            const isLast = index === nodes.length - 1;
            const isCurrent = node.state === 'current';
            const isCompleted = node.state === 'completed';
            const isLocked = node.state === 'locked';

            return (
              <div key={node.subtopic.id} className="relative">
                <button
                  type="button"
                  onClick={() => onSelectSubtopic(node.subtopic)}
                  className={`w-full flex items-center justify-between p-2.5 sm:p-3 rounded-xl transition-all text-left cursor-pointer group ${
                    isCurrent
                      ? 'bg-indigo-50/80 border border-indigo-300/80 shadow-xs ring-2 ring-indigo-500/10'
                      : isCompleted
                      ? 'hover:bg-[#fafaf9] border border-transparent'
                      : 'hover:bg-[#fafaf9] border border-transparent opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Node State Icon */}
                    <div className="shrink-0 flex items-center justify-center">
                      {isCompleted ? (
                        <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        </div>
                      ) : isCurrent ? (
                        <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        </div>
                      ) : isLocked ? (
                        <div className="w-6 h-6 rounded-full bg-[#f4f4f5] text-[#a1a1aa] flex items-center justify-center border border-[#e4e4e7]">
                          <Lock className="w-3 h-3" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-white text-[#71717a] flex items-center justify-center border border-[#d4d4d8]">
                          <span className="w-2 h-2 rounded-full bg-[#d4d4d8]" />
                        </div>
                      )}
                    </div>

                    {/* Topic Title & Subtitle */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-xs sm:text-sm font-bold truncate ${
                            isCurrent
                              ? 'text-indigo-950 font-extrabold'
                              : isCompleted
                              ? 'text-[#27272a]'
                              : 'text-[#52525b]'
                          }`}
                        >
                          {node.subtopic.title}
                        </span>

                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-bold tracking-wider uppercase shadow-2xs">
                            Current Focus
                          </span>
                        )}
                        {isCompleted && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[9px] font-bold border border-emerald-200">
                            Completed
                          </span>
                        )}
                        {isLocked && (
                          <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-[9px] font-medium border border-zinc-200">
                            Locked Prerequisite
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-[#71717a] truncate mt-0.5">
                        {node.subtopic.description || 'Core module concepts and exercises'}
                      </p>
                    </div>
                  </div>

                  {/* Right chevron / time */}
                  <div className="flex items-center gap-2 shrink-0 pl-2">
                    <span className="text-[11px] font-semibold text-[#71717a] hidden sm:inline">
                      {node.subtopic.masteryScore > 0 ? `${node.subtopic.masteryScore}%` : `${node.subtopic.estimatedMinutes || 30}m`}
                    </span>
                    <ChevronRight
                      className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                        isCurrent ? 'text-indigo-600' : 'text-[#a1a1aa]'
                      }`}
                    />
                  </div>
                </button>

                {/* Vertical Connector Arrow (↓) */}
                {!isLast && (
                  <div className="flex items-center justify-start pl-5.5 py-0.5">
                    <ArrowDown
                      className={`w-3.5 h-3.5 ${
                        isCompleted ? 'text-emerald-400' : isCurrent ? 'text-indigo-400' : 'text-[#d4d4d8]'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
