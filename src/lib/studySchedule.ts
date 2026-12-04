import { StudySessionItem } from '../types';

export type TopicPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface SubtopicScheduleInput {
  id?: string;
  order: number;
  title: string;
  description?: string;
  priority?: TopicPriority;
  estimatedMinutes?: number;
  prerequisites?: string[];
  isOptional?: boolean;
}

export interface SessionChunk {
  dayNumber: number;
  dayDateStr: string; // YYYY-MM-DD
  dayName: string;
  minutes: number;
  formattedDuration: string;
  sessionTitle: string;
}

export interface SubtopicScheduledResult {
  id?: string;
  order: number;
  originalOrder?: number;
  title: string;
  description?: string;
  priority: TopicPriority;
  estimatedMinutes: number;
  formattedTotalTime: string; // e.g. "1 hr", "45 min", "1 hr 15 min"
  sessions: SessionChunk[];
  formattedScheduleText: string; // e.g. "📅 Day 1 — 1 hr" or "📅 Day 2 — 1 hr + Day 3 — 30 min"
  dayNumbers: number[];
  startDayNumber: number;
  endDayNumber: number;
  dayDateStr?: string;
  dayName?: string;
  isOptional?: boolean;
}

export interface ScheduleCalculationOutput {
  subtopics: SubtopicScheduledResult[];
  totalMinutes: number;
  formattedTotalTime: string;
  totalStudyDays: number;
  completionDate: string; // YYYY-MM-DD
  isDeadlineMet?: boolean;
  daysDifference?: number;
}

/**
 * Formats a duration in minutes into a clean, human-readable string.
 * e.g. 45 -> "45 min", 60 -> "1 hr", 75 -> "1 hr 15 min", 120 -> "2 hrs"
 */
export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '0 min';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hrs === 0) {
    return `${mins} min`;
  }
  if (mins === 0) {
    return hrs === 1 ? '1 hr' : `${hrs} hrs`;
  }
  const hrStr = hrs === 1 ? '1 hr' : `${hrs} hrs`;
  return `${hrStr} ${mins} min`;
}

/**
 * Priority UI configuration
 */
export function getPriorityBadge(priority: TopicPriority = 'MEDIUM') {
  switch (priority) {
    case 'HIGH':
      return {
        label: 'HIGH',
        emoji: '🔴',
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500',
        border: 'border-rose-300',
      };
    case 'MEDIUM':
      return {
        label: 'MEDIUM',
        emoji: '🟡',
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500',
        border: 'border-amber-300',
      };
    case 'LOW':
    default:
      return {
        label: 'LOW',
        emoji: '🟢',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
        border: 'border-emerald-300',
      };
  }
}

/**
 * Infer realistic priority and estimated time for subtopics that lack them.
 * Realistic guidelines:
 * - Small/basic concept → 20–45 min
 * - Normal concept → 45–90 min
 * - Complex concept → 90–180 min (1.5–3 hrs)
 * - Large practical/project topic → 120–300 min (2–5+ hrs)
 */
export function inferSubtopicDefaults(
  title: string,
  index: number = 0,
  total: number = 6
): { priority: TopicPriority; estimatedMinutes: number } {
  const lower = title.toLowerCase();

  // Project / Capstone
  if (
    lower.includes('project') ||
    lower.includes('build') ||
    lower.includes('capstone') ||
    lower.includes('application') ||
    lower.includes('hands-on')
  ) {
    return { priority: 'LOW', estimatedMinutes: 120 }; // 2 hrs
  }

  // Complex / Advanced concepts
  if (
    lower.includes('inheritance') ||
    lower.includes('polymorphism') ||
    lower.includes('recursion') ||
    lower.includes('join') ||
    lower.includes('rectifier') ||
    lower.includes('async') ||
    lower.includes('concurrency') ||
    lower.includes('tcp') ||
    lower.includes('zener') ||
    lower.includes('dynamic') ||
    lower.includes('troubleshooting')
  ) {
    return { priority: 'MEDIUM', estimatedMinutes: 75 }; // 1 hr 15 min
  }

  // Foundational Core Concepts (HIGH priority)
  if (
    lower.includes('classes and objects') ||
    lower.includes('class') ||
    lower.includes('object') ||
    lower.includes('function') ||
    lower.includes('variable') ||
    lower.includes('syntax') ||
    lower.includes('intro') ||
    lower.includes('basic') ||
    lower.includes('select') ||
    lower.includes('where') ||
    lower.includes('ip address') ||
    lower.includes('sensor') ||
    lower.includes('component') ||
    lower.includes('state')
  ) {
    // Basic smaller subtopics vs normal subtopics
    if (
      lower.includes('parameter') ||
      lower.includes('symbol') ||
      lower.includes('return') ||
      lower.includes('scope') ||
      lower.includes('terminal')
    ) {
      return { priority: 'HIGH', estimatedMinutes: 45 };
    }
    return { priority: 'HIGH', estimatedMinutes: 60 }; // 1 hr
  }

  // Fallback based on relative position in textbook
  if (index === 0 || index === 1) {
    return { priority: 'HIGH', estimatedMinutes: 45 };
  }
  if (index >= total - 1) {
    return { priority: 'LOW', estimatedMinutes: 90 };
  }
  return { priority: 'MEDIUM', estimatedMinutes: 60 };
}

const ALL_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Finds the next valid date that matches the user's preferred days.
 */
function getNextStudyDate(
  startDate: Date,
  daysToAdvance: number,
  preferredDays: string[] = []
): { dateStr: string; dayName: string } {
  const activeDays =
    preferredDays && preferredDays.length > 0 ? preferredDays : ALL_WEEKDAYS;

  let current = new Date(startDate);
  // Ensure we start at beginning of day
  current.setHours(0, 0, 0, 0);

  // If daysToAdvance is 0, advance current to the first valid study day if today isn't one
  let matchedDays = 0;
  while (true) {
    const dayName = ALL_WEEKDAYS[current.getDay()];
    if (activeDays.includes(dayName)) {
      if (matchedDays === daysToAdvance) {
        const y = current.getFullYear();
        const m = String(current.getMonth() + 1).padStart(2, '0');
        const d = String(current.getDate()).padStart(2, '0');
        return { dateStr: `${y}-${m}-${d}`, dayName };
      }
      matchedDays++;
    }
    current.setDate(current.getDate() + 1);
  }
}

/**
 * Recalculates the complete study schedule dynamically.
 *
 * Requirements:
 * 1. HIGH priority before MEDIUM
 * 2. MEDIUM before LOW
 * 3. Prerequisites before dependent topics
 * 4. Daily study-hour limit
 * 5. User's available study days
 * 6. Deadline, if provided
 *
 * Total estimated topic time DOES NOT change when daily study hours change.
 * Only the session splits and day assignments are regenerated.
 */
export interface CalculateScheduleOptions {
  prioritizeHigh?: boolean;
}

/**
 * Recalculates the complete study schedule dynamically.
 *
 * Requirements:
 * 1. HIGH priority before MEDIUM before LOW (when prioritizeHigh is true)
 * 2. Prerequisites before dependent topics
 * 3. Daily study-hour limit
 * 4. User's available study days
 * 5. Deadline, if provided
 * 6. Strictly sorted learning order by Day: Day 1, Day 2, Day 3...
 *
 * Total estimated topic time DOES NOT change when daily study hours change.
 * Only the session splits and day assignments are regenerated.
 */
export function calculateSchedule(
  rawSubtopics: SubtopicScheduleInput[],
  dailyMinutes: number = 120, // default 2 hours = 120 min
  preferredDays: string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  targetCompletionDate?: string,
  startDate: Date = new Date(),
  options: CalculateScheduleOptions = { prioritizeHigh: true }
): ScheduleCalculationOutput {
  const dailyLimit = Math.max(15, dailyMinutes || 60);

  // 1. Normalize and ensure all subtopics have realistic priority & estimated minutes
  const normalizedList = rawSubtopics.map((item, idx) => {
    let priority: TopicPriority = item.priority || 'MEDIUM';
    let estimatedMinutes = item.estimatedMinutes;

    if (!estimatedMinutes || estimatedMinutes <= 0 || !item.priority) {
      const defaults = inferSubtopicDefaults(item.title, idx, rawSubtopics.length);
      if (!item.priority) priority = defaults.priority;
      if (!estimatedMinutes || estimatedMinutes <= 0) estimatedMinutes = defaults.estimatedMinutes;
    }

    return {
      ...item,
      order: item.order || idx + 1,
      priority,
      estimatedMinutes,
      prerequisites: item.prerequisites || [],
    };
  });

  // 2. Schedule order determination:
  // Respect: Prerequisites before dependent topics, then HIGH > MEDIUM > LOW
  const priorityWeight: Record<TopicPriority, number> = {
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  const scheduledOrder: typeof normalizedList = [];
  const scheduledTitles = new Set<string>();
  const remaining = [...normalizedList];

  while (remaining.length > 0) {
    // Find all candidates whose prerequisites (if any) have been satisfied
    const candidates = remaining.filter((item) => {
      if (item.prerequisites && item.prerequisites.length > 0) {
        return item.prerequisites.every(
          (p) => scheduledTitles.has(p.trim().toLowerCase())
        );
      }
      return true;
    });

    const pool = candidates.length > 0 ? candidates : [remaining[0]];

    if (options.prioritizeHigh) {
      // Sort candidates: Priority (HIGH > MEDIUM > LOW), then original curriculum order
      pool.sort((a, b) => {
        const pDiff = priorityWeight[b.priority] - priorityWeight[a.priority];
        if (pDiff !== 0) return pDiff;
        return a.order - b.order;
      });
    } else {
      pool.sort((a, b) => a.order - b.order);
    }

    const chosen = pool[0];
    scheduledOrder.push(chosen);
    scheduledTitles.add(chosen.title.trim().toLowerCase());

    const removeIdx = remaining.indexOf(chosen);
    remaining.splice(removeIdx, 1);
  }

  // 3. Day Allocation / Packing
  let currentDayIndex = 1;
  let remainingDayCapacity = dailyLimit;
  let currentDayInfo = getNextStudyDate(startDate, currentDayIndex - 1, preferredDays);

  const subtopicDayMap = new Map<
    number,
    {
      sessions: SessionChunk[];
      formattedScheduleText: string;
      dayNumbers: number[];
      startDayNumber: number;
      endDayNumber: number;
      dayDateStr: string;
      dayName: string;
    }
  >();

  for (const item of scheduledOrder) {
    let minutesLeft = item.estimatedMinutes;
    const itemSessions: SessionChunk[] = [];
    const daysUsed: number[] = [];
    const firstDayIndex = currentDayIndex;
    const firstDayDateStr = currentDayInfo.dateStr;
    const firstDayName = currentDayInfo.dayName;

    while (minutesLeft > 0) {
      if (remainingDayCapacity <= 0) {
        currentDayIndex++;
        remainingDayCapacity = dailyLimit;
        currentDayInfo = getNextStudyDate(startDate, currentDayIndex - 1, preferredDays);
      }

      const allocatedMinutes = Math.min(minutesLeft, remainingDayCapacity);
      if (!daysUsed.includes(currentDayIndex)) {
        daysUsed.push(currentDayIndex);
      }

      itemSessions.push({
        dayNumber: currentDayIndex,
        dayDateStr: currentDayInfo.dateStr,
        dayName: currentDayInfo.dayName,
        minutes: allocatedMinutes,
        formattedDuration: formatDuration(allocatedMinutes),
        sessionTitle: `${item.title} (Part ${itemSessions.length + 1})`,
      });

      remainingDayCapacity -= allocatedMinutes;
      minutesLeft -= allocatedMinutes;
    }

    // Format schedule text matching the exact requested UI:
    // e.g.: "📅 Day 1 — 1 hr"
    // e.g.: "📅 Day 2 — 1 hr + Day 3 — 30 min"
    // e.g.: "📅 Day 4 — 2 hrs + Day 5 — 1 hr"
    const dayTotals = new Map<number, number>();
    for (const s of itemSessions) {
      dayTotals.set(s.dayNumber, (dayTotals.get(s.dayNumber) || 0) + s.minutes);
    }

    const dayParts: string[] = [];
    dayTotals.forEach((mins, dayNum) => {
      dayParts.push(`Day ${dayNum} — ${formatDuration(mins)}`);
    });

    const formattedScheduleText = `📅 ${dayParts.join(' + ')}`;

    subtopicDayMap.set(item.order, {
      sessions: itemSessions,
      formattedScheduleText,
      dayNumbers: daysUsed,
      startDayNumber: firstDayIndex,
      endDayNumber: daysUsed[daysUsed.length - 1] || firstDayIndex,
      dayDateStr: firstDayDateStr,
      dayName: firstDayName,
    });
  }

  // 4. Assemble the final scheduled list SORTED STRICTLY BY DAY (Day 1 -> Day 2 -> Day 3...)
  // We map directly from scheduledOrder so the learning sequence is strictly chronological!
  let totalMinutes = 0;
  const finalSubtopics: SubtopicScheduledResult[] = scheduledOrder.map((item, idx) => {
    totalMinutes += item.estimatedMinutes;
    const scheduleInfo = subtopicDayMap.get(item.order) || {
      sessions: [],
      formattedScheduleText: '📅 Day 1',
      dayNumbers: [1],
      startDayNumber: 1,
      endDayNumber: 1,
      dayDateStr: '',
      dayName: '',
    };

    return {
      id: item.id,
      order: idx + 1, // Sequential learning step 1, 2, 3...
      originalOrder: item.order,
      title: item.title,
      description: item.description,
      priority: item.priority,
      estimatedMinutes: item.estimatedMinutes,
      formattedTotalTime: formatDuration(item.estimatedMinutes),
      sessions: scheduleInfo.sessions,
      formattedScheduleText: scheduleInfo.formattedScheduleText,
      dayNumbers: scheduleInfo.dayNumbers,
      startDayNumber: scheduleInfo.startDayNumber,
      endDayNumber: scheduleInfo.endDayNumber,
      dayDateStr: scheduleInfo.dayDateStr,
      dayName: scheduleInfo.dayName,
      isOptional: item.isOptional,
    };
  });

  const totalStudyDays = currentDayIndex;
  const finalDayInfo = getNextStudyDate(startDate, totalStudyDays - 1, preferredDays);
  const completionDate = finalDayInfo.dateStr;

  let isDeadlineMet = true;
  let daysDifference = 0;

  if (targetCompletionDate) {
    const targetTime = new Date(targetCompletionDate).getTime();
    const plannedTime = new Date(completionDate).getTime();
    daysDifference = Math.round((targetTime - plannedTime) / (1000 * 60 * 60 * 24));
    isDeadlineMet = daysDifference >= 0;
  }

  return {
    subtopics: finalSubtopics,
    totalMinutes,
    formattedTotalTime: formatDuration(totalMinutes),
    totalStudyDays,
    completionDate,
    isDeadlineMet,
    daysDifference,
  };
}

/**
 * Sorts subtopics strictly by Day 1, Day 2, Day 3 order according to the study schedule.
 * Renumbers sequential orders so the list flows monotonically by study day.
 */
export function sortSubtopicsByDayOrder<
  T extends {
    id?: string;
    order: number;
    title: string;
    description?: string;
    priority?: TopicPriority;
    estimatedMinutes?: number;
    prerequisites?: string[];
    isOptional?: boolean;
    startDayNumber?: number;
    dayNumbers?: number[];
    scheduledScheduleText?: string;
  }
>(
  subtopics: T[],
  dailyMinutes: number = 120,
  preferredDays: string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  targetCompletionDate?: string,
  startDate: Date = new Date(),
  prioritizeHigh: boolean = true
): T[] {
  const schedule = calculateSchedule(
    subtopics,
    dailyMinutes,
    preferredDays,
    targetCompletionDate,
    startDate,
    { prioritizeHigh }
  );

  return schedule.subtopics.map((item, idx) => {
    // Find matching original item by originalOrder, id, or title
    const original =
      subtopics.find(
        (s) =>
          (s.id && item.id && s.id === item.id) ||
          s.order === item.originalOrder ||
          s.title.trim().toLowerCase() === item.title.trim().toLowerCase()
      ) || subtopics[idx];

    return {
      ...original,
      order: idx + 1,
      title: item.title,
      description: item.description || original.description,
      priority: item.priority,
      estimatedMinutes: item.estimatedMinutes,
      startDayNumber: item.startDayNumber,
      dayNumbers: item.dayNumbers,
      scheduledScheduleText: item.formattedScheduleText,
      isOptional: item.isOptional ?? original.isOptional ?? false,
    };
  });
}

/**
 * Creates concrete StudySessionItems for a Subtopic based on its scheduled sessions.
 */
export function buildSubtopicSessions(
  goalId: string,
  subtopicId: string,
  subtopicTitle: string,
  chunks: SessionChunk[]
): StudySessionItem[] {
  if (!chunks || chunks.length === 0) {
    return [
      {
        id: `sess_${subtopicId}_1`,
        subtopicId,
        title: `Core Study: ${subtopicTitle}`,
        durationMinutes: 45,
        completed: false,
        scheduledDayNumber: 1,
        type: 'concepts',
      },
    ];
  }

  return chunks.map((chunk, idx) => {
    let sessionType: StudySessionItem['type'] = 'concepts';
    if (idx === 0) sessionType = 'intro';
    else if (idx === chunks.length - 1 && chunks.length > 1) sessionType = 'practice';

    const partLabel = chunks.length > 1 ? ` (Part ${idx + 1} • Day ${chunk.dayNumber})` : ` (Day ${chunk.dayNumber})`;

    return {
      id: `sess_${subtopicId}_${idx + 1}`,
      subtopicId,
      title: `${subtopicTitle}${partLabel}`,
      durationMinutes: chunk.minutes,
      completed: false,
      scheduledDate: chunk.dayDateStr,
      scheduledDayNumber: chunk.dayNumber,
      type: sessionType,
    };
  });
}
