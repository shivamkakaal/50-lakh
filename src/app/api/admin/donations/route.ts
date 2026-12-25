import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isSupabaseConfigured } from '@/lib/supabase';
import { encodeMessageWithProof } from '@/lib/proof';
import { advanceLevelIfTargetMet } from '@/lib/level-lifecycle';

/**
 * Authenticated Admin API to manually add a direct QR / cash / bank payment.
 * Requires a valid Supabase Admin JWT in the Authorization: Bearer <token> header.
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized: missing admin session token.' }, { status: 401 });
    }

    const db = getSupabaseAdmin();
    const { data: userData, error: authError } = await db.auth.getUser(token);
    if (authError || !userData?.user) {
      return NextResponse.json({ error: 'Unauthorized: invalid or expired admin session.' }, { status: 401 });
    }

    const body = await req.json();
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: 'Valid amount (> ₹0) is required.' }, { status: 400 });
    }

    const isAnonymous = Boolean(body.isAnonymous);
    const isPublic = !isAnonymous;
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const storedName = isAnonymous ? (rawName || 'Anonymous') : (rawName || 'UPI Supporter');
    const utr = typeof body.utr === 'string' && body.utr.trim()
      ? body.utr.trim()
      : `QR_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const profession = typeof body.profession === 'string' && body.profession.trim()
      ? body.profession.trim()
      : null;
    const rawMessage = typeof body.message === 'string' && body.message.trim()
      ? body.message.trim()
      : 'Direct UPI QR Support';
    const proofUrl = typeof body.proofUrl === 'string' && body.proofUrl.trim()
      ? body.proofUrl.trim()
      : null;
    const selfieUrl = typeof body.selfieUrl === 'string' && body.selfieUrl.trim()
      ? body.selfieUrl.trim()
      : null;
    const state = body.state === 'pending' ? 'pending' : 'success';

    let createdAt: string | undefined;
    if (typeof body.paymentDate === 'string' && body.paymentDate.trim()) {
      const parsed = new Date(body.paymentDate);
      if (!Number.isNaN(parsed.getTime())) {
        createdAt = parsed.toISOString();
      }
    }

    let levelId: string | null = typeof body.levelId === 'string' && body.levelId ? body.levelId : null;
    if (!levelId) {
      const { data: activeLevel } = await db
        .from('levels')
        .select('id')
        .eq('status', 'active')
        .order('level_number', { ascending: true })
        .limit(1)
        .maybeSingle();
      levelId = activeLevel?.id || null;
    }

    const insertPayload: Record<string, unknown> = {
      amount,
      name: storedName,
      is_public: isPublic,
      upi_transaction_id: utr,
      level_id: levelId,
      selfie_url: selfieUrl,
      profession,
      message: encodeMessageWithProof(rawMessage, proofUrl),
      state,
    };
    if (createdAt) {
      insertPayload.created_at = createdAt;
    }

    const { data: inserted, error: insertError } = await db
      .from('donations')
      .insert([insertPayload])
      .select('*, levels(name)')
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    if (state === 'success') {
      const publicLabel = isPublic && rawName ? rawName : 'Anonymous Supporter';
      await db.from('activity_feed').insert([{
        message: `${publicLabel} donated ₹${amount.toLocaleString('en-IN')}`,
        amount,
        event_type: 'donation',
      }]);

      if (levelId) {
        const { data: lvl } = await db
          .from('levels')
          .select('collected_amount')
          .eq('id', levelId)
          .maybeSingle();
        if (lvl) {
          await db
            .from('levels')
            .update({ collected_amount: Number(lvl.collected_amount || 0) + amount })
            .eq('id', levelId);
          await advanceLevelIfTargetMet(db, levelId);
        }
      }
    }

    return NextResponse.json({ ok: true, donation: inserted });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to add donation';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
