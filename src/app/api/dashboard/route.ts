/**
 * GET /api/dashboard (M6 Fase C, US-G2). Butuh sesi.
 * Route tipis; logika di AnalyticsController.
 */

import { getDashboard } from '@/controllers/analyticsController';

export async function GET() {
  return getDashboard();
}
