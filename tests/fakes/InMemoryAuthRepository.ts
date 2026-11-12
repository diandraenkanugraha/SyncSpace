/**
 * Fake in-memory AuthRepository untuk unit test Service (tanpa database).
 * Implementasi AuthRepository interface — bukti polimorfisme.
 * signUp sukses meniru trigger database: profil langsung dibuat di
 * ProfileRepository palsu (seperti handle_new_user di schema.sql).
 */

import type { AuthRepository, AuthCallResult } from '@/repositories/interfaces/AuthRepository';
import type { InMemoryProfileRepository } from './InMemoryProfileRepository';
import { ThemePreference } from '@/domain/enums/ThemePreference';

export class InMemoryAuthRepository implements AuthRepository {
  /** Akun terdaftar: email -> password. */
  readonly accounts = new Map<string, string>();
  /** Sesi aktif; signOut mengosongkan. */
  signedInEmail: string | null = null;
  /** Konfigurasi perilaku test. */
  duplicateEmailOnSignUp = false;
  weakPasswordOnSignUp = false;
  failSignUp = false;
  failSignIn = false;
  /** Simulasi trigger gagal: signUp sukses tapi profil tidak dibuat. */
  skipProfileSeedOnSignUp = false;
  private userIdCounter = 0;

  constructor(private readonly profileRepository?: InMemoryProfileRepository) {}

  async signUp(email: string, password: string, displayName: string): Promise<AuthCallResult> {
    if (this.failSignUp) return { ok: false, code: 'sign_up_failed' };
    if (this.duplicateEmailOnSignUp || this.accounts.has(email.toLowerCase())) {
      return { ok: false, code: 'user_already_exists' };
    }
    if (this.weakPasswordOnSignUp) return { ok: false, code: 'weak_password' };

    this.userIdCounter += 1;
    const userId = `user-${this.userIdCounter}`;
    this.accounts.set(email.toLowerCase(), password);

    // Tiru trigger handle_new_user: profil dibuat bersamaan dengan akun.
    if (!this.skipProfileSeedOnSignUp) {
      this.profileRepository?.seed({
        id: userId,
        email: email.toLowerCase(),
        displayName,
        themePreference: ThemePreference.System,
        avatarUrl: null,
        createdAt: '2026-11-12T00:00:00.000Z',
      });
    }

    return { ok: true, userId };
  }

  async signIn(email: string, password: string): Promise<AuthCallResult> {
    if (this.failSignIn) return { ok: false, code: 'invalid_credentials' };
    const stored = this.accounts.get(email.toLowerCase());
    if (!stored || stored !== password) {
      return { ok: false, code: 'invalid_credentials' };
    }
    this.signedInEmail = email.toLowerCase();
    // Id di sini harus sama dengan id profil yang di-seed (trigger database).
    return { ok: true, userId: this.findUserIdByEmail(email.toLowerCase()) ?? email.toLowerCase() };
  }

  async signOut(): Promise<void> {
    this.signedInEmail = null;
  }

  private findUserIdByEmail(email: string): string | null {
    if (!this.profileRepository) return null;
    for (const profile of this.profileRepository.profiles.values()) {
      if (profile.email === email) return profile.id;
    }
    return null;
  }
}
