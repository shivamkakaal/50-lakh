import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  MISSION_END_ISO,
  computeFreshLevelDeadline,
  getLevelSchedule,
} from '@/lib/level-schedule';

type AdminLevelAction =
  | 'activate'
  | 'complete_and_next'
  | 'fail_only'
  | 'fail_and_restart'
  | 'lock'
  | 'edit';

/**
 * Authenticated Admin API to manage 17-level transitions and fresh per-level timers.
 * Any newly activated or restarted level starts its allotted days cleanly from now,
 * capped at the fixed grand mission end date (MISSION_END_ISO).
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized: missing admin session token.' }, { status: 401 });
    }

    const db = getSupabaseAdmin();
    const { data: userData, error: authError } = await db.auth.getUser(token);
    if (authError || !userData?.user) {
      return NextResponse.json({ error: 'Unauthorized: invalid or expired admin session.' }, { status: 401 });
    }

    const body = await req.json();
    const levelId = typeof body.levelId === 'string' ? body.levelId : '';
    const action = body.action as AdminLevelAction;

    if (!levelId || !action) {
      return NextResponse.json({ error: 'levelId and action are required.' }, { status: 400 });
    }

    const { data: level, error: levelErr } = await db
      .from('levels')
      .select('*')
      .eq('id', levelId)
      .maybeSingle();

    if (levelErr || !level) {
      return NextResponse.json({ error: 'Level not found.' }, { status: 404 });
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const schedule = getLevelSchedule(level.level_number);

    if (action === 'activate') {
      const freshDeadline = computeFreshLevelDeadline(level.level_number, now);
      await db
        .from('levels')
        .update({ status: 'active', deadline: freshDeadline, updated_at: nowIso })
        .eq('id', level.id);

      await db.from('activity_feed').insert([{
        message: `🚀 Level ${level.level_number} (${level.name}) shuru hua! ${schedule.durationDays} din mein complete karna hai`,
        amount: Number(level.target_amount),
        event_type: 'milestone',
      }]);

      return NextResponse.json({ ok: true, deadline: freshDeadline });
    }

    if (action === 'complete_and_next') {
      await db
        .from('levels')
        .update({ status: 'complete', updated_at: nowIso })
        .eq('id', level.id);

      await db.from('activity_feed').insert([{
        message: `🎉 Level ${level.level_number} (${level.name}) COMPLETE!`,
        amount: Number(level.target_amount),
        event_type: 'level_complete',
      }]);

      const { data: nextLvl } = await db
        .from('levels')
        .select('*')
        .eq('level_number', Number(level.level_number) + 1)
        .maybeSingle();

      if (nextLvl && nextLvl.status !== 'complete') {
        const nextSched = getLevelSchedule(nextLvl.level_number);
        const nextDeadline = computeFreshLevelDeadline(nextLvl.level_number, now);
        await db
          .from('levels')
          .update({ status: 'active', deadline: nextDeadline, updated_at: nowIso })
          .eq('id', nextLvl.id);

        await db.from('activity_feed').insert([{
          message: `🚀 Level ${nextLvl.level_number} (${nextLvl.name}) shuru! ${nextSched.durationDays} din mein complete karna hai`,
          amount: Number(nextLvl.target_amount),
          event_type: 'milestone',
        }]);
      }

      return NextResponse.json({ ok: true });
    }

    if (action === 'fail_only') {
      await db
        .from('levels')
        .update({ status: 'failed', updated_at: nowIso })
        .eq('id', level.id);

      await db.from('activity_feed').insert([{
        message: `⏰ Level ${level.level_number} (${level.name}) deadline missed.`,
        event_type: 'level_failed',
      }]);

      return NextResponse.json({ ok: true });
    }

    if (action === 'fail_and_restart') {
      const freshDeadline = computeFreshLevelDeadline(level.level_number, now);
      await db
        .from('levels')
        .update({ status: 'active', deadline: freshDeadline, updated_at: nowIso })
        .eq('id', level.id);

      await db.from('activity_feed').insert([{
        message: `🔄 Level ${level.level_number} (${level.name}) fail hone ke baad naya ${schedule.durationDays}-din ka timer shuru hua!`,
        event_type: 'level_failed',
      }]);

      return NextResponse.json({ ok: true, deadline: freshDeadline });
    }

    if (action === 'lock') {
      await db
        .from('levels')
        .update({ status: 'locked', updated_at: nowIso })
        .eq('id', level.id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'edit') {
      const updates: Record<string, unknown> = { updated_at: nowIso };
      if (body.collected_amount !== undefined && body.collected_amount !== '') {
        updates.collected_amount = Number(body.collected_amount);
      }
      if (typeof body.deadline === 'string' && body.deadline.trim()) {
        const parsed = new Date(body.deadline);
        if (!Number.isNaN(parsed.getTime())) {
          const capped = Math.min(parsed.getTime(), new Date(MISSION_END_ISO).getTime());
          updates.deadline = new Date(capped).toISOString();
        }
      }
      await db.from('levels').update(updates).eq('id', level.id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update level';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
