import type {
  AgeGroup,
  AssessmentResult,
  AuthStateResponse,
  Badge,
  DocAgentChatResponse,
  DocAgentMessage,
  DocAgentMode,
  DocumentLessonJob,
  ExplanationContent,
  ExplanationStyle,
  HindsightMemoryItem,
  LearningPreference,
  Lesson,
  LessonStory,
  MemoryKind,
  QuarterCupSummary,
  RandomFact,
  StudentProfile,
  StudioDocumentSummary,
  Subject,
} from '../../shared/types.ts';

// Session token lives strictly in JS memory (never written to localStorage).
let memoryToken = '';

export function setSessionToken(token: string) {
  memoryToken = token;
}

export function clearSessionToken() {
  memoryToken = '';
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryToken) {
    headers['Authorization'] = `Bearer ${memoryToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string> | undefined) },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getSession: () => request<AuthStateResponse>('/api/auth/session'),

  startDemo: (ageGroup: AgeGroup) =>
    request<{ token: string; profile: StudentProfile; mode: 'demo' }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ ageGroup }),
    }),

  signup: (payload: { displayName: string; username: string; email: string }) =>
    request<{ token: string; profile: StudentProfile; verificationNote?: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (identifier: string) =>
    request<{ token: string; profile: StudentProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  saveOnboarding: (payload: {
    displayName?: string;
    ageGroup: AgeGroup;
    preferences: LearningPreference[];
    favoriteSubjects: string[];
  }) =>
    request<{ profile: StudentProfile }>('/api/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProfile: (payload: Partial<Pick<StudentProfile, 'displayName' | 'ageGroup' | 'preferences' | 'favoriteSubjects' | 'weeklyGoalMinutes' | 'settings'>>) =>
    request<{ profile: StudentProfile }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteAccount: () => request<{ ok: boolean }>('/api/account', { method: 'DELETE' }),

  getSubjects: (ageGroup?: AgeGroup) =>
    request<{ subjects: Subject[] }>(`/api/subjects${ageGroup ? `?ageGroup=${ageGroup}` : ''}`),

  getLessons: (ageGroup?: AgeGroup, q?: string) => {
    const params = new URLSearchParams();
    if (ageGroup) params.set('ageGroup', ageGroup);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request<{ lessons: Lesson[] }>(`/api/lessons${qs ? `?${qs}` : ''}`);
  },

  getLesson: (id: string) => request<{ lesson: Lesson }>(`/api/lessons/${encodeURIComponent(id)}`),

  explain: (lessonId: string, style: ExplanationStyle) =>
    request<{ explanation: ExplanationContent; provider: string }>('/api/ai/explain', {
      method: 'POST',
      body: JSON.stringify({ lessonId, style }),
    }),

  generateStory: (lessonId: string) =>
    request<{ story: LessonStory & { generatedBy?: string }; profile: StudentProfile }>('/api/ai/story', {
      method: 'POST',
      body: JSON.stringify({ lessonId }),
    }),

  markVisualExplored: () =>
    request<{ unlocked: boolean; profile: StudentProfile }>('/api/progress/visual-explored', {
      method: 'POST',
    }),

  completeDailyChallenge: () =>
    request<{ profile: StudentProfile }>('/api/gamification/daily-challenge', {
      method: 'POST',
    }),

  submitAssessment: (lessonId: string, answers: Record<string, string | string[]>) =>
    request<{ result: AssessmentResult; newBadges: string[]; profile: StudentProfile }>(
      '/api/assessments/submit',
      {
        method: 'POST',
        body: JSON.stringify({ lessonId, answers }),
      },
    ),

  convertDocumentFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<DocumentLessonJob & { profile: StudentProfile }>('/api/documents/convert', {
      method: 'POST',
      body: formData,
    });
  },

  convertDocumentText: (title: string, text: string) =>
    request<DocumentLessonJob & { profile: StudentProfile }>('/api/documents/convert', {
      method: 'POST',
      body: JSON.stringify({ title, text }),
    }),

  regenerateDocument: (docId: string) =>
    request<DocumentLessonJob & { profile: StudentProfile }>(
      `/api/documents/${encodeURIComponent(docId)}/regenerate`,
      { method: 'POST' },
    ),

  getStudioDocuments: () => request<{ documents: StudioDocumentSummary[] }>('/api/studio/documents'),

  getStudioMemories: () =>
    request<{ memories: HindsightMemoryItem[]; memorySource: 'hindsight' | 'local' }>('/api/studio/memories'),

  saveStudioMemory: (payload: { content: string; kind?: MemoryKind; docId?: string }) =>
    request<{ item: HindsightMemoryItem | null; memories: HindsightMemoryItem[]; memorySource: 'hindsight' | 'local' }>(
      '/api/studio/memories',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  forgetStudioMemory: (id: string) =>
    request<{ removed: boolean; memories: HindsightMemoryItem[] }>(
      `/api/studio/memories/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    ),

  getDocChatHistory: (docId: string) =>
    request<{ messages: DocAgentMessage[] }>(`/api/studio/agent/history/${encodeURIComponent(docId)}`),

  clearDocChatHistory: (docId: string) =>
    request<{ ok: boolean }>(`/api/studio/agent/history/${encodeURIComponent(docId)}`, { method: 'DELETE' }),

  chatWithDocAgent: (payload: { docId: string; message: string; mode?: DocAgentMode }) =>
    request<DocAgentChatResponse>('/api/studio/agent/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getGroups: () => request<QuarterCupSummary>('/api/groups'),

  getBadges: () => request<{ badges: Badge[] }>('/api/badges'),

  getFacts: (ageGroup?: AgeGroup) =>
    request<{ facts: RandomFact[] }>(`/api/facts${ageGroup ? `?ageGroup=${ageGroup}` : ''}`),

  submitFeedback: (message: string, lessonId?: string) =>
    request<{ ok: boolean; id: string }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ message, lessonId }),
    }),
};
