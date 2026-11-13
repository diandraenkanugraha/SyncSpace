/**
 * GET, PATCH, DELETE /api/tasks/[id] (M3, US-D3). Butuh sesi.
 * Route tipis; logika di TaskController.
 */

import { getTask, updateTask, deleteTask } from '@/controllers/taskController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return getTask(_req, context);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateTask(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return deleteTask(_req, context);
}
