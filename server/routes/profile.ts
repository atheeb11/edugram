import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../auth';
import { db, getUserById } from '../db';
import type { ProjectEntry, UserProfile } from '../../src/types/edugram';

export const profileRouter = Router();
profileRouter.use(requireAuth);

profileRouter.patch('/', (req: AuthenticatedRequest, res) => {
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const updates = req.body as Partial<UserProfile>;
  const next: UserProfile = {
    ...user,
    ...updates,
    id: user.id,
    email: user.email,
    username: user.username,
  };

  db.prepare(`
    UPDATE users SET
      full_name = ?,
      headline = ?,
      bio = ?,
      country = ?,
      university = ?,
      major = ?,
      study_level = ?,
      academic_year = ?,
      skills_json = ?,
      interests_json = ?,
      projects_json = ?,
      achievements_json = ?,
      certificates_json = ?,
      privacy_profile_public = ?,
      privacy_allow_messages = ?
    WHERE id = ?
  `).run(
    next.fullName,
    next.headline,
    next.bio,
    next.country,
    next.university,
    next.major,
    next.studyLevel,
    next.academicYear ?? null,
    JSON.stringify(next.skills),
    JSON.stringify(next.interests),
    JSON.stringify(next.projects),
    JSON.stringify(next.achievements),
    JSON.stringify(next.certificates),
    next.privacyProfilePublic ? 1 : 0,
    next.privacyAllowMessages,
    user.id,
  );

  res.json({ user: getUserById(user.id) });
});

profileRouter.post('/skills', (req: AuthenticatedRequest, res) => {
  const { skill } = req.body as { skill?: string };
  const cleaned = skill?.trim();
  if (!cleaned) {
    res.status(400).json({ error: 'Skill cannot be empty.' });
    return;
  }
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  if (!user.skills.includes(cleaned)) {
    const updatedSkills = [...user.skills, cleaned];
    db.prepare('UPDATE users SET skills_json = ? WHERE id = ?').run(
      JSON.stringify(updatedSkills),
      user.id,
    );
  }
  res.json({ user: getUserById(user.id) });
});

profileRouter.post('/projects', (req: AuthenticatedRequest, res) => {
  const { title, problem, contribution, technologies, outcome, link } = req.body as Partial<ProjectEntry>;
  if (!title?.trim() || !problem?.trim()) {
    res.status(400).json({ error: 'Project title and problem statement are required.' });
    return;
  }

  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const entry: ProjectEntry = {
    id: `proj-${Date.now()}`,
    title: title.trim(),
    problem: problem.trim(),
    contribution: contribution?.trim() || 'Designed and implemented core system.',
    technologies: Array.isArray(technologies) ? technologies : [],
    outcome: outcome?.trim() || 'Completed prototype & demo.',
    link: link?.trim() || undefined,
  };

  const updatedProjects = [entry, ...user.projects];
  db.prepare('UPDATE users SET projects_json = ? WHERE id = ?').run(
    JSON.stringify(updatedProjects),
    user.id,
  );

  res.status(201).json({ project: entry, user: getUserById(user.id) });
});

profileRouter.delete('/projects/:projectId', (req: AuthenticatedRequest, res) => {
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const updatedProjects = user.projects.filter((p) => p.id !== req.params.projectId);
  db.prepare('UPDATE users SET projects_json = ? WHERE id = ?').run(
    JSON.stringify(updatedProjects),
    user.id,
  );

  res.json({ user: getUserById(user.id) });
});
