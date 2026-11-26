/**
 * GET /api/workspaces/[id]/analytics (M6 Fase C, US-G2). Butuh sesi.
 * Route tipis; logika di AnalyticsController.
 */

import { getWorkspaceAnalytics } from '@/controllers/analyticsController';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return getWorkspaceAnalytics(req, context);
}
