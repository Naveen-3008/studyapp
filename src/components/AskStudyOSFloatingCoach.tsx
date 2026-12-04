import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Bot,
  User,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { LearningGoal, Subtopic, UserStats, UserProfile } from '../types';
import { askAICoach } from '../lib/api';

interface AskStudyOSFloatingCoachProps {
  activeGoal: LearningGoal | null;
  activeSubtopic: Subtopic | null;
  user: UserProfile;
  stats: UserStats;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const AskStudyOSFloatingCoach: React.FC<AskStudyOSFloatingCoachProps> = ({
  activeGoal,
  activeSubtopic,
  user,
  stats,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Goal & subtopic context
  const currentSub =
    activeSubtopic ||
    activeGoal?.subtopics.find((s) => s.status === 'Learning' || s.status === 'Practicing') ||
    activeGoal?.subtopics[0] ||
    null;

  const masteredCount = activeGoal?.subtopics.filter((s) => s.status === 'Mastered').length || 0;
  const overallMastery =
    activeGoal && activeGoal.subtopics.length > 0
      ? Math.round((masteredCount / activeGoal.subtopics.length) * 100)
      : 0;

  const weakAreas = activeGoal?.subtopics
    .flatMap((s) => s.latestAttempt?.weakConcepts || [])
    .filter(Boolean) || [];

  const initialGreeting = activeGoal
    ? `Hi ${user.name || 'there'}! I'm your StudyOS Coach. I'm actively tracking **${activeGoal.subject}** (${activeGoal.topic}). You are currently at **${overallMastery}% mastery** with **${stats.currentStreakDays}-day streak**. How can I assist you right now?`
    : `Hi ${user.name || 'there'}! I'm your StudyOS AI Coach. Ask me anything about creating study schedules, mastering complex topics, or effective recall techniques!`;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init_msg',
      role: 'assistant',
      content: initialGreeting,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Contextual quick action buttons
  const quickActions = [
    { label: 'Explain this', prompt: `Can you explain the core concepts of "${currentSub?.title || activeGoal?.topic || 'this topic'}" in simple, intuitive terms with an analogy?` },
    { label: 'Quiz me', prompt: `Give me 2 quick conceptual questions on "${currentSub?.title || activeGoal?.topic || 'our current topic'}" to test my immediate recall.` },
    { label: 'What should I study?', prompt: `Based on my current ${overallMastery}% progress and priority, what is the best immediate study action I should take right now?` },
    { label: 'Give me practice', prompt: `Provide a quick, practical exercise or problem to solve for "${currentSub?.title || activeGoal?.topic || 'this subject'}".` },
    { label: 'Plan my day', prompt: `I have ${user.dailyMinutes || 45} minutes available today. How should I structure my learning session to stay on schedule?` },
  ];

  const handleSend = async (customText?: string) => {
    const text = (customText || inputMessage).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: 'usr_' + Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const historyForApi = messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Comprehensive real context — never ask what StudyOS already knows!
      const context = {
        userName: user.name || 'Scholar',
        activeSubject: activeGoal?.subject || 'General Study',
        activeTopic: activeGoal?.topic || 'Curriculum',
        currentSubtopic: currentSub?.title || 'Foundations',
        currentSubtopicPriority: currentSub?.priority || 'HIGH',
        overallMastery,
        totalXp: stats.totalXp,
        currentStreak: stats.currentStreakDays,
        weakAreas,
        availableStudyTime: `${user.dailyMinutes || 45} minutes/day`,
        targetDeadline: activeGoal?.targetCompletionDate || 'Flexible',
        completedSessions: activeGoal?.subtopics.reduce(
          (acc, s) => acc + s.sessions.filter((sess) => sess.completed).length,
          0
        ),
      };

      const res = await askAICoach({
        message: text,
        history: historyForApi,
        context,
      });

      const replyMsg: ChatMessage = {
        id: 'ast_' + Date.now(),
        role: 'assistant',
        content: res.reply || 'I am here to guide your study flow. Keep working through your sessions!',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, replyMsg]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: 'err_' + Date.now(),
          role: 'assistant',
          content: 'I had a momentary connection hiccup, but your progress is safe. Please ask again in a moment!',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-3 sm:bottom-6 sm:right-6 z-40">
      {/* Floating Toggle Button */}
      {!isOpen ? (
        <motion.button
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl text-xs font-semibold tracking-wide transition-all border border-indigo-400/30 cursor-pointer min-h-[44px]"
        >
          <Sparkles className="w-4 h-4 text-indigo-200" />
          <span>✨ Ask StudyOS</span>
        </motion.button>
      ) : (
        /* Floating Chat Panel */
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.18 }}
          className="w-[calc(100vw-24px)] max-w-[390px] h-[480px] sm:h-[520px] max-h-[calc(100vh-100px)] rounded-2xl bg-white border border-[#e4e4e7] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-900 to-indigo-800 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-white">
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-xs font-bold leading-tight flex items-center gap-1.5">
                  <span>StudyOS AI Coach</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </h3>
                <p className="text-[10px] text-indigo-200 truncate max-w-[200px]">
                  {activeGoal ? `${activeGoal.subject} • ${overallMastery}% Mastery` : 'Adaptive Mentor'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: 'reset_' + Date.now(),
                      role: 'assistant',
                      content: initialGreeting,
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    },
                  ])
                }
                className="p-1 rounded-md text-indigo-200 hover:text-white hover:bg-white/10 transition-colors"
                title="Clear Chat History"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-md text-indigo-200 hover:text-white hover:bg-white/10 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Contextual Quick Actions Chips */}
          <div className="px-3 py-2 bg-[#fbfbfe] border-b border-[#f0f0f4] shrink-0 overflow-x-auto scrollbar-none flex items-center gap-1.5">
            {quickActions.map((qa, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(qa.prompt)}
                disabled={loading}
                className="px-2.5 py-1 rounded-full bg-white border border-[#e4e4e7] hover:border-indigo-300 hover:bg-indigo-50/40 text-[11px] font-medium text-[#3f3f46] hover:text-indigo-700 whitespace-nowrap transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
              >
                {qa.label}
              </button>
            ))}
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3 text-xs bg-[#fafaf9]">
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] ${
                      isUser
                        ? 'bg-[#27272a] text-white'
                        : 'bg-indigo-100 text-indigo-700 font-bold'
                    }`}
                  >
                    {isUser ? <User className="w-3 h-3" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>

                  <div
                    className={`p-2.5 rounded-2xl max-w-[82%] leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-tr-xs'
                        : 'bg-white border border-[#e4e4e7] text-[#18181b] rounded-tl-xs shadow-2xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <span
                      className={`block text-[9px] mt-1 text-right ${
                        isUser ? 'text-indigo-200' : 'text-[#a1a1aa]'
                      }`}
                    >
                      {m.timestamp}
                    </span>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2 text-indigo-600 text-[11px] p-2 bg-white rounded-xl border border-[#e4e4e7] w-fit shadow-2xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Coach is thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-2.5 bg-white border-t border-[#f0f0f2] shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask about your topic, concept, or schedule..."
                disabled={loading}
                className="flex-1 px-3 py-2 rounded-xl bg-[#f4f4f5] border-0 text-xs text-[#18181b] placeholder:text-[#a1a1aa] focus:ring-1 focus:ring-indigo-600 focus:bg-white transition-all outline-hidden"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || loading}
                className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white transition-colors shrink-0 cursor-pointer shadow-2xs"
                title="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </motion.div>
      )}
    </div>
  );
};
