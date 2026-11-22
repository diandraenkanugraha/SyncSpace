/**
 * GET, PATCH, DELETE /api/documents/[id] (M6, US-C1). Butuh sesi.
 * Route tipis; logika di DocumentController.
 */

import {
  getDocument,
  updateDocument,
  deleteDocument,
} from '@/controllers/documentController';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return getDocument(req, context);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateDocument(req, context);
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return deleteDocument(req, context);
}
