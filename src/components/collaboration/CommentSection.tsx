/**
 * Daftar komentar task (M5, US-E1).
 * Tampil penulis + waktu relatif; penulis boleh ubah/hapus miliknya,
 * Admin/Owner boleh hapus semua. Hak akses lewat PolicyFactory.forRole.
 */

'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, Edit02Icon, Comment01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole } from '@/domain/enums/MemberRole';
import { formatRelativeTime } from '@/lib/utils/time';
import type { CommentResponse } from '@/services/CommentService';

const CONTENT_MAX = 1000;

interface CommentSectionProps {
  taskId: string;
  myRole: string;
  currentUserId: string;
}

export function CommentSection({ taskId, myRole, currentUserId }: CommentSectionProps) {
  const policy = PolicyFactory.forRole((myRole as MemberRole) || MemberRole.Member);

  const [comments, setComments] = useState<CommentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadComments() {
      try {
        const res = await fetch(`/api/tasks/${taskId}/comments`);
        const json = await res.json();
        if (ignore) return;
        if (!res.ok || !json.ok) {
          setLoadFailed(true);
          toast.error('Gagal memuat komentar.');
          return;
        }
        setComments(json.data);
        setLoadFailed(false);
      } catch {
        if (!ignore) {
          setLoadFailed(true);
          toast.error('Terjadi kesalahan jaringan saat memuat komentar.');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    void loadComments();
    return () => {
      ignore = true;
    };
  }, [taskId, refreshKey]);

  function retryLoad() {
    setLoading(true);
    setLoadFailed(false);
    setRefreshKey((key) => key + 1);
  }

  function validateContent(value: string): string | null {
    const trimmed = value.trim();
    if (!trimmed) {
      toast.error('Komentar tidak boleh kosong.');
      return null;
    }
    if (trimmed.length > CONTENT_MAX) {
      toast.error(`Komentar maksimal ${CONTENT_MAX} karakter.`);
      return null;
    }
    return trimmed;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const content = validateContent(draft);
    if (!content) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error('Gagal mengirim komentar. Silakan coba lagi.');
        return;
      }
      setComments((prev) => [...prev, json.data]);
      setDraft('');
      toast.success('Komentar ditambahkan.');
    } catch {
      toast.error('Terjadi kesalahan jaringan saat mengirim komentar.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(comment: CommentResponse) {
    setEditingId(comment.id);
    setEditDraft(comment.content);
  }

  async function handleUpdate(commentId: string) {
    const content = validateContent(editDraft);
    if (!content) return;

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error('Gagal mengubah komentar. Silakan coba lagi.');
        return;
      }
      setComments((prev) => prev.map((item) => (item.id === commentId ? json.data : item)));
      setEditingId(null);
      toast.success('Komentar diperbarui.');
    } catch {
      toast.error('Terjadi kesalahan jaringan saat mengubah komentar.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(commentId: string) {
    if (!window.confirm('Hapus komentar ini? Tindakan ini tidak dapat dibatalkan.')) return;

    setDeletingId(commentId);
    try {
      const res = await fetch(`/api/comments/${commentId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error('Gagal menghapus komentar. Silakan coba lagi.');
        return;
      }
      setComments((prev) => prev.filter((item) => item.id !== commentId));
      toast.success('Komentar dihapus.');
    } catch {
      toast.error('Terjadi kesalahan jaringan saat menghapus komentar.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-4 border-t border-border pt-5">
      <h3 className="flex items-center gap-2 text-sm font-heading font-semibold text-foreground">
        <HugeiconsIcon icon={Comment01Icon} className="size-4" />
        Komentar ({comments.length})
      </h3>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      ) : loadFailed ? (
        <div className="space-y-2 rounded-lg border border-dashed border-border p-4 text-center">
          <p className="text-sm text-muted-foreground">Komentar gagal dimuat.</p>
          <Button type="button" variant="outline" size="sm" className="h-10" onClick={retryLoad}>
            Coba lagi
          </Button>
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada komentar. Jadilah yang pertama berkomentar.
        </p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => {
            const isOwn = comment.authorId === currentUserId;
            const canEdit = policy.canEditComment(isOwn);
            const canDelete = policy.canDeleteComment(isOwn);
            const isEditing = editingId === comment.id;
            const edited = comment.updatedAt !== comment.createdAt;

            return (
              <li key={comment.id} className="rounded-lg border border-border bg-card/40 p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-foreground">{comment.authorName}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {formatRelativeTime(comment.createdAt, new Date())}
                      {edited && ' (diedit)'}
                    </span>
                  </div>

                  {!isEditing && (canEdit || canDelete) && (
                    <div className="flex shrink-0 items-center gap-1">
                      {canEdit && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-10 text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => startEdit(comment)}
                          title="Ubah komentar"
                          aria-label="Ubah komentar"
                          disabled={deletingId === comment.id}
                        >
                          <HugeiconsIcon icon={Edit02Icon} className="size-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-10 text-destructive hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => void handleDelete(comment.id)}
                          title="Hapus komentar"
                          aria-label="Hapus komentar"
                          disabled={deletingId === comment.id}
                        >
                          <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-2 space-y-2">
                    <Textarea
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      maxLength={CONTENT_MAX}
                      rows={3}
                      disabled={savingEdit}
                      aria-label="Ubah isi komentar"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10"
                        onClick={() => setEditingId(null)}
                        disabled={savingEdit}
                      >
                        Batal
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-10"
                        onClick={() => void handleUpdate(comment.id)}
                        disabled={savingEdit}
                      >
                        {savingEdit ? 'Menyimpan...' : 'Simpan'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                    {comment.content}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleCreate} className="space-y-2.5 pt-1">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Tulis komentar..."
          maxLength={CONTENT_MAX}
          rows={2}
          disabled={submitting}
          aria-label="Komentar baru"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono tabular-nums text-muted-foreground">
            {draft.length}/{CONTENT_MAX}
          </span>
          <Button type="submit" size="sm" className="h-10" disabled={submitting || !draft.trim()}>
            {submitting ? 'Mengirim...' : 'Kirim Komentar'}
          </Button>
        </div>
      </form>
    </section>
  );
}
