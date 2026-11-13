/**
 * GET / PATCH / DELETE /api/workspaces/[id] (butuh sesi; 401 jika tidak ada).
 * Route tipis; logika di WorkspaceController.
 * Next.js 16: params adalah Promise, wajib await.
 */

import { getWorkspace, updateWorkspace, deleteWorkspace } from '@/controllers/workspaceController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return getWorkspace(_req, context);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateWorkspace(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return deleteWorkspace(_req, context);
}