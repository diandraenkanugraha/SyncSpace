/**
 * CsvReportExporter (PRD Bagian 8.1, Class 7; US-I1).
 * UTF-8 BOM, CRLF, escape kutip/koma/baris baru, dan cegah CSV injection
 * dengan awalan ' pada sel teks yang diawali = + - @ (atau tab/CR).
 */

import type { ReportData } from '@/lib/exporters/ReportData';
import type { ReportExporter } from '@/lib/exporters/ReportExporter';
import { splitWib } from '@/lib/utils/deadline';

const BOM = '\uFEFF';
const CRLF = '\r\n';
/** Petunjuk Excel: pakai koma sebagai pemisah apa pun pengaturan regional Windows. */
const SEP_HINT = 'sep=,';
const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const NEEDS_QUOTE = /[",\r\n]/;

/** Escape satu sel CSV; angka dibiarkan agar tetap numerik di Excel. */
function escapeCell(value: string | number): string {
  if (typeof value === 'number') return String(value);
  const guarded = FORMULA_PREFIX.test(value) ? `'${value}` : value;
  if (!NEEDS_QUOTE.test(guarded)) return guarded;
  return `"${guarded.replace(/"/g, '""')}"`;
}

/** Ubah waktu ISO menjadi teks absolut WIB: "YYYY-MM-DD HH:mm WIB". */
function wibDateTime(iso: string): string {
  const { date, time } = splitWib(iso);
  return `${date} ${time} WIB`;
}

export class CsvReportExporter implements ReportExporter {
  readonly contentType = 'text/csv; charset=utf-8';
  readonly fileExtension = 'csv';

  export(data: ReportData): string {
    const rows: Array<Array<string | number>> = [
      ['Nama Board', data.summary.boardName],
      ['Dibuat', wibDateTime(data.summary.generatedAt)],
      ['Total Task', data.summary.total],
      ['Selesai', data.summary.done],
      ['Terlambat', data.summary.overdue],
      ['Persentase Selesai', `${data.summary.percentage}%`],
      [],
      ['Judul', 'Kolom', 'Prioritas', 'Deadline', 'Assignee', 'Label'],
      ...data.rows.map((row) => [
        row.title,
        row.columnName,
        row.priority,
        row.deadline,
        row.assignee,
        row.labels,
      ]),
    ];

    const body = rows.map((row) => row.map(escapeCell).join(',')).join(CRLF);
    return `${BOM}${SEP_HINT}${CRLF}${body}${CRLF}`;
  }
}
