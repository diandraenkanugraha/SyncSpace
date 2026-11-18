/**
 * PATCH, DELETE /api/comments/[id] (M5, US-E1). Butuh sesi.
 * Route tipis; logika di CommentController.
 */

import { updateComment, deleteComment } from '@/controllers/commentController';
import type { NextRequest } from 'next/server';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateComment(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return deleteComment(_req, context);
}
