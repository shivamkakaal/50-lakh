'use client';

import Link from 'next/link';
import { getWhatsAppUrl, CREATOR_NAME, CREATOR_BUSINESS, CREATOR_LOCATION } from '@/lib/constants';
import { parseMessageAndProof } from '@/lib/proof';
import type { ActivityFeedItem, Level } from '@/lib/types';

export interface WallSupporter {
  id: string;
  name: string | null;
  amount: number;
  selfie_url?: string | null;
  profession?: string | null;
  message?: string | null;
  created_at: string;
}

const WHATSAPP_WALL_URL = getWhatsAppUrl(
  'Hi Shivam Gupta, main Mission 50 Lakh ka supporter hoon. Wall of Support ke liye apna naam aur photo bhej raha/rahi hoon:'
);

export function WallOfSupportCard({
  supporters,
  compact = false,
}: {
  supporters: WallSupporter[];
  compact?: boolean;
}) {
  return (
    <div
      id="wall-of-support"
      style={{
        background: 'var(--navy-mid)',
        border: '1px solid rgba(255, 213, 79, 0.25)',
        borderRadius: 14,
        padding: compact ? '14px' : '16px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase' }}>
          💛 Wall of Support
        </span>
        <span className="mono" style={{ fontSize: 10.5, color: '#68D391' }}>
          {supporters.length} {supporters.length === 1 ? 'supporter' : 'supporters'}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {supporters.slice(0, 6).map((s) => {
          const displayName = s.name || 'Supporter';
          const initial = displayName.charAt(0).toUpperCase();
          return (
            <div
              key={s.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                background: 'var(--navy)',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              {s.selfie_url ? (
                <img
                  src={s.selfie_url}
                  alt={displayName}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid var(--gold)',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: 'rgba(255,213,79,0.16)',
                    border: '1.5px solid rgba(255,213,79,0.5)',
                    color: 'var(--gold)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 14,
                    flexShrink: 0,
                  }}
                >
                  {initial}
                </div>
              )}

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {displayName}
                  </span>
                  <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gold)', flexShrink: 0 }}>
                    ₹{Number(s.amount).toLocaleString('en-IN')}
                  </span>
                </div>
                {(() => {
                  const cleanMsg = parseMessageAndProof(s.message).text;
                  if (!s.profession && (!cleanMsg || cleanMsg === 'Supporter')) return null;
                  return (
                    <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.profession ? `${s.profession} · ` : ''}{cleanMsg}
                    </p>
                  );
                })()}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 10 }}>
        <a
          href={WHATSAPP_WALL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline"
          style={{ width: '100%', padding: '8px 12px', fontSize: 12, borderRadius: 8 }}
        >
          📲 Photo / Naam WhatsApp par bhejo
        </a>
      </div>
    </div>
  );
}

export function LeftWallSidebar({ supporters }: { supporters: WallSupporter[] }) {
  return (
    <>
      <WallOfSupportCard supporters={supporters} />

      <div
        style={{
          background: 'var(--navy-mid)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 14,
          padding: '16px',
        }}
      >
        <span className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
          🏪 Real Fight · Kathua
        </span>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 1.55, margin: '0 0 10px' }}>
          <strong style={{ color: 'white' }}>{CREATOR_NAME}</strong> · {CREATOR_BUSINESS} ({CREATOR_LOCATION}).
        </p>
        <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.65)', lineHeight: 1.5, margin: '0 0 10px', fontStyle: 'italic' }}>
          &quot;Main sirf madad maang nahi raha — dukaan, video editing aur websites bana kar khud bhi roz lad raha hoon.&quot;
        </p>
        <div style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,213,79,0.08)', border: '1px solid rgba(255,213,79,0.2)', fontSize: 11.5, color: 'var(--gold)' }}>
          🛡️ Goal poora ho ya na ho, har rupaya loan ki kist mein hi lagega.
        </div>
      </div>
    </>
  );
}

export function RightInterestingSidebar({
  supporters,
  feed,
  level,
  totalCollected,
}: {
  supporters: WallSupporter[];
  feed: ActivityFeedItem[];
  level: Level;
  totalCollected: number;
}) {
  const leaderboard = [...supporters]
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 5);

  return (
    <>
      {/* Top Leaderboard */}
      <div
        style={{
          background: 'var(--navy-mid)',
          border: '1px solid rgba(255,213,79,0.22)',
          borderRadius: 14,
          padding: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase' }}>
            🏆 Top Supporters
          </span>
          <Link href="/ledger" style={{ fontSize: 11, color: 'var(--gold)', textDecoration: 'underline' }}>
            Ledger →
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {leaderboard.map((s, idx) => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '7px 10px',
                borderRadius: 8,
                background: idx === 0 ? 'rgba(255,213,79,0.1)' : 'var(--navy)',
                border: idx === 0 ? '1px solid rgba(255,213,79,0.35)' : '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <span style={{ fontSize: 12.5, color: 'white', fontWeight: 600 }}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}{' '}
                {s.name || 'Supporter'}
              </span>
              <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gold)' }}>
                ₹{Number(s.amount).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Live Activity */}
      <div
        style={{
          background: 'var(--navy-mid)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 14,
          padding: '16px',
        }}
      >
        <span className="mono" style={{ fontSize: 10.5, color: '#68D391', letterSpacing: 1.5, textTransform: 'uppercase', display: 'block', marginBottom: 10 }}>
          ⚡ Live Activity
        </span>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {feed.slice(0, 4).map((item) => (
            <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'rgba(255,255,255,0.82)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--gold)', flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{item.message}</span>
            </div>
          ))}
          {feed.length === 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'rgba(255,255,255,0.82)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--gold)', flexShrink: 0 }} />
              <span>Level {level.level_number}: ₹{totalCollected}/₹{level.target_amount}</span>
            </div>
          )}
        </div>
      </div>

      {/* Reel Seekho & Quick Work Promo */}
      <div
        style={{
          background: 'var(--navy-mid)',
          border: '1px solid rgba(72,187,120,0.3)',
          borderRadius: 14,
          padding: '16px',
        }}
      >
        <span className="mono" style={{ fontSize: 10.5, color: '#68D391', letterSpacing: 1.5, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
          🎬 Seekho &amp; Kaam Karwao
        </span>
        <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.85)', margin: '0 0 8px', lineHeight: 1.45 }}>
          <strong>Aisi reel banana seekho:</strong> ₹49 Skill · ₹99 Personal Guidance
        </p>
        <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', margin: '0 0 10px', lineHeight: 1.45 }}>
          Video editing, Website, ya Business promotion ke liye seedha message karein.
        </p>
        <a
          href={getWhatsAppUrl('Hi Shivam Gupta, mujhe ₹49 Skill / ₹99 Personal Guidance ya Service ke baare mein baat karni hai.')}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-gold"
          style={{ width: '100%', padding: '9px 12px', fontSize: 12.5, borderRadius: 8 }}
        >
          💬 WhatsApp Karein →
        </a>
      </div>
    </>
  );
}
