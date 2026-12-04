/**
 * Editor dokumen teks biasa (M6, US-C1).
 * Simpan hanya field yang berubah; tanpa autosave.
 * Hak hapus dievaluasi lewat PolicyFactory.forRole(myRole).
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft02Icon,
  Delete02Icon,
  File01Icon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole, parseMemberRole } from '@/domain/enums/MemberRole';
import { formatRelativeTime } from '@/lib/utils/time';
import {
  documentErrorMessage,
  getDocumentChanges,
  type DocumentSnapshot,
} from '@/lib/utils/document';
import type { DocumentResponse } from '@/services/DocumentService';
import type { WorkspaceResponseData } from '@/controllers/workspaceController';

const TITLE_MAX = 120;
const CATEGORY_MAX = 40;
const CONTENT_MAX = 50000;

interface DocumentEditorProps {
  workspaceId: string;
  docId: string;
  currentUserId: string;
}

export function DocumentEditor({
  workspaceId,
  docId,
  currentUserId,
}: DocumentEditorProps) {
  const router = useRouter();

  const [doc, setDoc] = useState<DocumentResponse | null>(null);
  const [original, setOriginal] = useState<DocumentSnapshot | null>(null);
  const [myRole, setMyRole] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDocument() {
      setLoading(true);
      setNotFound(false);
      setLoadError(null);
      setDoc(null);
      setOriginal(null);
      setMyRole(null);
      setTitle('');
      setCategory('');
      setContent('');

      try {
        const [docRes, workspaceRes] = await Promise.all([
          fetch(`/api/documents/${docId}`, { signal: controller.signal }),
          fetch(`/api/workspaces/${workspaceId}`, { signal: controller.signal }),
        ]);
        const [docJson, workspaceJson] = await Promise.all([
          docRes.json(),
          workspaceRes.json(),
        ]);
        if (controller.signal.aborted) return;

        // Dokumen atau workspace tidak terlihat oleh pengguna.
        if (docRes.status === 404 || workspaceRes.status === 404) {
          setNotFound(true);
          return;
        }

        if (!docRes.ok || !docJson.ok || !workspaceRes.ok || !workspaceJson.ok) {
          const status = !docRes.ok ? docRes.status : workspaceRes.status;
          const message = !docRes.ok
            ? docJson.error?.message
            : workspaceJson.error?.message;
          setLoadError(documentErrorMessage(status, message));
          return;
        }

        const loaded: DocumentResponse = docJson.data;
        const workspace: WorkspaceResponseData = workspaceJson.data;

        // Jangan memakai peran dari workspace lain bila URL tidak cocok.
        if (loaded.workspaceId !== workspaceId) {
          setNotFound(true);
          return;
        }

        setDoc(loaded);
        setMyRole(workspace.myRole);
        setOriginal({
          title: loaded.title,
          content: loaded.content,
          category: loaded.category,
        });
        setTitle(loaded.title);
        setCategory(loaded.category ?? '');
        setContent(loaded.content);
      } catch {
        if (!controller.signal.aborted) {
          setLoadError('Terjadi kesalahan. Silakan coba lagi.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDocument();
    return () => controller.abort();
  }, [docId, workspaceId, refreshKey]);

  const changes = original
    ? getDocumentChanges(original, { title, content, category })
    : {};
  const hasChanges = Object.keys(changes).length > 0;

  const policy = PolicyFactory.forRole(parseMemberRole(myRole) ?? MemberRole.Member);
  const canDelete =
    doc && policy ? policy.canDeleteDocument(doc.createdBy === currentUserId) : false;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!doc || !original || savingRef.current) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error('Judul wajib diisi.');
      return;
    }
    if (trimmedTitle.length > TITLE_MAX) {
      toast.error('Judul dokumen maksimal 120 karakter.');
      return;
    }
    if (category.trim().length > CATEGORY_MAX) {
      toast.error('Kategori dokumen maksimal 40 karakter.');
      return;
    }
    if (content.length > CONTENT_MAX) {
      toast.error('Isi dokumen maksimal 50000 karakter.');
      return;
    }
    if (!hasChanges) return;

    savingRef.current = true;
    setSaving(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(documentErrorMessage(res.status, json.error?.message));
        return;
      }

      const updated: DocumentResponse = json.data;
      setDoc(updated);
      setOriginal({
        title: updated.title,
        content: updated.content,
        category: updated.category,
      });
      setTitle(updated.title);
      setCategory(updated.category ?? '');
      setContent(updated.content);
      toast.success('Dokumen berhasil disimpan.');
    } catch {
      toast.error('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!doc || deletingRef.current) return;

    deletingRef.current = true;
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(documentErrorMessage(res.status, json.error?.message));
        return;
      }

      toast.success('Dokumen berhasil dihapus.');
      router.push(`/workspaces/${workspaceId}/documents`);
    } catch {
      toast.error('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen px-4 py-8">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <Skeleton className="h-8 w-48" />
          <Card className="p-6 space-y-4">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-64 w-full" />
          </Card>
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="min-h-screen px-4 py-8">
        <div className="mx-auto w-full max-w-2xl text-center">
          <Card className="p-8">
            <h2 className="text-xl font-bold">Dokumen tidak ditemukan.</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Dokumen ini tidak ada atau Anda tidak memiliki akses ke workspace-nya.
            </p>
            <div className="mt-6">
              <Button asChild variant="outline" className="h-10">
                <Link href={`/workspaces/${workspaceId}/documents`}>
                  Kembali ke Daftar Dokumen
                </Link>
              </Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  if (loadError || !doc) {
    return (
      <main className="min-h-screen px-4 py-8">
        <div className="mx-auto w-full max-w-2xl text-center">
          <Card className="p-8">
            <h2 className="text-xl font-bold">Dokumen gagal dimuat</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadError ?? 'Terjadi kesalahan. Silakan coba lagi.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                className="h-10"
                onClick={() => setRefreshKey((key) => key + 1)}
              >
                Coba lagi
              </Button>
              <Button asChild variant="outline" className="h-10">
                <Link href={`/workspaces/${workspaceId}/documents`}>
                  Kembali ke Daftar Dokumen
                </Link>
              </Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/workspaces/${workspaceId}/documents`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-1 -ml-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-colors"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4 shrink-0" />
            Kembali ke Daftar Dokumen
          </Link>
          {canDelete && (
            <Button
              type="button"
              variant="destructive"
              className="h-10 gap-1.5"
              onClick={() => setDeleteOpen(true)}
            >
              <HugeiconsIcon icon={Delete02Icon} className="size-4" />
              Hapus Dokumen
            </Button>
          )}
        </div>

        <form onSubmit={handleSave}>
          <Card className="rounded-[18px]">
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="flex items-center gap-2 text-xl font-heading font-semibold">
                  <HugeiconsIcon icon={File01Icon} className="size-5 shrink-0 text-primary" />
                  Editor Dokumen
                </CardTitle>
                {hasChanges && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-amber-600/50 bg-amber-500/15 text-amber-800 dark:border-amber-500/50 dark:text-amber-400"
                  >
                    <span className="size-1.5 rounded-full bg-amber-600 dark:bg-amber-400" aria-hidden="true" />
                    Belum disimpan
                  </Badge>
                )}
              </div>
              <CardDescription className="text-sm">
                Dibuat oleh {doc.createdByName} &middot; Diubah{' '}
                {formatRelativeTime(doc.updatedAt, new Date())}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="document-title">
                  Judul <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="document-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={TITLE_MAX}
                  className="h-12 text-lg font-heading font-semibold rounded-full pl-4"
                  disabled={saving}
                  required
                />
                <p className="text-xs text-muted-foreground">1-120 karakter.</p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="document-category">Kategori (Opsional)</Label>
                <Input
                  id="document-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  maxLength={CATEGORY_MAX}
                  className="h-10 rounded-full pl-4"
                  disabled={saving}
                />
                <p className="text-xs text-muted-foreground">Maksimal 40 karakter.</p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="document-content">Isi Dokumen</Label>
                <Textarea
                  id="document-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  maxLength={CONTENT_MAX}
                  rows={14}
                  className="min-h-[50vh] field-sizing-fixed resize-y text-sm leading-relaxed rounded-xl"
                  disabled={saving}
                />
                <p className="text-right text-xs font-mono tabular-nums text-muted-foreground">
                  {content.length}/{CONTENT_MAX}
                </p>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <Button asChild variant="outline" className="h-10">
                <Link href={`/workspaces/${workspaceId}/documents`}>Batal</Link>
              </Button>
              <Button type="submit" className="h-10" disabled={saving || !hasChanges}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Hapus Dokumen?</DialogTitle>
            <DialogDescription className="text-sm">
              Dokumen &ldquo;{doc.title}&rdquo; akan dihapus permanen. Tindakan ini tidak
              dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="h-10"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? 'Menghapus...' : 'Ya, Hapus Dokumen'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
