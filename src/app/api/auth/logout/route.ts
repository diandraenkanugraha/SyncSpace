/**
 * POST /api/auth/logout (idempoten, tidak mewajibkan sesi).
 * Route tipis; logika di AuthController.
 */

import { logout } from '@/controllers/authController';

export async function POST() {
  return logout();
}
