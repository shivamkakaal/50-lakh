import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isSupabaseConfigured } from '@/lib/supabase';
import { syncExpiredActiveLevel } from '@/lib/level-lifecycle';

/**
 * Idempotent public endpoint triggered when the live countdown hits 00:00:00.
 * If the active level's deadline passed without hitting its target, logs the failure
 * and restarts that level's allotted timer freshly (capped at fixed mission end date).
 */
export async function POST() {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ level: null });
  }

  try {
    const db = getSupabaseAdmin();
    const level = await syncExpiredActiveLevel(db);
    return NextResponse.json({ level });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to check level schedule';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
