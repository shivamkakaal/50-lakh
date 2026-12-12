import HomeClient from '@/components/HomeClient';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isSupabaseConfigured } from '@/lib/supabase';
import { LEVEL_1_DEADLINE, MOCK_CURRENT_LEVEL, MOCK_TOTAL_COLLECTED, MOCK_TOTAL_SUPPORTERS } from '@/lib/constants';
import type { Level } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function loadServerData() {
  if (!isSupabaseConfigured) {
    return {
      level: MOCK_CURRENT_LEVEL,
      totalCollected: MOCK_TOTAL_COLLECTED,
      totalSupporters: MOCK_TOTAL_SUPPORTERS,
    };
  }

  try {
    const db = getSupabaseAdmin();

    const queryPromise = Promise.all([
      db.from('levels').select('*').eq('status', 'active').order('level_number', { ascending: true }).limit(1).maybeSingle(),
      db.from('donations').select('amount, state'),
    ]);

    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000));
    const results = await Promise.race([queryPromise, timeoutPromise]);

    if (!results) {
      return {
        level: MOCK_CURRENT_LEVEL,
        totalCollected: MOCK_TOTAL_COLLECTED,
        totalSupporters: MOCK_TOTAL_SUPPORTERS,
      };
    }

    const [levelRes, donationsRes] = results;

    let level = (levelRes.data as Level | null) || MOCK_CURRENT_LEVEL;
    if (
      level.level_number === 1 &&
      new Date(level.deadline).getTime() < new Date('2026-12-12T00:00:00+05:30').getTime()
    ) {
      level = { ...level, deadline: LEVEL_1_DEADLINE };
    }

    const allDonations = donationsRes.data || [];
    const successful = allDonations.filter((d) => !d.state || d.state === 'success');
    const totalCollected = successful.reduce((sum, d) => sum + Number(d.amount), 0);
    const totalSupporters = successful.length;

    return {
      level,
      totalCollected,
      totalSupporters,
    };
  } catch (err) {
    console.error('SSR data fetch fallback:', err);
    return {
      level: MOCK_CURRENT_LEVEL,
      totalCollected: MOCK_TOTAL_COLLECTED,
      totalSupporters: MOCK_TOTAL_SUPPORTERS,
    };
  }
}

export default async function Home() {
  const data = await loadServerData();

  return (
    <HomeClient
      initialLevel={data.level}
      initialTotalCollected={data.totalCollected}
      initialTotalSupporters={data.totalSupporters}
    />
  );
}
