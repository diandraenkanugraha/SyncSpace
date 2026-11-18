/**
 * GET /api/workspaces/[id]/activity (M5, US-E2). Butuh sesi.
 * Route tipis; logika di ActivityController.
 */

import { listActivity } from '@/controllers/activityController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return listActivity(_req, context);
}
