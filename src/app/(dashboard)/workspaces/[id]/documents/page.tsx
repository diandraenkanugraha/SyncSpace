/**
 * Halaman /workspaces/[id]/documents (M6): Server Component wrapper.
 * Memeriksa sesi via getSession() dan merender DocumentList.
 */

import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { DocumentList } from '@/components/documents/DocumentList';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentsPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;
  return <DocumentList workspaceId={id} />;
}
