/**
 * Unit test entitas Workspace.
 */

import { describe, it, expect } from 'vitest';
import { workspaceFromRecord } from '@/domain/entities/Workspace';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';

describe('Workspace entity', () => {
  const validRecord = {
    id: 'ws-1',
    owner_id: 'user-1',
    name: 'Test Workspace',
    description: 'Deskripsi test',
    type: 'group',
    created_at: '2026-11-12T00:00:00.000Z',
    updated_at: '2026-11-12T00:00:00.000Z',
  };

  it('workspaceFromRecord: data valid -> entitas', () => {
    const ws = workspaceFromRecord(validRecord);
    expect(ws).not.toBeNull();
    expect(ws!.id).toBe('ws-1');
    expect(ws!.name).toBe('Test Workspace');
    expect(ws!.type).toBe(WorkspaceType.Group);
  });

  it('workspaceFromRecord: nama kosong -> null', () => {
    const rec = { ...validRecord, name: '' };
    expect(workspaceFromRecord(rec)).toBeNull();
  });

  it('workspaceFromRecord: nama > 60 -> null', () => {
    const rec = { ...validRecord, name: 'a'.repeat(61) };
    expect(workspaceFromRecord(rec)).toBeNull();
  });

  it('workspaceFromRecord: deskripsi > 500 -> null', () => {
    const rec = { ...validRecord, description: 'a'.repeat(501) };
    expect(workspaceFromRecord(rec)).toBeNull();
  });

  it('rename: valid -> berubah', () => {
    const ws = workspaceFromRecord(validRecord)!;
    ws.rename('Nama Baru');
    expect(ws.name).toBe('Nama Baru');
  });

  it('rename: kosong -> throw', () => {
    const ws = workspaceFromRecord(validRecord)!;
    expect(() => ws.rename('')).toThrow('Nama workspace harus 1-60 karakter.');
  });

  it('rename: > 60 -> throw', () => {
    const ws = workspaceFromRecord(validRecord)!;
    expect(() => ws.rename('a'.repeat(61))).toThrow('Nama workspace harus 1-60 karakter.');
  });

  it('changeDescription: valid -> berubah', () => {
    const ws = workspaceFromRecord(validRecord)!;
    ws.changeDescription('Deskripsi baru');
    expect(ws.description).toBe('Deskripsi baru');
  });

  it('changeDescription: null -> dihapus', () => {
    const ws = workspaceFromRecord(validRecord)!;
    ws.changeDescription(null);
    expect(ws.description).toBeNull();
  });

  it('changeDescription: > 500 -> throw', () => {
    const ws = workspaceFromRecord(validRecord)!;
    expect(() => ws.changeDescription('a'.repeat(501))).toThrow('Deskripsi workspace maksimal 500 karakter.');
  });

  it('isPersonal: personal -> true', () => {
    const rec = { ...validRecord, type: 'personal' };
    const ws = workspaceFromRecord(rec)!;
    expect(ws.isPersonal()).toBe(true);
  });

  it('isPersonal: group -> false', () => {
    const ws = workspaceFromRecord(validRecord)!;
    expect(ws.isPersonal()).toBe(false);
  });

  it('canBeDeleted: personal -> false', () => {
    const rec = { ...validRecord, type: 'personal' };
    const ws = workspaceFromRecord(rec)!;
    expect(ws.canBeDeleted()).toBe(false);
  });

  it('canBeDeleted: group -> true', () => {
    const ws = workspaceFromRecord(validRecord)!;
    expect(ws.canBeDeleted()).toBe(true);
  });
});