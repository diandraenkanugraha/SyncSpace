/**
 * GET, POST /api/workspaces/[id]/documents (M6, US-C1/C2). Butuh sesi.
 * Route tipis; logika di DocumentController.
 */

import { listDocuments, createDocument } from '@/controllers/documentController';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return listDocuments(req, context);
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return createDocument(req, context);
}
