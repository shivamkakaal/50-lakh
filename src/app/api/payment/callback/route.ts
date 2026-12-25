import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { verifyPhonePeOrder, isAllowedReturnUrl } from '@/lib/phonepe-gateway';
import { advanceLevelIfTargetMet } from '@/lib/level-lifecycle';

export async function GET(req: Request) {
  return handleCallback(req);
}

export async function POST(req: Request) {
  return handleCallback(req);
}

function buildReturnRedirect(returnUrl: string | null, baseUrl: string, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  if (returnUrl && isAllowedReturnUrl(returnUrl)) {
    const target = new URL(returnUrl);
    for (const [k, v] of Object.entries(params)) {
      target.searchParams.set(k, v);
    }
    return NextResponse.redirect(target.toString(), { status: 303 });
  }
  return NextResponse.redirect(`${baseUrl}/donation/?${qs}`, { status: 303 });
}

async function handleCallback(req: Request) {
  const url = new URL(req.url);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  const externalReturnUrl = url.searchParams.get('returnUrl');

  try {
    let merchantOrderId = url.searchParams.get('id');
    const queryAmount = Number(url.searchParams.get('amount') || 0);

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
      return buildReturnRedirect(externalReturnUrl, baseUrl, { payment: 'failed' });
    }

    const verification = await verifyPhonePeOrder(merchantOrderId);

    if (verification.state === 'COMPLETED') {
      let amount = queryAmount;

      // Only update Mission 50 Lakh database when it's not an external project gateway call
      if (!externalReturnUrl && isSupabaseConfigured) {
        try {
          const db = getSupabaseAdmin();
          const { data: donation } = await db
            .from('donations')
            .select('id, amount, name, level_id, state')
            .eq('upi_transaction_id', merchantOrderId)
            .maybeSingle();

          if (donation?.amount) {
            amount = Number(donation.amount);
          }

          const wasAlreadySuccess = donation?.state === 'success';

          await db
            .from('donations')
            .update({ state: 'success' })
            .eq('upi_transaction_id', merchantOrderId);

          if (!wasAlreadySuccess && amount > 0) {
            const donorLabel = donation?.name && donation.name !== 'Anonymous' ? donation.name : 'A supporter';
            await db.from('activity_feed').insert([{
              message: `${donorLabel} donated ₹${amount.toLocaleString('en-IN')}`,
              amount,
              event_type: 'donation',
            }]);

            if (donation?.level_id) {
              const { data: lvl } = await db
                .from('levels')
                .select('collected_amount')
                .eq('id', donation.level_id)
                .maybeSingle();
              if (lvl) {
                await db
                  .from('levels')
                  .update({ collected_amount: Number(lvl.collected_amount || 0) + amount })
                  .eq('id', donation.level_id);
                await advanceLevelIfTargetMet(db, donation.level_id);
              }
            }
          }
        } catch (dbErr) {
          console.warn('Supabase update warning on payment callback:', dbErr);
        }
      }

      return buildReturnRedirect(externalReturnUrl, baseUrl, {
        payment: 'success',
        amount: String(amount),
        txnId: merchantOrderId,
      });
    }

    if (!externalReturnUrl && isSupabaseConfigured) {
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

    return buildReturnRedirect(externalReturnUrl, baseUrl, { payment: 'failed', txnId: merchantOrderId });
  } catch (error) {
    console.error('Payment Callback Error:', error);
    return buildReturnRedirect(externalReturnUrl, baseUrl, { payment: 'error' });
  }
}
