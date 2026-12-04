import { LearningGoal, Subtopic, StudySessionItem, UserProfile, UserStats } from '../types';

export interface StudyPulseAction {
  id: string;
  type:
    | 'fading_recall'
    | 'ready_assessment'
    | 'missed_session'
    | 'limited_time'
    | 'ahead_of_schedule'
    | 'on_track'
    | 'all_caught_up';
  title: string;
  message: string;
  durationMinutes: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  tagText: string;
  buttonText: string;
  subtopic: Subtopic | null;
  targetSession: StudySessionItem | null;
  targetMode: 'learn' | 'practice' | 'assessment' | 'roadmap' | 'viva';
}

/**
 * Validates whether a subtopic has satisfied all sequential prerequisites.
 * A subtopic at index i requires that all prior subtopics (0 ... i-1)
 * are either Mastered or have completed all sessions.
 */
export function arePrerequisitesMet(subtopics: Subtopic[], index: number): boolean {
  for (let j = 0; j < index; j++) {
    const prior = subtopics[j];
    const isMastered = prior.status === 'Mastered';
    const allSessionsDone = prior.sessions.length > 0 && prior.sessions.every((s) => s.completed);
    if (!isMastered && !allSessionsDone) {
      return false;
    }
  }
  return true;
}

/**
 * Evaluates the user's real-time state and computes the single best action
 * the student should take RIGHT NOW.
 *
 * Adheres strictly to the user's instructions:
 * - Recommends ONLY ONE primary action at a time
 * - 100% derived from actual StudyOS data
 * - Respects priorities and prerequisite chains
 * - Explains WHY in one short sentence
 */
export function getStudyPulseAction(
  activeGoal: LearningGoal | null,
  user: UserProfile,
  stats: UserStats
): StudyPulseAction | null {
  if (!activeGoal || activeGoal.subtopics.length === 0) {
    return null;
  }

  const subtopics = activeGoal.subtopics;

  // 1. All Caught Up Check
  const allMastered = subtopics.every((s) => s.status === 'Mastered');
  if (allMastered) {
    return {
      id: `caught-up-${activeGoal.id}`,
      type: 'all_caught_up',
      title: "You're all caught up 🎉",
      message: `You've mastered all concepts in ${activeGoal.subject}. Test your recall in Viva mode or explore new subjects.`,
      durationMinutes: 0,
      priority: 'LOW',
      tagText: 'All concepts mastered',
      buttonText: 'Launch Viva Mode',
      subtopic: null,
      targetSession: null,
      targetMode: 'viva',
    };
  }

  // Helper to find eligible subtopics with prerequisites cleared
  const eligibleSubtopics = subtopics
    .map((sub, idx) => ({ sub, idx, isPrereqMet: arePrerequisitesMet(subtopics, idx) }))
    .filter((item) => item.isPrereqMet);

  // 2. Weak area / Knowledge decay detection
  // Check eligible subtopics with recent weak concepts or low score (< 70)
  for (const { sub } of eligibleSubtopics) {
    if (
      sub.status !== 'Mastered' &&
      sub.latestAttempt &&
      (sub.latestAttempt.score < 70 ||
        (sub.latestAttempt.weakConcepts && sub.latestAttempt.weakConcepts.length > 0))
    ) {
      const weakConcept = sub.latestAttempt?.weakConcepts?.[0] || sub.title;
      return {
        id: `pulse-weak-${sub.id}`,
        type: 'fading_recall',
        title: `Review ${sub.title}`,
        message: `Your recall of ${weakConcept} may be fading. A 10-minute memory check is recommended.`,
        durationMinutes: 10,
        priority: 'HIGH',
        tagText: '10 minutes • High priority',
        buttonText: 'Review now',
        subtopic: sub,
        targetSession: sub.sessions.find((s) => !s.completed) || sub.sessions[0] || null,
        targetMode: 'practice',
      };
    }
  }

  // 3. Just completed topic / sessions finished, ready for assessment
  for (const { sub } of eligibleSubtopics) {
    if (
      sub.status !== 'Mastered' &&
      sub.sessions.length > 0 &&
      sub.sessions.every((s) => s.completed)
    ) {
      return {
        id: `pulse-assessment-${sub.id}`,
        type: 'ready_assessment',
        title: `Take Quiz on ${sub.title}`,
        message: 'Nice work! The best next step is a quick assessment while the concept is fresh.',
        durationMinutes: 15,
        priority: sub.priority || 'HIGH',
        tagText: '15 minutes • Quick Quiz',
        buttonText: 'Take assessment',
        subtopic: sub,
        targetSession: null,
        targetMode: 'assessment',
      };
    }
  }

  // 4. Missed session / Catch-up detection
  // If user hasn't studied yesterday or is on a 0-day streak with uncompleted topics
  const todayStr = new Date().toISOString().split('T')[0];
  const lastDate = stats.lastStudyDate;
  let isMissed = false;
  if (lastDate && lastDate !== todayStr) {
    const last = new Date(lastDate);
    const now = new Date(todayStr);
    const diffDays = Math.floor((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 2) {
      isMissed = true;
    }
  }

  if (isMissed) {
    const nextUnfinished = eligibleSubtopics.find(({ sub }) => sub.status !== 'Mastered')?.sub;
    if (nextUnfinished) {
      const nextSession =
        nextUnfinished.sessions.find((s) => !s.completed) || nextUnfinished.sessions[0] || null;
      const duration = user.dailyMinutes || nextSession?.durationMinutes || 25;
      return {
        id: `pulse-missed-${nextUnfinished.id}`,
        type: 'missed_session',
        title: `Catch up on ${nextUnfinished.title}`,
        message: "You missed yesterday's session. I've adjusted today's plan to help you catch up.",
        durationMinutes: duration,
        priority: 'HIGH',
        tagText: `${duration} minutes • Priority catch-up`,
        buttonText: 'Start catch-up session',
        subtopic: nextUnfinished,
        targetSession: nextSession,
        targetMode: 'learn',
      };
    }
  }

  // 5. Limited available study time check
  // If user has set 30 or fewer daily minutes
  const availableMinutes = user.dailyMinutes || 30;
  if (availableMinutes <= 30) {
    const nextUnfinished = eligibleSubtopics.find(({ sub }) => sub.status !== 'Mastered')?.sub;
    if (nextUnfinished) {
      const nextSession =
        nextUnfinished.sessions.find((s) => !s.completed) || nextUnfinished.sessions[0] || null;
      const priorityLabel =
        nextUnfinished.priority === 'HIGH'
          ? 'High priority'
          : nextUnfinished.priority === 'LOW'
          ? 'Low priority'
          : 'Medium priority';
      return {
        id: `pulse-limited-${nextUnfinished.id}`,
        type: 'limited_time',
        title: `Finish ${nextUnfinished.title} practice`,
        message: `You have ${availableMinutes} minutes available. Complete ${nextUnfinished.title} practice to keep today's plan on track.`,
        durationMinutes: availableMinutes,
        priority: nextUnfinished.priority || 'HIGH',
        tagText: `${availableMinutes} minutes • ${priorityLabel}`,
        buttonText: `Start ${availableMinutes} min session`,
        subtopic: nextUnfinished,
        targetSession: nextSession,
        targetMode: 'practice',
      };
    }
  }

  // 6. Ahead of schedule check
  // If user has a 3+ day streak or has finished > 50% mastery with days to spare
  const masteredCount = subtopics.filter((s) => s.status === 'Mastered').length;
  const progressRatio = subtopics.length > 0 ? masteredCount / subtopics.length : 0;
  if ((stats.currentStreakDays >= 3 || progressRatio >= 0.5) && eligibleSubtopics.length > 0) {
    // Find next unstarted or learning topic that is HIGH priority
    const nextHigh = eligibleSubtopics.find(
      ({ sub }) => sub.status !== 'Mastered' && sub.priority === 'HIGH'
    )?.sub;

    if (nextHigh) {
      const nextSession =
        nextHigh.sessions.find((s) => !s.completed) || nextHigh.sessions[0] || null;
      const sessionMinutes = nextSession?.durationMinutes || 25;
      return {
        id: `pulse-ahead-${nextHigh.id}`,
        type: 'ahead_of_schedule',
        title: `Start ${nextHigh.title}`,
        message: "You're ahead of schedule. You can start your next HIGH-priority topic early.",
        durationMinutes: sessionMinutes,
        priority: 'HIGH',
        tagText: `${sessionMinutes} minutes • High priority`,
        buttonText: 'Continue ahead',
        subtopic: nextHigh,
        targetSession: nextSession,
        targetMode: 'learn',
      };
    }
  }

  // 7. Default: Standard on track (Nothing urgent)
  const nextUnfinished =
    eligibleSubtopics.find(({ sub }) => sub.status !== 'Mastered')?.sub || subtopics[0];
  const nextSession =
    nextUnfinished?.sessions.find((s) => !s.completed) || nextUnfinished?.sessions[0] || null;
  const duration = nextSession?.durationMinutes || user.dailyMinutes || 25;
  const priorityLabel =
    nextUnfinished?.priority === 'HIGH'
      ? 'High priority'
      : nextUnfinished?.priority === 'LOW'
      ? 'Low priority'
      : 'Medium priority';

  return {
    id: `pulse-ontrack-${nextUnfinished?.id || 'default'}`,
    type: 'on_track',
    title: `Finish ${nextUnfinished?.title || 'planned'} session`,
    message: "You're on track. Continue with your planned session.",
    durationMinutes: duration,
    priority: nextUnfinished?.priority || 'MEDIUM',
    tagText: `${duration} minutes • ${priorityLabel}`,
    buttonText: 'Start session',
    subtopic: nextUnfinished || null,
    targetSession: nextSession,
    targetMode: 'learn',
  };
}
