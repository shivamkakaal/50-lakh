import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { StandardCheckoutClient, Env } from '@phonepe-pg/pg-sdk-node';

const CLIENT_ID = process.env.PHONEPE_CLIENT_ID || process.env.PHONEPE_MERCHANT_ID!;
const CLIENT_SECRET = process.env.PHONEPE_CLIENT_SECRET || process.env.PHONEPE_SALT_KEY!;
const CLIENT_VERSION = parseInt(process.env.PHONEPE_CLIENT_VERSION || '1');
const ENVIRONMENT = (process.env.PHONEPE_ENV || 'PRODUCTION').toUpperCase();
const PHONEPE_ENV = ENVIRONMENT === 'PRODUCTION' ? Env.PRODUCTION : Env.SANDBOX;

export async function GET(req: Request) {
  return handleCallback(req);
}

export async function POST(req: Request) {
  return handleCallback(req);
}

async function handleCallback(req: Request) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;

  try {
    const url = new URL(req.url);
    let merchantOrderId = url.searchParams.get('id');
    const queryAmount = Number(url.searchParams.get('amount') || 0);

    // PhonePe might send POST data when redirecting via form POST
    if (!merchantOrderId && req.method === 'POST') {
      try {
        const formData = await req.formData();
        merchantOrderId =
          (formData.get('transactionId') as string) ||
          (formData.get('merchantOrderId') as string);
      } catch {
        // Ignore form parse error
      }
    }

    if (!merchantOrderId) {
      return NextResponse.redirect(`${baseUrl}/donation/?payment=failed`, { status: 303 });
    }

    // 1. Initialize PhonePe SDK Client
    const client = StandardCheckoutClient.getInstance(CLIENT_ID, CLIENT_SECRET, CLIENT_VERSION, PHONEPE_ENV);

    // 2. Fetch Order Status from PhonePe
    const statusResponse = await client.getOrderStatus(merchantOrderId);
    const state = statusResponse.state; // COMPLETED, FAILED, PENDING

    if (state === 'COMPLETED') {
      let amount = queryAmount;

      if (isSupabaseConfigured) {
        try {
          const db = getSupabaseAdmin();
          const { data: donation } = await db
            .from('donations')
            .select('amount')
            .eq('upi_transaction_id', merchantOrderId)
            .maybeSingle();

          if (donation?.amount) {
            amount = Number(donation.amount);
          }

          await db
            .from('donations')
            .update({ state: 'success' })
            .eq('upi_transaction_id', merchantOrderId);
        } catch (dbErr) {
          console.warn('Supabase update warning on payment callback:', dbErr);
        }
      }

      return NextResponse.redirect(
        `${baseUrl}/donation/?payment=success&amount=${amount}&txnId=${merchantOrderId}`,
        { status: 303 }
      );
    }

    if (isSupabaseConfigured) {
      try {
        const db = getSupabaseAdmin();
        await db
          .from('donations')
          .update({ state: 'failed' })
          .eq('upi_transaction_id', merchantOrderId);
      } catch {
        // Non-blocking
      }
    }

    return NextResponse.redirect(`${baseUrl}/donation/?payment=failed`, { status: 303 });
  } catch (error) {
    console.error('Payment Callback Error:', error);
    return NextResponse.redirect(`${baseUrl}/donation/?payment=error`, { status: 303 });
  }
}
