export type AccountRole = 'student' | 'lecturer' | 'university' | 'other';

export type NavTab = 'home' | 'opportunities' | 'messages' | 'courses' | 'account';

export type FeedFilter = 'for_you' | 'following' | 'global';

export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: AccountRole;
  verified: boolean;
  verificationLabel?: string;
  avatarUrl?: string;
  avatarInitials: string;
  avatarColor: string;
  headline: string;
  bio: string;
  country: string;
  university: string;
  major: string;
  studyLevel: string;
  academicYear?: string;
  skills: string[];
  interests: string[];
  followersCount: number;
  followingCount: number;
  projects: ProjectEntry[];
  achievements: string[];
  certificates: { title: string; issuer: string; date: string }[];
  privacyProfilePublic: boolean;
  privacyAllowMessages: 'everyone' | 'connections' | 'verified';
}

export interface ProjectEntry {
  id: string;
  title: string;
  problem: string;
  contribution: string;
  technologies: string[];
  outcome: string;
  link?: string;
}

export interface StoryItem {
  id: string;
  authorName: string;
  authorRole: AccountRole;
  verified: boolean;
  initials: string;
  color: string;
  tag: string;
  previewText: string;
  university: string;
  viewed: boolean;
}

export interface CommentItem {
  id: string;
  authorName: string;
  authorRole: AccountRole;
  initials: string;
  text: string;
  timeAgo: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: AccountRole;
  verified: boolean;
  verificationLabel?: string;
  initials: string;
  avatarColor: string;
  university: string;
  country: string;
  timeAgo: string;
  category: 'project' | 'research' | 'achievement' | 'announcement' | 'reel';
  title?: string;
  content: string;
  mediaImage?: string;
  skills?: string[];
  tools?: string[];
  roleInProject?: string;
  outcome?: string;
  likes: number;
  liked: boolean;
  saved: boolean;
  followingAuthor: boolean;
  comments: CommentItem[];
  feedBucket: ('for_you' | 'following' | 'global')[];
}

export type OpportunityCategory =
  | 'scholarship'
  | 'internship'
  | 'job'
  | 'hackathon'
  | 'competition'
  | 'fellowship';

export type ApplicationStage = 'none' | 'saved' | 'preparing' | 'applied' | 'interview';

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  category: OpportunityCategory;
  country: string;
  region: string;
  studyLevel: 'Undergraduate' | 'Masters' | 'PhD' | 'Any';
  major: string;
  fundingType: 'Fully Funded' | 'Partial Funding' | 'Paid' | 'Prize Pool' | 'Unpaid';
  workMode: 'On-site' | 'Remote' | 'Hybrid';
  deadline: string;
  lastChecked: string;
  sourceName: string;
  sourceUrl: string;
  requiredSkills: string[];
  eligibility: string[];
  requiredDocuments: string[];
  summary: string;
  stage: ApplicationStage;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them' | 'ai';
  senderName?: string;
  text: string;
  translatedText?: string;
  originalLang?: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  name: string;
  subtitle: string;
  role: AccountRole | 'group' | 'ai';
  verified: boolean;
  initials: string;
  color: string;
  pinned?: boolean;
  unread: number;
  lastTime: string;
  isGroup?: boolean;
  language?: string;
  messages: ChatMessage[];
}

export interface Course {
  id: string;
  title: string;
  provider: string;
  instructor: string;
  instructorVerified: boolean;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  price: 'Free' | string;
  duration: string;
  category: string;
  progress: number;
  lessons: { id: string; title: string; duration: string; completed: boolean }[];
  quizQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  certificateAvailable: boolean;
}

export interface AppNotification {
  id: string;
  type: 'like' | 'comment' | 'opportunity' | 'message' | 'course' | 'announcement';
  title: string;
  body: string;
  timeAgo: string;
  read: boolean;
}
