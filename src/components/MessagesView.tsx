import React, { useState } from 'react';
import {
  ArrowLeft,
  Languages,
  Pin,
  Search,
  Send,
  Sparkles,
  FileText,
} from 'lucide-react';
import { Conversation, UserProfile } from '../types/edugram';
import { api } from '../api/client';
import { RoleBadge } from './BrandMark';

interface MessagesViewProps {
  user: UserProfile;
  conversations: Conversation[];
  onSendMessage: (convId: string, text: string, isAiReply?: boolean) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  user,
  conversations,
  onSendMessage,
}) => {
  const [selectedId, setSelectedId] = useState<string>(conversations[0]?.id || 'conv-ai');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [showTranslations, setShowTranslations] = useState<Record<string, boolean>>({});
  const [liveTranslations, setLiveTranslations] = useState<Record<string, string>>({});
  const [summaryText, setSummaryText] = useState<string | null>(null);

  const filteredConversations = conversations.filter((c) =>
    `${c.name} ${c.subtitle}`.toLowerCase().includes(search.toLowerCase()),
  );

  const activeConv = conversations.find((c) => c.id === selectedId) || conversations[0];

  const handleAiDraftTone = async (tone: 'concise' | 'polite' | 'formal') => {
    if (!activeConv) return;
    try {
      const { draft: generated } = await api.aiDraftReply(activeConv.id, tone);
      setDraft(generated);
      return;
    } catch {
      // fallback below
    }
    if (activeConv.id === 'conv-elena') {
      const drafts = {
        concise:
          'Thank you, Prof. Rostova! I would love to discuss the summer research internship. I am free Tuesday or Thursday afternoon CET.',
        polite:
          'Dear Prof. Dr. Rostova, thank you very much for reviewing my LankaSign project! I am very excited about your Federated Learning lab and would be delighted to schedule a brief call this week.',
        formal:
          'Dear Prof. Dr. Rostova, I appreciate your kind feedback on my TensorFlow Lite work. I am formally interested in the Summer Research Internship at TU Munich and am available for an interview at your convenience.',
      };
      setDraft(drafts[tone]);
    } else if (activeConv.isGroup) {
      const drafts = {
        concise: 'Count me in for the peer review swap! Uploading my SOP draft shortly.',
        polite: 'Thanks for sharing the checklist, Priya! Happy to exchange motivation letter feedback with everyone.',
        formal: 'Thank you for organizing the document checklist. I would be glad to participate in the peer review session.',
      };
      setDraft(drafts[tone]);
    } else {
      setDraft('Find fully funded Master\'s scholarships in Europe for an IT undergraduate from Sri Lanka.');
    }
  };

  const handleSummarize = async () => {
    if (!activeConv) return;
    setSummaryText('Summarizing with Gemini AI...');
    try {
      const { summary } = await api.aiSummarize(activeConv.id);
      setSummaryText(summary);
      return;
    } catch {
      // fallback below
    }
    if (activeConv.id === 'conv-elena') {
      setSummaryText(
        'Summary: Prof. Dr. Elena Rostova (TU Munich) praised your LankaSign TensorFlow Lite project and invited you to a brief chat about a Summer Research Internship. Next step: Reply with your availability.',
      );
    } else if (activeConv.isGroup) {
      setSummaryText(
        'Summary: Study group members Kenji and Priya are coordinating an Erasmus Mundus 2027 motivation letter peer-review swap and shared a transcript/MOI checklist.',
      );
    } else {
      setSummaryText(
        'Summary: EduGram AI Assistant is ready to help you match scholarships, draft emails, and organize study plans.',
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeConv) return;
    onSendMessage(activeConv.id, draft.trim(), activeConv.role === 'ai');
    setDraft('');
  };

  return (
    <div className="m3-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px] max-h-[75vh]">
      {/* Left Conversation List */}
      <aside
        className={`md:col-span-5 lg:col-span-4 border-r border-slate-200 flex flex-col bg-white ${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-3.5 border-b border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-[#0F172A]">Messages</h1>
            <span className="text-[11px] font-semibold text-[#1A73E8] bg-blue-50 px-2.5 py-0.5 rounded-full">
              AI Translate Ready
            </span>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats, lecturers, groups..."
              className="w-full rounded-full bg-slate-100 pl-9 pr-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/30"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredConversations.map((conv) => {
            const active = conv.id === activeConv?.id;
            const lastMsg = conv.messages[conv.messages.length - 1];
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  setSelectedId(conv.id);
                  setMobileShowThread(true);
                  setSummaryText(null);
                }}
                className={`w-full text-left p-3.5 flex items-start gap-3 transition ${
                  active ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                }`}
              >
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                  style={{ backgroundColor: conv.color }}
                >
                  {conv.role === 'ai' ? <Sparkles className="w-5 h-5" /> : conv.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-xs text-[#0F172A] truncate flex items-center gap-1">
                      {conv.name}
                      {conv.pinned && <Pin className="w-3 h-3 text-[#1A73E8] shrink-0" />}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">{conv.lastTime}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{conv.subtitle}</p>
                  {lastMsg && (
                    <p className="text-xs text-slate-600 truncate mt-1">{lastMsg.text}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Thread Pane */}
      <section
        className={`md:col-span-7 lg:col-span-8 flex flex-col bg-[#F8FAFC] ${
          mobileShowThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {activeConv && (
          <>
            {/* Thread Header */}
            <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to conversations"
                  className="md:hidden rounded-full p-1.5 hover:bg-slate-100"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                  style={{ backgroundColor: activeConv.color }}
                >
                  {activeConv.role === 'ai' ? <Sparkles className="w-4 h-4" /> : activeConv.initials}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-bold text-sm text-[#0F172A] truncate">{activeConv.name}</h2>
                    {(activeConv.role === 'lecturer' || activeConv.role === 'university') && (
                      <RoleBadge role={activeConv.role} verified={activeConv.verified} compact />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{activeConv.subtitle}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSummarize}
                className="m3-tap inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shrink-0"
              >
                <FileText className="w-3.5 h-3.5 text-[#1A73E8]" />
                Summarize
              </button>
            </div>

            {/* AI Summary Banner */}
            {summaryText && (
              <div className="mx-4 mt-3 rounded-2xl bg-[#EFF6FF] border border-blue-200 p-3 text-xs text-[#0B1E3D] flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-[#1A73E8] shrink-0 mt-0.5" />
                  <span>{summaryText}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSummaryText(null)}
                  className="text-[11px] font-bold text-[#1A73E8]"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Messages List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {activeConv.messages.map((msg) => {
                const isMe = msg.sender === 'me';
                const translatedVisible = showTranslations[msg.id];
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    {!isMe && msg.senderName && (
                      <span className="text-[10px] font-semibold text-slate-500 mb-1 px-1">
                        {msg.senderName}
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed shadow-xs ${
                        isMe
                          ? 'bg-[#1A73E8] text-white rounded-br-sm'
                          : msg.sender === 'ai'
                            ? 'bg-white border border-blue-200 text-slate-800 rounded-bl-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>

                      {!isMe && (msg.translatedText || msg.sender === 'them') && (
                        <div className="mt-2 pt-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextOpen = !translatedVisible;
                              setShowTranslations((prev) => ({ ...prev, [msg.id]: nextOpen }));
                              if (nextOpen && !msg.translatedText && !liveTranslations[msg.id]) {
                                try {
                                  const { translatedText } = await api.aiTranslate(msg.text, 'English');
                                  setLiveTranslations((prev) => ({ ...prev, [msg.id]: translatedText }));
                                } catch {
                                  setLiveTranslations((prev) => ({ ...prev, [msg.id]: msg.text }));
                                }
                              }
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A73E8] hover:underline"
                          >
                            <Languages className="w-3.5 h-3.5" />
                            {translatedVisible
                              ? `Hide Translation${msg.originalLang ? ` (Original: ${msg.originalLang})` : ''}`
                              : msg.originalLang
                                ? `Translate from ${msg.originalLang}`
                                : 'Translate with Gemini'}
                          </button>
                          {translatedVisible && (
                            <p className="mt-1.5 text-xs text-slate-700 bg-blue-50/70 rounded-xl p-2 border border-blue-100">
                              {msg.translatedText || liveTranslations[msg.id] || 'Translating with Gemini AI...'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
                  </div>
                );
              })}
            </div>

            {/* AI Reply Tone Chips + Input */}
            <div className="bg-white border-t border-slate-200 p-3 space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 shrink-0">
                  <Sparkles className="w-3 h-3 text-[#1A73E8]" /> AI Draft:
                </span>
                {(['concise', 'polite', 'formal'] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => handleAiDraftTone(tone)}
                    className="m3-tap rounded-full bg-slate-100 hover:bg-[#D3E3FD] hover:text-[#041E49] px-2.5 py-1 text-[11px] font-semibold capitalize text-slate-700 shrink-0 transition"
                  >
                    {tone}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activeConv.name} as ${user.fullName.split(' ')[0]}...`}
                  className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs sm:text-sm focus:border-[#1A73E8] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="m3-tap rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white p-2.5 shadow-xs"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
