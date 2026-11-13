/**
 * PolicyFactory (PRD Bagian 8.1, Class 6).
 * Single source of truth: mengembalikan PermissionPolicy berdasarkan peran.
 * Tanpa `if (role === ...)` di tempat lain.
 */

import { PermissionPolicy } from '@/domain/policies/PermissionPolicy';
import { OwnerPolicy } from '@/domain/policies/OwnerPolicy';
import { AdminPolicy } from '@/domain/policies/AdminPolicy';
import { MemberPolicy } from '@/domain/policies/MemberPolicy';
import { MemberRole } from '@/domain/enums/MemberRole';

export class PolicyFactory {
  /** Kembalikan policy untuk peran tertentu. */
  static forRole(role: MemberRole): PermissionPolicy {
    switch (role) {
      case MemberRole.Owner:
        return new OwnerPolicy();
      case MemberRole.Admin:
        return new AdminPolicy();
      case MemberRole.Member:
        return new MemberPolicy();
      default:
        // Exhaustiveness check via never
        const _exhaustive: never = role;
        throw new Error(`Peran tidak dikenal: ${_exhaustive}`);
    }
  }
}