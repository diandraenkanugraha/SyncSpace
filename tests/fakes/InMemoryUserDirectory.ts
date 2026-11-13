/**
 * Fake in-memory UserDirectory untuk unit test Service (tanpa database).
 * Implementasi UserDirectory interface — bukti polimorfisme.
 */

import { UserDirectory, UserDirectoryEntry } from '@/repositories/interfaces/UserDirectory';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryUserDirectory implements UserDirectory {
  /** User: email (lowercase) -> entry. */
  readonly users = new Map<string, UserDirectoryEntry>();

  failFind = false;
  throwError = false;

  async findByEmail(email: string): Promise<UserDirectoryEntry | null> {
    if (this.throwError) throw new RepositoryError('Gagal kueri user directory.');
    if (this.failFind) return null;
    return this.users.get(email.trim().toLowerCase()) ?? null;
  }

  /** Helper test: seed user langsung. */
  seed(entry: UserDirectoryEntry): void {
    this.users.set(entry.email.toLowerCase(), entry);
  }
}
