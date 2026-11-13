/**
 * PATCH, DELETE /api/columns/[id] (M3, US-D2). Butuh sesi.
 * Route tipis; logika di BoardController.
 */

import { updateColumn, deleteColumn } from '@/controllers/boardController';
import type { NextRequest } from 'next/server';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateColumn(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return deleteColumn(_req, context);
}
