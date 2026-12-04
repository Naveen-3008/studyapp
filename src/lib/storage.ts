import {
  UserProfile,
  LearningGoal,
  Subtopic,
  XPTransaction,
  UserStats,
  Achievement,
  StudyHistoryItem,
  SessionFeel,
  AssessmentAttempt,
} from '../types';

const STORAGE_KEY = 'studyos_data_v1';

export const LEVEL_THRESHOLDS = [
  { level: 1, title: 'Curious', minXp: 0, maxXp: 100 },
  { level: 2, title: 'Explorer', minXp: 100, maxXp: 300 },
  { level: 3, title: 'Learner', minXp: 300, maxXp: 600 },
  { level: 4, title: 'Builder', minXp: 600, maxXp: 1000 },
  { level: 5, title: 'Skilled', minXp: 1000, maxXp: 1600 },
  { level: 6, title: 'Expert', minXp: 1600, maxXp: 2500 },
  { level: 7, title: 'Master', minXp: 2500, maxXp: 999999 },
];

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_goal',
    title: 'Architect of Learning',
    description: 'Created your first personalized learning path with AI.',
    icon: 'Sparkles',
    isUnlocked: false,
    category: 'milestone',
  },
  {
    id: 'first_session',
    title: 'Focused Momentum',
    description: 'Completed your first deep focus study session.',
    icon: 'Flame',
    isUnlocked: false,
    category: 'consistency',
  },
  {
    id: 'perfect_assessment',
    title: 'Flawless Recall',
    description: 'Scored 100% on a subtopic mastery assessment.',
    icon: 'CheckCircle2',
    isUnlocked: false,
    category: 'mastery',
  },
  {
    id: 'first_subtopic_mastered',
    title: 'Milestone Achieved',
    description: 'Mastered your first learning subtopic.',
    icon: 'Award',
    isUnlocked: false,
    category: 'mastery',
  },
  {
    id: 'three_day_streak',
    title: 'Relentless Focus',
    description: 'Maintained a 3-day continuous study streak.',
    icon: 'Zap',
    isUnlocked: false,
    category: 'consistency',
  },
  {
    id: 'early_bird',
    title: 'Early Bird',
    description: 'Mastered a complete subject ahead of target deadline.',
    icon: 'Clock',
    isUnlocked: false,
    category: 'speed',
  },
  {
    id: 'first_subject_mastered',
    title: 'Subject Master',
    description: 'Completed all subtopics and assessments to master a complete subject.',
    icon: 'Trophy',
    isUnlocked: false,
    category: 'milestone',
  },
  {
    id: 'study_book_generated',
    title: 'Scholar Author',
    description: 'Generated your first official StudyOS Personal Mastery Book.',
    icon: 'BookOpen',
    isUnlocked: false,
    category: 'milestone',
  },
];

export interface AppStoreData {
  user: UserProfile;
  goals: LearningGoal[];
  activeGoalId: string | null;
  xpTransactions: XPTransaction[];
  stats: UserStats;
  achievements: Achievement[];
  studyHistory: StudyHistoryItem[];
}

const DEFAULT_STORE: AppStoreData = {
  user: {
    id: 'user_default',
    name: '',
    onboarded: false,
    dailyMinutes: 30,
    preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    preferredTime: 'Evening',
    createdAt: new Date().toISOString(),
  },
  goals: [],
  activeGoalId: null,
  xpTransactions: [],
  stats: {
    totalXp: 0,
    level: 1,
    levelTitle: 'Curious',
    currentStreakDays: 0,
    totalStudyMinutes: 0,
  },
  achievements: INITIAL_ACHIEVEMENTS,
  studyHistory: [],
};

type Listener = () => void;
const listeners: Set<Listener> = new Set();

export function getStore(): AppStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STORE,
      ...parsed,
      user: { ...DEFAULT_STORE.user, ...(parsed.user || {}) },
      stats: { ...DEFAULT_STORE.stats, ...(parsed.stats || {}) },
      achievements: mergeAchievements(parsed.achievements),
      goals: parsed.goals || [],
      xpTransactions: parsed.xpTransactions || [],
      studyHistory: parsed.studyHistory || [],
    };
  } catch (e) {
    console.error('Error reading storage:', e);
    return DEFAULT_STORE;
  }
}

function mergeAchievements(savedAchievements?: Achievement[]): Achievement[] {
  if (!savedAchievements) return INITIAL_ACHIEVEMENTS;
  const map = new Map<string, Achievement>();
  for (const a of savedAchievements) map.set(a.id, a);
  return INITIAL_ACHIEVEMENTS.map((item) => {
    const existing = map.get(item.id);
    return existing ? { ...item, ...existing } : item;
  });
}

export function saveStore(data: AppStoreData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    notifyListeners();
  } catch (e) {
    console.error('Error saving storage:', e);
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  });
}

// Helpers for Level Calculation
export function getLevelForXp(xp: number): { level: number; title: string; minXp: number; maxXp: number } {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) {
      return LEVEL_THRESHOLDS[i];
    }
  }
  return LEVEL_THRESHOLDS[0];
}

// Add XP and trigger notifications
export function awardXP(
  amount: number,
  reason: string,
  category: XPTransaction['category']
): { totalXp: number; leveledUp: boolean; newLevelTitle: string } {
  const store = getStore();
  const newTx: XPTransaction = {
    id: 'xp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    amount,
    reason,
    timestamp: new Date().toISOString(),
    category,
  };

  const oldLevel = store.stats.level;
  const newTotalXp = Math.max(0, (store.stats.totalXp || 0) + amount);
  const { level: newLevel, title: newTitle } = getLevelForXp(newTotalXp);

  store.xpTransactions = [newTx, ...store.xpTransactions];
  store.stats = {
    ...store.stats,
    totalXp: newTotalXp,
    level: newLevel,
    levelTitle: newTitle,
  };

  saveStore(store);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('studyos:xp-awarded', {
        detail: { amount, reason, category, newTotalXp },
      })
    );
  }

  return {
    totalXp: newTotalXp,
    leveledUp: newLevel > oldLevel,
    newLevelTitle: newTitle,
  };
}

// Update User Streak
export function recordDailyActivity(minutesStudied: number = 0) {
  const store = getStore();
  const todayStr = new Date().toISOString().split('T')[0];
  const lastDate = store.stats.lastStudyDate;

  let streak = store.stats.currentStreakDays || 0;

  if (!lastDate) {
    streak = 1;
  } else if (lastDate !== todayStr) {
    const last = new Date(lastDate);
    const today = new Date(todayStr);
    const diffDays = Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak += 1;
    } else if (diffDays > 1) {
      streak = 1; // Streak reset
    }
  }

  store.stats = {
    ...store.stats,
    currentStreakDays: streak,
    lastStudyDate: todayStr,
    totalStudyMinutes: (store.stats.totalStudyMinutes || 0) + minutesStudied,
  };

  saveStore(store);

  if (streak >= 3) {
    unlockAchievement('three_day_streak');
  }
}

// Unlock Achievement
export function unlockAchievement(achievementId: string): boolean {
  const store = getStore();
  const index = store.achievements.findIndex((a) => a.id === achievementId);
  if (index !== -1 && !store.achievements[index].isUnlocked) {
    store.achievements[index] = {
      ...store.achievements[index],
      isUnlocked: true,
      unlockedAt: new Date().toISOString(),
    };
    saveStore(store);
    return true;
  }
  return false;
}

// Complete Study Session
export function completeStudySession(
  goalId: string,
  subtopicId: string,
  sessionId: string,
  feel: SessionFeel,
  keyTakeaway?: string
) {
  const store = getStore();
  const goal = store.goals.find((g) => g.id === goalId);
  if (!goal) return;

  const subtopic = goal.subtopics.find((s) => s.id === subtopicId);
  if (!subtopic) return;

  const session = subtopic.sessions.find((sess) => sess.id === sessionId);
  if (!session) return;

  const wasCompleted = session.completed;
  session.completed = true;
  session.completedAt = new Date().toISOString();
  session.sessionFeel = feel;
  if (keyTakeaway) session.keyTakeaway = keyTakeaway;

  // If subtopic was Not Started, advance to Learning
  if (subtopic.status === 'Not Started') {
    subtopic.status = 'Learning';
  }

  // Award 10 XP for session completion
  if (!wasCompleted) {
    awardXP(10, `Completed study session: ${session.title}`, 'session');
    recordDailyActivity(session.durationMinutes || 25);
    unlockAchievement('first_session');

    // Add to study history
    const historyItem: StudyHistoryItem = {
      id: 'hist_' + Date.now(),
      date: new Date().toISOString().split('T')[0],
      minutesSpent: session.durationMinutes || 25,
      subtopicTitle: subtopic.title,
      subjectTitle: goal.subject,
      xpGained: 10,
      activityType: 'session',
    };
    store.studyHistory = [historyItem, ...store.studyHistory];

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('studyos:action-completed', {
          detail: { message: "Nice! You're back on track." },
        })
      );
    }
  }

  saveStore(store);
}

// Save Practice Completion
export function completePracticeExercise(
  goalId: string,
  subtopicId: string,
  exerciseId: string,
  userAnswer: string,
  feedback?: string
) {
  const store = getStore();
  const goal = store.goals.find((g) => g.id === goalId);
  if (!goal) return;

  const subtopic = goal.subtopics.find((s) => s.id === subtopicId);
  if (!subtopic) return;

  const exercise = subtopic.practiceExercises.find((ex) => ex.id === exerciseId);
  if (!exercise) return;

  const wasCompleted = exercise.isCompleted;
  exercise.userAnswer = userAnswer;
  exercise.feedback = feedback;
  exercise.isCompleted = true;

  if (subtopic.status === 'Not Started' || subtopic.status === 'Learning') {
    subtopic.status = 'Practicing';
  }

  if (!wasCompleted) {
    awardXP(20, `Completed practice exercise: ${exercise.title}`, 'practice');
    recordDailyActivity(15);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('studyos:action-completed', {
          detail: { message: "Nice! You're back on track." },
        })
      );
    }
  }

  saveStore(store);
}

// Record Assessment Attempt and update Mastery
export function recordAssessmentResult(
  goalId: string,
  subtopicId: string,
  attempt: AssessmentAttempt,
  adaptivePlan?: Subtopic['adaptivePlan']
) {
  const store = getStore();
  const goal = store.goals.find((g) => g.id === goalId);
  if (!goal) return;

  const subtopic = goal.subtopics.find((s) => s.id === subtopicId);
  if (!subtopic) return;

  subtopic.latestAttempt = attempt;
  if (adaptivePlan) {
    subtopic.adaptivePlan = adaptivePlan;
  }

  // Determine Mastery Status
  const score = attempt.score;
  subtopic.masteryScore = score;

  if (score >= 90) {
    subtopic.status = 'Mastered';
  } else if (score >= 70) {
    subtopic.status = 'Assessed';
  } else if (score >= 50) {
    subtopic.status = 'Practicing';
  } else {
    subtopic.status = 'Learning';
  }

  // Award XP
  let xpAwarded = 0;
  if (attempt.passed) {
    xpAwarded += 30; // Assessment passed
    awardXP(30, `Passed assessment for ${subtopic.title} (${score}%)`, 'assessment');
  }

  if (score === 100) {
    unlockAchievement('perfect_assessment');
  }

  if (score >= 90) {
    xpAwarded += 50; // Subtopic mastered
    awardXP(50, `Mastered subtopic: ${subtopic.title}`, 'subtopic_mastery');
    unlockAchievement('first_subtopic_mastered');
  }

  recordDailyActivity(20);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('studyos:action-completed', {
        detail: { message: "Nice! You're back on track." },
      })
    );
  }

  // Check if entire subject is now ready to complete
  saveStore(store);
  checkSubjectCompletion(goalId);
}

// Check Subject Completion (all required subtopics mastered)
export function checkSubjectCompletion(goalId: string): boolean {
  const store = getStore();
  const goal = store.goals.find((g) => g.id === goalId);
  if (!goal || goal.status === 'completed') return false;

  const requiredSubtopics = goal.subtopics.filter((s) => !s.isOptional);
  if (requiredSubtopics.length === 0) return false;

  const allCompleted = requiredSubtopics.every((s) => s.status === 'Mastered' || s.masteryScore >= 80);

  if (allCompleted) {
    const today = new Date();
    const planned = new Date(goal.targetCompletionDate || today);
    const diffTime = today.getTime() - planned.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let speedStatus: 'early' | 'on_time' | 'late' = 'on_time';
    let earlyBonus = 0;

    if (diffDays < 0) {
      speedStatus = 'early';
      earlyBonus = 100; // Early completion bonus
      unlockAchievement('early_bird');
    } else if (diffDays <= 2) {
      speedStatus = 'on_time';
    } else {
      speedStatus = 'late';
    }

    const baseCompletion = 250;
    const masteryBonus = 50;
    const consistencyBonus = 40;
    const totalEarned = baseCompletion + earlyBonus + masteryBonus + consistencyBonus;

    const totalScores = requiredSubtopics.reduce((acc, curr) => acc + (curr.masteryScore || 85), 0);
    const overallMastery = Math.round(totalScores / requiredSubtopics.length);

    goal.status = 'completed';
    goal.completedAt = today.toISOString();
    goal.completionAnalysis = {
      plannedDate: goal.targetCompletionDate,
      actualDate: today.toISOString(),
      daysDifference: diffDays,
      speedStatus,
      xpBreakdown: {
        baseCompletion,
        earlyBonus,
        masteryBonus,
        consistencyBonus,
        totalEarned,
      },
      overallMastery,
    };

    awardXP(totalEarned, `Mastered complete subject: ${goal.subject} (${goal.topic})`, 'subject_completion');
    unlockAchievement('first_subject_mastered');

    saveStore(store);
    return true;
  }

  return false;
}

// Delete or quit a specific learning goal/topic
export function deleteGoal(goalId: string): boolean {
  const store = getStore();
  const initialLength = store.goals.length;
  store.goals = store.goals.filter((g) => g.id !== goalId);

  if (store.activeGoalId === goalId) {
    store.activeGoalId = store.goals[0]?.id || null;
  }

  saveStore(store);
  return store.goals.length < initialLength;
}

// Clear all learning goals
export function clearAllGoals(): void {
  const store = getStore();
  store.goals = [];
  store.activeGoalId = null;
  saveStore(store);
}

// Set active goal ID
export function setActiveGoalId(goalId: string | null): void {
  const store = getStore();
  store.activeGoalId = goalId;
  saveStore(store);
}
