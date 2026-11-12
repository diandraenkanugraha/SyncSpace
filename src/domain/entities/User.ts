/**
 * Entitas User (PRD Bagian 8.1, Class 1-4).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { ThemePreference, parseThemePreference } from '@/domain/enums/ThemePreference';

/** Data mentah profil dari database (baris tabel profiles). */
export interface UserRecord {
  id: string;
  email: string;
  display_name: string;
  theme_preference: string | null;
  avatar_url: string | null;
  created_at: string;
}

const DISPLAY_NAME_MIN = 1;
const DISPLAY_NAME_MAX = 60;

/** Buat entitas User dari baris profil database; null jika data tidak valid. */
export function userFromRecord(record: UserRecord): User | null {
  try {
    return new User(
      record.id,
      record.email,
      record.display_name,
      record.theme_preference,
      record.avatar_url,
      record.created_at,
    );
  } catch {
    return null;
  }
}

export class User {
  private _id: string;
  private _email: string;
  private _displayName: string;
  private _themePreference: ThemePreference;
  private _avatarUrl: string | null;
  private _createdAt: string;

  constructor(
    id: string,
    email: string,
    displayName: string,
    themePreference: string | null = null,
    avatarUrl: string | null = null,
    createdAt: string = new Date().toISOString(),
  ) {
    const trimmedId = id.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = displayName.trim();
    const theme = parseThemePreference(themePreference) ?? ThemePreference.System;

    if (!trimmedId) {
      throw new Error('ID pengguna tidak boleh kosong.');
    }
    if (!isValidEmail(trimmedEmail)) {
      throw new Error('Email tidak valid.');
    }
    if (
      trimmedName.length < DISPLAY_NAME_MIN ||
      trimmedName.length > DISPLAY_NAME_MAX
    ) {
      throw new Error('Nama tampilan harus 1-60 karakter.');
    }
    if (avatarUrl !== null && !isValidHttpUrl(avatarUrl)) {
      throw new Error('URL avatar tidak valid.');
    }

    this._id = trimmedId;
    this._email = trimmedEmail;
    this._displayName = trimmedName;
    this._themePreference = theme;
    this._avatarUrl = avatarUrl;
    this._createdAt = createdAt;
  }

  get id(): string {
    return this._id;
  }

  get email(): string {
    return this._email;
  }

  get displayName(): string {
    return this._displayName;
  }

  get themePreference(): ThemePreference {
    return this._themePreference;
  }

  get avatarUrl(): string | null {
    return this._avatarUrl;
  }

  get createdAt(): string {
    return this._createdAt;
  }

  /** Ubah nama tampilan; melempar error jika tidak valid (1-60 karakter). */
  changeDisplayName(newName: string): void {
    const trimmed = newName.trim();
    if (trimmed.length < DISPLAY_NAME_MIN || trimmed.length > DISPLAY_NAME_MAX) {
      throw new Error('Nama tampilan harus 1-60 karakter.');
    }
    this._displayName = trimmed;
  }

  /** Ubah preferensi tema; melempar error jika nilai tidak valid. */
  changeTheme(preference: ThemePreference): void {
    if (!Object.values(ThemePreference).includes(preference)) {
      throw new Error('Preferensi tema tidak valid.');
    }
    this._themePreference = preference;
  }

  /** Ubah URL avatar; melempar error jika bukan http/https. Null menghapus. */
  changeAvatar(url: string | null): void {
    if (url !== null && !isValidHttpUrl(url)) {
      throw new Error('URL avatar tidak valid.');
    }
    this._avatarUrl = url;
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
