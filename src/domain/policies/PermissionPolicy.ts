/**
 * PermissionPolicy (PRD Bagian 8.1, Class 6, abstract).
 * Mencakup SELURUH matriks PRD Bagian 4 agar dipakai ulang M3-M7.
 * Semua method murni boolean tanpa side effect.
 * Abstraction & polymorphism: Service hanya memanggil kontrak ini; perilaku
 * ditentukan subclass yang dipilih PolicyFactory.
 */

import { MemberRole } from '@/domain/enums/MemberRole';

export abstract class PermissionPolicy {
  /** Peran pemilik policy ini (Owner/Admin/Member). */
  protected readonly role: MemberRole;

  constructor(role: MemberRole) {
    this.role = role;
  }

  // --- Workspace ---
  abstract canUpdateWorkspace(): boolean;
  abstract canDeleteWorkspace(): boolean;

  // --- Anggota ---
  /** Tambah anggota dengan targetRole tertentu. */
  abstract canAddMember(targetRole: MemberRole): boolean;
  /** Hapus anggota dengan targetRole tertentu. */
  abstract canRemoveMember(targetRole: MemberRole): boolean;
  /** Ubah peran anggota lain (hanya Owner). */
  abstract canChangeRole(): boolean;

  // --- Board ---
  abstract canManageBoard(): boolean;

  // --- Label ---
  /** Buat/ubah/hapus label workspace (PRD Bagian 4: semua peran). */
  abstract canManageLabels(): boolean;

  // --- Task ---
  abstract canWriteTask(): boolean;
  /** Hapus task; isOwnContent = task milik sendiri. */
  abstract canDeleteTask(isOwnContent: boolean): boolean;

  // --- Komentar ---
  abstract canComment(): boolean;
  /** Hapus komentar; isOwnContent = komentar milik sendiri. */
  abstract canDeleteComment(isOwnContent: boolean): boolean;
  /** Ubah komentar: hanya penulisnya (semua peran). */
  abstract canEditComment(isAuthor: boolean): boolean;

  // --- Dokumen ---
  abstract canWriteDocument(): boolean;
  /** Hapus dokumen; isOwnContent = dokumen milik sendiri. */
  abstract canDeleteDocument(isOwnContent: boolean): boolean;

  // --- Ekspor ---
  abstract canExportReport(): boolean;
}