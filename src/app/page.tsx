import HomeClient from '@/components/HomeClient';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isSupabaseConfigured } from '@/lib/supabase';
import { LEVEL_1_DEADLINE, MOCK_CURRENT_LEVEL } from '@/lib/constants';
import type { Level, ActivityFeedItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function loadServerData() {
  if (!isSupabaseConfigured) {
    return {
      level: MOCK_CURRENT_LEVEL,
      feed: [] as ActivityFeedItem[],
      totalCollected: 0,
      totalSupporters: 0,
      logs: [],
      supporters: [],
      withdrawals: [],
    };
  }

  try {
    const db = getSupabaseAdmin();

    const queryPromise = Promise.all([
      db.from('levels').select('*').eq('status', 'active').order('level_number', { ascending: true }).limit(1).maybeSingle(),
      db.from('activity_feed').select('*').order('created_at', { ascending: false }).limit(10),
      db.from('donations').select('amount, state'),
      db.from('creator_logs').select('*').order('log_date', { ascending: false }).limit(3),
      db
        .from('donations')
        .select('name, amount, selfie_url, created_at, profession, message')
        .not('selfie_url', 'is', null)
        .eq('state', 'success')
        .order('created_at', { ascending: false })
        .limit(5),
      db.from('withdrawals').select('*').order('withdrawal_date', { ascending: false }).limit(3),
    ]);

    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000));
    const results = await Promise.race([queryPromise, timeoutPromise]);

    if (!results) {
      return {
        level: MOCK_CURRENT_LEVEL,
        feed: [] as ActivityFeedItem[],
        totalCollected: 0,
        totalSupporters: 0,
        logs: [],
        supporters: [],
        withdrawals: [],
      };
    }

    const [levelRes, feedRes, donationsRes, logsRes, supportersRes, withdrawalsRes] = results;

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
      feed: (feedRes.data as ActivityFeedItem[]) || [],
      totalCollected,
      totalSupporters,
      logs: logsRes.data || [],
      supporters: supportersRes.data || [],
      withdrawals: withdrawalsRes.data || [],
    };
  } catch (err) {
    console.error('SSR data fetch fallback:', err);
    return {
      level: MOCK_CURRENT_LEVEL,
      feed: [] as ActivityFeedItem[],
      totalCollected: 0,
      totalSupporters: 0,
      logs: [],
      supporters: [],
      withdrawals: [],
    };
  }
}

export default async function Home() {
  const data = await loadServerData();

  return (
    <HomeClient
      initialLevel={data.level}
      initialFeed={data.feed}
      initialTotalCollected={data.totalCollected}
      initialTotalSupporters={data.totalSupporters}
      initialLogs={data.logs}
      initialSupporters={data.supporters}
      initialWithdrawals={data.withdrawals}
    />
  );
}
