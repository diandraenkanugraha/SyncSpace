/**
 * TextReportExporter (PRD Bagian 8.1, Class 7; US-I1).
 * Teks biasa yang mudah dibaca manusia: ringkasan lalu daftar task.
 * Tidak memakai awalan ' karena bukan format spreadsheet.
 */

import type { ReportData } from '@/lib/exporters/ReportData';
import type { ReportExporter } from '@/lib/exporters/ReportExporter';
import { splitWib } from '@/lib/utils/deadline';

function wibDateTime(iso: string): string {
  const { date, time } = splitWib(iso);
  return `${date} ${time} WIB`;
}

function orDash(value: string): string {
  return value === '' ? '-' : value;
}

export class TextReportExporter implements ReportExporter {
  readonly contentType = 'text/plain; charset=utf-8';
  readonly fileExtension = 'txt';

  export(data: ReportData): string {
    const { summary, rows } = data;
    const lines = [
      `LAPORAN BOARD: ${summary.boardName}`,
      `Dibuat: ${wibDateTime(summary.generatedAt)}`,
      `Total task: ${summary.total}`,
      `Selesai: ${summary.done}`,
      `Terlambat: ${summary.overdue}`,
      `Persentase selesai: ${summary.percentage}%`,
      '',
      'DAFTAR TASK',
    ];

    if (rows.length === 0) {
      lines.push('Tidak ada task.');
    }

    rows.forEach((row, index) => {
      lines.push(
        `${index + 1}. ${row.title}`,
        `   Kolom: ${row.columnName} | Prioritas: ${row.priority}`,
        `   Deadline: ${orDash(row.deadline)}`,
        `   Assignee: ${orDash(row.assignee)}`,
        `   Label: ${orDash(row.labels)}`,
        '',
      );
    });

    return `${lines.join('\n').trimEnd()}\n`;
  }
}
