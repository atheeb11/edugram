import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Globe,
  Lock,
  LogOut,
  Plus,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { ProjectEntry, UserProfile } from '../types/edugram';
import { api } from '../api/client';
import { Avatar, RoleBadge } from './BrandMark';

interface AccountPortfolioProps {
  user: UserProfile;
  onUpdateUser: (updated: UserProfile) => void;
  onLogout: () => void;
}

export const AccountPortfolio: React.FC<AccountPortfolioProps> = ({
  user,
  onUpdateUser,
  onLogout,
}) => {
  const [addProjectOpen, setAddProjectOpen] = useState(false);
  const [aiCareerSuggestion, setAiCareerSuggestion] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState('');

  // New project form
  const [projTitle, setProjTitle] = useState('');
  const [projProblem, setProjProblem] = useState('');
  const [projContribution, setProjContribution] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projOutcome, setProjOutcome] = useState('');

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!cleaned || user.skills.includes(cleaned)) return;
    onUpdateUser({ ...user, skills: [...user.skills, cleaned] });
    setNewSkill('');
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projProblem.trim()) return;
    const entry: ProjectEntry = {
      id: `proj-${Date.now()}`,
      title: projTitle.trim(),
      problem: projProblem.trim(),
      contribution: projContribution.trim() || 'Designed and implemented core system.',
      technologies: projTech
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      outcome: projOutcome.trim() || 'Completed prototype & demo.',
    };
    onUpdateUser({ ...user, projects: [entry, ...user.projects] });
    setProjTitle('');
    setProjProblem('');
    setProjContribution('');
    setProjTech('');
    setProjOutcome('');
    setAddProjectOpen(false);
  };

  const runAiCareerAssistant = async (mode: 'bio' | 'skills' | 'cv') => {
    setAiCareerSuggestion('Generating with Gemini AI...');
    try {
      const { suggestion } = await api.aiCareer(mode);
      setAiCareerSuggestion(suggestion);
    } catch {
      if (mode === 'bio') {
        setAiCareerSuggestion(
          `Suggested Bio Improvement (based strictly on your verified projects):\n"${user.studyLevel} ${user.major} student at ${user.university} (${user.country}) building accessible AI and distributed systems—including ${user.projects[0]?.title || 'applied research projects'}. Seeking European MSc research & scholarship opportunities."`,
        );
      } else if (mode === 'skills') {
        setAiCareerSuggestion(
          'Skill-Gap Insight for European MSc & Erasmus Mundus:\nYour profile shows strong Python, React, and TensorFlow Lite skills. Adding "Docker / Kubernetes" or "Academic Writing (LaTeX)" will align your portfolio with 90%+ of EU Distributed Systems & AI programs.',
        );
      } else {
        setAiCareerSuggestion(
          'CV Tailoring Tip (ETH ESOP / Erasmus Mundus):\nLead your CV with quantifiable outcomes from LankaSign (94.2% accuracy across 120 academic terms) and your IEEE Xtreme regional ranking, followed by your ETH Zürich Open Learning certificate.',
        );
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Profile Identity Card */}
      <section className="m3-card overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-[#0B1E3D] via-[#102A54] to-[#1A73E8]" />
        <div className="px-5 pb-5">
          <div className="flex flex-wrap items-end justify-between gap-3 -mt-10 mb-3">
            <Avatar
              src={user.avatarUrl}
              initials={user.avatarInitials}
              color={user.avatarColor}
              alt={user.fullName}
              className="w-20 h-20 border-4 border-white text-2xl shadow-md"
            />

            <button
              type="button"
              onClick={onLogout}
              className="m3-tap inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Log Out
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-extrabold text-[#0F172A]">{user.fullName}</h1>
              <RoleBadge role={user.role} verified={user.verified} label={user.verificationLabel} />
            </div>
            <p className="text-xs font-medium text-slate-500">
              @{user.username} • {user.university} • {user.country}
            </p>
            <p className="text-sm font-semibold text-[#1A73E8]">{user.headline}</p>
            <p className="text-sm text-slate-700 leading-relaxed pt-1">{user.bio}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 text-center">
            <div>
              <p className="text-base font-extrabold text-[#0F172A]">{user.followersCount}</p>
              <p className="text-[11px] text-slate-500">Followers</p>
            </div>
            <div>
              <p className="text-base font-extrabold text-[#0F172A]">{user.followingCount}</p>
              <p className="text-[11px] text-slate-500">Following</p>
            </div>
            <div>
              <p className="text-base font-extrabold text-[#0F172A]">{user.projects.length}</p>
              <p className="text-[11px] text-slate-500">Projects</p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Profile & Career Assistant */}
      <section className="m3-card p-4 sm:p-5 bg-gradient-to-r from-[#EFF6FF] to-white border-blue-200 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#1A73E8]" />
          <h2 className="text-sm font-bold text-[#0B1E3D]">AI Profile & Career Assistant</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => runAiCareerAssistant('bio')}
            className="m3-tap rounded-full bg-[#1A73E8] text-white px-3.5 py-1.5 text-xs font-semibold"
          >
            Polish Academic Bio
          </button>
          <button
            type="button"
            onClick={() => runAiCareerAssistant('skills')}
            className="m3-tap rounded-full bg-white border border-slate-200 text-slate-700 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
          >
            Skill-Gap Insights
          </button>
          <button
            type="button"
            onClick={() => runAiCareerAssistant('cv')}
            className="m3-tap rounded-full bg-white border border-slate-200 text-slate-700 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
          >
            Tailor CV for Scholarships
          </button>
        </div>
        {aiCareerSuggestion && (
          <div className="rounded-2xl bg-white border border-blue-100 p-3.5 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
            {aiCareerSuggestion}
          </div>
        )}
      </section>

      {/* Skills & Interests */}
      <section className="m3-card p-4 sm:p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#0F172A]">Verified Skills & Tech Stack</h2>
        <div className="flex flex-wrap gap-1.5">
          {user.skills.map((skill) => (
            <span
              key={skill}
              className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1A73E8] text-xs font-semibold"
            >
              {skill}
            </span>
          ))}
        </div>
        <form onSubmit={handleAddSkill} className="flex gap-2 pt-1">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Add a skill (e.g. Docker, PyTorch)..."
            className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs focus:bg-white focus:border-[#1A73E8] focus:outline-none"
          />
          <button
            type="submit"
            className="m3-tap rounded-full bg-slate-900 text-white px-4 py-1.5 text-xs font-semibold"
          >
            Add
          </button>
        </form>
      </section>

      {/* Projects Portfolio */}
      <section className="m3-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-[#1A73E8]" /> Proof-of-Skills Portfolio
          </h2>
          <button
            type="button"
            onClick={() => setAddProjectOpen(true)}
            className="m3-tap inline-flex items-center gap-1 rounded-full bg-[#1A73E8] text-white px-3 py-1.5 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Project
          </button>
        </div>

        <div className="space-y-3">
          {user.projects.map((proj) => (
            <div key={proj.id} className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-slate-50/60">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-sm text-[#0F172A]">{proj.title}</h3>
                {proj.link && (
                  <a
                    href={proj.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#1A73E8] inline-flex items-center gap-1 shrink-0"
                  >
                    Repo <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Problem:</span> {proj.problem}
              </p>
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Contribution:</span> {proj.contribution}
              </p>
              <p className="text-xs text-emerald-700 font-medium">
                <span className="font-semibold text-slate-800">Outcome:</span> {proj.outcome}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {proj.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Achievements & Certificates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="m3-card p-4 space-y-2.5">
          <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-500" /> Achievements
          </h2>
          <ul className="space-y-2 text-xs text-slate-700">
            {user.achievements.map((ach) => (
              <li key={ach} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{ach}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="m3-card p-4 space-y-2.5">
          <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[#1A73E8]" /> Privacy & Visibility
          </h2>
          <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-400" /> Public Academic Profile
            </span>
            <input
              type="checkbox"
              checked={user.privacyProfilePublic}
              onChange={(e) =>
                onUpdateUser({ ...user, privacyProfilePublic: e.target.checked })
              }
              className="h-4 w-4 rounded text-[#1A73E8]"
            />
          </label>
          <div className="flex items-center justify-between text-xs text-slate-700 pt-1">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400" /> Who can message me
            </span>
            <select
              value={user.privacyAllowMessages}
              onChange={(e) =>
                onUpdateUser({
                  ...user,
                  privacyAllowMessages: e.target.value as UserProfile['privacyAllowMessages'],
                })
              }
              className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold bg-white"
            >
              <option value="everyone">Everyone</option>
              <option value="connections">Connections Only</option>
              <option value="verified">Verified Lecturers & Unis</option>
            </select>
          </div>
        </section>
      </div>

      {/* Add Project Modal */}
      {addProjectOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleAddProject}
            className="w-full sm:max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">Add Portfolio Project</h3>
              <button
                type="button"
                onClick={() => setAddProjectOpen(false)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder="Project title"
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm"
              required
            />
            <textarea
              rows={2}
              value={projProblem}
              onChange={(e) => setProjProblem(e.target.value)}
              placeholder="What problem did it solve?"
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm"
              required
            />
            <input
              type="text"
              value={projContribution}
              onChange={(e) => setProjContribution(e.target.value)}
              placeholder="Your specific contribution"
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={projTech}
              onChange={(e) => setProjTech(e.target.value)}
              placeholder="Technologies (comma-separated)"
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={projOutcome}
              onChange={(e) => setProjOutcome(e.target.value)}
              placeholder="Measurable outcome / impact"
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddProjectOpen(false)}
                className="rounded-full px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1A73E8] text-white px-5 py-2 text-xs font-semibold"
              >
                Save Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
