/**
 * GET /api/boards/[id]/tasks (M6, US-G1). Butuh sesi.
 * Route tipis; logika di taskFilterController.
 */

import { listBoardTasks } from '@/controllers/taskFilterController';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return listBoardTasks(req, context);
}
