/**
 * POST /api/auth/login (publik). Route tipis; logika di AuthController.
 */

import { login } from '@/controllers/authController';

export async function POST(request: Request) {
  return login(request);
}
