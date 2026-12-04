/**
 * Tombol Ekspor laporan board (M7, US-I1).
 * Dua tombol CSV/TXT; unduhan lewat fetch + blob, nama dari Content-Disposition.
 */

'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Download01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { parseContentDispositionFilename } from '@/lib/utils/downloadFilename';

type ReportFormat = 'csv' | 'txt';

const FALLBACK_FILENAME: Record<ReportFormat, string> = {
  csv: 'laporan.csv',
  txt: 'laporan.txt',
};

function errorMessage(status: number): string {
  if (status === 401) return 'Sesi Anda berakhir. Silakan login ulang.';
  if (status === 404) return 'Board tidak ditemukan.';
  return 'Gagal mengunduh laporan. Silakan coba lagi.';
}

export function ExportReportButton({ boardId }: { boardId: string }) {
  const [downloading, setDownloading] = useState<ReportFormat | null>(null);
  const busyRef = useRef(false);

  async function handleExport(format: ReportFormat) {
    if (busyRef.current) return;
    busyRef.current = true;
    setDownloading(format);

    try {
      const res = await fetch(`/api/boards/${boardId}/report?format=${format}`, {
        credentials: 'same-origin',
      });

      // Respons non-2xx tidak boleh diunduh sebagai berkas.
      if (!res.ok) {
        toast.error(errorMessage(res.status));
        return;
      }

      const blob = await res.blob();
      const filename =
        parseContentDispositionFilename(res.headers.get('Content-Disposition')) ??
        FALLBACK_FILENAME[format];

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      // Beri waktu browser memulai unduhan sebelum blob dilepas.
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      toast.success('Laporan berhasil diunduh.');
    } catch {
      toast.error('Gagal mengunduh laporan. Silakan coba lagi.');
    } finally {
      busyRef.current = false;
      setDownloading(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">Ekspor</span>
      {(['csv', 'txt'] as const).map((format) => (
        <Button
          key={format}
          variant="outline"
          size="sm"
          className="h-10 min-w-20 gap-1.5 text-xs font-medium motion-safe:transition-colors"
          disabled={downloading !== null}
          aria-label={`Ekspor laporan ${format.toUpperCase()}`}
          onClick={() => handleExport(format)}
        >
          <HugeiconsIcon icon={Download01Icon} className="size-4 shrink-0" />
          {downloading === format ? 'Mengunduh...' : format.toUpperCase()}
        </Button>
      ))}
    </div>
  );
}
