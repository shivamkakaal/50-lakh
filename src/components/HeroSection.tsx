'use client';

import ProgressBar from './ProgressBar';
import {
  TOTAL_GOAL,
  CREATOR_INTRO,
  CREATOR_NAME,
  CREATOR_LOCATION,
  CREATOR_BUSINESS,
} from '@/lib/constants';

interface HeroSectionProps {
  totalCollected: number;
  totalSupporters: number;
  streakDay: number;
  onSupportClick: () => void;
}

export default function HeroSection({ totalCollected, totalSupporters, streakDay, onSupportClick }: HeroSectionProps) {
  const percentage = ((totalCollected / TOTAL_GOAL) * 100).toFixed(1);

  return (
    <section className="section" style={{ paddingTop: 40, paddingBottom: 48, position: 'relative', overflow: 'hidden' }}>
      {/* Background glow */}
      <div style={{
        position: 'absolute',
        top: -120,
        right: -120,
        width: 400,
        height: 400,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,213,79,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div className="container" style={{ position: 'relative' }}>
        {/* Streak Badge */}
        {streakDay > 0 && (
          <div className="animate-fadeIn" style={{ marginBottom: 16 }}>
            <span className="badge badge-gold">
              🔥 Day {streakDay} of showing up
            </span>
          </div>
        )}

        {/* Headline */}
        <h1 className="animate-slideUp" style={{ marginBottom: 12, paddingRight: 110 }}>
          ₹50,00,000 Loan.
          <br />
          <span style={{ color: 'var(--gold)' }}>1 Son. 1 Mission.</span>
        </h1>

        <p className="animate-slideUp delay-100" style={{
          fontSize: 16,
          color: 'rgba(255,255,255,0.65)',
          fontStyle: 'italic',
          marginBottom: 16,
          maxWidth: 320,
        }}>
          Mere papa ke loan ko chukane aur family ko azaad karne ka safar
        </p>

        {/* Identity Card (No face/photo — name, place & work only) */}
        <div className="animate-fadeIn delay-100" style={{
          background: 'rgba(255,213,79,0.06)',
          border: '1px solid rgba(255,213,79,0.2)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 16px',
          marginBottom: 24,
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 4,
          }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 1, textTransform: 'uppercase' }}>
              📍 {CREATOR_NAME} · {CREATOR_LOCATION}
            </span>
            <span style={{
              fontSize: 11,
              background: 'rgba(255,255,255,0.06)',
              color: 'rgba(255,255,255,0.75)',
              padding: '2px 8px',
              borderRadius: '9999px',
            }}>
              🏪 {CREATOR_BUSINESS}
            </span>
          </div>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.88)', margin: 0, lineHeight: 1.5 }}>
            {CREATOR_INTRO}
          </p>
        </div>

        {/* Characters placeholder */}
        <div className="animate-fadeIn delay-200" style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 24,
          marginBottom: 32,
        }}>
          <div className="animate-float" style={{
            width: 80,
            height: 100,
            background: 'rgba(255,255,255,0.04)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <span style={{ fontSize: 40 }}>👨‍🦳</span>
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontFamily: 'var(--font-mono)', marginTop: 4 }}>Papa</span>
          </div>
          <div className="animate-float delay-200" style={{
            width: 80,
            height: 100,
            background: 'rgba(255,255,255,0.04)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <span style={{ fontSize: 40 }}>👨</span>
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontFamily: 'var(--font-mono)', marginTop: 4 }}>Beta</span>
          </div>
        </div>

        {/* Progress: Total UPI Payment Collected + ₹1 to ₹50,00,000 Bar */}
        <div className="animate-slideUp delay-300" style={{
          marginBottom: 16,
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,213,79,0.18)',
          borderRadius: 'var(--radius-md)',
          padding: '14px 16px',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: 8,
            gap: 8,
            flexWrap: 'wrap',
          }}>
            <span className="mono" style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: 1 }}>
              💳 Total UPI Payment Collected
            </span>
            <span className="mono" style={{ fontSize: 20, fontWeight: 700, color: 'var(--gold)' }}>
              ₹{totalCollected.toLocaleString('en-IN')}
            </span>
          </div>
          <ProgressBar current={totalCollected} total={TOTAL_GOAL} minLabel="₹1" height={14} />
          <p style={{
            textAlign: 'center',
            fontSize: 12,
            color: 'rgba(255,255,255,0.55)',
            marginTop: 8,
            marginBottom: 0,
          }}>
            Goal: <span className="mono" style={{ color: 'var(--gold)' }}>₹1 se ₹50,00,000</span> tak · Har rupaya live judta hai
          </p>
        </div>

        {/* Social Proof */}
        <div className="animate-fadeIn delay-400" style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 16,
          marginBottom: 28,
        }}>
          <span className="mono" style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
            🙏 {totalSupporters} supporters
          </span>
          <span style={{ color: 'rgba(255,255,255,0.15)' }}>•</span>
          <span className="mono" style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
            📊 {percentage}% raised
          </span>
        </div>

        {/* CTA */}
        <div className="animate-slideUp delay-500">
          <button
            className="btn btn-gold btn-full animate-pulse-glow"
            onClick={onSupportClick}
            id="hero-support-btn"
            style={{ fontSize: 18, padding: '16px 32px' }}
          >
            Support Now →
          </button>
        </div>

        {/* Scroll hint -> Smooth scroll to Story */}
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button
            type="button"
            onClick={() => document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' })}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,213,79,0.25)',
              borderRadius: '9999px',
              padding: '8px 18px',
              fontSize: 13,
              color: 'var(--gold)',
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              fontWeight: 500,
              transition: 'all 0.2s',
            }}
          >
            ↓ Read the full story
          </button>
        </div>
      </div>
    </section>
  );
}
