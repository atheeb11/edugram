import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../auth';
import { db, getOpportunitiesForUser } from '../db';
import type { ApplicationStage } from '../../src/types/edugram';

export const opportunitiesRouter = Router();
opportunitiesRouter.use(requireAuth);

const VALID_STAGES: ApplicationStage[] = ['none', 'saved', 'preparing', 'applied', 'interview'];

opportunitiesRouter.get('/', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const { category, region, fundingType, q } = req.query as Record<string, string | undefined>;

  let opportunities = getOpportunitiesForUser(userId);
  if (category && category !== 'all') {
    opportunities = opportunities.filter((o) => o.category === category);
  }
  if (region && region !== 'All') {
    opportunities = opportunities.filter((o) => o.region === region);
  }
  if (fundingType && fundingType !== 'All') {
    opportunities = opportunities.filter((o) => o.fundingType === fundingType);
  }
  if (q?.trim()) {
    const query = q.trim().toLowerCase();
    opportunities = opportunities.filter((o) =>
      `${o.title} ${o.organization} ${o.country} ${o.major} ${o.requiredSkills.join(' ')}`
        .toLowerCase()
        .includes(query),
    );
  }

  res.json({ opportunities });
});

opportunitiesRouter.patch('/:oppId/stage', (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const oppId = String(req.params.oppId);
  const { stage } = req.body as { stage?: ApplicationStage };

  if (!stage || !VALID_STAGES.includes(stage)) {
    res.status(400).json({ error: 'Invalid application stage.' });
    return;
  }

  const oppExists = db.prepare('SELECT id FROM opportunities WHERE id = ?').get(oppId);
  if (!oppExists) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }

  db.prepare(`
    INSERT INTO opportunity_stages (user_id, opportunity_id, stage)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, opportunity_id) DO UPDATE SET stage = excluded.stage
  `).run(userId, oppId, stage);

  res.json({ id: oppId, stage });
});
