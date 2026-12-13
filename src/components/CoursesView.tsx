import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  X,
} from 'lucide-react';
import { Course, UserProfile } from '../types/edugram';
import { api } from '../api/client';
import { RoleBadge } from './BrandMark';

interface CoursesViewProps {
  user: UserProfile;
  courses: Course[];
  onToggleLesson: (courseId: string, lessonId: string) => void;
}

export const CoursesView: React.FC<CoursesViewProps> = ({
  user,
  courses,
  onToggleLesson,
}) => {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [studyLevel, setStudyLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [studyTopic, setStudyTopic] = useState('Raft Consensus & Leader Election');
  const [aiStudyOutput, setAiStudyOutput] = useState<string | null>(null);
  const [certCourse, setCertCourse] = useState<Course | null>(null);

  const liveSelected = courses.find((c) => c.id === selectedCourse?.id) || null;

  const generateStudyAid = async (mode: 'explain' | 'flashcard' | 'plan') => {
    setAiStudyOutput('Generating with Gemini AI...');
    try {
      const { output } = await api.aiStudy(mode, studyLevel, studyTopic);
      setAiStudyOutput(output);
    } catch {
      if (mode === 'explain') {
        setAiStudyOutput(
          `[${studyLevel} Explanation — ${studyTopic}]\n` +
            (studyLevel === 'Beginner'
              ? 'Think of Raft like a student council election: one leader coordinates all notes, and if the leader goes silent, a member steps up to ask for votes so everyone stays in sync.'
              : studyLevel === 'Intermediate'
                ? 'Raft separates consensus into Leader Election, Log Replication, and Safety. Followers wait for AppendEntries heartbeats; if an election timeout expires, a follower increments its term and requests votes.'
                : 'Raft guarantees Election Safety and Log Matching via monotonic term numbers and up-to-date log checks during RequestVote RPCs, preventing stale leaders from committing entries.'),
        );
      } else if (mode === 'flashcard') {
        setAiStudyOutput(
          `Flashcard — ${studyTopic}\nQ: What prevents two leaders from being elected in the same Raft term?\nA: Each server votes for at most one candidate per term, and a candidate must win a strict majority (N/2 + 1) of votes.`,
        );
      } else {
        setAiStudyOutput(
          `7-Day Study Plan (${studyTopic}):\n• Days 1–2: Watch Lesson 1 & trace election timeouts.\n• Days 3–4: Complete Lesson 2 & 3 + practice quiz.\n• Days 5–7: Build a mini key-value store simulation for your EduGram portfolio.`,
        );
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* AI Study Assistant Banner */}
      <section className="m3-card p-4 sm:p-5 bg-gradient-to-r from-[#EFF6FF] to-white border-blue-200 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-[#1A73E8] text-white">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h1 className="text-base font-bold text-[#0B1E3D]">AI Study Assistant</h1>
              <p className="text-xs text-slate-600">
                Explain concepts at your level, create flashcards, or build a study plan.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setStudyLevel(lvl)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  studyLevel === lvl
                    ? 'bg-[#1A73E8] text-white'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={studyTopic}
            onChange={(e) => setStudyTopic(e.target.value)}
            placeholder="Topic or note concept..."
            className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm focus:border-[#1A73E8] focus:outline-none"
          />
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => generateStudyAid('explain')}
              className="m3-tap rounded-full bg-[#1A73E8] text-white px-3.5 py-2 text-xs font-semibold"
            >
              Explain
            </button>
            <button
              type="button"
              onClick={() => generateStudyAid('flashcard')}
              className="m3-tap rounded-full bg-white border border-slate-200 text-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50"
            >
              Flashcard
            </button>
            <button
              type="button"
              onClick={() => generateStudyAid('plan')}
              className="m3-tap rounded-full bg-white border border-slate-200 text-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50"
            >
              Study Plan
            </button>
          </div>
        </div>

        {aiStudyOutput && (
          <div className="rounded-2xl bg-white border border-blue-100 p-3.5 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
            {aiStudyOutput}
          </div>
        )}
      </section>

      {/* Course Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.map((course) => (
          <article key={course.id} className="m3-card p-4 sm:p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                  {course.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  {course.price}
                </span>
              </div>

              <h2 className="text-base font-bold text-[#0F172A] leading-snug">{course.title}</h2>
              <p className="text-xs text-slate-600">{course.provider}</p>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>{course.instructor}</span>
                <RoleBadge role="lecturer" verified={course.instructorVerified} compact />
              </div>

              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {course.duration}
                </span>
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" /> {course.level}
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">Progress</span>
                  <span className="text-[#1A73E8]">{course.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#1A73E8] rounded-full transition-all duration-300"
                    style={{ width: `${course.progress}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCourse(course);
                    setQuizAnswer(null);
                  }}
                  className="m3-tap flex-1 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white py-2 text-xs font-semibold"
                >
                  {course.progress === 100 ? 'Review Lessons & Quiz' : 'Continue Learning'}
                </button>
                {course.progress === 100 && course.certificateAvailable && (
                  <button
                    type="button"
                    onClick={() => setCertCourse(course)}
                    className="m3-tap inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 text-xs font-semibold"
                  >
                    <Award className="w-3.5 h-3.5" /> Certificate
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Lesson & Quiz Modal */}
      {liveSelected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-xl bg-white rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold text-[#1A73E8] uppercase">
                  {liveSelected.provider}
                </span>
                <h2 className="text-lg font-bold text-[#0F172A]">{liveSelected.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Lessons (tap to toggle completion)</p>
              {liveSelected.lessons.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => onToggleLesson(liveSelected.id, lesson.id)}
                  className="w-full flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3 text-left hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-2.5">
                    {lesson.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={`text-xs font-medium ${lesson.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                      {lesson.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">{lesson.duration}</span>
                </button>
              ))}
            </div>

            {/* Interactive Quiz */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
              <p className="text-xs font-bold text-[#0B1E3D]">Quick Knowledge Check</p>
              <p className="text-xs text-slate-800 font-medium">{liveSelected.quizQuestion.question}</p>
              <div className="space-y-1.5">
                {liveSelected.quizQuestion.options.map((opt, idx) => {
                  const chosen = quizAnswer === idx;
                  const correct = idx === liveSelected.quizQuestion.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuizAnswer(idx)}
                      className={`w-full text-left rounded-xl border p-2.5 text-xs transition ${
                        quizAnswer === null
                          ? 'bg-white border-slate-200 hover:border-[#1A73E8]'
                          : correct
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold'
                            : chosen
                              ? 'bg-rose-50 border-rose-300 text-rose-800'
                              : 'bg-white border-slate-200 opacity-70'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizAnswer !== null && (
                <p className="text-[11px] text-slate-700 bg-white rounded-xl p-2.5 border border-slate-200">
                  {liveSelected.quizQuestion.explanation}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Certificate Modal */}
      {certCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-3 shadow-2xl">
            <div className="relative rounded-xl border-2 border-[#0B1E3D] p-1">
              <div className="rounded-lg border border-amber-400/80 bg-gradient-to-b from-slate-50/70 via-white to-blue-50/30 px-6 py-7 text-center space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <img
                      src="/edugram-logo.jpg"
                      alt="EduGram"
                      className="w-7 h-7 rounded-md object-cover border border-slate-200"
                    />
                    <span className="text-xs font-extrabold tracking-tight text-[#0B1E3D]">
                      Edu<span className="text-[#1A73E8]">Gram</span>
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3 h-3" /> Verified Credential
                  </span>
                </div>

                <div className="space-y-1 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#1A73E8]">
                    Certificate of Completion
                  </p>
                  <p className="text-[11px] text-slate-500">This is to proudly certify that</p>
                </div>

                <h3 className="text-2xl font-serif font-bold tracking-tight text-[#0B1E3D] border-b border-amber-300/70 inline-block px-6 pb-1">
                  {user.fullName}
                </h3>

                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  has successfully completed all required coursework, practical assessments, and
                  academic evaluations for
                </p>

                <div className="rounded-xl bg-[#0B1E3D]/[0.03] border border-slate-200/80 px-4 py-3">
                  <p className="text-sm font-bold text-[#0F172A]">{certCourse.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Offered by <span className="font-semibold text-slate-700">{certCourse.provider}</span>
                  </p>
                </div>

                <div className="grid grid-cols-3 items-end gap-2 pt-3 border-t border-slate-200 text-[10px] text-slate-500">
                  <div className="text-left">
                    <p className="font-semibold text-slate-700">Dec 13, 2026</p>
                    <p className="text-[9px] uppercase tracking-wider">Date Issued</p>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="w-9 h-9 rounded-full bg-amber-50 border border-amber-300 flex items-center justify-center text-amber-600 shadow-xs">
                      <Award className="w-5 h-5" />
                    </div>
                    <span className="text-[9px] font-semibold text-amber-700 mt-0.5">Official Seal</span>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold text-slate-700">
                      EG-{certCourse.id.toUpperCase()}
                    </p>
                    <p className="text-[9px] uppercase tracking-wider">Credential ID</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="m3-tap flex-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 py-2.5 text-xs font-semibold transition"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setCertCourse(null)}
                className="m3-tap flex-1 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white py-2.5 text-xs font-semibold transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
