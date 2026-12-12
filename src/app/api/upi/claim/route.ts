import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

/**
 * Records a manual Direct UPI QR payment claim from a supporter.
 * Saved as 'pending' so Admin can verify & approve in /admin/donations,
 * immediately updating the Total UPI Collected & ₹1 -> ₹50,00,000 progress bar upon approval.
 */
export async function POST(req: Request) {
  try {
    const { amount, donorName, utr } = await req.json();
    const numAmount = Number(amount);

    if (!Number.isFinite(numAmount) || numAmount < 1) {
      return NextResponse.json({ error: 'Valid amount (kam se kam ₹1) daalein.' }, { status: 400 });
    }

    const cleanUtr = (utr || '').trim();
    if (cleanUtr.length < 6) {
      return NextResponse.json(
        { error: 'UTR / UPI Reference Number compulsory hai (kam se kam 6 characters daalein).' },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured) {
      return NextResponse.json(
        { error: 'Database connected nahi hai. WhatsApp par screenshot bhej dein.' },
        { status: 503 }
      );
    }

    const db = getSupabaseAdmin();
    const { data: activeLevel } = await db
      .from('levels')
      .select('id')
      .eq('status', 'active')
      .order('level_number', { ascending: true })
      .limit(1)
      .maybeSingle();

    const { error } = await db.from('donations').insert([{
      amount: numAmount,
      name: (donorName || '').trim() || 'UPI Supporter',
      level_id: activeLevel?.id || null,
      upi_transaction_id: cleanUtr,
      message: 'Direct UPI QR Support',
      state: 'pending',
      is_public: true,
    }]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, txnId: cleanUtr });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error saving UPI claim';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
