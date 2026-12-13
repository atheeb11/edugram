import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Filter,
  Globe,
  MapPin,
  Search,
  Sparkles,
  AlertTriangle,
  X,
} from 'lucide-react';
import { ApplicationStage, Opportunity, OpportunityCategory, UserProfile } from '../types/edugram';
import { api } from '../api/client';

interface OpportunitiesHubProps {
  user: UserProfile;
  opportunities: Opportunity[];
  onUpdateStage: (oppId: string, stage: ApplicationStage) => void;
}

const STAGE_LABELS: Record<ApplicationStage, { label: string; color: string }> = {
  none: { label: 'Track', color: 'bg-slate-100 text-slate-700' },
  saved: { label: 'Saved', color: 'bg-blue-50 text-blue-700' },
  preparing: { label: 'Preparing Docs', color: 'bg-amber-50 text-amber-800' },
  applied: { label: 'Applied', color: 'bg-emerald-50 text-emerald-700' },
  interview: { label: 'Interview', color: 'bg-violet-50 text-violet-700' },
};

export const OpportunitiesHub: React.FC<OpportunitiesHubProps> = ({
  user,
  opportunities,
  onUpdateStage,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [aiQuery, setAiQuery] = useState('');
  const [aiParsedSummary, setAiParsedSummary] = useState<{
    region?: string;
    studyLevel?: string;
    fundingType?: string;
    keywords: string[];
  } | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<'all' | OpportunityCategory>('all');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [fundingFilter, setFundingFilter] = useState<string>('All');
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);

  const handleAiMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiQuery.trim();
    if (!q) {
      setAiParsedSummary(null);
      return;
    }

    try {
      const { parsed } = await api.aiOpportunitiesMatch(q);
      if (parsed) {
        if (parsed.region) setRegionFilter(parsed.region);
        if (parsed.fundingType) setFundingFilter(parsed.fundingType);
        if (parsed.category) setCategoryFilter(parsed.category as OpportunityCategory);
        setAiParsedSummary({
          region: parsed.region,
          studyLevel: parsed.studyLevel,
          fundingType: parsed.fundingType,
          keywords: parsed.keywords || [],
        });
        return;
      }
    } catch {
      // fallback to local matching if offline
    }

    const lower = q.toLowerCase();
    const region = lower.includes('europe') || lower.includes('germany') || lower.includes('switzerland')
      ? 'Europe'
      : lower.includes('global') || lower.includes('remote')
        ? 'Global'
        : undefined;
    const studyLevel = lower.includes('master') || lower.includes('msc')
      ? 'Masters'
      : lower.includes('undergrad') || lower.includes('bachelor')
        ? 'Undergraduate'
        : lower.includes('phd')
          ? 'PhD'
          : undefined;
    const fundingType = lower.includes('fully funded') || lower.includes('full')
      ? 'Fully Funded'
      : lower.includes('paid')
        ? 'Paid'
        : undefined;
    const keywords: string[] = [];
    if (lower.includes('it') || lower.includes('computer') || lower.includes('ai')) keywords.push('IT / CS');
    if (lower.includes('sri lanka')) keywords.push('Sri Lanka Eligible');
    if (lower.includes('scholarship')) keywords.push('Scholarship');
    if (region) setRegionFilter(region);
    if (fundingType) setFundingFilter(fundingType);
    if (lower.includes('scholarship')) setCategoryFilter('scholarship');
    setAiParsedSummary({ region, studyLevel, fundingType, keywords });
  };

  const filtered = useMemo(() => {
    return opportunities.filter((opp) => {
      if (categoryFilter !== 'all' && opp.category !== categoryFilter) return false;
      if (regionFilter !== 'All' && opp.region !== regionFilter) return false;
      if (fundingFilter !== 'All' && opp.fundingType !== fundingFilter) return false;
      if (aiParsedSummary?.studyLevel && opp.studyLevel !== aiParsedSummary.studyLevel && opp.studyLevel !== 'Any') {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${opp.title} ${opp.organization} ${opp.country} ${opp.major} ${opp.requiredSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, categoryFilter, regionFilter, fundingFilter, aiParsedSummary, searchQuery]);

  const computeMatch = (opp: Opportunity) => {
    const userSkillsLower = user.skills.map((s) => s.toLowerCase());
    const matchedSkills = opp.requiredSkills.filter((req) =>
      userSkillsLower.some((us) => req.toLowerCase().includes(us) || us.includes(req.toLowerCase())),
    );
    const missingSkills = opp.requiredSkills.filter((req) => !matchedSkills.includes(req));
    return { matchedSkills, missingSkills };
  };

  return (
    <div className="space-y-4">
      {/* AI Natural-Language Opportunity Matcher */}
      <section className="rounded-[24px] bg-gradient-to-br from-[#0B1E3D] via-[#102A54] to-[#1A73E8] text-white p-5 shadow-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-white/15">
              <Sparkles className="w-4 h-4 text-blue-200" />
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight">EduGram AI Opportunity Matcher</h1>
              <p className="text-[11px] text-blue-100">
                Describe your background & goal — grounded in verified sources, never fabricated.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAiMatch} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder='e.g. "I am an IT undergraduate from Sri Lanka looking for fully funded masters scholarships in Europe"'
            className="flex-1 rounded-full bg-white/95 text-slate-900 placeholder:text-slate-400 px-4 py-2.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
          <button
            type="submit"
            className="m3-tap rounded-full bg-white text-[#0B1E3D] font-bold text-xs sm:text-sm px-5 py-2.5 hover:bg-blue-50 shrink-0"
          >
            Match Me
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-blue-200">Try:</span>
          <button
            type="button"
            onClick={() =>
              setAiQuery("I am an IT undergraduate from Sri Lanka looking for fully funded master's scholarships in Europe.")
            }
            className="rounded-full bg-white/15 hover:bg-white/25 px-2.5 py-1 transition text-left"
          >
            "IT undergrad from Sri Lanka → Funded Europe MSc"
          </button>
          {aiParsedSummary && (
            <button
              type="button"
              onClick={() => {
                setAiQuery('');
                setAiParsedSummary(null);
                setCategoryFilter('all');
                setRegionFilter('All');
                setFundingFilter('All');
              }}
              className="rounded-full bg-rose-500/80 hover:bg-rose-500 px-2.5 py-1 font-semibold"
            >
              Reset AI Filters
            </button>
          )}
        </div>

        {aiParsedSummary && (
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-xs space-y-1">
            <p className="font-semibold text-blue-100">Extracted Structured Filters:</p>
            <div className="flex flex-wrap gap-1.5">
              {aiParsedSummary.region && (
                <span className="px-2 py-0.5 rounded-full bg-white/20">Region: {aiParsedSummary.region}</span>
              )}
              {aiParsedSummary.studyLevel && (
                <span className="px-2 py-0.5 rounded-full bg-white/20">Level: {aiParsedSummary.studyLevel}</span>
              )}
              {aiParsedSummary.fundingType && (
                <span className="px-2 py-0.5 rounded-full bg-white/20">Funding: {aiParsedSummary.fundingType}</span>
              )}
              {aiParsedSummary.keywords.map((k) => (
                <span key={k} className="px-2 py-0.5 rounded-full bg-white/20">{k}</span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Search & Filter Chips */}
      <div className="m3-card p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scholarships, internships, hackathons, skills..."
              className="w-full rounded-full bg-slate-100 pl-9 pr-4 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/30"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              aria-label="Filter by region"
              className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="All">All Regions</option>
              <option value="Europe">Europe</option>
              <option value="Asia">Asia</option>
              <option value="Global">Global</option>
            </select>
            <select
              value={fundingFilter}
              onChange={(e) => setFundingFilter(e.target.value)}
              aria-label="Filter by funding"
              className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="All">All Funding</option>
              <option value="Fully Funded">Fully Funded</option>
              <option value="Paid">Paid</option>
              <option value="Prize Pool">Prize Pool</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {(
            ['all', 'scholarship', 'internship', 'hackathon', 'fellowship', 'job', 'competition'] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`m3-tap rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize shrink-0 transition ${
                categoryFilter === cat
                  ? 'bg-[#D3E3FD] text-[#041E49]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? 'All Opportunities' : `${cat}s`}
            </button>
          ))}
        </div>
      </div>

      {/* Opportunity Cards */}
      <div className="grid grid-cols-1 gap-3.5">
        {filtered.map((opp) => {
          const { matchedSkills, missingSkills } = computeMatch(opp);
          const stageMeta = STAGE_LABELS[opp.stage];
          return (
            <article key={opp.id} className="m3-card p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1A73E8] text-[11px] font-bold uppercase">
                      {opp.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                      {opp.fundingType}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                      {opp.studyLevel}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#0F172A] leading-snug">{opp.title}</h2>
                  <p className="text-xs font-medium text-slate-600">{opp.organization}</p>
                </div>

                <select
                  value={opp.stage}
                  onChange={(e) => onUpdateStage(opp.id, e.target.value as ApplicationStage)}
                  aria-label="Application tracking stage"
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold border border-slate-200 cursor-pointer shrink-0 ${stageMeta.color}`}
                >
                  <option value="none">Track</option>
                  <option value="saved">Saved</option>
                  <option value="preparing">Preparing Docs</option>
                  <option value="applied">Applied</option>
                  <option value="interview">Interview</option>
                </select>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{opp.summary}</p>

              {/* Smart Match Explanation */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#0B1E3D]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    Profile Match: {matchedSkills.length}/{opp.requiredSkills.length} key skills aligned
                    {matchedSkills.length > 0 ? ` (${matchedSkills.join(', ')})` : ''}
                  </span>
                </div>
                {missingSkills.length > 0 && (
                  <div className="flex items-start gap-1.5 text-amber-800">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>Needs verification / preparation: {missingSkills.join(', ')}</span>
                  </div>
                )}
              </div>

              {/* Footer Metadata & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {opp.country} ({opp.workMode})
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                    <Calendar className="w-3.5 h-3.5" /> Deadline: {opp.deadline}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateStage(opp.id, opp.stage === 'none' ? 'saved' : 'none')
                    }
                    className="m3-tap inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${opp.stage !== 'none' ? 'fill-[#1A73E8] text-[#1A73E8]' : ''}`}
                    />
                    {opp.stage !== 'none' ? 'Saved' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOpp(opp)}
                    className="m3-tap rounded-full bg-[#1A73E8] text-white px-3.5 py-1.5 font-semibold hover:bg-[#1557B0]"
                  >
                    Eligibility & Source
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Opportunity Detail Modal */}
      {selectedOpp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-xl bg-white rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-[#1A73E8]">
                  {selectedOpp.category} • {selectedOpp.fundingType}
                </span>
                <h2 className="text-lg font-bold text-[#0F172A] mt-0.5">{selectedOpp.title}</h2>
                <p className="text-xs text-slate-500">{selectedOpp.organization}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
              <p className="font-bold text-slate-800">Eligibility Criteria</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {selectedOpp.eligibility.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-3.5 space-y-2 text-xs">
              <p className="font-bold text-[#0B1E3D]">Required Documents Checklist</p>
              <ul className="space-y-1.5 text-slate-700">
                {selectedOpp.requiredDocuments.map((doc) => (
                  <li key={doc} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1A73E8] shrink-0" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3 text-xs">
              <div>
                <p className="font-semibold text-slate-700 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#1A73E8]" /> Source: {selectedOpp.sourceName}
                </p>
                <p className="text-[11px] text-slate-500">Last verified: {selectedOpp.lastChecked}</p>
              </div>
              <a
                href={selectedOpp.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="m3-tap inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] text-white px-4 py-2 font-semibold hover:bg-[#1557B0]"
              >
                Official Portal <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
