/**
 * GET, POST /api/tasks/[id]/comments (M5, US-E1). Butuh sesi.
 * Route tipis; logika di CommentController.
 */

import { listComments, createComment } from '@/controllers/commentController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return listComments(_req, context);
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return createComment(req, context);
}
