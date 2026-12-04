import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bot,
  Send,
  Sparkles,
  Loader2,
  User,
  ArrowRight,
  BookOpen,
  HelpCircle,
  Flame,
} from 'lucide-react';
import { LearningGoal, Subtopic, UserStats } from '../types';
import { askAICoach } from '../lib/api';

interface CoachViewProps {
  activeGoal: LearningGoal | null;
  activeSubtopic: Subtopic | null;
  stats: UserStats;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const CoachView: React.FC<CoachViewProps> = ({
  activeGoal,
  activeSubtopic,
  stats,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init_msg',
      role: 'assistant',
      content: activeGoal
        ? `Hello! I'm your StudyOS AI Learning Coach. I'm tracking your progress in **${activeGoal.subject}** (${activeGoal.topic}). What concept or challenge would you like to explore today?`
        : `Hello! I'm your StudyOS AI Learning Coach. I'm here to answer conceptual questions, break down complex topics, and guide your learning journey. Ask me anything!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const suggestedPrompts = [
    'What should I study today?',
    'Explain this concept simply using an analogy.',
    'Create 3 quick practice questions to test my recall.',
    'How can I break down and master difficult algorithms?',
    'I’m struggling with this topic — make it easier.',
    'Can you quiz me on core terminology?',
  ];

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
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
      const historyForApi = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const context = {
        subject: activeGoal?.subject || 'General STEM & Programming',
        topic: activeGoal?.topic || 'General Learning',
        currentSubtopic: activeSubtopic?.title || 'Fundamentals',
        streakDays: stats.currentStreakDays,
        totalXp: stats.totalXp,
      };

      const res = await askAICoach({
        message: text,
        history: historyForApi,
        context,
      });

      const coachMsg: ChatMessage = {
        id: 'ast_' + Date.now(),
        role: 'assistant',
        content:
          res.reply ||
          'Here is the breakdown for your study topic. Keep working through the active sessions and practice modules to solidify your mastery!',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, coachMsg]);
    } catch (e: any) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        {
          id: 'err_' + Date.now(),
          role: 'assistant',
          content: 'I had trouble connecting to the coach service. Please try asking again!',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-8rem)] pb-6">
      {/* Header Context Banner */}
      <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs mb-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#18181b]">StudyOS AI Coach</h2>
            <p className="text-xs text-[#71717a]">
              Active context:{' '}
              <span className="font-semibold text-[#18181b]">
                {activeGoal ? `${activeGoal.subject} (${activeGoal.topic})` : 'General Learning'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/60 font-semibold">
          <Flame className="w-3.5 h-3.5 fill-amber-500" />
          <span>{stats.currentStreakDays} day streak</span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 p-2">
        {messages.map((m) => {
          const isAssistant = m.role === 'assistant';
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${isAssistant ? 'justify-start' : 'justify-end'}`}
            >
              {isAssistant && (
                <div className="w-8 h-8 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[82%] p-4 rounded-2xl text-xs leading-relaxed ${
                  isAssistant
                    ? 'bg-white border border-[#e4e4e7] text-[#27272a] shadow-2xs'
                    : 'bg-indigo-600 text-white shadow-xs'
                }`}
              >
                <div className="whitespace-pre-line font-normal">{m.content}</div>
                <span
                  className={`text-[9px] block text-right mt-1.5 ${
                    isAssistant ? 'text-[#a1a1aa]' : 'text-indigo-200'
                  }`}
                >
                  {m.timestamp}
                </span>
              </div>

              {!isAssistant && (
                <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 shrink-0 mt-0.5 text-xs font-bold">
                  <User className="w-4 h-4" />
                </div>
              )}
            </motion.div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-[#e4e4e7] text-xs text-[#71717a] flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
              <span>Coach is thinking...</span>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Prompts */}
      <div className="py-2 flex items-center gap-1.5 overflow-x-auto shrink-0 no-scrollbar">
        {suggestedPrompts.map((p, i) => (
          <button
            key={i}
            onClick={() => handleSend(p)}
            disabled={loading}
            className="px-2.5 py-1 text-[11px] font-medium rounded-full bg-white border border-[#e4e4e7] hover:border-indigo-300 hover:bg-indigo-50/40 text-[#52525b] hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="pt-2 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Ask a conceptual question, request practice, or ask for guidance..."
          disabled={loading}
          className="flex-1 px-4 py-3 rounded-2xl border border-[#d4d4d8] bg-white text-xs text-[#18181b] placeholder:text-[#a1a1aa] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-2xs"
        />
        <button
          type="submit"
          disabled={loading || !inputMessage.trim()}
          className="p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white transition-colors cursor-pointer shadow-xs"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
