/**
 * Health check endpoint publik (tanpa sesi).
 * PRD: GET /api/health -> NextResponse.json, cache-Control no-store.
 */

import { checkSupabaseConnection } from '@/lib/supabase/health';
import { NextResponse } from 'next/server';

// Force dynamic agar selalu dijalankan per request (Next.js 16 default sudah dynamic tapi eksplisit lebih jelas)
export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await checkSupabaseConnection();
  const region = process.env.VERCEL_REGION ?? null; // runtime Vercel, di lokal null

  if (result.ok) {
    return NextResponse.json(
      {
        ok: true,
        data: {
          app: 'SyncSpace',
          status: 'ok',
          supabase: 'terhubung',
          latencyMs: result.data.latencyMs,
          region,
          checkedAt: result.data.checkedAt,
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  return NextResponse.json(
    {
      ok: false,
      error: result.error,
    },
    {
      status: 500,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}