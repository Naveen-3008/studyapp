import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, ArrowRight, BookOpen, Compass } from 'lucide-react';
import { getStore, saveStore } from '../lib/storage';

interface OnboardingModalProps {
  onComplete: (name: string) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ onComplete }) => {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Please enter your name to personalize your learning system.');
      return;
    }

    const store = getStore();
    store.user.name = trimmed;
    store.user.onboarded = true;
    saveStore(store);
    onComplete(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full max-w-md rounded-2xl bg-white border border-[#e4e4e7] p-8 shadow-xl text-center"
      >
        <div className="mx-auto w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-6 shadow-xs">
          <Sparkles className="w-6 h-6" />
        </div>

        <div className="space-y-2 mb-8">
          <span className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Welcome to StudyOS
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[#18181b]">
            First, what should I call you?
          </h2>
          <p className="text-sm text-[#71717a] max-w-sm mx-auto">
            Your personal AI learning system adapts its roadmap, schedule, and coaching around your goals.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-left">
            <label htmlFor="user-name-input" className="block text-xs font-medium text-[#52525b] mb-1.5">
              Your Name or Preferred Nickname
            </label>
            <input
              id="user-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter your name"
              autoFocus
              className="w-full px-4 py-3 rounded-xl border border-[#d4d4d8] bg-white text-[#18181b] text-base placeholder:text-[#a1a1aa] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all shadow-xs"
            />
            {error && <p className="mt-1.5 text-xs text-rose-600 font-medium">{error}</p>}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-[#18181b] hover:bg-[#27272a] text-white font-medium text-sm transition-all shadow-sm hover:shadow active:scale-[0.99] cursor-pointer"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-[#f4f4f5] flex items-center justify-center gap-6 text-xs text-[#a1a1aa]">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
            AI Curriculums
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-indigo-500" />
            Adaptive Roadmaps
          </span>
        </div>
      </motion.div>
    </div>
  );
};
