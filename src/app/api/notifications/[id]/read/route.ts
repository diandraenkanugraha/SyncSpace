/**
 * PATCH /api/notifications/[id]/read (M5, US-E3). Butuh sesi.
 * Route tipis; logika di NotificationController.
 */

import { markNotificationRead } from '@/controllers/notificationController';
import type { NextRequest } from 'next/server';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return markNotificationRead(req, context);
}
