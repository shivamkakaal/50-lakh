'use client';

import Link from 'next/link';
import { WallOfSupportCard, type WallSupporter } from './SidePanels';
import {
  LEVELS,
  CREATOR_NAME,
  CREATOR_BUSINESS,
  CREATOR_LOCATION,
  UPI_PAYEE_NAME,
  INSTAGRAM_HANDLES,
  WHATSAPP_DISPLAY,
  getWhatsAppUrl,
} from '@/lib/constants';
import { formatIstShortDate, MISSION_END_ISO, getLevelSchedule } from '@/lib/level-schedule';
import type { Level } from '@/lib/types';

interface ScreenTwoDetailsProps {
  currentLevel: Level;
  totalCollected: number;
  totalSupporters: number;
  supporters: WallSupporter[];
}

const REWARDS_LIST = [
  { tier: '₹1–₹10', desc: 'Naam leaderboard mein (+ dhanyavaad reel)' },
  { tier: '₹49', desc: 'Story promotion' },
  { tier: '₹100', desc: 'Official Supporter' },
  { tier: '₹199', desc: 'Reel promotion' },
  { tier: '₹500', desc: 'Reel + special mention' },
  { tier: '₹1K+', desc: 'Top Supporter' },
];

export default function ScreenTwoDetails({
  currentLevel,
  totalCollected,
  totalSupporters,
  supporters,
}: ScreenTwoDetailsProps) {
  const shareUrl = 'https://www.premiumstorekathua.shop/donation';
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Main ${CREATOR_NAME} (${CREATOR_LOCATION}) ke Mission 50 Lakh ko support kar raha hoon. ₹1 bhi chalega — har rupaye ka hisaab public ledger mein hai: ${shareUrl}`
  )}`;

  return (
    <section
      id="details"
      style={{
        background: 'var(--navy-mid)',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        padding: '24px 0 92px',
      }}
    >
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 1. Chhoti Story (5-6 lines) + Goal Guarantee */}
        <div
          id="story"
          style={{
            background: 'var(--navy)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12,
            padding: '16px',
          }}
        >
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
            📖 Meri Kahani (Short)
          </span>
          <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.85)', lineHeight: 1.55, margin: 0 }}>
            Main <strong style={{ color: 'white' }}>{CREATOR_NAME}</strong> hoon —{' '}
            <strong style={{ color: 'var(--gold)' }}>{CREATOR_LOCATION}</strong> mein{' '}
            <strong style={{ color: 'white' }}>{CREATOR_BUSINESS}</strong> chalata hoon.
            Mere papa ne family ke liye ₹50 lakh ka loan liya tha. Main roz apni dukaan aur skills se mehnat karke ye loan chuka raha hoon.
            Ye 17 levels ka transparent safar hai — goal poora ho ya na ho, aapka har rupaya sirf loan ki kist mein hi lagega aur hisaab Public Ledger mein dikhega.
          </p>
        </div>

        {/* 2. Payment Guide (Compulsory UTR) */}
        <div
          style={{
            background: 'var(--navy)',
            border: '1px solid rgba(255,213,79,0.2)',
            borderRadius: 12,
            padding: '14px 16px',
          }}
        >
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
            🧾 Payment Guide
          </span>
          <ol style={{ paddingLeft: 18, margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 1.55 }}>
            <li>Amount chuno (₹1, ₹10, ₹49, ₹100, ₹199 ya custom).</li>
            <li>UPI se pay karo (Payee Name: <strong style={{ color: 'var(--gold)' }}>{UPI_PAYEE_NAME}</strong>).</li>
            <li>Screenshot ya <strong>UTR (compulsory)</strong> WhatsApp par bhejo ya upar form mein submit karo.</li>
            <li>Verify hote hi aapka naam <strong>Public Ledger</strong> aur Total mein aayega.</li>
          </ol>
        </div>

        {/* 3. Saare Rewards */}
        <div
          style={{
            background: 'var(--navy)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12,
            padding: '14px 16px',
          }}
        >
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase', display: 'block', marginBottom: 10 }}>
            🎁 Saare Rewards
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {REWARDS_LIST.map((r) => (
              <div
                key={r.tier}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,213,79,0.15)',
                  borderRadius: 8,
                  padding: '8px 10px',
                }}
              >
                <div className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gold)' }}>
                  {r.tier}
                </div>
                <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.82)', marginTop: 2, lineHeight: 1.3 }}>
                  {r.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Services + Reel Seekho Guide */}
        <div
          id="services"
          style={{
            background: 'var(--navy)',
            border: '1px solid rgba(72,187,120,0.3)',
            borderRadius: 12,
            padding: '14px 16px',
          }}
        >
          <span className="mono" style={{ fontSize: 10.5, color: '#68D391', letterSpacing: 1.5, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
            💼 Services &amp; Reel Seekho Guide
          </span>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.88)', margin: '0 0 8px', lineHeight: 1.5 }}>
            <strong>Services:</strong> Kuch bhi karwao — <strong>Dukaan/Brand Promotion</strong>, <strong>Video Editing</strong>, <strong>Website Banana</strong>.
          </p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.88)', margin: '0 0 12px', lineHeight: 1.5 }}>
            <strong>Guide (Aisi Reel Seekho):</strong>{' '}
            <span style={{ color: 'var(--gold)', fontWeight: 700 }}>₹49 Skill</span> ·{' '}
            <span style={{ color: 'var(--gold)', fontWeight: 700 }}>₹99 Personal Guidance</span>
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <a
              href={getWhatsAppUrl('Hi Shivam Gupta, mujhe Promotion / Video Editing / Website service chahiye.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
              style={{ padding: '9px 10px', fontSize: 12, borderRadius: 8, borderColor: 'rgba(72,187,120,0.5)', color: '#68D391' }}
            >
              💼 Service WhatsApp
            </a>
            <a
              href={getWhatsAppUrl('Hi Shivam Gupta, mujhe ₹49 Skill / ₹99 Personal Guidance reel seekhni hai.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-gold"
              style={{ padding: '9px 10px', fontSize: 12, borderRadius: 8 }}
            >
              🎬 Reel Guide (₹49/₹99)
            </a>
          </div>
        </div>

        {/* 5. Compact 17 Levels List */}
        <div
          style={{
            background: 'var(--navy)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12,
            padding: '14px 16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            <span className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase' }}>
              🗺️ 17 Levels (Mission End: {formatIstShortDate(MISSION_END_ISO)})
            </span>
            <span className="mono" style={{ fontSize: 11, color: '#68D391' }}>
              L{currentLevel.level_number}: ₹{Number(currentLevel.collected_amount || 0).toLocaleString('en-IN')}/₹{Number(currentLevel.target_amount).toLocaleString('en-IN')}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 6 }}>
            {LEVELS.map((lvl) => {
              const isActive = lvl.level_number === currentLevel.level_number;
              const isDone = lvl.level_number < currentLevel.level_number;
              const sched = getLevelSchedule(lvl.level_number);
              return (
                <div
                  key={lvl.level_number}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 8,
                    background: isActive
                      ? 'rgba(255,213,79,0.12)'
                      : isDone
                      ? 'rgba(72,187,120,0.08)'
                      : 'rgba(255,255,255,0.02)',
                    border: isActive
                      ? '1px solid rgba(255,213,79,0.5)'
                      : isDone
                      ? '1px solid rgba(72,187,120,0.35)'
                      : '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 11.5, color: isActive ? 'var(--gold)' : isDone ? '#68D391' : 'rgba(255,255,255,0.85)', fontWeight: isActive ? 700 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {isDone ? '✓' : `L${lvl.level_number}`} {lvl.name}
                    <span style={{ opacity: 0.6, fontSize: 10 }}> ({sched.durationDays}d)</span>
                  </span>
                  <span className="mono" style={{ fontSize: 10.5, color: isActive ? 'var(--gold)' : 'rgba(255,255,255,0.55)', flexShrink: 0 }}>
                    ₹{lvl.target_amount >= 100000 ? `${lvl.target_amount / 100000}L` : lvl.target_amount >= 1000 ? `${lvl.target_amount / 1000}K` : lvl.target_amount}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Wall of Support (Desktop shows this in the Left Side Panel) */}
        <div className="mobile-wall-only">
          <WallOfSupportCard supporters={supporters} compact />
        </div>

        {/* 6. Public Ledger Link + Bottom Socials (@mission50lakhinr, @kathua_fresh, WhatsApp) */}
        <div
          style={{
            background: 'var(--navy)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12,
            padding: '14px 16px',
            textAlign: 'center',
          }}
        >
          <Link
            href="/ledger"
            className="btn btn-gold btn-full"
            style={{ padding: '11px 16px', fontSize: 13.5, borderRadius: 10, marginBottom: 12 }}
          >
            📋 Public Ledger Dekhein (₹{totalCollected} · {totalSupporters} supporter) →
          </Link>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 10 }}>
            {INSTAGRAM_HANDLES.map((ig) => (
              <a
                key={ig.handle}
                href={ig.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
                style={{ padding: '7px 12px', fontSize: 12, borderRadius: 8 }}
              >
                📸 {ig.handle}
              </a>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <a
              href={getWhatsAppUrl('Hi Shivam Gupta, maine Mission 50 Lakh page dekha. Aapse baat karni thi.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              style={{
                padding: '9px 10px',
                fontSize: 12,
                borderRadius: 8,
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
              className="btn btn-outline"
              style={{ padding: '9px 10px', fontSize: 12, borderRadius: 8 }}
            >
              🔗 Share on WhatsApp
            </a>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 }}>
            <img
              src="/donation/logo.png"
              alt="Mission 50 Lakh Logo"
              style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover' }}
            />
            <p style={{ margin: 0, fontSize: 11, color: 'rgba(255,255,255,0.45)', textAlign: 'left' }}>
              {CREATOR_NAME} · {CREATOR_BUSINESS} · {CREATOR_LOCATION} · Payee: {UPI_PAYEE_NAME}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
