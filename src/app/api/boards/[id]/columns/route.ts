/**
 * POST /api/boards/[id]/columns (M3, US-D2). Butuh sesi.
 * Route tipis; logika di BoardController.
 */

import { addColumn } from '@/controllers/boardController';
import type { NextRequest } from 'next/server';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return addColumn(req, context);
}
