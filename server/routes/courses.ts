import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../auth';
import { db, getCoursesForUser } from '../db';

export const coursesRouter = Router();
coursesRouter.use(requireAuth);

coursesRouter.get('/', (req: AuthenticatedRequest, res) => {
  const courses = getCoursesForUser(req.userId!);
  res.json({ courses });
});

coursesRouter.post('/:courseId/lessons/:lessonId/toggle', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const courseId = String(req.params.courseId);
  const lessonId = String(req.params.lessonId);

  const courseRow = db
    .prepare('SELECT id, title, provider, lessons_json FROM courses WHERE id = ?')
    .get(courseId) as
    | { id: string; title: string; provider: string; lessons_json: string }
    | undefined;

  if (!courseRow) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const lessons = JSON.parse(courseRow.lessons_json) as {
    id: string;
    title: string;
    duration: string;
  }[];
  if (!lessons.some((l) => l.id === lessonId)) {
    res.status(404).json({ error: 'Lesson not found in this course.' });
    return;
  }

  const existing = db
    .prepare(
      'SELECT completed_lesson_ids_json FROM course_progress WHERE user_id = ? AND course_id = ?',
    )
    .get(userId, courseId) as { completed_lesson_ids_json: string } | undefined;

  const completedIds = new Set<string>(
    existing ? (JSON.parse(existing.completed_lesson_ids_json) as string[]) : [],
  );

  if (completedIds.has(lessonId)) {
    completedIds.delete(lessonId);
  } else {
    completedIds.add(lessonId);
  }

  const updatedArray = Array.from(completedIds);
  const progress = Math.round((updatedArray.length / Math.max(lessons.length, 1)) * 100);

  db.prepare(`
    INSERT INTO course_progress (user_id, course_id, completed_lesson_ids_json, progress)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, course_id) DO UPDATE SET
      completed_lesson_ids_json = excluded.completed_lesson_ids_json,
      progress = excluded.progress
  `).run(userId, courseId, JSON.stringify(updatedArray), progress);

  if (progress === 100) {
    const notifId = `n-cert-${courseId}-${userId}`;
    db.prepare(`
      INSERT OR IGNORE INTO notifications (id, user_id, type, title, body, time_ago, read, created_at)
      VALUES (?, ?, 'course', 'Certificate Unlocked!', ?, 'Just now', 0, ?)
    `).run(notifId, userId, `You completed ${courseRow.title}.`, Date.now());
  }

  const updatedCourses = getCoursesForUser(userId);
  const course = updatedCourses.find((c) => c.id === courseId);
  res.json({ course });
});
