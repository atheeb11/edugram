import type {
  AccountRole,
  AppNotification,
  ApplicationStage,
  ChatMessage,
  CommentItem,
  Conversation,
  Course,
  FeedPost,
  Opportunity,
  ProjectEntry,
  StoryItem,
  UserProfile,
} from '../types/edugram';

const TOKEN_KEY = 'edugram_auth_token_v1';
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    fullName: string;
    username: string;
    email: string;
    password: string;
    role: AccountRole;
    university: string;
    country: string;
    major: string;
    studyLevel: string;
    skills: string[];
  }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  googleAuth: () =>
    request<{ token: string; user: UserProfile }>('/api/auth/google', {
      method: 'POST',
    }),

  forgotPassword: (email: string) =>
    request<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  getMe: () => request<{ user: UserProfile }>('/api/auth/me'),

  // Profile
  updateProfile: (updates: Partial<UserProfile>) =>
    request<{ user: UserProfile }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  addSkill: (skill: string) =>
    request<{ user: UserProfile }>('/api/profile/skills', {
      method: 'POST',
      body: JSON.stringify({ skill }),
    }),

  addProject: (project: Omit<ProjectEntry, 'id'>) =>
    request<{ project: ProjectEntry; user: UserProfile }>('/api/profile/projects', {
      method: 'POST',
      body: JSON.stringify(project),
    }),

  // Feed & Stories
  getFeed: () => request<{ stories: StoryItem[]; posts: FeedPost[] }>('/api/feed'),

  markStoryViewed: (storyId: string) =>
    request<{ ok: boolean }>(`/api/feed/stories/${storyId}/view`, {
      method: 'POST',
    }),

  createPost: (post: Omit<FeedPost, 'id' | 'likes' | 'liked' | 'saved' | 'comments' | 'timeAgo'>) =>
    request<{ post: FeedPost }>('/api/feed/posts', {
      method: 'POST',
      body: JSON.stringify(post),
    }),

  toggleLike: (postId: string) =>
    request<{ liked: boolean; likes: number }>(`/api/feed/posts/${postId}/like`, {
      method: 'POST',
    }),

  toggleSave: (postId: string) =>
    request<{ saved: boolean }>(`/api/feed/posts/${postId}/save`, {
      method: 'POST',
    }),

  toggleFollow: (postId: string) =>
    request<{ followingAuthor: boolean }>(`/api/feed/posts/${postId}/follow`, {
      method: 'POST',
    }),

  addComment: (postId: string, text: string) =>
    request<{ comment: CommentItem }>(`/api/feed/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  // Opportunities
  getOpportunities: () => request<{ opportunities: Opportunity[] }>('/api/opportunities'),

  updateOpportunityStage: (oppId: string, stage: ApplicationStage) =>
    request<{ id: string; stage: ApplicationStage }>(`/api/opportunities/${oppId}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage }),
    }),

  // Messages
  getConversations: () =>
    request<{ conversations: Conversation[] }>('/api/messages/conversations'),

  sendMessage: (convId: string, text: string, isAiReply?: boolean) =>
    request<{ messages: ChatMessage[]; lastTime: string }>(
      `/api/messages/conversations/${convId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ text, isAiReply }),
      },
    ),

  // Courses
  getCourses: () => request<{ courses: Course[] }>('/api/courses'),

  toggleLesson: (courseId: string, lessonId: string) =>
    request<{ course: Course }>(`/api/courses/${courseId}/lessons/${lessonId}/toggle`, {
      method: 'POST',
    }),

  // Notifications
  getNotifications: () =>
    request<{ notifications: AppNotification[] }>('/api/notifications'),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', {
      method: 'POST',
    }),

  // Gemini AI
  aiCareer: (mode: 'bio' | 'skills' | 'cv') =>
    request<{ suggestion: string; poweredBy: string }>('/api/ai/career', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),

  aiStudy: (
    mode: 'explain' | 'flashcard' | 'plan',
    level: 'Beginner' | 'Intermediate' | 'Advanced',
    topic: string,
  ) =>
    request<{ output: string; poweredBy: string }>('/api/ai/study', {
      method: 'POST',
      body: JSON.stringify({ mode, level, topic }),
    }),

  aiOpportunitiesMatch: (query: string) =>
    request<{
      parsed: {
        region?: string;
        studyLevel?: string;
        fundingType?: string;
        category?: string;
        keywords: string[];
      } | null;
      opportunities: Opportunity[];
      poweredBy: string;
    }>('/api/ai/opportunities-match', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  aiDraftReply: (convId: string, tone: 'concise' | 'polite' | 'formal') =>
    request<{ draft: string; poweredBy: string }>('/api/ai/draft-reply', {
      method: 'POST',
      body: JSON.stringify({ convId, tone }),
    }),

  aiSummarize: (convId: string) =>
    request<{ summary: string; poweredBy: string }>('/api/ai/summarize', {
      method: 'POST',
      body: JSON.stringify({ convId }),
    }),

  aiTranslate: (text: string, targetLanguage = 'English') =>
    request<{ translatedText: string; poweredBy: string }>('/api/ai/translate', {
      method: 'POST',
      body: JSON.stringify({ text, targetLanguage }),
    }),

  aiAnalyzeImage: (imageDataUrl: string) =>
    request<{ analysis: string; poweredBy: string }>('/api/ai/analyze-image', {
      method: 'POST',
      body: JSON.stringify({ imageDataUrl }),
    }),
};
