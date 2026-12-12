import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { StandardCheckoutClient, Env, StandardCheckoutPayRequest } from '@phonepe-pg/pg-sdk-node';

const CLIENT_ID = process.env.PHONEPE_CLIENT_ID || process.env.PHONEPE_MERCHANT_ID!;
const CLIENT_SECRET = process.env.PHONEPE_CLIENT_SECRET || process.env.PHONEPE_SALT_KEY!;
const CLIENT_VERSION = parseInt(process.env.PHONEPE_CLIENT_VERSION || '1');
const ENVIRONMENT = (process.env.PHONEPE_ENV || 'PRODUCTION').toUpperCase();
const PHONEPE_ENV = ENVIRONMENT === 'PRODUCTION' ? Env.PRODUCTION : Env.SANDBOX;

export async function POST(req: Request) {
  try {
    const { amount, levelId, message, donorName, profession } = await req.json();

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    if (!CLIENT_ID || !CLIENT_SECRET) {
      return NextResponse.json(
        { error: 'PhonePe payment gateway credentials server par set nahi hain. Direct UPI QR se support karein.' },
        { status: 500 }
      );
    }

    const merchantOrderId = `MT_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const amountInPaise = Math.round(Number(amount) * 100);

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const redirectUrl = `${baseUrl}/donation/api/payment/callback?id=${merchantOrderId}&amount=${amount}`;

    // 1. Best-effort insert of pending donation record in Supabase
    // Never block PhonePe payment if Supabase is temporarily unreachable or unseeded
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
          amount,
          name: donorName || 'Anonymous',
          profession: profession || null,
          level_id: resolvedLevelId,
          upi_transaction_id: merchantOrderId,
          message,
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

    // 2. Initialize PhonePe SDK Client
    const client = StandardCheckoutClient.getInstance(CLIENT_ID, CLIENT_SECRET, CLIENT_VERSION, PHONEPE_ENV);

    // 3. Create Checkout Request
    const request = StandardCheckoutPayRequest.builder()
      .merchantOrderId(merchantOrderId)
      .amount(amountInPaise)
      .redirectUrl(redirectUrl)
      .build();

    // 4. Initiate Payment
    const response = await client.pay(request);

    if (response.redirectUrl) {
      return NextResponse.json({ redirectUrl: response.redirectUrl });
    }

    return NextResponse.json({ error: 'PhonePe SDK Error: No redirect URL returned.' }, { status: 500 });
  } catch (error: unknown) {
    console.error('Payment Initiation Error:', error);
    const errMsg = error instanceof Error ? error.message : JSON.stringify(error);
    return NextResponse.json({ error: `Payment Error: ${errMsg}` }, { status: 500 });
  }
}
