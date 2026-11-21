/**
 * ReportExporter (PRD Bagian 8.1, Class 7, interface).
 * Polimorfisme: ReportService memilih implementasi CSV/TXT lewat kontrak ini.
 */

import type { ReportData } from '@/lib/exporters/ReportData';

export interface ReportExporter {
  readonly contentType: string;
  readonly fileExtension: string;
  export(data: ReportData): string;
}
