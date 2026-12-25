import HomeClient from '@/components/HomeClient';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  LEVEL_1_DEADLINE,
  MOCK_ACTIVITY_FEED,
  MOCK_CURRENT_LEVEL,
  MOCK_TOTAL_COLLECTED,
  MOCK_TOTAL_SUPPORTERS,
} from '@/lib/constants';
import type { ActivityFeedItem, Level } from '@/lib/types';
import type { WallSupporter } from '@/components/SidePanels';
import { parseMessageAndProof } from '@/lib/proof';

export const dynamic = 'force-dynamic';

const FALLBACK_SUPPORTERS: WallSupporter[] = [
  {
    id: 'fallback-aditya',
    name: 'Aditya',
    amount: 30,
    message: 'Direct UPI Support',
    created_at: '2026-12-12T19:01:43.519Z',
  },
];

async function loadServerData() {
  if (!isSupabaseConfigured) {
    return {
      level: MOCK_CURRENT_LEVEL,
      totalCollected: MOCK_TOTAL_COLLECTED,
      totalSupporters: MOCK_TOTAL_SUPPORTERS,
      supporters: FALLBACK_SUPPORTERS,
      feed: MOCK_ACTIVITY_FEED as ActivityFeedItem[],
    };
  }

  try {
    const db = getSupabaseAdmin();

    const queryPromise = Promise.all([
      db.from('levels').select('*').eq('status', 'active').order('level_number', { ascending: true }).limit(1).maybeSingle(),
      db
        .from('donations')
        .select('id, name, amount, selfie_url, profession, message, state, is_public, created_at')
        .order('created_at', { ascending: false }),
      db.from('activity_feed').select('*').order('created_at', { ascending: false }).limit(8),
    ]);

    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000));
    const results = await Promise.race([queryPromise, timeoutPromise]);

    if (!results) {
      return {
        level: MOCK_CURRENT_LEVEL,
        totalCollected: MOCK_TOTAL_COLLECTED,
        totalSupporters: MOCK_TOTAL_SUPPORTERS,
        supporters: FALLBACK_SUPPORTERS,
        feed: MOCK_ACTIVITY_FEED as ActivityFeedItem[],
      };
    }

    const [levelRes, donationsRes, feedRes] = results;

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

    const supporters: WallSupporter[] = successful.map((d) => {
      const { text } = parseMessageAndProof(d.message);
      const isAnon = d.is_public === false;
      return {
        id: d.id,
        name: isAnon ? 'Anonymous Supporter' : d.name,
        amount: Number(d.amount),
        selfie_url: isAnon ? null : d.selfie_url,
        profession: d.profession,
        message: text || null,
        created_at: d.created_at,
      };
    });

    return {
      level,
      totalCollected,
      totalSupporters,
      supporters: supporters.length > 0 ? supporters : FALLBACK_SUPPORTERS,
      feed: (feedRes.data as ActivityFeedItem[]) || [],
    };
  } catch (err) {
    console.error('SSR data fetch fallback:', err);
    return {
      level: MOCK_CURRENT_LEVEL,
      totalCollected: MOCK_TOTAL_COLLECTED,
      totalSupporters: MOCK_TOTAL_SUPPORTERS,
      supporters: FALLBACK_SUPPORTERS,
      feed: MOCK_ACTIVITY_FEED as ActivityFeedItem[],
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
      initialSupporters={data.supporters}
      initialFeed={data.feed}
    />
  );
}
