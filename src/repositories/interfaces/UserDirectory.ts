/**
 * Interface UserDirectory (PRD Bagian 8.1).
 * Cari pengguna berdasarkan email (untuk tambah anggota via email).
 */

export interface UserDirectoryEntry {
  id: string;
  displayName: string;
  email: string;
}

export interface UserDirectory {
  /** Cari user by email (normalized trim+lowercase); null jika tidak ditemukan. */
  findByEmail(email: string): Promise<UserDirectoryEntry | null>;
}