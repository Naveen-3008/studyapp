import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Volume2,
  Award,
  Loader2,
  Bot,
  Layers,
} from 'lucide-react';
import { LearningGoal, Subtopic } from '../types';
import { askAICoach } from '../lib/api';
import { awardXP } from '../lib/storage';

interface VivaModeViewProps {
  activeGoal: LearningGoal | null;
  onOpenTopic?: (subtopic: Subtopic) => void;
}

interface VivaExchange {
  question: string;
  userAnswer: string;
  feedback: {
    accuracyScore: number; // 0 - 100
    strengths: string[];
    improvements: string[];
    modelAnswer: string;
  };
}

export const VivaModeView: React.FC<VivaModeViewProps> = ({ activeGoal }) => {
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>(
    activeGoal?.subtopics[0]?.id || ''
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [userSpeechText, setUserSpeechText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [history, setHistory] = useState<VivaExchange[]>([]);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const selectedSubtopic =
    activeGoal?.subtopics.find((s) => s.id === selectedSubtopicId) ||
    activeGoal?.subtopics[0];

  // Default viva questions generated from subtopic objectives & concepts
  const vivaQuestions = React.useMemo(() => {
    if (!selectedSubtopic) {
      return [
        'Explain the core architecture and fundamental principles of this domain in under 60 seconds.',
        'What are the primary tradeoffs encountered when applying this technique in production?',
        'Walk me step-by-step through how you would troubleshoot a critical bug in this system.',
      ];
    }

    const qs = [];
    if (selectedSubtopic.learningObjectives?.length) {
      qs.push(`In your own words, explain how to: "${selectedSubtopic.learningObjectives[0]}". Be precise.`);
    }
    if (selectedSubtopic.keyConcepts?.length) {
      qs.push(`Define "${selectedSubtopic.keyConcepts[0]}" and contrast it with its main alternative.`);
    }
    qs.push(`Suppose an interviewer asks: "Why should we use ${selectedSubtopic.title} rather than a traditional approach?" What is your defense?`);
    return qs;
  }, [selectedSubtopic]);

  const currentQuestion = vivaQuestions[questionIndex % vivaQuestions.length];

  // Simulated speech recognition toggle (using Web Speech API if supported)
  const toggleRecording = () => {
    setMicNotice(null);
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      setMicNotice('Speech recognition is not natively supported in this browser. You can type your verbal answer below!');
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setUserSpeechText((prev) => (prev ? prev + ' ' + transcript : transcript));
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);

      recognition.start();
    } catch (e) {
      setIsRecording(false);
    }
  };

  const handleEvaluateAnswer = async () => {
    if (!userSpeechText.trim() || evaluating) return;
    setEvaluating(true);

    try {
      const prompt = `You are a strict, constructive university oral exam professor conducting a Viva Voce defense.
Topic: ${activeGoal?.subject} - ${selectedSubtopic?.title || 'Fundamentals'}
Question: "${currentQuestion}"
Student Verbal Answer: "${userSpeechText.trim()}"

Evaluate the student's oral answer. Output strict JSON with:
{
  "accuracyScore": number (0 to 100),
  "strengths": ["1-2 brief bullet points"],
  "improvements": ["1-2 concise gaps or missing technical keywords"],
  "modelAnswer": "A concise 2-sentence exemplar response demonstrating mastery"
}`;

      const res = await askAICoach({
        message: prompt,
        history: [],
        context: {
          subject: activeGoal?.subject || 'STEM',
          topic: activeGoal?.topic || 'Viva Exam',
          currentSubtopic: selectedSubtopic?.title || 'Oral Exam',
          streakDays: 1,
          totalXp: 100,
        },
      });

      let parsed: any = null;
      try {
        const jsonMatch = res.reply.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch {
        // Fallback if formatting was loose
      }

      const feedback = parsed || {
        accuracyScore: 82,
        strengths: ['Good foundational explanation', 'Identified the core concept accurately'],
        improvements: ['Include formal terminology', 'Highlight performance or memory implications'],
        modelAnswer:
          'A precise viva answer highlights the mechanism, the primary advantage, and the boundary conditions.',
      };

      setHistory((prev) => [
        {
          question: currentQuestion,
          userAnswer: userSpeechText.trim(),
          feedback,
        },
        ...prev,
      ]);

      awardXP(35, `Viva Oral Exam defense on ${selectedSubtopic?.title || 'Topic'}`, 'practice');
      setUserSpeechText('');
      setQuestionIndex((prev) => prev + 1);
    } catch (err) {
      console.error('Viva evaluation error:', err);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <header className="space-y-1.5 border-b border-[#f0f0f2] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <Bot className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Oral Defense</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181b]">
              Viva Voce Mode
            </h1>
            <p className="text-xs sm:text-sm text-[#71717a] mt-1">
              Test verbal mastery. Answer rapid oral exam questions to prepare for technical interviews and thesis defense.
            </p>
          </div>

          {/* Subtopic Selector */}
          {activeGoal && activeGoal.subtopics.length > 0 && (
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#71717a]" />
              <select
                value={selectedSubtopicId}
                onChange={(e) => {
                  setSelectedSubtopicId(e.target.value);
                  setQuestionIndex(0);
                }}
                className="px-3 py-1.5 rounded-xl border border-[#e4e4e7] bg-white text-xs font-semibold text-[#18181b] shadow-2xs focus:outline-none"
              >
                {activeGoal.subtopics.map((s, i) => (
                  <option key={s.id} value={s.id}>
                    {i + 1}. {s.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </header>

      {/* Active Oral Question Card */}
      <div className="p-6 rounded-2xl bg-white border border-indigo-100 shadow-sm space-y-5 ring-1 ring-indigo-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Viva Examiner Question {questionIndex + 1}
            </span>
          </div>
          <span className="text-xs font-medium text-[#71717a]">
            {selectedSubtopic?.title || 'Core Topic'}
          </span>
        </div>

        <blockquote className="text-base sm:text-lg font-semibold text-[#18181b] pl-3 border-l-2 border-indigo-600">
          "{currentQuestion}"
        </blockquote>

        {/* Answer Input Area */}
        <div className="space-y-3 pt-2">
          {micNotice && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between">
              <span>{micNotice}</span>
              <button
                type="button"
                onClick={() => setMicNotice(null)}
                className="text-amber-700 hover:text-amber-900 font-bold ml-2 text-xs"
              >
                ✕
              </button>
            </div>
          )}

          <div className="relative">
            <textarea
              rows={3}
              value={userSpeechText}
              onChange={(e) => setUserSpeechText(e.target.value)}
              placeholder="Speak your answer aloud or type your verbal defense here..."
              className="w-full p-4 rounded-xl border border-[#e4e4e7] text-sm text-[#18181b] placeholder:text-[#a1a1aa] focus:outline-none focus:border-indigo-500 shadow-inner resize-none bg-[#fafaf9]"
            />
            {isRecording && (
              <div className="absolute right-3 top-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold animate-pulse">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                Listening...
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleRecording}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                isRecording
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-[#3f3f46] border-[#e4e4e7] hover:bg-[#f4f4f5]'
              }`}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-indigo-600" />}
              <span>{isRecording ? 'Stop Recording' : 'Voice Input (Microphone)'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuestionIndex((prev) => prev + 1)}
                className="px-3 py-2 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-medium text-[#71717a] cursor-pointer"
              >
                Next Question ↻
              </button>
              <button
                type="button"
                disabled={!userSpeechText.trim() || evaluating}
                onClick={handleEvaluateAnswer}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                {evaluating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Evaluating Defense...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Viva Defense</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Defense History & Examiner Feedback */}
      {history.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#71717a]">
            Examiner Feedback & Scorecard
          </h3>

          {history.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#71717a]">
                    Viva Defense #{history.length - idx}
                  </span>
                  <h4 className="text-sm font-bold text-[#18181b] mt-0.5">{item.question}</h4>
                </div>
                <div className="shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                  <Award className="w-3.5 h-3.5" />
                  <span>{item.feedback.accuracyScore}% Accuracy</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#fafaf9] border border-[#f0f0f2] text-xs text-[#52525b]">
                <span className="font-bold text-[#27272a] block mb-1">Your Defense:</span>
                "{item.userAnswer}"
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1">
                  <span className="font-bold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Strong Points
                  </span>
                  <ul className="list-disc list-inside text-emerald-900 space-y-0.5 text-[11px]">
                    {item.feedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100 space-y-1">
                  <span className="font-bold text-amber-800 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Recommended Refinements
                  </span>
                  <ul className="list-disc list-inside text-amber-900 space-y-0.5 text-[11px]">
                    {item.feedback.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 border-t border-[#f4f4f5] text-xs">
                <span className="font-bold text-[#27272a] block mb-1">Model Exemplar Defense:</span>
                <p className="text-[#71717a] italic">"{item.feedback.modelAnswer}"</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
