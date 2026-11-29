/**
 * Entitas WorkspaceMember (PRD Bagian 8.1, Class 1-4).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { MemberRole, parseMemberRole } from '@/domain/enums/MemberRole';
import { DomainValidationError } from '@/domain/DomainValidationError';

/** Data mentah anggota dari database (baris tabel workspace_members + join profiles). */
export interface WorkspaceMemberRecord {
  user_id: string;
  display_name: string;
  email: string;
  role: string;
  joined_at: string;
}

const ROLE_OWNER = MemberRole.Owner;

/** Buat entitas WorkspaceMember dari baris database; null jika data tidak valid. */
export function memberFromRecord(record: WorkspaceMemberRecord): WorkspaceMember | null {
  try {
    return new WorkspaceMember(
      record.user_id,
      record.display_name,
      record.email,
      record.role,
      record.joined_at,
    );
  } catch {
    return null;
  }
}

export class WorkspaceMember {
  private _userId: string;
  private _displayName: string;
  private _email: string;
  private _role: MemberRole;
  private _joinedAt: string;

  constructor(
    userId: string,
    displayName: string,
    email: string,
    role: string,
    joinedAt: string,
  ) {
    const trimmedUserId = userId.trim();
    const trimmedDisplayName = displayName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const roleParsed = parseMemberRole(role) ?? MemberRole.Member;

    if (!trimmedUserId) throw new DomainValidationError('ID pengguna tidak boleh kosong.');
    if (!trimmedDisplayName) throw new DomainValidationError('Nama tampilan tidak boleh kosong.');
    if (!isValidEmail(trimmedEmail)) throw new DomainValidationError('Email tidak valid.');

    this._userId = trimmedUserId;
    this._displayName = trimmedDisplayName;
    this._email = trimmedEmail;
    this._role = roleParsed;
    this._joinedAt = joinedAt;
  }

  get userId(): string { return this._userId; }
  get displayName(): string { return this._displayName; }
  get email(): string { return this._email; }
  get role(): MemberRole { return this._role; }
  get joinedAt(): string { return this._joinedAt; }

  /** Ubah peran; melempar error jika mencoba mengubah ke Owner (tidak diizinkan). */
  changeRole(newRole: MemberRole): void {
    if (newRole === ROLE_OWNER)
      throw new DomainValidationError('Peran Owner tidak dapat diberikan lewat perubahan peran.');
    this._role = newRole;
  }

  /** Cek apakah anggota ini Owner. */
  isOwner(): boolean {
    return this._role === ROLE_OWNER;
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}