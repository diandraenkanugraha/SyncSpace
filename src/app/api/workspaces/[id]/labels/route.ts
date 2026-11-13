/**
 * GET, POST /api/workspaces/[id]/labels (M3, US-D5). Butuh sesi.
 * Route tipis; logika di LabelController.
 */

import { listLabels, createLabel } from '@/controllers/labelController';
import type { NextRequest } from 'next/server';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return listLabels(_req, context);
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return createLabel(req, context);
}
