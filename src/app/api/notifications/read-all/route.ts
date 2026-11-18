/**
 * POST /api/notifications/read-all (M5, US-E3). Butuh sesi.
 * Route tipis; logika di NotificationController.
 */

import { markAllNotificationsRead } from '@/controllers/notificationController';

export async function POST() {
  return markAllNotificationsRead();
}
