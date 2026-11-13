/**
 * GET / POST /api/workspaces/[id]/members (butuh sesi; 401 jika tidak ada).
 * Route tipis; logika di WorkspaceController.
 */

import { listMembers, addMember } from '@/controllers/workspaceController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return listMembers(_req, context);
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return addMember(req, context);
}