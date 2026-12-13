import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../auth';
import { db, getPostsForUser, getStoriesForUser, getUserById } from '../db';
import type { FeedPost } from '../../src/types/edugram';

export const feedRouter = Router();
feedRouter.use(requireAuth);

feedRouter.get('/', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const stories = getStoriesForUser(userId);
  const posts = getPostsForUser(userId);
  res.json({ stories, posts });
});

feedRouter.post('/stories/:storyId/view', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const storyId = String(req.params.storyId);
  const row = db.prepare('SELECT viewed_by_json FROM stories WHERE id = ?').get(storyId) as
    | { viewed_by_json: string }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Story not found.' });
    return;
  }

  const viewedBy = JSON.parse(row.viewed_by_json || '[]') as string[];
  if (!viewedBy.includes(userId)) {
    viewedBy.push(userId);
    db.prepare('UPDATE stories SET viewed_by_json = ? WHERE id = ?').run(
      JSON.stringify(viewedBy),
      storyId,
    );
  }
  res.json({ ok: true });
});

feedRouter.post('/posts', (req: AuthenticatedRequest, res) => {
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const body = req.body as Partial<FeedPost>;
  if (!body.content?.trim()) {
    res.status(400).json({ error: 'Post content is required.' });
    return;
  }

  const postId = `post-${Date.now()}`;
  const feedBucket = body.feedBucket?.length ? body.feedBucket : ['for_you', 'following', 'global'];

  db.prepare(`
    INSERT INTO posts (
      id, author_id, author_name, author_handle, author_role, verified, verification_label,
      initials, avatar_color, university, country, time_ago, category, title, content,
      media_image, skills_json, tools_json, role_in_project, outcome, likes_count,
      feed_bucket_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    postId,
    user.id,
    user.fullName,
    `@${user.username}`,
    user.role,
    user.verified ? 1 : 0,
    user.verificationLabel ?? null,
    user.avatarInitials,
    user.avatarColor,
    user.university,
    user.country,
    'Just now',
    body.category || 'project',
    body.title?.trim() || null,
    body.content.trim(),
    body.mediaImage || null,
    body.skills ? JSON.stringify(body.skills) : null,
    body.tools ? JSON.stringify(body.tools) : null,
    body.roleInProject?.trim() || null,
    body.outcome?.trim() || null,
    0,
    JSON.stringify(feedBucket),
    Date.now(),
  );

  const posts = getPostsForUser(user.id);
  const created = posts.find((p) => p.id === postId);
  res.status(201).json({ post: created });
});

feedRouter.post('/posts/:postId/like', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const postId = String(req.params.postId);

  const post = db.prepare('SELECT likes_count FROM posts WHERE id = ?').get(postId) as
    | { likes_count: number }
    | undefined;
  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const existing = db
    .prepare('SELECT liked FROM post_interactions WHERE user_id = ? AND post_id = ?')
    .get(userId, postId) as { liked: number } | undefined;

  const nextLiked = existing?.liked ? 0 : 1;
  const nextLikesCount = Math.max(0, post.likes_count + (nextLiked ? 1 : -1));

  db.prepare(`
    INSERT INTO post_interactions (user_id, post_id, liked, saved, following_author)
    VALUES (?, ?, ?, 0, 0)
    ON CONFLICT(user_id, post_id) DO UPDATE SET liked = excluded.liked
  `).run(userId, postId, nextLiked);

  db.prepare('UPDATE posts SET likes_count = ? WHERE id = ?').run(nextLikesCount, postId);

  res.json({ liked: Boolean(nextLiked), likes: nextLikesCount });
});

feedRouter.post('/posts/:postId/save', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const postId = String(req.params.postId);

  const existing = db
    .prepare('SELECT saved FROM post_interactions WHERE user_id = ? AND post_id = ?')
    .get(userId, postId) as { saved: number } | undefined;

  const nextSaved = existing?.saved ? 0 : 1;

  db.prepare(`
    INSERT INTO post_interactions (user_id, post_id, liked, saved, following_author)
    VALUES (?, ?, 0, ?, 0)
    ON CONFLICT(user_id, post_id) DO UPDATE SET saved = excluded.saved
  `).run(userId, postId, nextSaved);

  res.json({ saved: Boolean(nextSaved) });
});

feedRouter.post('/posts/:postId/follow', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const postId = String(req.params.postId);

  const existing = db
    .prepare('SELECT following_author FROM post_interactions WHERE user_id = ? AND post_id = ?')
    .get(userId, postId) as { following_author: number } | undefined;

  const nextFollowing = existing?.following_author ? 0 : 1;

  db.prepare(`
    INSERT INTO post_interactions (user_id, post_id, liked, saved, following_author)
    VALUES (?, ?, 0, 0, ?)
    ON CONFLICT(user_id, post_id) DO UPDATE SET following_author = excluded.following_author
  `).run(userId, postId, nextFollowing);

  res.json({ followingAuthor: Boolean(nextFollowing) });
});

feedRouter.post('/posts/:postId/comments', (req: AuthenticatedRequest, res) => {
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const postId = String(req.params.postId);
  const { text } = req.body as { text?: string };
  if (!text?.trim()) {
    res.status(400).json({ error: 'Comment text is required.' });
    return;
  }

  const postExists = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!postExists) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const comment = {
    id: `c-${Date.now()}`,
    authorName: user.fullName,
    authorRole: user.role,
    initials: user.avatarInitials,
    text: text.trim(),
    timeAgo: 'Just now',
  };

  db.prepare(`
    INSERT INTO comments (id, post_id, author_name, author_role, initials, text, time_ago, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    comment.id,
    postId,
    comment.authorName,
    comment.authorRole,
    comment.initials,
    comment.text,
    comment.timeAgo,
    Date.now(),
  );

  res.status(201).json({ comment });
});
