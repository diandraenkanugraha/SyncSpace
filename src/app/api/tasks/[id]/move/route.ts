/**
 * POST /api/tasks/[id]/move (M4).
 * Pindah task ke kolom/posisi presisi via { columnId, index }.
 * Route tipis; logika di TaskController.
 */

import { moveTask } from '@/controllers/taskController';
import type { NextRequest } from 'next/server';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return moveTask(req, context);
}