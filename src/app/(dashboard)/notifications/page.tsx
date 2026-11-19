/**
 * Halaman /notifications (M5, US-E3): Server Component wrapper.
 * Memeriksa sesi lalu merender NotificationsClient.
 */

import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { NotificationsClient } from './NotificationsClient';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  return <NotificationsClient />;
}
