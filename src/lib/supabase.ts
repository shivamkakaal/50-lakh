import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('placeholder.supabase.co') &&
    supabaseAnonKey !== 'placeholder'
);

if (!isSupabaseConfigured) {
  console.warn('Supabase credentials are missing or incomplete in environment variables.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
);

// --- Data Fetching Utilities ---

export async function fetchCurrentLevel() {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('levels')
      .select('*')
      .eq('status', 'active')
      .order('level_number', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error fetching current level:', error);
      return null;
    }
    return data;
  } catch (err) {
    console.error('Network error fetching current level:', err);
    return null;
  }
}

export async function fetchActivityFeed() {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('activity_feed')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Error fetching activity feed:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error('Network error fetching activity feed:', err);
    return [];
  }
}

export async function fetchTotalStats() {
  if (!isSupabaseConfigured) return { totalCollected: 0, totalSupporters: 0 };
  try {
    const { data: donations, error } = await supabase
      .from('donations')
      .select('amount, state');

    if (error || !donations) {
      console.error('Error fetching stats:', error);
      return { totalCollected: 0, totalSupporters: 0 };
    }

    const successful = donations.filter((d) => !d.state || d.state === 'success');
    const totalCollected = successful.reduce((sum, d) => sum + Number(d.amount), 0);
    const totalSupporters = successful.length;

    return { totalCollected, totalSupporters };
  } catch (err) {
    console.error('Network error fetching stats:', err);
    return { totalCollected: 0, totalSupporters: 0 };
  }
}

export async function insertDonation(amount: number, levelId: string, message: string, profession?: string | null) {
  if (!isSupabaseConfigured) return null;
  const txnId = `txn_${Date.now()}`;

  try {
    const { error: donationError } = await supabase
      .from('donations')
      .insert([{
        amount,
        level_id: levelId && levelId !== 'mock-level-1' ? levelId : null,
        upi_transaction_id: txnId,
        message,
        profession: profession || null,
        state: 'success',
      }]);

    if (donationError) {
      console.error('Error inserting donation:', donationError);
      return null;
    }

    await supabase
      .from('activity_feed')
      .insert([{
        message: `A supporter donated ₹${amount.toLocaleString('en-IN')}`,
        amount,
        event_type: 'donation',
      }]);

    if (levelId && levelId !== 'mock-level-1') {
      const { data: level } = await supabase
        .from('levels')
        .select('collected_amount')
        .eq('id', levelId)
        .single();
      if (level) {
        await supabase
          .from('levels')
          .update({ collected_amount: Number(level.collected_amount) + amount })
          .eq('id', levelId);
      }
    }

    return txnId;
  } catch (err) {
    console.error('Network error inserting donation:', err);
    return null;
  }
}
