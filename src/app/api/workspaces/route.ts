/**
 * GET / POST /api/workspaces (butuh sesi; 401 jika tidak ada).
 * Route tipis; logika di WorkspaceController.
 */

import { listWorkspaces, createWorkspace } from '@/controllers/workspaceController';

export async function GET() {
  return listWorkspaces();
}

export async function POST(request: Request) {
  return createWorkspace(request);
}