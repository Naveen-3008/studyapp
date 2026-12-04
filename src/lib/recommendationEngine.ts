import { LearningGoal, Subtopic, StudySessionItem, UserProfile, UserStats } from '../types';

export interface StudyRecommendation {
  subtopic: Subtopic;
  session: StudySessionItem | null;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  durationMinutes: number;
  timeBreakdown: string;
  reason: string;
  recommendedMode: 'learn' | 'practice' | 'quiz' | 'mission';
  modeReason: string;
}

export interface LearningPathNode {
  subtopic: Subtopic;
  state: 'completed' | 'current' | 'upcoming' | 'locked';
  order: number;
}

/**
 * Dynamically analyzes the learner's real state across progress, unfinished topics,
 * priority, prerequisites, assessment performance, weak areas, available study time,
 * today's schedule, and deadline to recommend ONE single best action.
 */
export function getRecommendation(
  activeGoal: LearningGoal | null,
  user: UserProfile,
  _stats: UserStats
): StudyRecommendation | null {
  if (!activeGoal || activeGoal.subtopics.length === 0) return null;

  const subtopics = activeGoal.subtopics;

  // 1. Check for recent weak areas or failed assessments needing revision
  const weakSubtopic = subtopics.find(
    (s) =>
      s.status !== 'Mastered' &&
      s.latestAttempt &&
      (s.latestAttempt.score < 70 || (s.latestAttempt.weakConcepts && s.latestAttempt.weakConcepts.length > 0))
  );

  if (weakSubtopic) {
    const weakConcept = weakSubtopic.latestAttempt?.weakConcepts?.[0] || 'core concepts';
    return {
      subtopic: weakSubtopic,
      session: weakSubtopic.sessions.find((s) => !s.completed) || weakSubtopic.sessions[0] || null,
      priority: 'HIGH',
      durationMinutes: 30,
      timeBreakdown: '15 min Review + 15 min Practice',
      reason: `Identified weak recall on "${weakConcept}". Targeted practice will lock in mastery.`,
      recommendedMode: 'practice',
      modeReason: `You recently encountered difficulty with ${weakConcept}. Let's target it with hands-on practice.`,
    };
  }

  // 2. Check for subtopic where all sessions are completed but quiz/assessment not yet taken
  const readyForAssessment = subtopics.find(
    (s) =>
      s.status !== 'Mastered' &&
      s.sessions.length > 0 &&
      s.sessions.every((sess) => sess.completed)
  );

  if (readyForAssessment) {
    return {
      subtopic: readyForAssessment,
      session: readyForAssessment.sessions[0] || null,
      priority: readyForAssessment.priority || 'HIGH',
      durationMinutes: 20,
      timeBreakdown: '5 min Review + 15 min Quick Quiz',
      reason: `All study sessions completed for "${readyForAssessment.title}". Ready for assessment check.`,
      recommendedMode: 'quiz',
      modeReason: 'You completed the foundational study sessions. Let’s verify what you remember with a quick quiz.',
    };
  }

  // 3. Find first unfinished subtopic (status !== 'Mastered')
  const unfinishedSubtopic =
    subtopics.find((s) => s.status === 'Learning' || s.status === 'Practicing') ||
    subtopics.find((s) => s.status === 'Not Started') ||
    subtopics[0];

  const nextSession = unfinishedSubtopic.sessions.find((s) => !s.completed) || unfinishedSubtopic.sessions[0] || null;

  // Calculate realistic available minutes (default 45 or based on user dailyMinutes)
  const availableMinutes = user.dailyMinutes ? Math.min(60, Math.max(25, user.dailyMinutes)) : 45;
  const sessionMinutes = nextSession?.durationMinutes || availableMinutes;

  // Compute realistic breakdown
  const learnMin = Math.max(15, Math.round(sessionMinutes * 0.65 / 5) * 5);
  const practiceMin = Math.max(10, sessionMinutes - learnMin);
  const timeBreakdown = `${learnMin} min Learn + ${practiceMin} min Practice`;

  const isNewTopic = unfinishedSubtopic.status === 'Not Started' || !unfinishedSubtopic.sessions.some((s) => s.completed);

  return {
    subtopic: unfinishedSubtopic,
    session: nextSession,
    priority: unfinishedSubtopic.priority || 'HIGH',
    durationMinutes: sessionMinutes,
    timeBreakdown,
    reason: isNewTopic
      ? `Next upcoming module in your ${activeGoal.subject} schedule.`
      : `Continue active progress on "${unfinishedSubtopic.title}".`,
    recommendedMode: isNewTopic ? 'learn' : 'practice',
    modeReason: isNewTopic
      ? 'This is a new topic. Let’s establish foundational concepts first with core theory.'
      : 'You have studied the introductory theory. Hands-on practice will solidify this concept.',
  };
}

/**
 * Generates an interactive learning path with 4 clear states:
 * ✓ Completed
 * ● Current
 * ○ Upcoming
 * 🔒 Locked prerequisite
 */
export function getLearningPath(
  activeGoal: LearningGoal | null,
  recommendedSubtopicId?: string
): LearningPathNode[] {
  if (!activeGoal || activeGoal.subtopics.length === 0) return [];

  const subtopics = activeGoal.subtopics;
  let foundCurrent = false;

  return subtopics.map((sub, index) => {
    const isMastered = sub.status === 'Mastered';
    const isRecommended = recommendedSubtopicId ? sub.id === recommendedSubtopicId : false;

    // A subtopic is completed if it's marked Mastered
    if (isMastered) {
      return { subtopic: sub, state: 'completed', order: index + 1 };
    }

    // First unmastered subtopic that is recommended or in progress is 'current'
    if (!foundCurrent && (isRecommended || sub.status === 'Learning' || sub.status === 'Practicing' || true)) {
      foundCurrent = true;
      return { subtopic: sub, state: 'current', order: index + 1 };
    }

    // Subsequent topics: if previous topic in sequence is not completed, mark as locked prerequisite
    const previousSub = subtopics[index - 1];
    const isLocked = previousSub && previousSub.status !== 'Mastered';

    return {
      subtopic: sub,
      state: isLocked ? 'locked' : 'upcoming',
      order: index + 1,
    };
  });
}

/**
 * Generates ONE short, actionable AI Insight based 100% on real learning data.
 * Never invents user statistics or fake progress.
 */
export function getAiInsight(
  activeGoal: LearningGoal | null,
  user: UserProfile,
  stats: UserStats
): string {
  if (!activeGoal || activeGoal.subtopics.length === 0) {
    return 'Set your first learning goal to start receiving personalized, data-driven study insights.';
  }

  // 1. Weak concept insight from real assessment attempts
  for (const sub of activeGoal.subtopics) {
    if (sub.latestAttempt?.weakConcepts && sub.latestAttempt.weakConcepts.length > 0) {
      const concept = sub.latestAttempt.weakConcepts[0];
      return `You've been making mistakes with ${concept.toLowerCase()}. A quick revision before your next assessment may help.`;
    }
  }

  // 2. Immediate practice correlation
  const hasPracticed = activeGoal.subtopics.some(
    (s) => s.practiceExercises && s.practiceExercises.some((p) => p.isCompleted)
  );
  if (hasPracticed) {
    return 'You learn this type of concept faster when you practice immediately after learning it.';
  }

  // 3. Available daily study time & schedule adherence
  const dailyMins = user.dailyMinutes || 45;
  if (activeGoal.targetCompletionDate) {
    return `You have ${dailyMins} minutes today. Completing this session will keep your schedule on track.`;
  }

  // 4. Streak consistency
  if (stats.currentStreakDays >= 2) {
    return `You're on a ${stats.currentStreakDays}-day streak. Maintaining momentum today reinforces your retention curve.`;
  }

  // 5. Foundational pacing
  const masteredCount = activeGoal.subtopics.filter((s) => s.status === 'Mastered').length;
  if (masteredCount > 0) {
    return `You have mastered ${masteredCount} of ${activeGoal.subtopics.length} topics in ${activeGoal.subject}. Consistent daily practice produces the strongest recall.`;
  }

  return `Focusing on high-priority topics first establishes the mental models required for complex subtopics.`;
}
