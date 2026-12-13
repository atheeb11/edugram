import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_CONVERSATIONS,
  INITIAL_COURSES,
  INITIAL_NOTIFICATIONS,
  INITIAL_OPPORTUNITIES,
  INITIAL_POSTS,
  INITIAL_STORIES,
} from '../src/data/mockData';
import type {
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
} from '../src/types/edugram';
import { hashPassword } from './auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'edugram.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      verification_label TEXT,
      avatar_url TEXT,
      avatar_initials TEXT NOT NULL,
      avatar_color TEXT NOT NULL,
      headline TEXT NOT NULL,
      bio TEXT NOT NULL,
      country TEXT NOT NULL,
      university TEXT NOT NULL,
      major TEXT NOT NULL,
      study_level TEXT NOT NULL,
      academic_year TEXT,
      skills_json TEXT NOT NULL,
      interests_json TEXT NOT NULL,
      followers_count INTEGER NOT NULL DEFAULT 0,
      following_count INTEGER NOT NULL DEFAULT 0,
      projects_json TEXT NOT NULL,
      achievements_json TEXT NOT NULL,
      certificates_json TEXT NOT NULL,
      privacy_profile_public INTEGER NOT NULL DEFAULT 1,
      privacy_allow_messages TEXT NOT NULL DEFAULT 'everyone',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      initials TEXT NOT NULL,
      color TEXT NOT NULL,
      tag TEXT NOT NULL,
      preview_text TEXT NOT NULL,
      university TEXT NOT NULL,
      viewed_by_json TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_handle TEXT NOT NULL,
      author_role TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      verification_label TEXT,
      initials TEXT NOT NULL,
      avatar_color TEXT NOT NULL,
      university TEXT NOT NULL,
      country TEXT NOT NULL,
      time_ago TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT,
      content TEXT NOT NULL,
      media_image TEXT,
      skills_json TEXT,
      tools_json TEXT,
      role_in_project TEXT,
      outcome TEXT,
      likes_count INTEGER NOT NULL DEFAULT 0,
      feed_bucket_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS post_interactions (
      user_id TEXT NOT NULL,
      post_id TEXT NOT NULL,
      liked INTEGER NOT NULL DEFAULT 0,
      saved INTEGER NOT NULL DEFAULT 0,
      following_author INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, post_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      initials TEXT NOT NULL,
      text TEXT NOT NULL,
      time_ago TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS opportunities (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      organization TEXT NOT NULL,
      category TEXT NOT NULL,
      country TEXT NOT NULL,
      region TEXT NOT NULL,
      study_level TEXT NOT NULL,
      major TEXT NOT NULL,
      funding_type TEXT NOT NULL,
      work_mode TEXT NOT NULL,
      deadline TEXT NOT NULL,
      last_checked TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      required_skills_json TEXT NOT NULL,
      eligibility_json TEXT NOT NULL,
      required_documents_json TEXT NOT NULL,
      summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS opportunity_stages (
      user_id TEXT NOT NULL,
      opportunity_id TEXT NOT NULL,
      stage TEXT NOT NULL DEFAULT 'none',
      PRIMARY KEY (user_id, opportunity_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      role TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      initials TEXT NOT NULL,
      color TEXT NOT NULL,
      pinned INTEGER NOT NULL DEFAULT 0,
      unread INTEGER NOT NULL DEFAULT 0,
      last_time TEXT NOT NULL,
      is_group INTEGER NOT NULL DEFAULT 0,
      language TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender TEXT NOT NULL,
      sender_name TEXT,
      text TEXT NOT NULL,
      translated_text TEXT,
      original_lang TEXT,
      timestamp TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      provider TEXT NOT NULL,
      instructor TEXT NOT NULL,
      instructor_verified INTEGER NOT NULL DEFAULT 0,
      level TEXT NOT NULL,
      price TEXT NOT NULL,
      duration TEXT NOT NULL,
      category TEXT NOT NULL,
      lessons_json TEXT NOT NULL,
      quiz_json TEXT NOT NULL,
      certificate_available INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS course_progress (
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      completed_lesson_ids_json TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      time_ago TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

export function seedStarterDataForUser(userId: string, fullName: string, isDemoUser = false): void {
  const firstName = fullName.split(' ')[0] || 'there';

  // Seed starter conversations for this user
  const insertConv = db.prepare(`
    INSERT OR IGNORE INTO conversations (
      id, user_id, name, subtitle, role, verified, initials, color, pinned, unread, last_time, is_group, language, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMsg = db.prepare(`
    INSERT OR IGNORE INTO messages (
      id, conversation_id, sender, sender_name, text, translated_text, original_lang, timestamp, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  INITIAL_CONVERSATIONS.forEach((conv, idx) => {
    const convId = isDemoUser ? conv.id : `${conv.id}-${userId}`;
    insertConv.run(
      convId,
      userId,
      conv.name,
      conv.subtitle,
      conv.role,
      conv.verified ? 1 : 0,
      conv.initials,
      conv.color,
      conv.pinned ? 1 : 0,
      conv.unread,
      conv.lastTime,
      conv.isGroup ? 1 : 0,
      conv.language ?? null,
      idx,
    );

    conv.messages.forEach((msg, mIdx) => {
      const msgId = isDemoUser ? msg.id : `${msg.id}-${userId}`;
      const text =
        !isDemoUser && conv.role === 'ai' && mIdx === 0
          ? `Hi ${firstName}! I can match you with verified scholarships, translate messages, draft polite replies to lecturers, or summarize study notes. Try asking: "Find fully funded Master's scholarships in Europe."`
          : msg.text;
      insertMsg.run(
        msgId,
        convId,
        msg.sender,
        msg.senderName ?? null,
        text,
        msg.translatedText ?? null,
        msg.originalLang ?? null,
        msg.timestamp,
        Date.now() + mIdx,
      );
    });
  });

  // Seed notifications
  const insertNotif = db.prepare(`
    INSERT OR IGNORE INTO notifications (id, user_id, type, title, body, time_ago, read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  if (isDemoUser) {
    INITIAL_NOTIFICATIONS.forEach((n, idx) => {
      insertNotif.run(n.id, userId, n.type, n.title, n.body, n.timeAgo, n.read ? 1 : 0, Date.now() - idx * 60000);
    });
  } else {
    insertNotif.run(
      `n-welcome-${userId}`,
      userId,
      'announcement',
      'Welcome to EduGram!',
      'Explore verified global scholarships, connect with lecturers, and build your proof-of-skills portfolio.',
      'Just now',
      0,
      Date.now(),
    );
  }
}

export function seedInitialDatabase(): void {
  initSchema();

  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingUsers.count > 0) {
    return;
  }

  // 1. Seed default demo user
  const u = DEFAULT_USER_PROFILE;
  db.prepare(`
    INSERT INTO users (
      id, full_name, username, email, password_hash, role, verified, verification_label,
      avatar_url, avatar_initials, avatar_color, headline, bio, country, university,
      major, study_level, academic_year, skills_json, interests_json,
      followers_count, following_count, projects_json, achievements_json,
      certificates_json, privacy_profile_public, privacy_allow_messages, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    u.id,
    u.fullName,
    u.username,
    u.email.toLowerCase(),
    hashPassword('EduGram2026!'),
    u.role,
    u.verified ? 1 : 0,
    u.verificationLabel ?? null,
    u.avatarUrl ?? null,
    u.avatarInitials,
    u.avatarColor,
    u.headline,
    u.bio,
    u.country,
    u.university,
    u.major,
    u.studyLevel,
    u.academicYear ?? null,
    JSON.stringify(u.skills),
    JSON.stringify(u.interests),
    u.followersCount,
    u.followingCount,
    JSON.stringify(u.projects),
    JSON.stringify(u.achievements),
    JSON.stringify(u.certificates),
    u.privacyProfilePublic ? 1 : 0,
    u.privacyAllowMessages,
    new Date().toISOString(),
  );

  // 2. Seed stories
  const insertStory = db.prepare(`
    INSERT INTO stories (
      id, author_name, author_role, verified, initials, color, tag, preview_text, university, viewed_by_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  INITIAL_STORIES.forEach((s, idx) => {
    insertStory.run(
      s.id,
      s.authorName,
      s.authorRole,
      s.verified ? 1 : 0,
      s.initials,
      s.color,
      s.tag,
      s.previewText,
      s.university,
      JSON.stringify(s.viewed ? [u.id] : []),
      Date.now() - idx * 1000,
    );
  });

  // 3. Seed posts + interactions + comments
  const insertPost = db.prepare(`
    INSERT INTO posts (
      id, author_id, author_name, author_handle, author_role, verified, verification_label,
      initials, avatar_color, university, country, time_ago, category, title, content,
      media_image, skills_json, tools_json, role_in_project, outcome, likes_count,
      feed_bucket_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertInteraction = db.prepare(`
    INSERT INTO post_interactions (user_id, post_id, liked, saved, following_author)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertComment = db.prepare(`
    INSERT INTO comments (id, post_id, author_name, author_role, initials, text, time_ago, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  INITIAL_POSTS.forEach((p, idx) => {
    insertPost.run(
      p.id,
      p.authorId,
      p.authorName,
      p.authorHandle,
      p.authorRole,
      p.verified ? 1 : 0,
      p.verificationLabel ?? null,
      p.initials,
      p.avatarColor,
      p.university,
      p.country,
      p.timeAgo,
      p.category,
      p.title ?? null,
      p.content,
      p.mediaImage ?? null,
      p.skills ? JSON.stringify(p.skills) : null,
      p.tools ? JSON.stringify(p.tools) : null,
      p.roleInProject ?? null,
      p.outcome ?? null,
      p.likes,
      JSON.stringify(p.feedBucket),
      Date.now() - idx * 60000,
    );

    if (p.liked || p.saved || p.followingAuthor) {
      insertInteraction.run(u.id, p.id, p.liked ? 1 : 0, p.saved ? 1 : 0, p.followingAuthor ? 1 : 0);
    }

    p.comments.forEach((c, cIdx) => {
      insertComment.run(
        c.id,
        p.id,
        c.authorName,
        c.authorRole,
        c.initials,
        c.text,
        c.timeAgo,
        Date.now() - (idx * 60000) + cIdx * 1000,
      );
    });
  });

  // 4. Seed opportunities + stages for demo user
  const insertOpp = db.prepare(`
    INSERT INTO opportunities (
      id, title, organization, category, country, region, study_level, major,
      funding_type, work_mode, deadline, last_checked, source_name, source_url,
      required_skills_json, eligibility_json, required_documents_json, summary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertStage = db.prepare(`
    INSERT INTO opportunity_stages (user_id, opportunity_id, stage) VALUES (?, ?, ?)
  `);

  INITIAL_OPPORTUNITIES.forEach((o) => {
    insertOpp.run(
      o.id,
      o.title,
      o.organization,
      o.category,
      o.country,
      o.region,
      o.studyLevel,
      o.major,
      o.fundingType,
      o.workMode,
      o.deadline,
      o.lastChecked,
      o.sourceName,
      o.sourceUrl,
      JSON.stringify(o.requiredSkills),
      JSON.stringify(o.eligibility),
      JSON.stringify(o.requiredDocuments),
      o.summary,
    );
    if (o.stage !== 'none') {
      insertStage.run(u.id, o.id, o.stage);
    }
  });

  // 5. Seed courses + progress for demo user
  const insertCourse = db.prepare(`
    INSERT INTO courses (
      id, title, provider, instructor, instructor_verified, level, price,
      duration, category, lessons_json, quiz_json, certificate_available
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCourseProgress = db.prepare(`
    INSERT INTO course_progress (user_id, course_id, completed_lesson_ids_json, progress)
    VALUES (?, ?, ?, ?)
  `);

  INITIAL_COURSES.forEach((c) => {
    const baseLessons = c.lessons.map(({ id, title, duration }) => ({ id, title, duration }));
    insertCourse.run(
      c.id,
      c.title,
      c.provider,
      c.instructor,
      c.instructorVerified ? 1 : 0,
      c.level,
      c.price,
      c.duration,
      c.category,
      JSON.stringify(baseLessons),
      JSON.stringify(c.quizQuestion),
      c.certificateAvailable ? 1 : 0,
    );

    const completedIds = c.lessons.filter((l) => l.completed).map((l) => l.id);
    if (completedIds.length > 0) {
      insertCourseProgress.run(u.id, c.id, JSON.stringify(completedIds), c.progress);
    }
  });

  // 6. Seed conversations & notifications for demo user
  seedStarterDataForUser(u.id, u.fullName, true);
}

export function mapUserRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    username: String(row.username),
    email: String(row.email),
    role: row.role as UserProfile['role'],
    verified: Boolean(row.verified),
    verificationLabel: row.verification_label ? String(row.verification_label) : undefined,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    avatarInitials: String(row.avatar_initials),
    avatarColor: String(row.avatar_color),
    headline: String(row.headline),
    bio: String(row.bio),
    country: String(row.country),
    university: String(row.university),
    major: String(row.major),
    studyLevel: String(row.study_level),
    academicYear: row.academic_year ? String(row.academic_year) : undefined,
    skills: JSON.parse(String(row.skills_json)) as string[],
    interests: JSON.parse(String(row.interests_json)) as string[],
    followersCount: Number(row.followers_count),
    followingCount: Number(row.following_count),
    projects: JSON.parse(String(row.projects_json)) as ProjectEntry[],
    achievements: JSON.parse(String(row.achievements_json)) as string[],
    certificates: JSON.parse(String(row.certificates_json)) as UserProfile['certificates'],
    privacyProfilePublic: Boolean(row.privacy_profile_public),
    privacyAllowMessages: row.privacy_allow_messages as UserProfile['privacyAllowMessages'],
  };
}

export function getUserById(userId: string): UserProfile | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapUserRow(row) : null;
}

export function getStoriesForUser(userId: string): StoryItem[] {
  const rows = db.prepare('SELECT * FROM stories ORDER BY created_at DESC').all() as Record<
    string,
    unknown
  >[];
  return rows.map((r) => {
    const viewedBy = JSON.parse(String(r.viewed_by_json || '[]')) as string[];
    return {
      id: String(r.id),
      authorName: String(r.author_name),
      authorRole: r.author_role as StoryItem['authorRole'],
      verified: Boolean(r.verified),
      initials: String(r.initials),
      color: String(r.color),
      tag: String(r.tag),
      previewText: String(r.preview_text),
      university: String(r.university),
      viewed: viewedBy.includes(userId),
    };
  });
}

export function getPostsForUser(userId: string): FeedPost[] {
  const rows = db
    .prepare(
      `SELECT p.*,
        COALESCE(pi.liked, 0) as user_liked,
        COALESCE(pi.saved, 0) as user_saved,
        COALESCE(pi.following_author, 0) as user_following
       FROM posts p
       LEFT JOIN post_interactions pi ON pi.post_id = p.id AND pi.user_id = ?
       ORDER BY p.created_at DESC`,
    )
    .all(userId) as Record<string, unknown>[];

  const commentsStmt = db.prepare(
    'SELECT * FROM comments WHERE post_id = ? ORDER BY created_at ASC',
  );

  return rows.map((r) => {
    const commentRows = commentsStmt.all(String(r.id)) as Record<string, unknown>[];
    const comments: CommentItem[] = commentRows.map((c) => ({
      id: String(c.id),
      authorName: String(c.author_name),
      authorRole: c.author_role as CommentItem['authorRole'],
      initials: String(c.initials),
      text: String(c.text),
      timeAgo: String(c.time_ago),
    }));

    return {
      id: String(r.id),
      authorId: String(r.author_id),
      authorName: String(r.author_name),
      authorHandle: String(r.author_handle),
      authorRole: r.author_role as FeedPost['authorRole'],
      verified: Boolean(r.verified),
      verificationLabel: r.verification_label ? String(r.verification_label) : undefined,
      initials: String(r.initials),
      avatarColor: String(r.avatar_color),
      university: String(r.university),
      country: String(r.country),
      timeAgo: String(r.time_ago),
      category: r.category as FeedPost['category'],
      title: r.title ? String(r.title) : undefined,
      content: String(r.content),
      mediaImage: r.media_image ? String(r.media_image) : undefined,
      skills: r.skills_json ? (JSON.parse(String(r.skills_json)) as string[]) : undefined,
      tools: r.tools_json ? (JSON.parse(String(r.tools_json)) as string[]) : undefined,
      roleInProject: r.role_in_project ? String(r.role_in_project) : undefined,
      outcome: r.outcome ? String(r.outcome) : undefined,
      likes: Number(r.likes_count),
      liked: Boolean(r.user_liked),
      saved: Boolean(r.user_saved),
      followingAuthor: Boolean(r.user_following),
      comments,
      feedBucket: JSON.parse(String(r.feed_bucket_json)) as FeedPost['feedBucket'],
    };
  });
}

export function getOpportunitiesForUser(userId: string): Opportunity[] {
  const rows = db
    .prepare(
      `SELECT o.*, COALESCE(os.stage, 'none') as user_stage
       FROM opportunities o
       LEFT JOIN opportunity_stages os ON os.opportunity_id = o.id AND os.user_id = ?`,
    )
    .all(userId) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    organization: String(r.organization),
    category: r.category as Opportunity['category'],
    country: String(r.country),
    region: String(r.region),
    studyLevel: r.study_level as Opportunity['studyLevel'],
    major: String(r.major),
    fundingType: r.funding_type as Opportunity['fundingType'],
    workMode: r.work_mode as Opportunity['workMode'],
    deadline: String(r.deadline),
    lastChecked: String(r.last_checked),
    sourceName: String(r.source_name),
    sourceUrl: String(r.source_url),
    requiredSkills: JSON.parse(String(r.required_skills_json)) as string[],
    eligibility: JSON.parse(String(r.eligibility_json)) as string[],
    requiredDocuments: JSON.parse(String(r.required_documents_json)) as string[],
    summary: String(r.summary),
    stage: r.user_stage as ApplicationStage,
  }));
}

export function getConversationsForUser(userId: string): Conversation[] {
  const convRows = db
    .prepare('SELECT * FROM conversations WHERE user_id = ? ORDER BY pinned DESC, sort_order ASC')
    .all(userId) as Record<string, unknown>[];

  const msgStmt = db.prepare(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
  );

  return convRows.map((c) => {
    const msgRows = msgStmt.all(String(c.id)) as Record<string, unknown>[];
    const messages: ChatMessage[] = msgRows.map((m) => ({
      id: String(m.id),
      sender: m.sender as ChatMessage['sender'],
      senderName: m.sender_name ? String(m.sender_name) : undefined,
      text: String(m.text),
      translatedText: m.translated_text ? String(m.translated_text) : undefined,
      originalLang: m.original_lang ? String(m.original_lang) : undefined,
      timestamp: String(m.timestamp),
    }));

    return {
      id: String(c.id),
      name: String(c.name),
      subtitle: String(c.subtitle),
      role: c.role as Conversation['role'],
      verified: Boolean(c.verified),
      initials: String(c.initials),
      color: String(c.color),
      pinned: Boolean(c.pinned),
      unread: Number(c.unread),
      lastTime: String(c.last_time),
      isGroup: Boolean(c.is_group),
      language: c.language ? String(c.language) : undefined,
      messages,
    };
  });
}

export function getCoursesForUser(userId: string): Course[] {
  const rows = db
    .prepare(
      `SELECT c.*, cp.completed_lesson_ids_json, cp.progress
       FROM courses c
       LEFT JOIN course_progress cp ON cp.course_id = c.id AND cp.user_id = ?`,
    )
    .all(userId) as Record<string, unknown>[];

  return rows.map((r) => {
    const baseLessons = JSON.parse(String(r.lessons_json)) as {
      id: string;
      title: string;
      duration: string;
    }[];
    const completedIds = r.completed_lesson_ids_json
      ? (JSON.parse(String(r.completed_lesson_ids_json)) as string[])
      : [];

    const lessons = baseLessons.map((l) => ({
      ...l,
      completed: completedIds.includes(l.id),
    }));

    const progress =
      r.progress !== null && r.progress !== undefined
        ? Number(r.progress)
        : Math.round((completedIds.length / Math.max(lessons.length, 1)) * 100);

    return {
      id: String(r.id),
      title: String(r.title),
      provider: String(r.provider),
      instructor: String(r.instructor),
      instructorVerified: Boolean(r.instructor_verified),
      level: r.level as Course['level'],
      price: String(r.price),
      duration: String(r.duration),
      category: String(r.category),
      progress,
      lessons,
      quizQuestion: JSON.parse(String(r.quiz_json)) as Course['quizQuestion'],
      certificateAvailable: Boolean(r.certificate_available),
    };
  });
}

export function getNotificationsForUser(userId: string): AppNotification[] {
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: String(r.id),
    type: r.type as AppNotification['type'],
    title: String(r.title),
    body: String(r.body),
    timeAgo: String(r.time_ago),
    read: Boolean(r.read),
  }));
}
