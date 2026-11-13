/**
 * POST /api/tasks (M3, US-D3). Butuh sesi.
 * Route tipis; logika di TaskController.
 */

import { createTask } from '@/controllers/taskController';
import type { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  return createTask(req);
}
