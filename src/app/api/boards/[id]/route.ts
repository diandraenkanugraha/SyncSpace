/**
 * GET, PATCH, DELETE /api/boards/[id] (M3, US-D1). Butuh sesi.
 * Route tipis; logika di BoardController.
 */

import { getBoard, updateBoard, deleteBoard } from '@/controllers/boardController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return getBoard(_req, context);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateBoard(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return deleteBoard(_req, context);
}
