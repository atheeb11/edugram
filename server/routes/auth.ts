import { Router } from 'express';
import {
  AuthenticatedRequest,
  hashPassword,
  requireAuth,
  signToken,
  verifyPassword,
} from '../auth';
import { db, getUserById, mapUserRow, seedStarterDataForUser } from '../db';
import type { AccountRole } from '../../src/types/edugram';

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail) as
    | Record<string, unknown>
    | undefined;

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const user = mapUserRow(row);
  const token = signToken(user.id, user.email);
  res.json({ token, user });
});

authRouter.post('/register', (req, res) => {
  const body = req.body as {
    fullName?: string;
    username?: string;
    email?: string;
    password?: string;
    role?: AccountRole;
    university?: string;
    country?: string;
    major?: string;
    studyLevel?: string;
    skills?: string[];
  };

  if (!body.fullName?.trim() || !body.username?.trim() || !body.email?.trim() || !body.password) {
    res.status(400).json({ error: 'Full name, username, email, and password are required.' });
    return;
  }

  if (body.password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }

  const normalizedEmail = body.email.trim().toLowerCase();
  const normalizedUsername = body.username.trim().toLowerCase().replace(/\s+/g, '_');

  const existing = db
    .prepare('SELECT id FROM users WHERE email = ? OR username = ?')
    .get(normalizedEmail, normalizedUsername) as { id: string } | undefined;

  if (existing) {
    res.status(409).json({ error: 'An account with that email or username already exists.' });
    return;
  }

  const role: AccountRole = body.role || 'student';
  const isInstitutional = role === 'university' || role === 'lecturer';
  const verified = isInstitutional
    ? false
    : normalizedEmail.endsWith('.edu') || normalizedEmail.includes('.ac.');
  const verificationLabel = isInstitutional
    ? 'Pending Institutional Verification'
    : verified
      ? 'Verified Academic Email'
      : null;

  const fullName = body.fullName.trim();
  const initials =
    fullName
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase())
      .slice(0, 2)
      .join('') || 'EG';

  const country = body.country?.trim() || 'International';
  const university = body.university?.trim() || 'Global Partner University';
  const major = body.major?.trim() || 'Computer Science & IT';
  const studyLevel = body.studyLevel?.trim() || 'Undergraduate';
  const skills =
    Array.isArray(body.skills) && body.skills.length > 0
      ? body.skills
      : ['Research', 'Collaboration'];

  const headline =
    role === 'university'
      ? `Official Institutional Hub • ${country}`
      : role === 'lecturer'
        ? `Lecturer in ${major} • ${university}`
        : `${studyLevel} Student in ${major} • ${country}`;

  const userId = `user-${Date.now()}`;
  const passwordHash = hashPassword(body.password);

  db.prepare(`
    INSERT INTO users (
      id, full_name, username, email, password_hash, role, verified, verification_label,
      avatar_url, avatar_initials, avatar_color, headline, bio, country, university,
      major, study_level, academic_year, skills_json, interests_json,
      followers_count, following_count, projects_json, achievements_json,
      certificates_json, privacy_profile_public, privacy_allow_messages, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    fullName,
    normalizedUsername,
    normalizedEmail,
    passwordHash,
    role,
    verified ? 1 : 0,
    verificationLabel,
    null,
    initials,
    '#1A73E8',
    headline,
    `${studyLevel} in ${major} at ${university}. Excited to collaborate on global projects and opportunities.`,
    country,
    university,
    major,
    studyLevel,
    '2026',
    JSON.stringify(skills),
    JSON.stringify(['Global Collaboration', 'Research']),
    0,
    0,
    JSON.stringify([]),
    JSON.stringify([]),
    JSON.stringify([]),
    1,
    'everyone',
    new Date().toISOString(),
  );

  seedStarterDataForUser(userId, fullName, false);

  const user = getUserById(userId)!;
  const token = signToken(user.id, user.email);
  res.status(201).json({ token, user });
});

authRouter.post('/google', (_req, res) => {
  const user = getUserById('user-1');
  if (!user) {
    res.status(404).json({ error: 'Demo user not found.' });
    return;
  }
  const token = signToken(user.id, user.email);
  res.json({ token, user });
});

authRouter.post('/forgot-password', (req, res) => {
  const { email } = req.body as { email?: string };
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  res.json({
    ok: true,
    message: `If an account exists for ${email.trim()}, a password reset link has been queued.`,
  });
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user });
});
