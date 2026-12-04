export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type StudyTimePreference = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export type MasteryStatus = 'Not Started' | 'Learning' | 'Practicing' | 'Assessed' | 'Mastered';

export type SessionFeel = 'Easy' | 'Good' | 'Difficult' | 'Very difficult';

export interface UserProfile {
  id: string;
  name: string;
  onboarded: boolean;
  dailyMinutes: number;
  preferredDays: string[];
  preferredTime: StudyTimePreference;
  createdAt: string;
}

export interface StudySessionItem {
  id: string;
  subtopicId: string;
  title: string;
  durationMinutes: number;
  completed: boolean;
  completedAt?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  scheduledDayNumber?: number;
  type: 'intro' | 'concepts' | 'examples' | 'practice' | 'review' | 'assessment';
  sessionFeel?: SessionFeel;
  keyTakeaway?: string;
}

export interface YouTubeResource {
  id: string;
  subtopicId: string;
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  duration?: string;
  description: string;
  videoUrl: string;
  saved?: boolean;
  disliked?: boolean;
}

export interface PracticeExercise {
  id: string;
  subtopicId: string;
  title: string;
  type: 'coding' | 'debugging' | 'numerical' | 'conceptual' | 'scenario' | 'short_answer';
  problemStatement: string;
  starterCodeOrHint?: string;
  sampleSolution?: string;
  userAnswer?: string;
  isCompleted?: boolean;
  feedback?: string;
}

export interface AssessmentQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'short_answer' | 'scenario' | 'coding';
  question: string;
  options?: string[]; // for mcq
  correctAnswer: string;
  explanation: string;
  conceptTag: string;
}

export interface AssessmentAttempt {
  id: string;
  subtopicId: string;
  score: number; // 0 - 100
  totalQuestions: number;
  correctCount: number;
  userAnswers: Record<string, string>;
  weakConcepts: string[];
  recommendedRevision: string;
  attemptedAt: string;
  passed: boolean;
}

export interface Subtopic {
  id: string;
  goalId: string;
  order: number;
  title: string;
  description: string;
  isOptional: boolean;
  status: MasteryStatus;
  masteryScore: number; // 0 - 100
  learningObjectives: string[];
  keyConcepts: string[];
  detailedContent?: string; // Rich explanation & code/theory
  sessions: StudySessionItem[];
  resources: YouTubeResource[];
  practiceExercises: PracticeExercise[];
  assessmentQuestions: AssessmentQuestion[];
  latestAttempt?: AssessmentAttempt;
  notes?: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  estimatedMinutes?: number;
  prerequisites?: string[];
  scheduledScheduleText?: string;
  adaptivePlan?: {
    needsReview: boolean;
    weakAreaTitle: string;
    simplifiedExplanation: string;
    suggestedAction: string;
  };
}

export interface LearningGoal {
  id: string;
  subject: string;
  topic: string;
  goalStatement?: string;
  skillLevel: SkillLevel;
  dailyMinutes: number;
  preferredDays: string[];
  preferredTime: StudyTimePreference;
  targetCompletionDate: string;
  createdAt: string;
  status: 'draft_curriculum' | 'active' | 'completed';
  prerequisites: string[];
  overallDifficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedHours: number;
  learningObjectives: string[];
  subtopics: Subtopic[];
  completedAt?: string;
  completionAnalysis?: {
    plannedDate: string;
    actualDate: string;
    daysDifference: number; // negative = early, 0 = on-time, positive = late
    speedStatus: 'early' | 'on_time' | 'late';
    xpBreakdown: {
      baseCompletion: number;
      earlyBonus: number;
      masteryBonus: number;
      consistencyBonus: number;
      totalEarned: number;
    };
    overallMastery: number;
  };
}

export interface XPTransaction {
  id: string;
  amount: number;
  reason: string;
  timestamp: string;
  category: 'session' | 'practice' | 'assessment' | 'subtopic_mastery' | 'subject_completion' | 'streak_bonus';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  isUnlocked: boolean;
  category: 'milestone' | 'mastery' | 'consistency' | 'speed';
}

export interface StudyHistoryItem {
  id: string;
  date: string; // YYYY-MM-DD
  minutesSpent: number;
  subtopicTitle: string;
  subjectTitle: string;
  xpGained: number;
  activityType: 'session' | 'practice' | 'assessment';
}

export interface UserStats {
  totalXp: number;
  level: number;
  levelTitle: string;
  currentStreakDays: number;
  lastStudyDate?: string;
  totalStudyMinutes: number;
}
