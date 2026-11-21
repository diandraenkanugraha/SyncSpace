/**
 * GET /api/boards/[id]/report?format=csv|txt (M7, US-I1). Butuh sesi.
 * Route tipis; logika di ReportController.
 */

import { exportReport } from '@/controllers/reportController';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return exportReport(req, context);
}
