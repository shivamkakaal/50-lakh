'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import {
  CREATOR_NAME,
  CREATOR_LOCATION,
  CREATOR_BUSINESS,
  INSTAGRAM_HANDLES,
  WHATSAPP_DISPLAY,
  getWhatsAppUrl,
} from '@/lib/constants';

export interface Withdrawal {
  id: string;
  amount: number;
  purpose: string;
  withdrawal_date: string;
  proof_image_url?: string;
}

interface TrustFooterProps {
  initialWithdrawals?: Withdrawal[];
}

export default function TrustFooter({ initialWithdrawals }: TrustFooterProps) {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>(initialWithdrawals || []);
  const [totalWithdrawn, setTotalWithdrawn] = useState(() =>
    (initialWithdrawals || []).reduce((acc, curr) => acc + Number(curr.amount), 0)
  );
  const [shareUrl, setShareUrl] = useState('https://www.premiumstorekathua.shop/donation');
  const TOTAL_LOAN = 5000000;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.href);
    }
    if (initialWithdrawals) return;

    async function fetchWithdrawals() {
      const { data } = await supabase
        .from('withdrawals')
        .select('*')
        .order('withdrawal_date', { ascending: false })
        .limit(3);

      if (data) {
        setWithdrawals(data);
        const sum = data.reduce((acc, curr) => acc + Number(curr.amount), 0);
        setTotalWithdrawn(sum);
      }
    }
    fetchWithdrawals();
  }, [initialWithdrawals]);

  const whatsappContactUrl = getWhatsAppUrl(
    'Hi Shivam, maine aapki Mission 50 Lakh website dekhi. Aapse baat karni thi.'
  );

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Main Shivam (Kathua, J&K) ke Mission 50 Lakh ko support kar raha hoon. ₹1 se bhi madad ho sakti hai aur har rupaye ka hisaab public ledger mein hai. Yahan dekhein: ${shareUrl}`
  )}`;

  return (
    <footer className="trust-footer" style={{ background: 'var(--navy-mid)', paddingTop: 40, paddingBottom: 96 }}>
      <div className="container">
        {/* Point 10: "Agar goal poora na ho to?" section */}
        <div
          id="goal-guarantee"
          style={{
            background: 'rgba(255,213,79,0.06)',
            border: '1px solid rgba(255,213,79,0.22)',
            borderRadius: 12,
            padding: '20px 18px',
            marginBottom: 24,
            textAlign: 'left',
          }}
        >
          <span
            className="mono"
            style={{
              fontSize: 10,
              color: 'var(--gold)',
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              display: 'block',
              marginBottom: 6,
            }}
          >
            🛡️ 100% Guarantee
          </span>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'white', marginBottom: 8 }}>
            Agar goal poora na ho to?
          </h4>
          <p
            style={{
              fontSize: 14,
              color: 'rgba(255,255,255,0.82)',
              fontStyle: 'normal',
              maxWidth: '100%',
              margin: 0,
              lineHeight: 1.65,
            }}
          >
            Chahe goal poora ho ya na ho, aapka diya hua har paisa sirf aur sirf{' '}
            <strong style={{ color: 'var(--gold)' }}>loan ki kist (EMI)</strong> mein hi lagega — kisi aur kaam mein nahi.
            Har ek rupaye ka hisaab{' '}
            <Link href="/ledger" style={{ color: 'var(--gold)', textDecoration: 'underline', fontWeight: 600 }}>
              Public Ledger
            </Link>{' '}
            mein dikhega.
          </p>
        </div>

        {/* Transparency Dashboard */}
        <div
          className="dashboard-preview"
          style={{
            background: 'var(--navy)',
            borderRadius: 12,
            padding: 24,
            marginBottom: 28,
            border: '1px solid rgba(255,213,79,0.1)',
          }}
        >
          <h5 style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--gold)', marginBottom: 20 }}>
            Impact Dashboard — Live View
          </h5>

          <div className="dash-stats" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 8, textAlign: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--gold)', display: 'block' }}>
                ₹{totalWithdrawn.toLocaleString('en-IN')}
              </span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>
                Funds Used
              </span>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 8, textAlign: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: '#48BB78', display: 'block' }}>
                ₹{(TOTAL_LOAN - totalWithdrawn).toLocaleString('en-IN')}
              </span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>
                Loan Remaining
              </span>
            </div>
          </div>

          {withdrawals.length > 0 && (
            <div className="fund-usage">
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                Recent Fund Usage
              </div>
              {withdrawals.map((w, idx) => {
                const percentage = Math.min((Number(w.amount) / 50000) * 100, 100);
                return (
                  <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 80, overflow: 'hidden' }}>
                      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {w.purpose}
                      </span>
                      {w.proof_image_url && w.proof_image_url !== 'placeholder_url' && (
                        <a
                          href={w.proof_image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 10, color: 'var(--gold)', textDecoration: 'none', marginTop: 2 }}
                        >
                          📄 View Proof
                        </a>
                      )}
                    </div>
                    <div style={{ flex: 1, height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${percentage}%`,
                          background: idx === 0 ? 'var(--gold)' : 'rgba(255,213,79,0.5)',
                          borderRadius: 3,
                          transition: 'width 1s ease-out',
                        }}
                      />
                    </div>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--gold)', minWidth: 70, textAlign: 'right' }}>
                      ₹{Number(w.amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ledger Link */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <Link
            href="/ledger"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,213,79,0.1)',
              color: 'var(--gold)',
              padding: '10px 20px',
              borderRadius: 20,
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: 600,
              border: '1px solid rgba(255,213,79,0.3)',
            }}
          >
            📋 Public Transaction Ledger Dekhein →
          </Link>
        </div>

        {/* Point 5: Social Links & WhatsApp Share */}
        <div
          id="social-links"
          style={{
            background: 'var(--navy)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12,
            padding: '20px 16px',
            marginBottom: 28,
          }}
        >
          <span
            className="mono"
            style={{
              fontSize: 11,
              color: 'var(--gold)',
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              display: 'block',
              marginBottom: 14,
            }}
          >
            Connect & Share
          </span>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 10,
              marginBottom: 12,
            }}
          >
            {INSTAGRAM_HANDLES.map((ig) => (
              <a
                key={ig.handle}
                href={ig.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
                style={{ fontSize: 13, padding: '10px 14px', borderRadius: 10 }}
              >
                📸 Instagram {ig.handle}
              </a>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 10,
            }}
          >
            <a
              href={whatsappContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              style={{
                fontSize: 13,
                padding: '11px 14px',
                borderRadius: 10,
                background: 'rgba(37, 211, 102, 0.16)',
                color: '#68D391',
                border: '1px solid rgba(37, 211, 102, 0.4)',
              }}
            >
              💬 WhatsApp ({WHATSAPP_DISPLAY})
            </a>

            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-gold"
              style={{ fontSize: 13, padding: '11px 14px', borderRadius: 10 }}
            >
              🔗 WhatsApp par Share Karein
            </a>
          </div>
        </div>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.75)' }}>
          &quot;Har donation publicly trackable hai. Koi chhupa nahi, koi nakli nahi. Ye meri zindagi hai — aur aap is safar ke saathi hain.&quot;
        </p>

        <div className="trust-icons" style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 24 }}>
          <div className="trust-icon" style={{ textAlign: 'center', opacity: 0.8 }}>
            <span style={{ fontSize: 24, display: 'block', marginBottom: 4 }}>🔒</span>
            <span style={{ fontSize: 12 }}>Secure UPI</span>
          </div>
          <div className="trust-icon" style={{ textAlign: 'center', opacity: 0.8 }}>
            <span style={{ fontSize: 24, display: 'block', marginBottom: 4 }}>📊</span>
            <span style={{ fontSize: 12 }}>100% Tracked</span>
          </div>
          <div className="trust-icon" style={{ textAlign: 'center', opacity: 0.8 }}>
            <span style={{ fontSize: 24, display: 'block', marginBottom: 4 }}>🧾</span>
            <span style={{ fontSize: 12 }}>Proof Always</span>
          </div>
        </div>

        <p style={{ marginTop: 28, fontSize: 11, color: 'rgba(255,255,255,0.35)', textAlign: 'center', fontStyle: 'normal' }}>
          {CREATOR_NAME} · {CREATOR_LOCATION} · {CREATOR_BUSINESS}
        </p>
        <p style={{ marginTop: 6, fontSize: 11, color: 'rgba(255,255,255,0.22)', textAlign: 'center', fontStyle: 'normal' }}>
          Mission 50 Lakh · ₹50,00,000 Loan · 1 Son · 1 Mission
        </p>
      </div>
    </footer>
  );
}
