/**
 * Fake in-memory ProfileRepository untuk unit test Service (tanpa database).
 * Implementasi ProfileRepository interface — bukti polimorfisme.
 */

import type {
  ProfileRepository,
  ProfileData,
  ProfileUpdateData,
} from '@/repositories/interfaces/ProfileRepository';

export class InMemoryProfileRepository implements ProfileRepository {
  /** Profil: id -> data. */
  readonly profiles = new Map<string, ProfileData>();
  failUpdate = false;

  async findByUserId(userId: string): Promise<ProfileData | null> {
    return this.profiles.get(userId) ?? null;
  }

  async listDisplayNames(userIds: string[]): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    for (const id of userIds) {
      const profile = this.profiles.get(id);
      if (profile) names.set(id, profile.displayName);
    }
    return names;
  }

  async update(userId: string, data: ProfileUpdateData): Promise<ProfileData | null> {
    if (this.failUpdate) return null;
    const existing = this.profiles.get(userId);
    if (!existing) return null;

    const updated: ProfileData = {
      ...existing,
      displayName: data.displayName ?? existing.displayName,
      avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : existing.avatarUrl,
      themePreference: data.themePreference ?? existing.themePreference,
    };
    this.profiles.set(userId, updated);
    return updated;
  }

  /** Helper test: tambahkan profil langsung (seperti hasil trigger database). */
  seed(profile: ProfileData): void {
    this.profiles.set(profile.id, profile);
  }
}
