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
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HugeiconsIcon icon={Tag01Icon} className="size-4" />
            Kelola Label Workspace
          </DialogTitle>
          <DialogDescription>
            Buat, ubah nama dan warna, atau hapus label untuk task di workspace ini.
          </DialogDescription>
        </DialogHeader>

        {/* Form Tambah Label Baru */}
        <form onSubmit={handleCreate} className="space-y-3 p-3 rounded-lg border border-border bg-card/40">
          <div className="text-xs font-semibold">Buat Label Baru</div>
          <div className="grid gap-2">
            <div className="flex gap-2 items-center">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                disabled={creating}
                className="size-8 rounded cursor-pointer border border-border p-0.5 bg-background"
                title="Pilih warna hex"
              />
              <Input
                placeholder="Nama label (1-30 karakter)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                disabled={creating}
                className="flex-1 text-xs"
              />
              <Button type="submit" size="sm" disabled={creating} className="gap-1">
                <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
                Tambah
              </Button>
            </div>

            {/* Pilihan Warna Cepat */}
            <div className="flex items-center gap-1.5 pt-1">
              {DEFAULT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="size-4 rounded-full border border-black/10 dark:border-white/20 transition-transform hover:scale-125"
                  style={{ backgroundColor: c }}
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
            <div className="p-4 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
              Belum ada label di workspace ini.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {labels.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between p-2 rounded-md border border-border/80 bg-background/50 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="size-3 rounded-full shrink-0"
                      style={{ backgroundColor: l.color || '#888' }}
                    />
                    <span className="text-xs font-medium truncate">{l.name}</span>
                    <span className="text-[10px] text-muted-foreground uppercase">{l.color}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => {
                        setEditingLabel(l);
                        setEditName(l.name);
                        setEditColor(l.color || '#3b82f6');
                      }}
                      title="Ubah Label"
                    >
                      <HugeiconsIcon icon={Edit02Icon} className="size-3 text-muted-foreground" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => handleDelete(l.id)}
                      disabled={deletingId === l.id}
                      className="text-destructive hover:text-destructive"
                      title="Hapus Label"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Dialog Edit Label */}
      <Dialog open={Boolean(editingLabel)} onOpenChange={(o) => !o && setEditingLabel(null)}>
        <DialogContent className="sm:max-w-sm">
          <form onSubmit={handleUpdate}>
            <DialogHeader>
              <DialogTitle>Ubah Label</DialogTitle>
              <DialogDescription>Perbarui nama atau warna label.</DialogDescription>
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
                    className="size-8 rounded cursor-pointer border border-border p-0.5"
                  />
                  <Input
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    disabled={savingEdit}
                    className="text-xs uppercase"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingLabel(null)} disabled={savingEdit}>
                Batal
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
