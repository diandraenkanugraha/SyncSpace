/**
 * RepositoryError (PRD Bagian 8.1 / Standar Error SyncSpace).
 * Dilempar oleh implementasi Repository jika terjadi kegagalan tak terduga pada layer database.
 * Service menangkap error ini dan mengubahnya menjadi Result gagal (INTERNAL / CONFLICT).
 */

export class RepositoryError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'RepositoryError';
    this.code = code;
  }
}
