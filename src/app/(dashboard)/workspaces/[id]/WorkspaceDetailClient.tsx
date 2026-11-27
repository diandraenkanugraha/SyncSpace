/**
 * Komponen Klien Detail Workspace (M2).
 * View murni memanggil Route Handler API melalui fetch.
 * Hak akses dievaluasi melalui PolicyFactory.forRole(myRole).
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft02Icon,
  Add01Icon,
  Delete02Icon,
  Edit02Icon,
  UserGroupIcon,
  Logout04Icon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole } from '@/domain/enums/MemberRole';
import { BoardList } from '@/components/kanban/BoardList';
import { ActivityFeed } from '@/components/collaboration/ActivityFeed';
import { WorkspaceAnalyticsPanel } from '@/components/analytics/WorkspaceAnalyticsPanel';
import type { WorkspaceResponseData, MemberResponseData } from '@/controllers/workspaceController';

interface WorkspaceDetailClientProps {
  workspaceId: string;
  currentUserId: string;
}

export function WorkspaceDetailClient({ workspaceId, currentUserId }: WorkspaceDetailClientProps) {
  const router = useRouter();

  const [workspace, setWorkspace] = useState<WorkspaceResponseData | null>(null);
  const [members, setMembers] = useState<MemberResponseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete dialog state (US-B2: ketik nama workspace)
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmDeleteName, setConfirmDeleteName] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Add member dialog state (US-B3)
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<string>(MemberRole.Member);
  const [addingMember, setAddingMember] = useState(false);

  // Remove/leave member dialog state (US-B4)
  const [removeTarget, setRemoveTarget] = useState<MemberResponseData | null>(null);
  const [removingMember, setRemovingMember] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);
  const [membersKey, setMembersKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadWorkspace() {
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}`);
        const json = await res.json();
        if (ignore) return;
        if (!res.ok || !json.ok) {
          if (res.status === 404 || json.error?.code === 'NOT_FOUND') {
            setNotFound(true);
          } else {
            toast.error(json.error?.message ?? 'Gagal memuat workspace.');
          }
          return;
        }
        setWorkspace(json.data);
        setEditName(json.data.name);
        setEditDescription(json.data.description ?? '');
      } catch {
        if (!ignore) toast.error('Terjadi kesalahan jaringan.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadWorkspace();
    return () => {
      ignore = true;
    };
  }, [workspaceId, refreshKey]);

  useEffect(() => {
    let ignore = false;
    async function loadMembers() {
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/members`);
        const json = await res.json();
        if (ignore) return;
        if (res.ok && json.ok) {
          setMembers(json.data);
        }
      } catch {
        if (!ignore) toast.error('Gagal memuat daftar anggota.');
      }
    }

    loadMembers();
    return () => {
      ignore = true;
    };
  }, [workspaceId, membersKey]);

  // Evaluasi policy menggunakan PolicyFactory
  const role = workspace?.myRole ? (workspace.myRole as MemberRole) : null;
  const policy = role ? PolicyFactory.forRole(role) : null;

  const canEditWorkspace = policy ? policy.canUpdateWorkspace() : false;
  const canDeleteWorkspace = policy ? policy.canDeleteWorkspace() && workspace?.type !== 'personal' : false;

  const allowedAddRoles = policy
    ? [
        ...(policy.canAddMember(MemberRole.Member) ? [{ value: MemberRole.Member, label: 'Member' }] : []),
        ...(policy.canAddMember(MemberRole.Admin) ? [{ value: MemberRole.Admin, label: 'Admin' }] : []),
      ]
    : [];
  const canAddMember = workspace?.type !== 'personal' && allowedAddRoles.length > 0;

  async function handleUpdateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) {
      toast.error('Nama workspace wajib diisi.');
      return;
    }
    if (trimmed.length > 60) {
      toast.error('Nama workspace maksimal 60 karakter.');
      return;
    }
    if (editDescription.trim().length > 500) {
      toast.error('Deskripsi maksimal 500 karakter.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          description: editDescription.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal memperbarui workspace.');
        return;
      }
      toast.success('Workspace berhasil diperbarui!');
      setWorkspace(json.data);
      setRefreshKey((k) => k + 1);
      setEditOpen(false);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace) return;
    if (confirmDeleteName !== workspace.name) {
      toast.error('Nama workspace yang dimasukkan tidak cocok.');
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal menghapus workspace.');
        return;
      }
      toast.success('Workspace berhasil dihapus.');
      router.push('/workspaces');
      router.refresh();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    const email = newMemberEmail.trim();
    if (!email) {
      toast.error('Email wajib diisi.');
      return;
    }

    setAddingMember(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          role: newMemberRole,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal menambah anggota.');
        return;
      }
      toast.success('Anggota berhasil ditambahkan!');
      setNewMemberEmail('');
      setAddMemberOpen(false);
      setMembersKey((k) => k + 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setAddingMember(false);
    }
  }

  async function handleChangeRole(memberUserId: string, newRole: string) {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members/${memberUserId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal mengubah peran.');
        return;
      }
      toast.success('Peran anggota berhasil diperbarui!');
      setMembersKey((k) => k + 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    }
  }

  async function handleConfirmRemoveMember() {
    if (!removeTarget) return;
    const isSelf = removeTarget.userId === currentUserId;

    setRemovingMember(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members/${removeTarget.userId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? (isSelf ? 'Gagal keluar dari workspace.' : 'Gagal mengeluarkan anggota.'));
        return;
      }

      toast.success(isSelf ? 'Anda telah keluar dari workspace.' : 'Anggota berhasil dikeluarkan.');
      setRemoveTarget(null);

      if (isSelf) {
        router.push('/workspaces');
        router.refresh();
      } else {
        setMembersKey((k) => k + 1);
      }
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setRemovingMember(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen px-4 py-8">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <Skeleton className="h-8 w-48" />
          <Card className="p-6 space-y-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-20" />
            </div>
          </Card>
          <Card className="p-6 space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        </div>
      </main>
    );
  }

  if (notFound || !workspace) {
    return (
      <main className="min-h-screen px-4 py-8">
        <div className="mx-auto w-full max-w-2xl text-center">
          <Card className="p-8">
            <h2 className="text-xl font-bold">Workspace Tidak Ditemukan</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Workspace tidak ditemukan atau Anda tidak memiliki akses ke ruang kerja ini.
            </p>
            <div className="mt-6">
              <Link href="/workspaces">
                <Button variant="outline" className="gap-2">
                  <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4" />
                  Kembali ke Daftar Workspace
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/workspaces" className="hover:text-foreground flex items-center gap-1">
            <HugeiconsIcon icon={ArrowLeft02Icon} className="size-3.5" />
            Daftar Workspace
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium truncate max-w-xs">{workspace.name}</span>
        </div>

        {/* Info & Aksi Workspace */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-2xl font-bold tracking-tight">{workspace.name}</CardTitle>
                  <Badge variant={workspace.type === 'personal' ? 'outline' : 'secondary'}>
                    {workspace.type === 'personal' ? 'Pribadi' : 'Grup'}
                  </Badge>
                  <Badge variant="default" className="text-xs">
                    Peran: {workspace.myRole}
                  </Badge>
                </div>
                <CardDescription className="text-sm pt-1">
                  {workspace.description || 'Tidak ada deskripsi.'}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEditWorkspace && (
                  <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} className="gap-1.5">
                    <HugeiconsIcon icon={Edit02Icon} className="size-3.5" />
                    Ubah
                  </Button>
                )}
                {canDeleteWorkspace && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setConfirmDeleteName('');
                      setDeleteOpen(true);
                    }}
                    className="gap-1.5"
                  >
                    <HugeiconsIcon icon={Delete02Icon} className="size-3.5" />
                    Hapus
                  </Button>
                )}
                <Button asChild variant="outline" size="sm" className="h-10">
                  <Link href={`/workspaces/${workspaceId}/documents`}>Dokumen</Link>
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Daftar Board Kanban (M3) */}
        <BoardList
          workspaceId={workspaceId}
          canManageBoard={Boolean(policy?.canManageBoard())}
          canManageLabels={Boolean(policy?.canManageLabels())}
        />

        {/* Analytics workspace (M6, US-G2) */}
        <WorkspaceAnalyticsPanel workspaceId={workspaceId} />

        {/* Daftar Anggota */}
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <HugeiconsIcon icon={UserGroupIcon} className="size-5" />
                Anggota Workspace ({members.length})
              </CardTitle>
              <CardDescription className="text-xs">
                {workspace.type === 'personal'
                  ? 'Workspace Pribadi hanya dapat digunakan oleh pemilik akun.'
                  : 'Daftar pengguna yang memiliki akses ke ruang kerja ini.'}
              </CardDescription>
            </div>

            {canAddMember && (
              <Button size="sm" onClick={() => setAddMemberOpen(true)} className="gap-1.5 w-full sm:w-auto">
                <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
                Tambah Anggota
              </Button>
            )}
          </CardHeader>

          <CardContent className="divide-y divide-border">
            {members.map((member) => {
              const isSelf = member.userId === currentUserId;
              const isTargetOwner = member.role === 'owner';
              const canChangeThisMemberRole = policy ? policy.canChangeRole() && !isTargetOwner : false;
              const canRemoveThisMember = isSelf
                ? !isTargetOwner
                : policy
                  ? policy.canRemoveMember(member.role as MemberRole) && !isTargetOwner
                  : false;

              return (
                <div key={member.userId} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{member.displayName}</span>
                      {isSelf && (
                        <Badge variant="outline" className="text-[10px]">
                          Anda
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Ubah peran dropdown jika diizinkan policy */}
                    {canChangeThisMemberRole ? (
                      <div className="w-28">
                        <Select
                          value={member.role}
                          onValueChange={(val) => handleChangeRole(member.userId, val)}
                        >
                          <SelectTrigger size="sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={MemberRole.Admin}>Admin</SelectItem>
                            <SelectItem value={MemberRole.Member}>Member</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <Badge variant={member.role === 'owner' ? 'default' : member.role === 'admin' ? 'secondary' : 'outline'}>
                        {member.role}
                      </Badge>
                    )}

                    {/* Tombol keluar / hapus anggota */}
                    {canRemoveThisMember && (
                      <Button
                        variant={isSelf ? 'outline' : 'ghost'}
                        size="sm"
                        onClick={() => setRemoveTarget(member)}
                        className={isSelf ? 'text-xs gap-1' : 'text-destructive hover:text-destructive size-7 p-0'}
                        title={isSelf ? 'Keluar dari Workspace' : 'Hapus Anggota'}
                      >
                        {isSelf ? (
                          <>
                            <HugeiconsIcon icon={Logout04Icon} className="size-3.5" />
                            Keluar
                          </>
                        ) : (
                          <HugeiconsIcon icon={Delete02Icon} className="size-3.5" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Activity log (M5, US-E2) */}
        <ActivityFeed workspaceId={workspaceId} />

        {/* Dialog Ubah Workspace */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="sm:max-w-md">
            <form onSubmit={handleUpdateWorkspace}>
              <DialogHeader>
                <DialogTitle>Ubah Workspace</DialogTitle>
                <DialogDescription>Perbarui nama dan deskripsi workspace ini.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-name">
                    Nama Workspace <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    maxLength={60}
                    disabled={savingEdit}
                    required
                  />
                  <p className="text-xs text-muted-foreground">1-60 karakter.</p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-desc">Deskripsi</Label>
                  <Textarea
                    id="edit-desc"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    maxLength={500}
                    rows={3}
                    disabled={savingEdit}
                  />
                  <p className="text-xs text-muted-foreground">Maksimal 500 karakter.</p>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)} disabled={savingEdit}>
                  Batal
                </Button>
                <Button type="submit" disabled={savingEdit}>
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Dialog Hapus Workspace (US-B2: ketik nama workspace) */}
        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogContent className="sm:max-w-md">
            <form onSubmit={handleDeleteWorkspace}>
              <DialogHeader>
                <DialogTitle className="text-destructive">Hapus Workspace</DialogTitle>
                <DialogDescription>
                  Tindakan ini permanen dan tidak dapat dibatalkan. Seluruh data di dalamnya akan terhapus.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="rounded-md border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">
                  Ketik nama workspace <strong>{workspace.name}</strong> di bawah untuk mengonfirmasi penghapusan.
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirm-delete">Konfirmasi Nama Workspace</Label>
                  <Input
                    id="confirm-delete"
                    value={confirmDeleteName}
                    onChange={(e) => setConfirmDeleteName(e.target.value)}
                    placeholder={workspace.name}
                    disabled={deleting}
                    autoFocus
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={confirmDeleteName !== workspace.name || deleting}
                >
                  {deleting ? 'Menghapus...' : 'Saya Mengerti, Hapus Workspace'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Dialog Tambah Anggota (US-B3) */}
        <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
          <DialogContent className="sm:max-w-md">
            <form onSubmit={handleAddMember}>
              <DialogHeader>
                <DialogTitle>Tambah Anggota Baru</DialogTitle>
                <DialogDescription>
                  Masukkan alamat email pengguna terdaftar untuk mengajaknya ke workspace ini.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="member-email">
                    Email Pengguna <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="member-email"
                    type="email"
                    placeholder="nama@email.com"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    disabled={addingMember}
                    required
                    autoFocus
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="member-role">Peran</Label>
                  <Select
                    value={newMemberRole}
                    onValueChange={(val) => setNewMemberRole(val)}
                    disabled={addingMember}
                  >
                    <SelectTrigger id="member-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {allowedAddRoles.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAddMemberOpen(false)} disabled={addingMember}>
                  Batal
                </Button>
                <Button type="submit" disabled={addingMember}>
                  {addingMember ? 'Menambahkan...' : 'Tambah Anggota'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Dialog Konfirmasi Hapus/Keluar Anggota (US-B4) */}
        <Dialog open={Boolean(removeTarget)} onOpenChange={(open) => !open && setRemoveTarget(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {removeTarget?.userId === currentUserId ? 'Keluar dari Workspace?' : 'Keluarkan Anggota?'}
              </DialogTitle>
              <DialogDescription>
                {removeTarget?.userId === currentUserId
                  ? `Apakah Anda yakin ingin keluar dari workspace "${workspace.name}"?`
                  : `Apakah Anda yakin ingin mengeluarkan ${removeTarget?.displayName} (${removeTarget?.email}) dari workspace?`}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setRemoveTarget(null)} disabled={removingMember}>
                Batal
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleConfirmRemoveMember}
                disabled={removingMember}
              >
                {removingMember ? 'Memproses...' : removeTarget?.userId === currentUserId ? 'Keluar' : 'Keluarkan'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
