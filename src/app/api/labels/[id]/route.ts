/**
 * PATCH, DELETE /api/labels/[id] (M3, US-D5). Butuh sesi.
 * Route tipis; logika di LabelController.
 */

import { updateLabel, deleteLabel } from '@/controllers/labelController';
import type { NextRequest } from 'next/server';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateLabel(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return deleteLabel(_req, context);
}
