/**
 * Halaman /workspaces (M2): Daftar Workspace dan Buat Workspace Baru.
 * View memanggil API /api/workspaces melalui fetch (tidak pernah langsung ke Supabase).
 * Hak akses ditangani melalui PolicyFactory.forRole().
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Building01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { WorkspaceResponseData } from '@/controllers/workspaceController';

export default function WorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<WorkspaceResponseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadWorkspaces() {
      try {
        const res = await fetch('/api/workspaces');
        const json = await res.json();
        if (ignore) return;
        if (!res.ok || !json.ok) {
          toast.error(json.error?.message ?? 'Gagal memuat daftar workspace.');
          return;
        }
        setWorkspaces(json.data);
      } catch {
        if (!ignore) toast.error('Terjadi kesalahan jaringan saat memuat workspace.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadWorkspaces();
    return () => {
      ignore = true;
    };
  }, [refreshKey]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError('Nama workspace wajib diisi.');
      return;
    }
    if (trimmedName.length > 60) {
      setNameError('Nama workspace maksimal 60 karakter.');
      return;
    }
    if (description.trim().length > 500) {
      toast.error('Deskripsi workspace maksimal 500 karakter.');
      return;
    }

    setNameError('');
    setCreating(true);

    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          description: description.trim() || null,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal membuat workspace.');
        return;
      }

      toast.success('Workspace berhasil dibuat!');
      setName('');
      setDescription('');
      setDialogOpen(false);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setCreating(false);
    }
  }

  function getRoleBadgeVariant(role: string): 'default' | 'secondary' | 'outline' {
    switch (role) {
      case 'owner':
        return 'default';
      case 'admin':
        return 'secondary';
      default:
        return 'outline';
    }
  }

  function getRoleLabel(role: string): string {
    switch (role) {
      case 'owner':
        return 'Owner';
      case 'admin':
        return 'Admin';
      default:
        return 'Member';
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
              Daftar Workspace
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Kelola ruang kerja, kolaborasi tim, dan proyek Kanban Anda.
            </p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="w-full gap-2 sm:w-auto">
                <HugeiconsIcon icon={Add01Icon} className="size-4" />
                Buat Workspace
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <form onSubmit={handleCreate}>
                <DialogHeader>
                  <DialogTitle>Buat Workspace Baru</DialogTitle>
                  <DialogDescription>
                    Tambahkan ruang kerja baru untuk mengatur proyek dan berkolaborasi.
                  </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="workspace-name">
                      Nama Workspace <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="workspace-name"
                      placeholder="Contoh: Tim Pengembang Alpha"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      maxLength={60}
                      disabled={creating}
                      autoFocus
                    />
                    {nameError ? (
                      <p className="text-xs text-destructive">{nameError}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">1-60 karakter.</p>
                    )}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="workspace-desc">Deskripsi (Opsional)</Label>
                    <Textarea
                      id="workspace-desc"
                      placeholder="Deskripsi singkat tujuan workspace ini..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      maxLength={500}
                      rows={3}
                      disabled={creating}
                    />
                    <p className="text-xs text-muted-foreground">Maksimal 500 karakter.</p>
                  </div>
                </div>

                <DialogFooter className="gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                    disabled={creating}
                    className="h-10 w-full sm:w-auto"
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={creating} className="h-10 w-full sm:w-auto">
                    {creating ? 'Membuat...' : 'Buat Workspace'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status">
            <span className="sr-only">Memuat daftar workspace…</span>
            {[1, 2, 3].map((i) => (
              <Card key={i} className="space-y-3 p-4" aria-hidden="true">
                <div className="flex items-start justify-between gap-2">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </Card>
            ))}
          </div>
        ) : workspaces.length === 0 ? (
          <Card className="flex flex-col items-center px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
              <HugeiconsIcon icon={Building01Icon} className="size-6 text-primary" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold">Belum ada Workspace</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Anda belum memiliki atau tergabung dalam workspace manapun.
            </p>
            <Button
              onClick={() => setDialogOpen(true)}
              size="lg"
              className="mt-6 gap-2"
            >
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              Buat Workspace Pertama
            </Button>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={`/workspaces/${ws.id}`}
                className="group block rounded-[18px] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150"
              >
                <Card className="relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--brand-gradient)] flex h-full flex-col justify-between motion-safe:transition-colors group-hover:border-primary">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="line-clamp-1 text-base font-semibold group-hover:text-primary motion-safe:transition-colors">
                        {ws.name}
                      </CardTitle>
                      <Badge variant={getRoleBadgeVariant(ws.myRole)} className="shrink-0 text-xs">
                        {getRoleLabel(ws.myRole)}
                      </Badge>
                    </div>
                    <CardDescription className="line-clamp-2 min-h-10 text-sm">
                      {ws.description || 'Tidak ada deskripsi.'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="outline" className="text-xs font-normal">
                        {ws.type === 'personal' ? 'Pribadi' : 'Grup'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
