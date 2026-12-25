import type { SupabaseClient } from '@supabase/supabase-js';
import type { Level } from './types';
import {
  MISSION_END_ISO,
  computeFreshLevelDeadline,
  getLevelSchedule,
} from './level-schedule';

/**
 * Checks if the active level's deadline has expired without meeting its target.
 * When expired (and before the fixed grand mission deadline), logs the missed deadline
 * and automatically restarts the active level's timer for its allotted durationDays.
 */
export async function syncExpiredActiveLevel(db: SupabaseClient): Promise<Level | null> {
  const { data: activeLevel } = await db
    .from('levels')
    .select('*')
    .eq('status', 'active')
    .order('level_number', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!activeLevel) return null;

  const typed = activeLevel as Level;
  const now = new Date();
  const nowMs = now.getTime();
  const deadlineMs = new Date(typed.deadline).getTime();
  const missionEndMs = new Date(MISSION_END_ISO).getTime();

  const targetMet = Number(typed.collected_amount || 0) >= Number(typed.target_amount || 0);
  const expired = !Number.isNaN(deadlineMs) && deadlineMs <= nowMs;

  if (!expired || targetMet || nowMs >= missionEndMs) {
    return typed;
  }

  const { durationDays } = getLevelSchedule(typed.level_number);
  const freshDeadline = computeFreshLevelDeadline(typed.level_number, now);
  const nowIso = now.toISOString();

  // Conditional update prevents duplicate restarts/feed logs under concurrent traffic
  const { data: updated } = await db
    .from('levels')
    .update({
      deadline: freshDeadline,
      updated_at: nowIso,
    })
    .eq('id', typed.id)
    .eq('deadline', typed.deadline)
    .select('*')
    .maybeSingle();

  if (updated) {
    await db.from('activity_feed').insert([{
      message: `⏰ Level ${typed.level_number} (${typed.name}) target date miss hui — ${durationDays} din ka naya timer shuru!`,
      event_type: 'level_failed',
    }]);
    return updated as Level;
  }

  // Another concurrent request already refreshed it; fetch latest row
  const { data: latest } = await db
    .from('levels')
    .select('*')
    .eq('id', typed.id)
    .maybeSingle();
  return (latest as Level | null) || typed;
}

/**
 * Completes an active level once its collected_amount meets target_amount,
 * then activates the next locked level with a fresh durationDays timer.
 */
export async function advanceLevelIfTargetMet(db: SupabaseClient, levelId: string): Promise<void> {
  const { data: lvl } = await db
    .from('levels')
    .select('*')
    .eq('id', levelId)
    .maybeSingle();

  if (!lvl || lvl.status !== 'active') return;
  if (Number(lvl.collected_amount || 0) < Number(lvl.target_amount || 0)) return;

  const now = new Date();
  const nowIso = now.toISOString();

  const { data: completed } = await db
    .from('levels')
    .update({ status: 'complete', updated_at: nowIso })
    .eq('id', lvl.id)
    .eq('status', 'active')
    .select('*')
    .maybeSingle();

  if (!completed) return;

  await db.from('activity_feed').insert([{
    message: `🎉 Level ${lvl.level_number} (${lvl.name}) COMPLETE!`,
    amount: Number(lvl.target_amount),
    event_type: 'level_complete',
  }]);

  const { data: nextLvl } = await db
    .from('levels')
    .select('*')
    .eq('level_number', Number(lvl.level_number) + 1)
    .eq('status', 'locked')
    .maybeSingle();

  if (nextLvl) {
    const nextSchedule = getLevelSchedule(nextLvl.level_number);
    const freshDeadline = computeFreshLevelDeadline(nextLvl.level_number, now);

    await db
      .from('levels')
      .update({
        status: 'active',
        deadline: freshDeadline,
        updated_at: nowIso,
      })
      .eq('id', nextLvl.id);

    await db.from('activity_feed').insert([{
      message: `🚀 Level ${nextLvl.level_number} (${nextLvl.name}) shuru! ${nextSchedule.durationDays} din mein complete karna hai`,
      amount: Number(nextLvl.target_amount),
      event_type: 'milestone',
    }]);
  }
}
