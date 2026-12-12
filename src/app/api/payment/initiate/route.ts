import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { createPhonePeCheckout, isPhonePeConfigured } from '@/lib/phonepe-gateway';

export async function POST(req: Request) {
  try {
    const { amount, levelId, message, donorName, profession } = await req.json();

    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    if (!isPhonePeConfigured()) {
      return NextResponse.json(
        { error: 'PhonePe payment gateway credentials server par set nahi hain. Direct UPI QR se support karein.' },
        { status: 500 }
      );
    }

    const merchantOrderId = `MT_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const redirectUrl = `${baseUrl}/donation/api/payment/callback?id=${merchantOrderId}&amount=${amount}`;

    // Best-effort insert of pending donation record in Supabase
    if (isSupabaseConfigured) {
      try {
        const db = getSupabaseAdmin();
        let resolvedLevelId: string | null =
          levelId && levelId !== 'mock-level-1' ? levelId : null;

        if (!resolvedLevelId) {
          const { data: activeLevel } = await db
            .from('levels')
            .select('id')
            .eq('status', 'active')
            .order('level_number', { ascending: true })
            .limit(1)
            .maybeSingle();
          resolvedLevelId = activeLevel?.id || null;
        }

        const { error: dbError } = await db.from('donations').insert([{
          amount: Number(amount),
          name: donorName || 'Anonymous',
          profession: profession || null,
          level_id: resolvedLevelId,
          upi_transaction_id: merchantOrderId,
          message: message || 'Supporter',
          state: 'pending',
          is_public: true,
        }]);

        if (dbError) {
          console.warn('Supabase pending donation insert warning:', dbError.message);
        }
      } catch (dbErr) {
        console.warn('Supabase unreachable during payment initiation, continuing to PhonePe:', dbErr);
      }
    }

    const checkout = await createPhonePeCheckout({
      amountInRupees: Number(amount),
      redirectUrl,
      merchantOrderId,
    });

    return NextResponse.json({ redirectUrl: checkout.redirectUrl, merchantOrderId: checkout.merchantOrderId });
  } catch (error: unknown) {
    console.error('Payment Initiation Error:', error);
    const errMsg = error instanceof Error ? error.message : JSON.stringify(error);
    return NextResponse.json({ error: `Payment Error: ${errMsg}` }, { status: 500 });
  }
}
