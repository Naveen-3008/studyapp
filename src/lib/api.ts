async function parseApiResponse(res: Response, fallbackError: string) {
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!res.ok) {
    const errorData = isJson ? await res.json().catch(() => ({})) : {};
    if (res.status === 404 || res.status === 405) {
      throw new Error(
        errorData.error ||
          `Backend API route unavailable (HTTP ${res.status}). Please ensure the server or Vercel API deployment is active.`
      );
    }
    throw new Error(errorData.error || `${fallbackError} (HTTP ${res.status})`);
  }

  if (!isJson) {
    throw new Error(
      'Received an unexpected non-JSON response from the API server. Please redeploy or restart the backend.'
    );
  }

  return res.json();
}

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
  return parseApiResponse(
    res,
    'Something went wrong while building your learning path. Let’s try again.'
  );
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
  return parseApiResponse(res, 'Unable to update curriculum right now. Please try again.');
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
  return parseApiResponse(res, 'Failed to generate subtopic learning module.');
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
  return parseApiResponse(res, 'Could not evaluate practice answer.');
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
  return parseApiResponse(res, 'Failed to evaluate assessment submission.');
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
  return parseApiResponse(res, 'AI Coach is temporarily unreachable.');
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
  return parseApiResponse(res, 'Unable to retrieve YouTube resources.');
}
