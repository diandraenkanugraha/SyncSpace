/**
 * GET /api/notifications?unread=true (M5, US-E3). Butuh sesi.
 * Route tipis; logika di NotificationController.
 */

import { listNotifications } from '@/controllers/notificationController';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  return listNotifications(req);
}
