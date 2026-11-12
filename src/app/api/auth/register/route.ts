/**
 * POST /api/auth/register (publik). Route tipis; logika di AuthController.
 */

import { register } from '@/controllers/authController';

export async function POST(request: Request) {
  return register(request);
}
