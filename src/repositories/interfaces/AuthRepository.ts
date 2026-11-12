/**
 * Interface AuthRepository (M1, disetujui pemilik proyek).
 * Satu-satunya abstraksi untuk operasi auth Supabase di luar proxy.
 * Profil diambil AuthService lewat ProfileRepository, bukan di sini.
 */

export interface AuthRepository {
  /**
   * Daftar akun baru (sesi langsung aktif karena Confirm email dimatikan).
   * Mengembalikan userId atau kode error singkat tanpa pesan mentah.
   */
  signUp(email: string, password: string, displayName: string): Promise<AuthCallResult>;

  /** Login; mengembalikan userId atau kode error singkat. */
  signIn(email: string, password: string): Promise<AuthCallResult>;

  /** Keluar: hapus cookie sesi. */
  signOut(): Promise<void>;
}

/** Hasil panggilan auth: userId atau kode error singkat. */
export type AuthCallResult =
  | { ok: true; userId: string }
  | { ok: false; code: string };
