/**
 * Daftar dokumen workspace (M6, US-C1/C2).
 * Pencarian judul dengan debounce, filter kategori, urut terbaru dari API.
 * View memanggil Route Handler via fetch; hak akses akhir tetap di server.
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, ArrowLeft02Icon, File01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatRelativeTime } from '@/lib/utils/time';
import { documentErrorMessage } from '@/lib/utils/document';
import type { DocumentSummaryResponse } from '@/services/DocumentService';

const ALL_CATEGORIES = 'all';
const TITLE_MAX = 120;
const CATEGORY_MAX = 40;
const SEARCH_DEBOUNCE_MS = 300;

interface DocumentListProps {
  workspaceId: string;
}

interface ListError {
  notFound: boolean;
  message: string;
}

/** Nilai yang tertunda sebelum dipakai untuk pencarian (debounce). */
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function DocumentList({ workspaceId }: DocumentListProps) {
  const router = useRouter();

  const [documents, setDocuments] = useState<DocumentSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ListError | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [categories, setCategories] = useState<string[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);

  // Pilihan kategori dimuat sekali tanpa filter agar tidak menyusut.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/documents`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (controller.signal.aborted || !res.ok || !json.ok) return;

        const list: DocumentSummaryResponse[] = json.data;
        const unique = new Set<string>();
        for (const item of list) {
          if (item.category) unique.add(item.category);
        }
        setCategories(Array.from(unique).sort((a, b) => a.localeCompare(b, 'id')));
      } catch {
        // Pilihan kategori opsional; kegagalan tidak menghalangi daftar.
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, [workspaceId]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDocuments() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        const query = debouncedSearch.trim();
        if (query) params.set('q', query);
        if (category !== ALL_CATEGORIES) params.set('category', category);
        const suffix = params.toString();

        const res = await fetch(
          `/api/workspaces/${workspaceId}/documents${suffix ? `?${suffix}` : ''}`,
          { signal: controller.signal },
        );
        const json = await res.json();
        if (controller.signal.aborted) return;

        if (!res.ok || !json.ok) {
          setDocuments([]);
          if (res.status === 404) {
            setError({ notFound: true, message: 'Workspace tidak ditemukan.' });
          } else {
            setError({ notFound: false, message: documentErrorMessage(res.status) });
          }
          return;
        }

        setDocuments(json.data);
      } catch {
        if (!controller.signal.aborted) {
          setError({
            notFound: false,
            message: 'Terjadi kesalahan. Silakan coba lagi.',
          });
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDocuments();
    return () => controller.abort();
  }, [workspaceId, debouncedSearch, category, refreshKey]);

  function openCreateDialog() {
    setNewTitle('');
    setNewCategory('');
    setCreateOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (creatingRef.current) return;

    const title = newTitle.trim();
    if (!title) {
      toast.error('Judul wajib diisi.');
      return;
    }
    if (title.length > TITLE_MAX) {
      toast.error('Judul dokumen maksimal 120 karakter.');
      return;
    }
    const categoryValue = newCategory.trim();
    if (categoryValue.length > CATEGORY_MAX) {
      toast.error('Kategori dokumen maksimal 40 karakter.');
      return;
    }

    creatingRef.current = true;
    setCreating(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          categoryValue ? { title, category: categoryValue } : { title },
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(
          res.status === 404
            ? 'Workspace tidak ditemukan.'
            : documentErrorMessage(res.status, json.error?.message),
        );
        return;
      }

      toast.success('Dokumen berhasil dibuat.');
      setCreateOpen(false);
      router.push(`/workspaces/${workspaceId}/documents/${json.data.id}`);
    } catch {
      toast.error('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }

  const hasFilter = debouncedSearch.trim() !== '' || category !== ALL_CATEGORIES;

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href={`/workspaces/${workspaceId}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-1 -ml-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-colors"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4" />
            Workspace
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate font-medium text-foreground">Dokumen</span>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle>
                <h1 className="flex items-center gap-2 text-2xl font-heading font-semibold tracking-tight">
                  <HugeiconsIcon icon={File01Icon} className="size-5 shrink-0 text-primary" />
                  Dokumen
                </h1>
              </CardTitle>
              <CardDescription className="text-sm">
                Dokumen teks biasa milik workspace ini, terbaru diubah lebih dulu.
              </CardDescription>
            </div>
            <Button
              type="button"
              className="h-10 w-full gap-1.5 sm:w-auto shrink-0"
              onClick={openCreateDialog}
            >
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              Dokumen Baru
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_14rem]">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="document-search">Cari judul</Label>
                <Input
                  id="document-search"
                  type="search"
                  placeholder="Cari judul dokumen..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  maxLength={100}
                  className="h-10 rounded-full pl-4"
                />
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="document-category-filter">Kategori</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger
                    id="document-category-filter"
                    className="h-10 w-full rounded-full bg-secondary px-3"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_CATEGORIES}>Semua kategori</SelectItem>
                    {categories.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-lg border border-border p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                    <Skeleton className="h-3.5 w-1/3" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="space-y-3 rounded-lg border border-dashed border-border p-6 text-center">
                <p className="text-sm text-muted-foreground">{error.message}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {!error.notFound && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10"
                      onClick={() => setRefreshKey((key) => key + 1)}
                    >
                      Coba lagi
                    </Button>
                  )}
                  {error.notFound && (
                    <Button asChild variant="outline" className="h-10">
                      <Link href="/workspaces">Kembali ke Daftar Workspace</Link>
                    </Button>
                  )}
                </div>
              </div>
            ) : documents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/20 p-8 text-center space-y-2">
                <HugeiconsIcon
                  icon={File01Icon}
                  className="mx-auto size-8 text-muted-foreground"
                />
                <p className="text-sm font-semibold text-foreground">
                  {hasFilter ? 'Tidak ada dokumen ditemukan' : 'Belum ada dokumen'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {hasFilter
                    ? 'Tidak ada dokumen yang cocok dengan pencarian atau filter kategori.'
                    : 'Buat dokumen pertama untuk menyimpan catatan dan dokumentasi workspace ini.'}
                </p>
                {!hasFilter && (
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 gap-1.5"
                      onClick={openCreateDialog}
                    >
                      <HugeiconsIcon icon={Add01Icon} className="size-4" />
                      Buat Dokumen Pertama
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <ul className="space-y-2">
                {documents.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/workspaces/${workspaceId}/documents/${item.id}`}
                      className="block min-h-10 rounded-[18px] border border-border bg-card p-3.5 motion-safe:transition-colors hover:border-primary/60 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <span className="min-w-0 break-words text-sm font-semibold text-foreground">
                          {item.title}
                        </span>
                        {item.category && (
                          <Badge variant="secondary" className="shrink-0">
                            {item.category}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {item.createdByName} &middot; Diubah{' '}
                        {formatRelativeTime(item.updatedAt, new Date())}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Dokumen Baru</DialogTitle>
              <DialogDescription className="text-sm">
                Beri judul dokumen. Kategori boleh dikosongkan.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="new-document-title">
                  Judul <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="new-document-title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  maxLength={TITLE_MAX}
                  className="h-10"
                  disabled={creating}
                  required
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">1-120 karakter.</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-document-category">Kategori (Opsional)</Label>
                <Input
                  id="new-document-category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  maxLength={CATEGORY_MAX}
                  className="h-10"
                  disabled={creating}
                />
                <p className="text-xs text-muted-foreground">Maksimal 40 karakter.</p>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={() => setCreateOpen(false)}
                disabled={creating}
              >
                Batal
              </Button>
              <Button type="submit" className="h-10" disabled={creating}>
                {creating ? 'Membuat...' : 'Buat Dokumen'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
