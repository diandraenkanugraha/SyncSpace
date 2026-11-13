/**
 * PATCH / DELETE /api/workspaces/[id]/members/[userId] (butuh sesi; 401 jika tidak ada).
 * Route tipis; logika di WorkspaceController.
 */

import { changeMemberRole, removeMember } from '@/controllers/workspaceController';
import type { NextRequest } from 'next/server';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string; userId: string }> }) {
  return changeMemberRole(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string; userId: string }> }) {
  return removeMember(_req, context);
}