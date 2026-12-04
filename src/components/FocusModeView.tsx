import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Hourglass,
  Sparkles,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LearningGoal, Subtopic, StudySessionItem, SessionFeel } from '../types';
import { completeStudySession, getStore, saveStore } from '../lib/storage';

interface FocusModeViewProps {
  goal: LearningGoal | null;
  selectedSubtopic: Subtopic | null;
  selectedSession: StudySessionItem | null;
  onSessionFinished: () => void;
}

export const FocusModeView: React.FC<FocusModeViewProps> = ({
  goal,
  selectedSubtopic,
  selectedSession,
  onSessionFinished,
}) => {
  const initialDuration = (selectedSession?.durationMinutes || 25) * 60;
  const [timeLeft, setTimeLeft] = useState(initialDuration);
  const [isRunning, setIsRunning] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(initialDuration);

  // Notes
  const [notes, setNotes] = useState(selectedSubtopic?.notes || '');
  const [savedNotesMessage, setSavedNotesMessage] = useState(false);

  // Post-session reflection modal
  const [showReflection, setShowReflection] = useState(false);
  const [sessionFeel, setSessionFeel] = useState<SessionFeel>('Good');
  const [takeaway, setTakeaway] = useState('');

  // Update timer if selected session changes
  useEffect(() => {
    const dur = (selectedSession?.durationMinutes || 25) * 60;
    setTimeLeft(dur);
    setTotalSeconds(dur);
    setIsRunning(false);
  }, [selectedSession]);

  // Tick interval
  useEffect(() => {
    let timer: any = null;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      setShowReflection(true);
    }
    return () => clearInterval(timer);
  }, [isRunning, timeLeft]);

  const toggleRunning = () => setIsRunning(!isRunning);

  const resetTimer = (minutes: number = 25) => {
    setIsRunning(false);
    setTimeLeft(minutes * 60);
    setTotalSeconds(minutes * 60);
  };

  const handleSaveNotes = () => {
    if (goal && selectedSubtopic) {
      const store = getStore();
      const g = store.goals.find((item) => item.id === goal.id);
      if (g) {
        const s = g.subtopics.find((item) => item.id === selectedSubtopic.id);
        if (s) {
          s.notes = notes;
          saveStore(store);
          setSavedNotesMessage(true);
          setTimeout(() => setSavedNotesMessage(false), 2000);
        }
      }
    }
  };

  const handleCompleteSession = () => {
    setShowReflection(true);
  };

  const handleFinalizeReflection = () => {
    if (goal && selectedSubtopic && selectedSession) {
      completeStudySession(goal.id, selectedSubtopic.id, selectedSession.id, sessionFeel, takeaway);
    }
    setShowReflection(false);
    onSessionFinished();
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const progressPercent = Math.round(((totalSeconds - timeLeft) / totalSeconds) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="text-center space-y-1">
        <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
          Deep Focus Environment
        </span>
        <h1 className="text-2xl font-bold text-[#18181b] tracking-tight">
          {goal ? `${goal.subject} — ${selectedSubtopic?.title || goal.topic}` : 'Deep Focus Timer'}
        </h1>
        <p className="text-xs text-[#71717a]">
          {selectedSession?.title || 'Focused Learning Session'} • Single task concentration
        </p>
      </div>

      {/* Main Timer Display */}
      <div className="p-8 sm:p-12 rounded-3xl bg-white border border-[#e4e4e7] shadow-sm text-center space-y-6">
        {/* Preset duration buttons */}
        <div className="flex items-center justify-center gap-2">
          {[15, 25, 45, 60].map((mins) => (
            <button
              key={mins}
              onClick={() => resetTimer(mins)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
                totalSeconds === mins * 60
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-[#e4e4e7] text-[#71717a] hover:bg-[#f4f4f5]'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        {/* Big Time Display */}
        <div className="relative py-4">
          <span className="text-6xl sm:text-7xl font-mono font-bold tracking-tight text-[#18181b] tabular-nums">
            {formattedTime}
          </span>
          <div className="w-48 mx-auto mt-4 bg-[#f4f4f5] h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => resetTimer(Math.round(totalSeconds / 60))}
            className="p-3 rounded-2xl border border-[#e4e4e7] bg-white text-[#71717a] hover:text-[#18181b] hover:bg-[#f4f4f5] transition-all"
            title="Reset Timer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            onClick={toggleRunning}
            className={`px-8 py-3.5 rounded-2xl font-bold text-sm shadow-md transition-all flex items-center gap-2 ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-white" />
                <span>Start Focus</span>
              </>
            )}
          </button>

          <button
            onClick={handleCompleteSession}
            className="p-3 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-all"
            title="Mark Session Done Early"
          >
            <CheckCircle2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Focus Scratchpad */}
      <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#18181b] uppercase tracking-wider">
            📝 Scratchpad & Key Insights
          </span>
          <button
            onClick={handleSaveNotes}
            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
          >
            <Save className="w-3 h-3" />
            <span>{savedNotesMessage ? 'Saved!' : 'Save Notes'}</span>
          </button>
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={5}
          placeholder="Capture mental notes, formulas, questions to ask the AI coach, or synthesis points..."
          className="w-full p-3 text-xs rounded-xl border border-[#d4d4d8] bg-[#fbfbfa] font-mono text-[#18181b] focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Post-session Reflection Modal */}
      {showReflection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm rounded-2xl bg-white border border-[#e4e4e7] p-6 shadow-xl space-y-4 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-2xs">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#18181b]">Focused Session Complete!</h3>
              <p className="text-xs text-[#71717a] mt-0.5">
                How did that study session feel?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {(['Easy', 'Good', 'Difficult', 'Very difficult'] as SessionFeel[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setSessionFeel(f)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                    sessionFeel === f
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-2xs'
                      : 'border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f5]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={takeaway}
              onChange={(e) => setTakeaway(e.target.value)}
              placeholder="Key takeaway (optional)..."
              className="w-full px-3 py-2 rounded-xl border border-[#d4d4d8] text-xs"
            />

            <div className="pt-2">
              <button
                onClick={handleFinalizeReflection}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
              >
                Save & Claim +10 XP
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
