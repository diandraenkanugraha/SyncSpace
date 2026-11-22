/**
 * Halaman /workspaces/[id]/documents/[docId] (M6): Server Component wrapper.
 * `key={docId}` memastikan state editor tidak terbawa antar dokumen.
 */

import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { DocumentEditor } from '@/components/documents/DocumentEditor';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string; docId: string }>;
}

export default async function DocumentEditorPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id, docId } = await params;
  return (
    <DocumentEditor
      key={docId}
      workspaceId={id}
      docId={docId}
      currentUserId={session.userId}
    />
  );
}
