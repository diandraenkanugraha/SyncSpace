/**
 * PUT /api/tasks/[id]/labels (M3, US-D5). Butuh sesi.
 * Route tipis; logika di TaskController.
 */

import { setTaskLabels } from '@/controllers/taskController';
import type { NextRequest } from 'next/server';

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return setTaskLabels(req, context);
}
