/**
 * Unit test skema validasi zod workspace.
 */

import { describe, it, expect } from 'vitest';
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  addMemberSchema,
  changeMemberRoleSchema,
  uuidParamSchema,
} from '@/lib/validations/workspace';

describe('workspace validation schemas', () => {
  describe('createWorkspaceSchema', () => {
    it('valid: name + description', () => {
      const result = createWorkspaceSchema.safeParse({ name: 'Test Workspace', description: 'Desc' });
      expect(result.success).toBe(true);
    });

    it('valid: name only (description optional)', () => {
      const result = createWorkspaceSchema.safeParse({ name: 'Test' });
      expect(result.success).toBe(true);
    });

    it('invalid: name kosong', () => {
      const result = createWorkspaceSchema.safeParse({ name: '' });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0].message).toBe('Nama workspace wajib diisi.');
    });

    it('invalid: name > 60', () => {
      const result = createWorkspaceSchema.safeParse({ name: 'a'.repeat(61) });
      expect(result.success).toBe(false);
    });

    it('invalid: description > 500', () => {
      const result = createWorkspaceSchema.safeParse({ name: 'Test', description: 'a'.repeat(501) });
      expect(result.success).toBe(false);
    });
  });

  describe('updateWorkspaceSchema', () => {
    it('valid: name only', () => {
      const result = updateWorkspaceSchema.safeParse({ name: 'New Name' });
      expect(result.success).toBe(true);
    });

    it('valid: description only', () => {
      const result = updateWorkspaceSchema.safeParse({ description: 'New Desc' });
      expect(result.success).toBe(true);
    });

    it('valid: description null (hapus)', () => {
      const result = updateWorkspaceSchema.safeParse({ description: null });
      expect(result.success).toBe(true);
    });

    it('invalid: kosong (minimal 1 field)', () => {
      const result = updateWorkspaceSchema.safeParse({});
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0].message).toBe('Tidak ada perubahan yang dikirim.');
    });

    it('invalid: name > 60', () => {
      const result = updateWorkspaceSchema.safeParse({ name: 'a'.repeat(61) });
      expect(result.success).toBe(false);
    });
  });

  describe('addMemberSchema', () => {
    it('valid: email + role admin', () => {
      const result = addMemberSchema.safeParse({ email: 'user@example.com', role: 'admin' });
      expect(result.success).toBe(true);
    });

    it('valid: email + role member', () => {
      const result = addMemberSchema.safeParse({ email: 'user@example.com', role: 'member' });
      expect(result.success).toBe(true);
    });

    it('invalid: email tidak valid', () => {
      const result = addMemberSchema.safeParse({ email: 'bukan-email', role: 'member' });
      expect(result.success).toBe(false);
    });

    it('invalid: role owner (tidak diizinkan di schema)', () => {
      const result = addMemberSchema.safeParse({ email: 'user@example.com', role: 'owner' });
      expect(result.success).toBe(false);
    });

    it('invalid: role tidak dikenal', () => {
      const result = addMemberSchema.safeParse({ email: 'user@example.com', role: 'superadmin' });
      expect(result.success).toBe(false);
    });
  });

  describe('changeMemberRoleSchema', () => {
    it('valid: role admin', () => {
      const result = changeMemberRoleSchema.safeParse({ role: 'admin' });
      expect(result.success).toBe(true);
    });

    it('valid: role member', () => {
      const result = changeMemberRoleSchema.safeParse({ role: 'member' });
      expect(result.success).toBe(true);
    });

    it('invalid: role owner', () => {
      const result = changeMemberRoleSchema.safeParse({ role: 'owner' });
      expect(result.success).toBe(false);
    });
  });

  describe('uuidParamSchema', () => {
    it('valid: uuid v4', () => {
      const result = uuidParamSchema.safeParse('123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
    });

    it('invalid: bukan uuid', () => {
      const result = uuidParamSchema.safeParse('bukan-uuid');
      expect(result.success).toBe(false);
    });
  });
});