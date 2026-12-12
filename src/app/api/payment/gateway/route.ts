import { NextResponse } from 'next/server';
import {
  createPhonePeCheckout,
  verifyPhonePeOrder,
  isAllowedReturnUrl,
  isPhonePeConfigured,
} from '@/lib/phonepe-gateway';

/**
 * Reusable Payment Gateway Extension Endpoint for Shivam's projects
 * (hosted on premiumstorekathua.shop / whitelisted PhonePe merchant domain).
 *
 * POST /donation/api/payment/gateway
 * Body: { amount: number, returnUrl: string, orderId?: string }
 *
 * GET /donation/api/payment/gateway?txnId=<merchantOrderId>
 * Verifies payment status directly with PhonePe.
 */
export async function POST(req: Request) {
  try {
    const requiredSecret = process.env.PAYMENT_GATEWAY_SECRET;
    if (requiredSecret) {
      const provided = req.headers.get('x-gateway-secret');
      if (provided !== requiredSecret) {
        return NextResponse.json({ error: 'Unauthorized gateway request' }, { status: 401 });
      }
    }

    if (!isPhonePeConfigured()) {
      return NextResponse.json(
        { error: 'PhonePe credentials are missing on gateway server.' },
        { status: 500 }
      );
    }

    const { amount, returnUrl, orderId } = await req.json();

    if (!amount || Number(amount) < 1) {
      return NextResponse.json({ error: 'Valid amount (>= ₹1) required' }, { status: 400 });
    }

    if (!returnUrl || !isAllowedReturnUrl(returnUrl)) {
      return NextResponse.json(
        { error: 'Valid allowlisted returnUrl (premiumstorekathua.shop or *.vercel.app) required' },
        { status: 400 }
      );
    }

    const merchantOrderId = orderId || `GW_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const callbackUrl = `${baseUrl}/donation/api/payment/callback?id=${merchantOrderId}&amount=${amount}&returnUrl=${encodeURIComponent(returnUrl)}`;

    const checkout = await createPhonePeCheckout({
      amountInRupees: Number(amount),
      redirectUrl: callbackUrl,
      merchantOrderId,
    });

    return NextResponse.json({
      ok: true,
      merchantOrderId: checkout.merchantOrderId,
      redirectUrl: checkout.redirectUrl,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Gateway error';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const txnId = url.searchParams.get('txnId');
    if (!txnId) {
      return NextResponse.json({ error: 'Missing txnId query parameter' }, { status: 400 });
    }

    const result = await verifyPhonePeOrder(txnId);
    return NextResponse.json({
      ok: true,
      txnId: result.merchantOrderId,
      state: result.state,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Verification error';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
