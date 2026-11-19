/**
 * Teks Indonesia untuk activity log (PRD US-E2). Fungsi murni.
 * Metadata berasal dari Service: title, from, to, role.
 */

export interface ActivityDisplayInput {
  action: string;
  metadata: Record<string, string> | null;
}

const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
};

function quoted(value: string | undefined): string {
  return value ? ` "${value}"` : '';
}

function roleLabel(value: string | undefined): string {
  if (!value) return 'anggota';
  return ROLE_LABELS[value] ?? value;
}

/** Kalimat aktivitas berbahasa Indonesia; tanpa metadata tetap terbaca. */
export function formatActivity({ action, metadata }: ActivityDisplayInput): string {
  const meta = metadata ?? {};
  const title = meta.title;

  switch (action) {
    case 'created':
      return `Membuat task${quoted(title)}`;
    case 'updated':
      return `Memperbarui task${quoted(title)}`;
    case 'moved':
      return meta.from && meta.to
        ? `Memindahkan task dari kolom "${meta.from}" ke "${meta.to}"`
        : 'Memindahkan task ke kolom lain';
    case 'deleted':
      return `Menghapus task${quoted(title)}`;
    case 'commented':
      return `Mengomentari task${quoted(title)}`;
    case 'member_added':
      return meta.role
        ? `Menambahkan anggota baru sebagai ${roleLabel(meta.role)}`
        : 'Menambahkan anggota baru';
    case 'member_removed':
      return 'Menghapus anggota dari workspace';
    case 'role_changed':
      return meta.from && meta.to
        ? `Mengubah peran anggota dari ${roleLabel(meta.from)} menjadi ${roleLabel(meta.to)}`
        : 'Mengubah peran anggota';
    default:
      return 'Melakukan aktivitas';
  }
}
