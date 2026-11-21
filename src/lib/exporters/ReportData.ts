/**
 * ReportData (PRD Bagian 8.1, Class 7).
 * Bentuk data laporan board yang siap dipakai exporter (CSV/TXT).
 * Nilai teks kosong ("") berarti tidak ada; pemformatan tanggal dilakukan Service.
 */

export interface ReportSummary {
  boardName: string;
  /** Waktu laporan dibuat, ISO 8601. */
  generatedAt: string;
  total: number;
  done: number;
  overdue: number;
  /** Persentase selesai (0-100), bilangan bulat. */
  percentage: number;
}

export interface ReportRow {
  title: string;
  columnName: string;
  priority: string;
  /** Deadline absolut WIB ("YYYY-MM-DD HH:mm WIB") atau kosong. */
  deadline: string;
  assignee: string;
  /** Nama label digabung ", " atau kosong. */
  labels: string;
}

export interface ReportData {
  summary: ReportSummary;
  rows: ReportRow[];
}
