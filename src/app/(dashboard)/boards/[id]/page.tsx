/**
 * Halaman /boards/[id] (M3): Server Component wrapper.
 * Memeriksa sesi via getSession(), mengekstrak params id (Promise di Next.js 16),
 * dan merender BoardClient.
 */

import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { BoardClient } from './BoardClient';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function BoardPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;
  return <BoardClient boardId={id} currentUserId={session.userId} />;
}
