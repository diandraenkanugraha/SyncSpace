/**
 * Utilitas murni nama berkas unduhan (M7, US-I1).
 * Hanya mengenali parameter `filename=` biasa (bukan `filename*=`).
 */

export function parseContentDispositionFilename(
  header: string | null | undefined,
): string | null {
  if (!header) return null;

  const match = /(?:^|;)\s*filename\s*=\s*(?:"([^"]*)"|([^;]*))/i.exec(header);
  const value = (match?.[1] ?? match?.[2] ?? '').trim();

  if (!value || value.includes('/') || value.includes('\\')) return null;
  return value;
}
