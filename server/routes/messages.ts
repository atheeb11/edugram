import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../auth';
import { db, getConversationsForUser, getOpportunitiesForUser, getUserById } from '../db';
import { generateGeminiText } from '../gemini';
import type { ChatMessage } from '../../src/types/edugram';

export const messagesRouter = Router();
messagesRouter.use(requireAuth);

messagesRouter.get('/conversations', (req: AuthenticatedRequest, res) => {
  const conversations = getConversationsForUser(req.userId!);
  res.json({ conversations });
});

messagesRouter.post('/conversations/:convId/read', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const convId = String(req.params.convId);
  db.prepare('UPDATE conversations SET unread = 0 WHERE id = ? AND user_id = ?').run(convId, userId);
  res.json({ ok: true });
});

messagesRouter.post('/conversations/:convId/messages', async (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const convId = String(req.params.convId);
  const { text, isAiReply } = req.body as { text?: string; isAiReply?: boolean };

  if (!text?.trim()) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  const conv = db
    .prepare('SELECT id, role FROM conversations WHERE id = ? AND user_id = ?')
    .get(convId, userId) as { id: string; role: string } | undefined;

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const nowTs = Date.now();
  const userMsg: ChatMessage = {
    id: `m-${nowTs}`,
    sender: 'me',
    text: text.trim(),
    timestamp: nowTime,
  };

  db.prepare(`
    INSERT INTO messages (id, conversation_id, sender, sender_name, text, timestamp, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(userMsg.id, convId, userMsg.sender, null, userMsg.text, userMsg.timestamp, nowTs);

  const createdMessages: ChatMessage[] = [userMsg];

  if (isAiReply || conv.role === 'ai') {
    const user = getUserById(userId);
    const opps = getOpportunitiesForUser(userId);

    const oppSummary = opps
      .slice(0, 6)
      .map((o) => `- ${o.title} (${o.region}, ${o.studyLevel}, ${o.fundingType}, Deadline: ${o.deadline})`)
      .join('\n');

    const gemini = await generateGeminiText({
      systemInstruction:
        'You are EduGram AI Assistant, a helpful academic & scholarship advisor. Be concise, accurate, and reference verified opportunities from the context when relevant.',
      prompt: `Student: ${user?.fullName || 'Student'} (${user?.studyLevel || ''} in ${user?.major || ''}, ${user?.country || ''})\nSkills: ${user?.skills.join(', ') || 'N/A'}\n\nVerified EduGram Opportunities:\n${oppSummary}\n\nStudent message: ${text.trim()}`,
    });

    let aiText = gemini?.text || '';
    if (!aiText) {
      const lower = text.toLowerCase();
      aiText = 'I searched EduGram’s verified database for your profile. ';
      if (lower.includes('europe') || lower.includes('scholarship') || lower.includes('master')) {
        const euOpps = opps
          .filter((o) => o.region === 'Europe' && o.category === 'scholarship')
          .slice(0, 3);
        if (euOpps.length > 0) {
          aiText =
            `Top Verified Matches for ${user?.fullName || 'your profile'}:\n` +
            euOpps
              .map(
                (o, i) =>
                  `${i + 1}. ${o.title} — ${o.fundingType} (Deadline: ${o.deadline}). Source: ${o.sourceName}.`,
              )
              .join('\n') +
            '\n\nMissing doc reminder: Ensure your IELTS/MOI letter & 2 references are ready.';
        }
      } else if (lower.includes('study') || lower.includes('raft')) {
        aiText =
          'I can help you study! Open the Courses tab to use the AI Study Assistant for level-tailored explanations, flashcards, and practice quizzes.';
      } else {
        aiText +=
          'Try asking about fully funded European scholarships, drafting a formal reply to a lecturer, or tailoring your project portfolio!';
      }
    }

    const aiMsg: ChatMessage = {
      id: `m-ai-${nowTs + 1}`,
      sender: 'ai',
      senderName: gemini ? `EduGram AI (${gemini.model})` : 'EduGram AI',
      text: aiText,
      timestamp: nowTime,
    };

    db.prepare(`
      INSERT INTO messages (id, conversation_id, sender, sender_name, text, timestamp, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(aiMsg.id, convId, aiMsg.sender, aiMsg.senderName ?? null, aiMsg.text, aiMsg.timestamp, nowTs + 1);

    createdMessages.push(aiMsg);
  }

  db.prepare('UPDATE conversations SET unread = 0, last_time = ? WHERE id = ?').run(nowTime, convId);

  res.status(201).json({ messages: createdMessages, lastTime: nowTime });
});
