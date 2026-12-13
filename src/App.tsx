import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Compass,
  Home,
  MessageSquare,
  Sparkles,
  User,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import {
  INITIAL_CONVERSATIONS,
  INITIAL_COURSES,
  INITIAL_NOTIFICATIONS,
  INITIAL_OPPORTUNITIES,
  INITIAL_POSTS,
  INITIAL_STORIES,
} from './data/mockData';
import {
  AppNotification,
  ApplicationStage,
  Conversation,
  Course,
  FeedPost,
  NavTab,
  Opportunity,
  StoryItem,
  UserProfile,
} from './types/edugram';
import { AuthScreen } from './components/AuthScreen';
import { Avatar, EduGramLogo, RoleBadge } from './components/BrandMark';
import { HomeFeed } from './components/HomeFeed';
import { OpportunitiesHub } from './components/OpportunitiesHub';
import { MessagesView } from './components/MessagesView';
import { CoursesView } from './components/CoursesView';
import { AccountPortfolio } from './components/AccountPortfolio';
import { NotificationsSheet } from './components/NotificationsSheet';
import { api, getAuthToken, setAuthToken } from './api/client';

const STORAGE_KEY = 'edugram_session_user_v1';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [stories, setStories] = useState<StoryItem[]>(INITIAL_STORIES);
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_POSTS);
  const [opportunities, setOpportunities] = useState<Opportunity[]>(INITIAL_OPPORTUNITIES);
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    try {
      if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
  }, [user]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const [meRes, feedRes, oppRes, msgRes, courseRes, notifRes] = await Promise.all([
          api.getMe(),
          api.getFeed(),
          api.getOpportunities(),
          api.getConversations(),
          api.getCourses(),
          api.getNotifications(),
        ]);
        if (cancelled) return;
        setUser(meRes.user);
        setStories(feedRes.stories);
        setPosts(feedRes.posts);
        setOpportunities(oppRes.opportunities);
        setConversations(msgRes.conversations);
        setCourses(courseRes.courses);
        setNotifications(notifRes.notifications);
      } catch {
        // Token invalid or backend unreachable; clear stale token if unauthorized
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  if (!user) {
    return (
      <AuthScreen
        onAuthenticated={(profile) => {
          setUser(profile);
          setActiveTab('home');
        }}
      />
    );
  }

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadMsgs = conversations.reduce((sum, c) => sum + c.unread, 0);

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'opportunities', label: 'Opportunities', icon: <Compass className="w-5 h-5" /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-5 h-5" />, badge: unreadMsgs },
    { id: 'courses', label: 'Courses', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'account', label: 'Account', icon: <User className="w-5 h-5" /> },
  ];

  // Handlers
  const handleToggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
          : p,
      ),
    );
    void api.toggleLike(postId).then(({ liked, likes }) => {
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, liked, likes } : p)));
    }).catch(() => {});
  };

  const handleToggleSave = (postId: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p)));
    void api.toggleSave(postId).catch(() => {});
  };

  const handleToggleFollow = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, followingAuthor: !p.followingAuthor } : p,
      ),
    );
    void api.toggleFollow(postId).catch(() => {});
  };

  const handleAddComment = (postId: string, text: string) => {
    const tempId = `c-${Date.now()}`;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: tempId,
                  authorName: user.fullName,
                  authorRole: user.role,
                  initials: user.avatarInitials,
                  text,
                  timeAgo: 'Just now',
                },
              ],
            }
          : p,
      ),
    );
    void api.addComment(postId, text).then(({ comment }) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.map((c) => (c.id === tempId ? comment : c)) }
            : p,
        ),
      );
    }).catch(() => {});
  };

  const handleCreatePost = (
    newPost: Omit<FeedPost, 'id' | 'likes' | 'liked' | 'saved' | 'comments' | 'timeAgo'>,
  ) => {
    const tempId = `post-${Date.now()}`;
    setPosts((prev) => [
      {
        ...newPost,
        id: tempId,
        likes: 0,
        liked: false,
        saved: false,
        comments: [],
        timeAgo: 'Just now',
      },
      ...prev,
    ]);
    void api.createPost(newPost).then(({ post }) => {
      if (post) {
        setPosts((prev) => prev.map((p) => (p.id === tempId ? post : p)));
      }
    }).catch(() => {});
  };

  const handleUpdateOppStage = (oppId: string, stage: ApplicationStage) => {
    setOpportunities((prev) => prev.map((o) => (o.id === oppId ? { ...o, stage } : o)));
    void api.updateOpportunityStage(oppId, stage).catch(() => {});
  };

  const handleSendMessage = (convId: string, text: string, isAiReply?: boolean) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c;
        const userMsg = {
          id: `m-${Date.now()}`,
          sender: 'me' as const,
          text,
          timestamp: nowTime,
        };
        return {
          ...c,
          unread: 0,
          lastTime: nowTime,
          messages: [...c.messages, userMsg],
        };
      }),
    );

    void api.sendMessage(convId, text, isAiReply).then(({ messages, lastTime }) => {
      const aiReplies = messages.filter((m) => m.sender === 'ai');
      if (aiReplies.length > 0) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? { ...c, unread: 0, lastTime, messages: [...c.messages, ...aiReplies] }
              : c,
          ),
        );
      }
    }).catch(() => {});
  };

  const handleToggleLesson = (courseId: string, lessonId: string) => {
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== courseId) return course;
        const lessons = course.lessons.map((l) =>
          l.id === lessonId ? { ...l, completed: !l.completed } : l,
        );
        const completedCount = lessons.filter((l) => l.completed).length;
        const progress = Math.round((completedCount / lessons.length) * 100);
        return { ...course, lessons, progress };
      }),
    );
    void api.toggleLesson(courseId, lessonId).then(({ course }) => {
      if (course) {
        setCourses((prev) => prev.map((c) => (c.id === courseId ? course : c)));
      }
      void api.getNotifications().then(({ notifications: nextNotifs }) => {
        setNotifications(nextNotifs);
      }).catch(() => {});
    }).catch(() => {});
  };

  const handleUpdateUser = (updated: UserProfile) => {
    setUser(updated);
    void api.updateProfile(updated).then(({ user: savedUser }) => {
      setUser(savedUser);
    }).catch(() => {});
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const trackedOpps = opportunities.filter((o) => o.stage !== 'none');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Android Material 3 Top App Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <EduGramLogo size="sm" showTagline />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('opportunities')}
              className="m3-tap hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] border border-blue-200 px-3.5 py-1.5 text-xs font-semibold text-[#1A73E8] hover:bg-[#D3E3FD]"
            >
              <Sparkles className="w-3.5 h-3.5" /> AI Opportunity Matcher
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              className="m3-tap relative rounded-full p-2.5 text-slate-700 hover:bg-slate-100 transition"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifs > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('account')}
              aria-label="Account profile"
              className="m3-tap rounded-full shadow-xs"
            >
              <Avatar
                src={user.avatarUrl}
                initials={user.avatarInitials}
                color={user.avatarColor}
                alt={user.fullName}
                className="w-9 h-9 text-xs"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Shell */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 md:pb-8 grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Tablet Rail / Desktop Navigation Drawer */}
        <aside className="hidden md:flex md:col-span-3 lg:col-span-3 flex-col gap-4">
          <nav aria-label="Primary navigation" className="m3-card p-3 space-y-1 sticky top-22">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`m3-tap w-full flex items-center justify-between gap-3 px-4 py-3 rounded-full text-sm font-semibold transition ${
                    active
                      ? 'bg-[#D3E3FD] text-[#041E49]'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#1A73E8] text-white text-[11px] font-bold">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}

            <div className="mt-4 pt-4 border-t border-slate-100 px-2 space-y-2">
              <div className="flex items-center gap-2.5">
                <Avatar
                  src={user.avatarUrl}
                  initials={user.avatarInitials}
                  color={user.avatarColor}
                  alt={user.fullName}
                  className="w-9 h-9 text-xs"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] truncate">{user.fullName}</p>
                  <RoleBadge role={user.role} verified={user.verified} compact />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 truncate">{user.university}</p>
            </div>
          </nav>
        </aside>

        {/* Center Main Content */}
        <main className="md:col-span-9 lg:col-span-6 min-w-0">
          {activeTab === 'home' && (
            <HomeFeed
              user={user}
              stories={stories}
              posts={posts}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onToggleFollow={handleToggleFollow}
              onAddComment={handleAddComment}
              onCreatePost={handleCreatePost}
              onMarkStoryViewed={(id) => {
                setStories((prev) => prev.map((s) => (s.id === id ? { ...s, viewed: true } : s)));
                void api.markStoryViewed(id).catch(() => {});
              }}
            />
          )}

          {activeTab === 'opportunities' && (
            <OpportunitiesHub
              user={user}
              opportunities={opportunities}
              onUpdateStage={handleUpdateOppStage}
            />
          )}

          {activeTab === 'messages' && (
            <MessagesView
              user={user}
              conversations={conversations}
              onSendMessage={handleSendMessage}
            />
          )}

          {activeTab === 'courses' && (
            <CoursesView
              user={user}
              courses={courses}
              onToggleLesson={handleToggleLesson}
            />
          )}

          {activeTab === 'account' && (
            <AccountPortfolio
              user={user}
              onUpdateUser={handleUpdateUser}
              onLogout={handleLogout}
            />
          )}
        </main>

        {/* Desktop Right Context Column */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4">
          <div className="sticky top-22 space-y-4">
            {/* Tracked Opportunities Widget */}
            <section className="m3-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Tracked Deadlines
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('opportunities')}
                  className="text-xs font-semibold text-[#1A73E8] hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="space-y-2.5">
                {trackedOpps.slice(0, 3).map((opp) => (
                  <div
                    key={opp.id}
                    className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1"
                  >
                    <p className="text-xs font-bold text-[#0F172A] line-clamp-1">{opp.title}</p>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-rose-600 font-semibold inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {opp.deadline}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1A73E8] font-semibold capitalize">
                        {opp.stage}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick AI Card */}
            <section className="rounded-[20px] bg-[#0B1E3D] text-white p-4 space-y-2.5 shadow-sm">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-300" />
                <h2 className="text-sm font-bold">EduGram AI Assistant</h2>
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                Ask for European Master’s scholarships, translate German/French lecturer messages, or polish your CV.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('messages')}
                className="m3-tap w-full rounded-full bg-[#1A73E8] hover:bg-blue-500 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                Open AI Chat <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </section>
          </div>
        </aside>
      </div>

      {/* Android Material 3 Bottom Navigation Bar (Mobile) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="m3-tap flex flex-col items-center justify-center gap-1 relative"
              >
                <div
                  className={`px-4 py-1 rounded-full transition relative ${
                    active ? 'bg-[#D3E3FD] text-[#041E49]' : 'text-slate-600'
                  }`}
                >
                  {item.icon}
                  {item.badge ? (
                    <span className="absolute -top-0.5 right-1 w-4 h-4 rounded-full bg-[#1A73E8] text-white text-[9px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span
                  className={`text-[10px] font-semibold leading-none ${
                    active ? 'text-[#041E49] font-bold' : 'text-slate-500'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Notifications Sheet */}
      <NotificationsSheet
        open={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={() => {
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          void api.markAllNotificationsRead().catch(() => {});
        }}
      />
    </div>
  );
}

export default App;
