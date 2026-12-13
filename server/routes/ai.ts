import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../auth';
import { getConversationsForUser, getOpportunitiesForUser, getUserById } from '../db';
import {
  analyzeGeminiImage,
  cosineSimilarity,
  embedGeminiText,
  generateGeminiJson,
  generateGeminiText,
} from '../gemini';

export const aiRouter = Router();
aiRouter.use(requireAuth);

aiRouter.post('/career', async (req: AuthenticatedRequest, res) => {
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const { mode } = req.body as { mode?: 'bio' | 'skills' | 'cv' };
  const profileContext = JSON.stringify({
    fullName: user.fullName,
    role: user.role,
    country: user.country,
    university: user.university,
    major: user.major,
    studyLevel: user.studyLevel,
    skills: user.skills,
    projects: user.projects.map((p) => ({ title: p.title, outcome: p.outcome, technologies: p.technologies })),
    achievements: user.achievements,
    certificates: user.certificates,
  });

  const modePrompt =
    mode === 'bio'
      ? 'Write a concise, high-impact academic bio (2-3 sentences) strictly grounded in their verified projects and study level.'
      : mode === 'skills'
        ? 'Provide a brief, actionable Skill-Gap Insight comparing their current skills to competitive European MSc & international scholarship requirements.'
        : 'Give 2-3 specific CV tailoring tips for ETH ESOP / Erasmus Mundus using their exact projects, achievements, and certificates.';

  const gemini = await generateGeminiText({
    systemInstruction:
      'You are EduGram AI Career Assistant. Only reference facts present in the user profile JSON. Keep responses concise, structured, and encouraging.',
    prompt: `User Profile:\n${profileContext}\n\nTask: ${modePrompt}`,
  });

  if (gemini) {
    res.json({ suggestion: gemini.text, poweredBy: gemini.model });
    return;
  }

  let suggestion = '';
  if (mode === 'bio') {
    suggestion = `Suggested Bio Improvement (based strictly on your verified projects):\n"${user.studyLevel} ${user.major} student at ${user.university} (${user.country}) building accessible AI and distributed systems—including ${user.projects[0]?.title || 'applied research projects'}. Seeking European MSc research & scholarship opportunities."`;
  } else if (mode === 'skills') {
    const topSkills = user.skills.slice(0, 3).join(', ') || 'your core stack';
    suggestion = `Skill-Gap Insight for European MSc & Erasmus Mundus:\nYour profile shows strong ${topSkills} skills. Adding "Docker / Kubernetes" or "Academic Writing (LaTeX)" will align your portfolio with 90%+ of EU Distributed Systems & AI programs.`;
  } else {
    const topProj = user.projects[0]?.title || 'your flagship project';
    const topCert = user.certificates[0]?.title || 'your verified coursework';
    suggestion = `CV Tailoring Tip (ETH ESOP / Erasmus Mundus):\nLead your CV with quantifiable outcomes from ${topProj} and your achievements, followed by ${topCert}.`;
  }

  res.json({ suggestion, poweredBy: 'fallback' });
});

aiRouter.post('/study', async (req: AuthenticatedRequest, res) => {
  const { mode, level, topic } = req.body as {
    mode?: 'explain' | 'flashcard' | 'plan';
    level?: 'Beginner' | 'Intermediate' | 'Advanced';
    topic?: string;
  };

  const studyLevel = level || 'Intermediate';
  const studyTopic = topic?.trim() || 'Distributed Consensus';

  const modeTask =
    mode === 'explain'
      ? `Explain "${studyTopic}" at a ${studyLevel} university level in 3-5 clear sentences.`
      : mode === 'flashcard'
        ? `Create 1 high-yield Q&A study flashcard for "${studyTopic}" at a ${studyLevel} level.`
        : `Create a concise 7-day study plan for "${studyTopic}" tailored to a ${studyLevel} learner.`;

  const gemini = await generateGeminiText({
    systemInstruction:
      'You are EduGram AI Study Assistant. Provide clear, accurate, concise academic explanations and study aids.',
    prompt: modeTask,
  });

  if (gemini) {
    res.json({ output: gemini.text, poweredBy: gemini.model });
    return;
  }

  let output = '';
  if (mode === 'explain') {
    output =
      `[${studyLevel} Explanation — ${studyTopic}]\n` +
      (studyLevel === 'Beginner'
        ? `Think of ${studyTopic} like a student council election: one leader coordinates all notes, and if the leader goes silent, a member steps up to ask for votes so everyone stays in sync.`
        : studyLevel === 'Intermediate'
          ? `${studyTopic} separates consensus into Leader Election, Log Replication, and Safety. Followers wait for AppendEntries heartbeats; if an election timeout expires, a follower increments its term and requests votes.`
          : `${studyTopic} guarantees Election Safety and Log Matching via monotonic term numbers and up-to-date log checks during RequestVote RPCs, preventing stale leaders from committing entries.`);
  } else if (mode === 'flashcard') {
    output = `Flashcard — ${studyTopic}\nQ: What prevents two leaders from being elected in the same Raft term?\nA: Each server votes for at most one candidate per term, and a candidate must win a strict majority (N/2 + 1) of votes.`;
  } else {
    output = `7-Day Study Plan (${studyTopic}):\n• Days 1–2: Watch Lesson 1 & trace core mechanics.\n• Days 3–4: Complete remaining lessons + practice quiz.\n• Days 5–7: Build a mini simulation for your EduGram portfolio.`;
  }

  res.json({ output, poweredBy: 'fallback' });
});

aiRouter.post('/opportunities-match', async (req: AuthenticatedRequest, res) => {
  const { query } = req.body as { query?: string };
  const q = (query || '').trim();
  const opportunities = getOpportunitiesForUser(req.userId!);

  if (!q) {
    res.json({ parsed: null, opportunities, poweredBy: 'none' });
    return;
  }

  type ParsedFilters = {
    region?: 'Europe' | 'Asia' | 'Global' | null;
    studyLevel?: 'Undergraduate' | 'Masters' | 'PhD' | 'Any' | null;
    fundingType?: 'Fully Funded' | 'Partial Funding' | 'Paid' | 'Prize Pool' | null;
    category?: 'scholarship' | 'internship' | 'job' | 'hackathon' | 'competition' | 'fellowship' | null;
    keywords?: string[];
  };

  const geminiParsed = await generateGeminiJson<ParsedFilters>({
    systemInstruction:
      'Extract structured search filters from the student opportunity query. Return JSON with optional keys: region ("Europe"|"Asia"|"Global"|null), studyLevel ("Undergraduate"|"Masters"|"PhD"|"Any"|null), fundingType ("Fully Funded"|"Partial Funding"|"Paid"|"Prize Pool"|null), category ("scholarship"|"internship"|"job"|"hackathon"|"competition"|"fellowship"|null), and keywords (string array of 1-4 short tags).',
    prompt: `Query: "${q}"`,
  });

  let region: string | undefined;
  let studyLevel: string | undefined;
  let fundingType: string | undefined;
  let category: string | undefined;
  let keywords: string[] = [];
  let poweredBy = 'fallback';

  if (geminiParsed) {
    poweredBy = geminiParsed.model;
    region = geminiParsed.data.region ?? undefined;
    studyLevel = geminiParsed.data.studyLevel ?? undefined;
    fundingType = geminiParsed.data.fundingType ?? undefined;
    category = geminiParsed.data.category ?? undefined;
    keywords = Array.isArray(geminiParsed.data.keywords) ? geminiParsed.data.keywords : [];
  } else {
    const lower = q.toLowerCase();
    region =
      lower.includes('europe') || lower.includes('germany') || lower.includes('switzerland')
        ? 'Europe'
        : lower.includes('global') || lower.includes('remote')
          ? 'Global'
          : undefined;
    studyLevel =
      lower.includes('master') || lower.includes('msc')
        ? 'Masters'
        : lower.includes('undergrad') || lower.includes('bachelor')
          ? 'Undergraduate'
          : lower.includes('phd')
            ? 'PhD'
            : undefined;
    fundingType =
      lower.includes('fully funded') || lower.includes('full')
        ? 'Fully Funded'
        : lower.includes('paid')
          ? 'Paid'
          : undefined;
    category = lower.includes('scholarship') ? 'scholarship' : undefined;
    if (lower.includes('it') || lower.includes('computer') || lower.includes('ai')) keywords.push('IT / CS');
    if (lower.includes('sri lanka')) keywords.push('Sri Lanka Eligible');
    if (lower.includes('scholarship')) keywords.push('Scholarship');
  }

  let matched = opportunities.filter((opp) => {
    if (category && opp.category !== category) return false;
    if (region && opp.region !== region) return false;
    if (fundingType && opp.fundingType !== fundingType) return false;
    if (studyLevel && studyLevel !== 'Any' && opp.studyLevel !== studyLevel && opp.studyLevel !== 'Any') {
      return false;
    }
    return true;
  });

  // Semantic ranking with Gemini Embeddings (gemini-embedding-001) when available
  const queryVec = await embedGeminiText(q);
  if (queryVec && matched.length > 1) {
    const scored = await Promise.all(
      matched.map(async (opp) => {
        const oppText = `${opp.title} ${opp.organization} ${opp.major} ${opp.summary} ${opp.requiredSkills.join(' ')}`;
        const vec = await embedGeminiText(oppText);
        const score = vec ? cosineSimilarity(queryVec, vec) : 0;
        return { opp, score };
      }),
    );
    scored.sort((a, b) => b.score - a.score);
    matched = scored.map((s) => s.opp);
  }

  res.json({
    parsed: { region, studyLevel, fundingType, category, keywords },
    opportunities: matched,
    poweredBy,
    embeddingsUsed: Boolean(queryVec),
  });
});

aiRouter.post('/draft-reply', async (req: AuthenticatedRequest, res) => {
  const { convId, tone } = req.body as {
    convId?: string;
    tone?: 'concise' | 'polite' | 'formal';
  };
  const user = getUserById(req.userId!);
  const conversations = getConversationsForUser(req.userId!);
  const conv = conversations.find((c) => c.id === convId);

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const recent = conv.messages
    .slice(-5)
    .map((m) => `${m.senderName || m.sender}: ${m.translatedText || m.text}`)
    .join('\n');

  const gemini = await generateGeminiText({
    systemInstruction:
      'You are EduGram AI Draft Assistant. Draft a single ready-to-send reply message from the student in the requested tone. Do not include subject lines or quotes.',
    prompt: `Student: ${user?.fullName || 'Student'} (${user?.university || ''})\nConversation with: ${conv.name} (${conv.subtitle})\nRecent messages:\n${recent}\n\nTone: ${tone || 'polite'}`,
  });

  if (gemini) {
    res.json({ draft: gemini.text, poweredBy: gemini.model });
    return;
  }

  const fallback =
    conv.id === 'conv-elena'
      ? tone === 'concise'
        ? 'Thank you, Prof. Rostova! I would love to discuss the summer research internship. I am free Tuesday or Thursday afternoon CET.'
        : tone === 'formal'
          ? 'Dear Prof. Dr. Rostova, I appreciate your kind feedback on my TensorFlow Lite work. I am formally interested in the Summer Research Internship at TU Munich and am available for an interview at your convenience.'
          : 'Dear Prof. Dr. Rostova, thank you very much for reviewing my LankaSign project! I am very excited about your Federated Learning lab and would be delighted to schedule a brief call this week.'
      : 'Thank you for reaching out! I would be happy to connect and discuss next steps.';

  res.json({ draft: fallback, poweredBy: 'fallback' });
});

aiRouter.post('/summarize', async (req: AuthenticatedRequest, res) => {
  const { convId } = req.body as { convId?: string };
  const conversations = getConversationsForUser(req.userId!);
  const conv = conversations.find((c) => c.id === convId);

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const transcript = conv.messages
    .map((m) => `${m.senderName || m.sender}: ${m.translatedText || m.text}`)
    .join('\n');

  const gemini = await generateGeminiText({
    systemInstruction:
      'Summarize the academic conversation in 2-3 concise sentences, highlighting any action items or next steps.',
    prompt: `Conversation: ${conv.name}\n${transcript}`,
  });

  if (gemini) {
    res.json({ summary: `Summary: ${gemini.text}`, poweredBy: gemini.model });
    return;
  }

  res.json({
    summary: `Summary: Conversation with ${conv.name} (${conv.subtitle}) covering recent collaboration and next steps.`,
    poweredBy: 'fallback',
  });
});

aiRouter.post('/translate', async (req: AuthenticatedRequest, res) => {
  const { text, targetLanguage } = req.body as { text?: string; targetLanguage?: string };
  if (!text?.trim()) {
    res.status(400).json({ error: 'Text to translate is required.' });
    return;
  }
  const target = targetLanguage?.trim() || 'English';

  const gemini = await generateGeminiText({
    systemInstruction: `You are EduGram AI Translator. Translate the message accurately into ${target}. Return only the translated text.`,
    prompt: text.trim(),
    temperature: 0.2,
  });

  if (gemini) {
    res.json({ translatedText: gemini.text, poweredBy: gemini.model });
    return;
  }

  res.json({
    translatedText: `[${target} translation]: ${text.trim()}`,
    poweredBy: 'fallback',
  });
});

aiRouter.post('/analyze-image', async (req: AuthenticatedRequest, res) => {
  const { imageDataUrl } = req.body as { imageDataUrl?: string };
  if (!imageDataUrl || !imageDataUrl.startsWith('data:image/')) {
    res.status(400).json({ error: 'A base64 data:image/* URL is required.' });
    return;
  }

  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(imageDataUrl);
  if (!match) {
    res.status(400).json({ error: 'Invalid image data URL format.' });
    return;
  }

  const [, mimeType, base64Data] = match;
  const gemini = await analyzeGeminiImage({
    base64Data,
    mimeType,
    prompt:
      'Analyze this academic/project image for a student portfolio post on EduGram. Write a concise 2-sentence description of what it shows and suggest 3 comma-separated technical skills.',
  });

  if (gemini) {
    res.json({ analysis: gemini.text, poweredBy: gemini.model });
    return;
  }

  res.json({
    analysis:
      'Project showcase visual uploaded to EduGram. Highlights hands-on technical implementation and collaborative academic work.',
    poweredBy: 'fallback',
  });
});
