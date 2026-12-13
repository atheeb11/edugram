import React, { useState } from 'react';
import {
  Bookmark,
  Heart,
  ImagePlus,
  MessageCircle,
  Plus,
  Send,
  Share2,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
  Briefcase,
  Award,
  FlaskConical,
  Megaphone,
  MoreHorizontal,
} from 'lucide-react';
import { FeedFilter, FeedPost, StoryItem, UserProfile } from '../types/edugram';
import { api } from '../api/client';
import { Avatar, RoleBadge } from './BrandMark';

interface HomeFeedProps {
  user: UserProfile;
  stories: StoryItem[];
  posts: FeedPost[];
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onToggleFollow: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onCreatePost: (post: Omit<FeedPost, 'id' | 'likes' | 'liked' | 'saved' | 'comments' | 'timeAgo'>) => void;
  onMarkStoryViewed: (storyId: string) => void;
}

const SAMPLE_COMPOSER_IMAGES = [
  {
    label: 'Campus',
    url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1080&q=80',
  },
  {
    label: 'Coding',
    url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1080&q=80',
  },
  {
    label: 'Study Group',
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1080&q=80',
  },
];

export const HomeFeed: React.FC<HomeFeedProps> = ({
  user,
  stories,
  posts,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onAddComment,
  onCreatePost,
  onMarkStoryViewed,
}) => {
  const [filter, setFilter] = useState<FeedFilter>('for_you');
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);

  // Composer state
  const [category, setCategory] = useState<FeedPost['category']>('project');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mediaImage, setMediaImage] = useState<string>(SAMPLE_COMPOSER_IMAGES[1].url);
  const [skillsText, setSkillsText] = useState('');
  const [roleInProject, setRoleInProject] = useState('');
  const [outcome, setOutcome] = useState('');
  const [analyzingImage, setAnalyzingImage] = useState(false);

  const filteredPosts = posts.filter((p) => {
    if (filter === 'following') return p.followingAuthor || p.authorId === user.id;
    return p.feedBucket.includes(filter);
  });

  const handleDoubleTapLike = (post: FeedPost) => {
    if (!post.liked) {
      onToggleLike(post.id);
    }
    setHeartBurstId(post.id);
    setTimeout(() => setHeartBurstId(null), 650);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onCreatePost({
      authorId: user.id,
      authorName: user.fullName,
      authorHandle: `@${user.username}`,
      authorRole: user.role,
      verified: user.verified,
      verificationLabel: user.verificationLabel,
      initials: user.avatarInitials,
      avatarColor: user.avatarColor,
      university: user.university,
      country: user.country,
      category,
      title: title.trim() || undefined,
      mediaImage: mediaImage || undefined,
      content: content.trim(),
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      roleInProject: roleInProject.trim() || undefined,
      outcome: outcome.trim() || undefined,
      followingAuthor: true,
      feedBucket: ['for_you', 'following', 'global'],
    });
    setTitle('');
    setContent('');
    setSkillsText('');
    setRoleInProject('');
    setOutcome('');
    setComposerOpen(false);
    setToast('Shared to EduGram!');
    setTimeout(() => setToast(''), 2500);
  };

  const categoryMeta: Record<FeedPost['category'], { label: string; icon: React.ReactNode }> = {
    project: { label: 'Project Showcase', icon: <Briefcase className="w-3 h-3" /> },
    research: { label: 'Research', icon: <FlaskConical className="w-3 h-3" /> },
    achievement: { label: 'Achievement', icon: <Award className="w-3 h-3" /> },
    announcement: { label: 'Official Update', icon: <Megaphone className="w-3 h-3" /> },
    reel: { label: 'Reel', icon: <Sparkles className="w-3 h-3" /> },
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#0B1E3D] text-white px-4 py-2 text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* Instagram-Style Stories Bar */}
      <section aria-label="Campus Stories" className="m3-card p-3.5">
        <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-0.5">
          {/* Your Story Ring */}
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="m3-tap flex flex-col items-center gap-1.5 shrink-0 w-[68px] group"
          >
            <div className="relative p-[2.5px] rounded-full bg-slate-200">
              <Avatar
                src={user.avatarUrl}
                initials={user.avatarInitials}
                color={user.avatarColor}
                alt={user.fullName}
                className="w-14 h-14 text-sm border-2 border-white"
              />
              <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#1A73E8] border-2 border-white text-white flex items-center justify-center shadow-xs">
                <Plus className="w-3 h-3" />
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-700 truncate w-full text-center">
              Your Story
            </span>
          </button>

          {stories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => {
                setActiveStory(story);
                onMarkStoryViewed(story.id);
              }}
              className="m3-tap flex flex-col items-center gap-1.5 shrink-0 w-[68px] group"
            >
              <div
                className={`p-[2.5px] rounded-full ${
                  story.viewed
                    ? 'bg-slate-200'
                    : 'bg-gradient-to-tr from-[#1A73E8] via-[#0EA5E9] to-[#6366F1]'
                }`}
              >
                <div
                  className="w-14 h-14 rounded-full border-2 border-white flex items-center justify-center text-white font-bold text-sm shadow-xs"
                  style={{ backgroundColor: story.color }}
                >
                  {story.initials}
                </div>
              </div>
              <span className="text-[11px] font-medium text-slate-700 truncate w-full text-center group-hover:text-[#1A73E8]">
                {story.authorName.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Create Post + Material 3 Segmented Feed Filter */}
      <div className="m3-card p-3 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="m3-tap flex-1 flex items-center gap-2.5 text-left rounded-full bg-slate-100 hover:bg-slate-200/70 px-4 py-2 text-xs sm:text-sm text-slate-500 transition"
          >
            <ImagePlus className="w-4 h-4 text-[#1A73E8] shrink-0" />
            <span className="truncate">Share a photo, project showcase, or campus update...</span>
          </button>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="m3-tap rounded-full bg-[#1A73E8] text-white px-4 py-2 text-xs font-semibold hover:bg-[#1557B0] shrink-0"
          >
            Post
          </button>
        </div>

        <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
          {(
            [
              { id: 'for_you', label: 'For You' },
              { id: 'following', label: 'Following' },
              { id: 'global', label: 'Global' },
            ] as { id: FeedFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`m3-tap flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
                  active ? 'bg-[#D3E3FD] text-[#041E49]' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Instagram-Style Feed Posts */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="m3-card p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">No posts in your Following feed yet.</p>
            <p className="text-xs text-slate-500 mt-1">
              Switch to For You or Global to discover students, lecturers, and universities.
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => {
            const meta = categoryMeta[post.category];
            const commentsOpen = openCommentsId === post.id;
            return (
              <article key={post.id} className="m3-card overflow-hidden">
                {/* Instagram Post Header */}
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-[2px] rounded-full bg-gradient-to-tr from-[#1A73E8] to-[#0EA5E9] shrink-0">
                      <Avatar
                        initials={post.initials}
                        color={post.avatarColor}
                        alt={post.initials}
                        className="w-9 h-9 text-xs border-2 border-white"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-[#0F172A] truncate">
                          {post.authorName}
                        </span>
                        <RoleBadge
                          role={post.authorRole}
                          verified={post.verified}
                          label={post.verificationLabel}
                          compact
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {post.university} • {post.country}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {post.authorId !== user.id && (
                      <button
                        type="button"
                        onClick={() => onToggleFollow(post.id)}
                        className={`m3-tap inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          post.followingAuthor
                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            : 'text-[#1A73E8] hover:bg-blue-50'
                        }`}
                      >
                        {post.followingAuthor ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" /> Following
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" /> Follow
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="More options"
                      className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Edge-to-Edge Instagram Photo with Double-Tap Like */}
                {post.mediaImage && (
                  <div
                    onDoubleClick={() => handleDoubleTapLike(post)}
                    className="relative bg-slate-900 select-none cursor-pointer overflow-hidden"
                  >
                    <img
                      src={post.mediaImage}
                      alt={post.title || post.authorName}
                      loading="lazy"
                      className="w-full aspect-[4/3] max-h-[460px] object-cover"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/65 backdrop-blur-xs text-white text-[11px] font-semibold">
                      {meta.icon}
                      {meta.label}
                    </span>
                    {heartBurstId === post.id && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <Heart className="w-20 h-20 fill-white text-white drop-shadow-xl animate-ping" />
                      </div>
                    )}
                  </div>
                )}

                {/* Instagram Action Row */}
                <div className="px-4 pt-3 pb-1 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleLike(post.id)}
                      aria-label="Like post"
                      className="m3-tap p-1 -ml-1 text-slate-800 hover:text-rose-500 transition"
                    >
                      <Heart
                        className={`w-6 h-6 ${
                          post.liked ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenCommentsId(commentsOpen ? null : post.id)}
                      aria-label="Comment on post"
                      className="m3-tap p-1 text-slate-800 hover:text-[#1A73E8] transition"
                    >
                      <MessageCircle className="w-6 h-6" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setToast('Post link copied!');
                        setTimeout(() => setToast(''), 2000);
                      }}
                      aria-label="Share post"
                      className="m3-tap p-1 text-slate-800 hover:text-[#1A73E8] transition"
                    >
                      <Share2 className="w-6 h-6" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSave(post.id)}
                    aria-label="Save post"
                    className="m3-tap p-1 -mr-1 text-slate-800 hover:text-[#1A73E8] transition"
                  >
                    <Bookmark
                      className={`w-6 h-6 ${
                        post.saved ? 'fill-[#0B1E3D] text-[#0B1E3D]' : ''
                      }`}
                    />
                  </button>
                </div>

                {/* Likes Count + Caption + Project Proof */}
                <div className="px-4 pb-4 space-y-2">
                  <p className="text-xs font-bold text-[#0F172A]">
                    {post.likes.toLocaleString()} likes
                  </p>

                  <div className="text-sm text-slate-800 leading-relaxed">
                    <span className="font-bold text-[#0F172A] mr-1.5">
                      {post.authorHandle.replace('@', '')}
                    </span>
                    {post.title && <span className="font-semibold">{post.title} — </span>}
                    <span>{post.content}</span>
                  </div>

                  {(post.roleInProject || post.outcome) && (
                    <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-2.5 text-xs space-y-1">
                      {post.roleInProject && (
                        <p className="text-slate-700">
                          <span className="font-semibold">Role:</span> {post.roleInProject}
                        </p>
                      )}
                      {post.outcome && (
                        <p className="text-emerald-700 font-medium">
                          <span className="font-semibold text-slate-700">Outcome:</span> {post.outcome}
                        </p>
                      )}
                    </div>
                  )}

                  {post.skills && post.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.skills.map((skill) => (
                        <span
                          key={skill}
                          className="text-xs font-medium text-[#1A73E8]"
                        >
                          #{skill.replace(/\s+/g, '')}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Comments Preview / Drawer */}
                  {post.comments.length > 0 && !commentsOpen && (
                    <button
                      type="button"
                      onClick={() => setOpenCommentsId(post.id)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-700 block"
                    >
                      View all {post.comments.length} comment{post.comments.length > 1 ? 's' : ''}
                    </button>
                  )}

                  <p className="text-[10px] uppercase tracking-wide text-slate-400">
                    {post.timeAgo}
                  </p>

                  {commentsOpen && (
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      {post.comments.map((c) => (
                        <div key={c.id} className="flex items-start gap-2.5 bg-slate-50 rounded-2xl p-2.5">
                          <div className="w-7 h-7 rounded-full bg-[#1A73E8] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {c.initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800">{c.authorName}</span>
                              <span className="text-[10px] text-slate-400">{c.timeAgo}</span>
                            </div>
                            <p className="text-xs text-slate-700 mt-0.5">{c.text}</p>
                          </div>
                        </div>
                      ))}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!commentText.trim()) return;
                          onAddComment(post.id, commentText.trim());
                          setCommentText('');
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Add a comment..."
                          className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-[#1A73E8] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="m3-tap rounded-full bg-[#1A73E8] text-white p-2 hover:bg-[#1557B0]"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Story Viewer Modal */}
      {activeStory && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-[28px] bg-gradient-to-b from-[#0B1E3D] to-[#1A73E8] text-white p-6 shadow-2xl relative space-y-5">
            <button
              type="button"
              onClick={() => setActiveStory(null)}
              className="absolute right-4 top-4 rounded-full bg-white/15 hover:bg-white/25 p-1.5"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm border border-white/30"
                style={{ backgroundColor: activeStory.color }}
              >
                {activeStory.initials}
              </div>
              <div>
                <div className="font-bold text-sm">{activeStory.authorName}</div>
                <p className="text-xs text-blue-100">{activeStory.university}</p>
              </div>
            </div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold">
              {activeStory.tag}
            </span>
            <p className="text-base leading-relaxed font-medium">{activeStory.previewText}</p>
            <button
              type="button"
              onClick={() => setActiveStory(null)}
              className="w-full rounded-full bg-white text-[#0B1E3D] py-2.5 text-xs font-bold"
            >
              Close Story
            </button>
          </div>
        </div>
      )}

      {/* Instagram-Style Post Composer Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handlePublish}
            className="w-full sm:max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">New EduGram Post</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {mediaImage && (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200">
                <img
                  src={mediaImage}
                  alt="Post preview"
                  className="w-full h-44 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setMediaImage('')}
                  className="absolute top-2 right-2 rounded-full bg-slate-900/70 text-white p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <label className="m3-tap cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] text-[#1A73E8] px-3 py-1.5 text-xs font-semibold">
                <ImagePlus className="w-3.5 h-3.5" /> Upload Photo
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {mediaImage.startsWith('data:image/') && (
                <button
                  type="button"
                  disabled={analyzingImage}
                  onClick={async () => {
                    setAnalyzingImage(true);
                    try {
                      const { analysis } = await api.aiAnalyzeImage(mediaImage);
                      setContent((prev) => (prev ? `${prev}\n\n${analysis}` : analysis));
                    } catch {
                      // ignore error
                    } finally {
                      setAnalyzingImage(false);
                    }
                  }}
                  className="m3-tap inline-flex items-center gap-1.5 rounded-full bg-[#0B1E3D] text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                  {analyzingImage ? 'Analyzing...' : 'Gemini Vision Caption'}
                </button>
              )}
              {SAMPLE_COMPOSER_IMAGES.map((img) => (
                <button
                  key={img.label}
                  type="button"
                  onClick={() => setMediaImage(img.url)}
                  className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  {img.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {(['project', 'research', 'achievement', 'announcement'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize border transition ${
                    category === cat
                      ? 'bg-[#D3E3FD] border-[#1A73E8] text-[#041E49]'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline or project title (optional)"
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1A73E8] focus:outline-none"
            />

            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a caption about what you built, learned, or discovered..."
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1A73E8] focus:outline-none"
              required
            />

            {category === 'project' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={roleInProject}
                  onChange={(e) => setRoleInProject(e.target.value)}
                  placeholder="Your role (e.g. ML Lead)"
                  className="rounded-2xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#1A73E8] focus:outline-none"
                />
                <input
                  type="text"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="Measurable outcome"
                  className="rounded-2xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
            )}

            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Hashtags / skills (comma-separated, e.g. Python, React)"
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#1A73E8] focus:outline-none"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-full px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="m3-tap rounded-full bg-[#1A73E8] text-white px-5 py-2 text-xs font-semibold hover:bg-[#1557B0]"
              >
                Share Post
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
