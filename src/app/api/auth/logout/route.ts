/**
 * POST /api/auth/logout (butuh sesi; 401 jika tidak ada).
 * Route tipis; logika di AuthController.
 */

import { logout } from '@/controllers/authController';

export async function POST() {
  return logout();
}
