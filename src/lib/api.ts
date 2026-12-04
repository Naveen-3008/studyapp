export async function generateCurriculum(payload: {
  subject: string;
  topic: string;
  skillLevel: string;
  dailyMinutes: number;
  preferredDays: string[];
  preferredTime: string;
  targetCompletionDate?: string;
  goalStatement?: string;
}) {
  const res = await fetch('/api/gemini/curriculum', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Something went wrong while building your learning path. Let’s try again.');
  }
  return res.json();
}

export async function simplifyCurriculum(payload: {
  subject: string;
  topic: string;
  currentSubtopics: any[];
  action: 'simplify' | 'regenerate';
}) {
  const res = await fetch('/api/gemini/curriculum/simplify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Unable to update curriculum right now. Please try again.');
  }
  return res.json();
}

export async function generateSubtopicContent(payload: {
  subject: string;
  topic: string;
  subtopicTitle: string;
  subtopicDescription?: string;
  skillLevel?: string;
}) {
  const res = await fetch('/api/gemini/subtopic-content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Failed to generate subtopic learning module.');
  }
  return res.json();
}

export async function evaluatePractice(payload: {
  subject: string;
  subtopicTitle: string;
  exerciseTitle: string;
  problemStatement: string;
  sampleSolution?: string;
  userAnswer: string;
}) {
  const res = await fetch('/api/gemini/evaluate-practice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Could not evaluate practice answer.');
  }
  return res.json();
}

export async function evaluateAssessment(payload: {
  subject: string;
  subtopicTitle: string;
  questions: any[];
  userAnswers: Record<string, string>;
}) {
  const res = await fetch('/api/gemini/evaluate-assessment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Failed to evaluate assessment submission.');
  }
  return res.json();
}

export async function askAICoach(payload: {
  message: string;
  history: { role: string; content: string }[];
  context: any;
}) {
  const res = await fetch('/api/gemini/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('AI Coach is temporarily unreachable.');
  }
  return res.json();
}

export async function searchYouTubeResources(payload: {
  query?: string;
  subject?: string;
  subtopic?: string;
}) {
  const res = await fetch('/api/youtube/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Unable to retrieve YouTube resources.');
  }
  return res.json();
}
