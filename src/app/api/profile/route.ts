/**
 * GET / PATCH /api/profile (butuh sesi; 401 jika tidak ada).
 * Route tipis; logika di ProfileController.
 */

import { getProfile, updateProfile } from '@/controllers/profileController';

export async function GET() {
  return getProfile();
}

export async function PATCH(request: Request) {
  return updateProfile(request);
}
