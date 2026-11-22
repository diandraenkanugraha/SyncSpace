/**
 * Fungsi murni form dokumen (M6, US-C1).
 * Dipakai UI untuk menghitung field yang berubah dan memetakan galat API.
 */

export interface DocumentSnapshot {
  title: string;
  content: string;
  category: string | null;
}

export interface DocumentDraft {
  title: string;
  content: string;
  category: string;
}

export interface DocumentChanges {
  title?: string;
  content?: string;
  category?: string | null;
}

/** Hanya field yang berbeda dari data tersimpan (judul/kategori di-trim). */
export function getDocumentChanges(
  original: DocumentSnapshot,
  draft: DocumentDraft,
): DocumentChanges {
  const changes: DocumentChanges = {};
  const title = draft.title.trim();
  const category = draft.category.trim();

  if (title !== original.title) changes.title = title;
  if (draft.content !== original.content) changes.content = draft.content;
  if (category !== (original.category ?? '')) {
    changes.category = category === '' ? null : category;
  }

  return changes;
}

/** Pesan galat tetap bahasa Indonesia; 400 boleh memakai pesan validasi API. */
export function documentErrorMessage(status: number, apiMessage?: string): string {
  if (status === 400) {
    return apiMessage?.trim() || 'Terjadi kesalahan. Silakan coba lagi.';
  }
  if (status === 401) return 'Sesi Anda berakhir. Silakan login ulang.';
  if (status === 403) return 'Anda tidak berhak melakukan aksi ini.';
  if (status === 404) return 'Dokumen tidak ditemukan.';
  return 'Terjadi kesalahan. Silakan coba lagi.';
}
