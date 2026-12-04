/**
 * Dialog Kelola Label Workspace (M3, US-D5).
 * Memungkinkan semua anggota membuat, mengubah nama/warna, dan menghapus label workspace.
 */

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Delete02Icon,
  Edit02Icon,
  Tag01Icon,
} from '@hugeicons/core-free-icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { LabelResponseData } from '@/controllers/labelController';

interface LabelManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  labels: readonly LabelResponseData[];
  onLabelsChanged: () => void;
}

const DEFAULT_COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#22c55e', // Green
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#64748b', // Slate
];

export function LabelManager({
  open,
  onOpenChange,
  workspaceId,
  labels,
  onLabelsChanged,
}: LabelManagerProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#3b82f6');
  const [creating, setCreating] = useState(false);

  // Edit state
  const [editingLabel, setEditingLabel] = useState<LabelResponseData | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete target
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Nama label wajib diisi.');
      return;
    }
    if (trimmed.length > 30) {
      toast.error('Nama label maksimal 30 karakter.');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/labels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          color: color.toUpperCase(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal membuat label.');
        return;
      }
      toast.success('Label berhasil dibuat!');
      setName('');
      onLabelsChanged();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLabel) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      toast.error('Nama label wajib diisi.');
      return;
    }
    if (trimmed.length > 30) {
      toast.error('Nama label maksimal 30 karakter.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/labels/${editingLabel.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          color: editColor.toUpperCase(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal memperbarui label.');
        return;
      }
      toast.success('Label berhasil diperbarui!');
      setEditingLabel(null);
      onLabelsChanged();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(labelId: string) {
    setDeletingId(labelId);
    try {
      const res = await fetch(`/api/labels/${labelId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal menghapus label.');
        return;
      }
      toast.success('Label berhasil dihapus.');
      onLabelsChanged();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HugeiconsIcon icon={Tag01Icon} className="size-5" />
            Kelola Label Workspace
          </DialogTitle>
          <DialogDescription className="text-sm">
            Buat, ubah nama dan warna, atau hapus label untuk task di workspace ini.
          </DialogDescription>
        </DialogHeader>

        {/* Form Tambah Label Baru */}
        <form onSubmit={handleCreate} className="space-y-3 p-3 rounded-lg border border-border bg-card/40">
          <div className="text-xs font-semibold text-foreground">Buat Label Baru</div>
          <div className="grid gap-2">
            <div className="flex gap-2 items-center">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                disabled={creating}
                className="size-10 rounded-md cursor-pointer border border-border p-1 bg-background shrink-0"
                aria-label="Pilih warna hex"
                title="Pilih warna hex"
              />
              <Input
                placeholder="Nama label (1-30 karakter)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                disabled={creating}
                className="h-10 flex-1 text-sm"
              />
              <Button type="submit" size="sm" disabled={creating} className="h-10 gap-1.5 shrink-0">
                <HugeiconsIcon icon={Add01Icon} className="size-4" />
                Tambah
              </Button>
            </div>

            {/* Pilihan Warna Cepat */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {DEFAULT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="relative size-7 rounded-full border border-border ring-1 ring-black/15 dark:ring-white/25 motion-safe:transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring after:absolute after:-inset-1.5"
                  style={{ backgroundColor: c }}
                  aria-label={`Pilih warna ${c}`}
                  title={c}
                />
              ))}
            </div>
          </div>
        </form>

        {/* Daftar Label */}
        <div className="space-y-2 pt-2">
          <div className="text-xs font-semibold text-muted-foreground">
            Daftar Label ({labels.length})
          </div>

          {labels.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-border bg-muted/20 rounded-lg">
              Belum ada label di workspace ini.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {labels.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-card hover:bg-muted/40 motion-safe:transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="size-3.5 rounded-full shrink-0 border border-black/20 dark:border-white/25"
                      style={{ backgroundColor: l.color || '#888' }}
                    />
                    <span className="text-sm font-medium truncate text-foreground">{l.name}</span>
                    <span className="text-xs font-mono text-muted-foreground uppercase">{l.color}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingLabel(l);
                        setEditName(l.name);
                        setEditColor(l.color || '#3b82f6');
                      }}
                      aria-label={`Ubah label ${l.name}`}
                      title="Ubah Label"
                    >
                      <HugeiconsIcon icon={Edit02Icon} className="size-4 text-muted-foreground" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(l.id)}
                      disabled={deletingId === l.id}
                      className="text-destructive hover:text-destructive"
                      aria-label={`Hapus label ${l.name}`}
                      title="Hapus Label"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-10">
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Dialog Edit Label */}
      <Dialog open={Boolean(editingLabel)} onOpenChange={(o) => !o && setEditingLabel(null)}>
        <DialogContent className="sm:max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <form onSubmit={handleUpdate}>
            <DialogHeader>
              <DialogTitle>Ubah Label</DialogTitle>
              <DialogDescription className="text-sm">Perbarui nama atau warna label.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 py-4">
              <div className="grid gap-1.5">
                <Label htmlFor="edit-label-name">Nama Label</Label>
                <Input
                  id="edit-label-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={30}
                  disabled={savingEdit}
                  required
                  autoFocus
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="edit-label-color">Warna Label</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="edit-label-color"
                    type="color"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    disabled={savingEdit}
                    className="size-10 rounded-md cursor-pointer border border-border p-1 bg-background shrink-0"
                  />
                  <Input
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    disabled={savingEdit}
                    className="h-10 text-sm font-mono uppercase"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingLabel(null)} disabled={savingEdit} className="h-10">
                Batal
              </Button>
              <Button type="submit" disabled={savingEdit} className="h-10">
                {savingEdit ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
