/**
 * GET, POST /api/workspaces/[id]/boards (M3, US-D1). Butuh sesi.
 * Route tipis; logika di BoardController.
 */

import { listBoards, createBoard } from '@/controllers/boardController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return listBoards(_req, context);
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return createBoard(req, context);
}
