/**
 * Halaman /workspaces/[id] (M2): Server Component wrapper.
 * Memeriksa sesi via getSession(), mengekstrak params id (Promise di Next.js 16),
 * dan merender WorkspaceDetailClient.
 */

import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { WorkspaceDetailClient } from './WorkspaceDetailClient';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function WorkspaceDetailPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;
  return <WorkspaceDetailClient workspaceId={id} currentUserId={session.userId} />;
}
