/**
 * Unit test CsvReportExporter dan TextReportExporter (M7, US-I1).
 * Menutupi BOM, escape kutip/koma/baris baru, CSV injection, ringkasan,
 * total 0, dan teks yang bukan rumus.
 */

import { describe, it, expect } from 'vitest';
import { CsvReportExporter } from '@/lib/exporters/CsvReportExporter';
import { TextReportExporter } from '@/lib/exporters/TextReportExporter';
import type { ReportData, ReportRow } from '@/lib/exporters/ReportData';

function makeData(overrides: {
  summary?: Partial<ReportData['summary']>;
  rows?: ReportRow[];
} = {}): ReportData {
  return {
    summary: {
      boardName: 'Board A',
      generatedAt: '2026-11-20T04:00:00.000Z',
      total: 1,
      done: 1,
      overdue: 0,
      percentage: 100,
      ...overrides.summary,
    },
    rows: overrides.rows ?? [{
      title: 'Task 1',
      columnName: 'Done',
      priority: 'medium',
      deadline: '2026-11-20 23:59 WIB',
      assignee: 'Budi',
      labels: 'UI, Backend',
    }],
  };
}

describe('CsvReportExporter', () => {
  const exporter = new CsvReportExporter();

  it('memakai UTF-8 BOM, petunjuk sep=, CRLF, contentType, dan ekstensi csv', () => {
    const csv = exporter.export(makeData());
    expect(csv.charCodeAt(0)).toBe(0xFEFF);
    expect(csv.startsWith('\uFEFFsep=,\r\n')).toBe(true);
    expect(csv).toContain('\r\n');
    expect(exporter.contentType).toBe('text/csv; charset=utf-8');
    expect(exporter.fileExtension).toBe('csv');
  });

  it('menulis ringkasan, baris kosong, header, lalu baris task', () => {
    const csv = exporter.export(makeData());
    expect(csv).toContain('Nama Board,Board A');
    expect(csv).toContain('Dibuat,2026-11-20 11:00 WIB');
    expect(csv).toContain('Total Task,1');
    expect(csv).toContain('Selesai,1');
    expect(csv).toContain('Terlambat,0');
    expect(csv).toContain('Persentase Selesai,100%');
    expect(csv).toContain('\r\n\r\nJudul,Kolom,Prioritas,Deadline,Assignee,Label\r\n');
    expect(csv).toContain('Task 1,Done,medium,2026-11-20 23:59 WIB,Budi,"UI, Backend"');
  });

  it('meng-escape tanda kutip ganda dan koma', () => {
    const csv = exporter.export(makeData({
      summary: { boardName: 'Board A, B' },
      rows: [{
        title: 'Dia bilang "halo", lalu pergi',
        columnName: 'To Do',
        priority: 'high',
        deadline: '',
        assignee: '',
        labels: '',
      }],
    }));
    expect(csv).toContain('Nama Board,"Board A, B"');
    expect(csv).toContain('"Dia bilang ""halo"", lalu pergi"');
  });

  it('meng-escape baris baru di dalam sel', () => {
    const csv = exporter.export(makeData({
      rows: [{
        title: 'baris1\nbaris2',
        columnName: 'To Do',
        priority: 'low',
        deadline: '',
        assignee: '',
        labels: '',
      }],
    }));
    expect(csv).toContain('"baris1\nbaris2"');
  });

  it('mencegah CSV injection pada sel yang diawali = + - @ atau tab', () => {
    const csv = exporter.export(makeData({
      rows: [{
        title: '=SUM(A1:A2)',
        columnName: '+cmd',
        priority: '@x',
        deadline: '-5',
        assignee: '\tBudi',
        labels: '=label',
      }],
    }));
    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain("'+cmd");
    expect(csv).toContain("'@x");
    expect(csv).toContain("'-5");
    expect(csv).toContain("'\tBudi");
    expect(csv).toContain("'=label");
  });

  it('total 0 -> persentase 0% dan tanpa baris task', () => {
    const csv = exporter.export(makeData({
      summary: { total: 0, done: 0, overdue: 0, percentage: 0 },
      rows: [],
    }));
    expect(csv).toContain('Total Task,0');
    expect(csv).toContain('Persentase Selesai,0%');
    expect(csv).toContain('Judul,Kolom,Prioritas,Deadline,Assignee,Label');
  });
});

describe('TextReportExporter', () => {
  const exporter = new TextReportExporter();

  it('menulis ringkasan dan daftar task yang mudah dibaca', () => {
    const text = exporter.export(makeData());
    expect(text.charCodeAt(0)).not.toBe(0xFEFF);
    expect(text).toContain('LAPORAN BOARD: Board A');
    expect(text).toContain('Dibuat: 2026-11-20 11:00 WIB');
    expect(text).toContain('Total task: 1');
    expect(text).toContain('Selesai: 1');
    expect(text).toContain('Terlambat: 0');
    expect(text).toContain('Persentase selesai: 100%');
    expect(text).toContain('1. Task 1');
    expect(text).toContain('Kolom: Done | Prioritas: medium');
    expect(text).toContain('Deadline: 2026-11-20 23:59 WIB');
    expect(text).toContain('Assignee: Budi');
    expect(text).toContain('Label: UI, Backend');
    expect(exporter.contentType).toBe('text/plain; charset=utf-8');
    expect(exporter.fileExtension).toBe('txt');
  });

  it('nilai kosong ditampilkan sebagai tanda hubung', () => {
    const text = exporter.export(makeData({
      rows: [{
        title: 'Tanpa detail',
        columnName: 'To Do',
        priority: 'low',
        deadline: '',
        assignee: '',
        labels: '',
      }],
    }));
    expect(text).toContain('Deadline: -');
    expect(text).toContain('Assignee: -');
    expect(text).toContain('Label: -');
  });

  it('tidak menambahkan awalan kutip pada teks yang mirip rumus', () => {
    const text = exporter.export(makeData({
      rows: [{
        title: '=SUM(A1:A2)',
        columnName: '+cmd',
        priority: '@x',
        deadline: '-5',
        assignee: '-Budi',
        labels: '=label',
      }],
    }));
    expect(text).toContain('1. =SUM(A1:A2)');
    expect(text).not.toContain("'=SUM");
  });

  it('tanpa task -> teks "Tidak ada task."', () => {
    const text = exporter.export(makeData({
      summary: { total: 0, done: 0, overdue: 0, percentage: 0 },
      rows: [],
    }));
    expect(text).toContain('Tidak ada task.');
  });
});
