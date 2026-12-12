'use client';

import { useState } from 'react';
import ProgressBar from './ProgressBar';
import {
  TOTAL_GOAL,
  CREATOR_INTRO,
  CREATOR_NAME,
  CREATOR_LOCATION,
  CREATOR_BUSINESS,
  UPI_ID,
  UPI_QR_IMAGE,
  UPI_PAYEE_NAME,
  INSTAGRAM_HANDLES,
} from '@/lib/constants';

interface HeroSectionProps {
  totalCollected: number;
  totalSupporters: number;
  streakDay: number;
  onSupportClick: () => void;
}

export default function HeroSection({ totalCollected, totalSupporters, streakDay, onSupportClick }: HeroSectionProps) {
  const [upiCopied, setUpiCopied] = useState(false);
  const percentage = ((totalCollected / TOTAL_GOAL) * 100).toFixed(1);
  const mainInstagram = INSTAGRAM_HANDLES[0];

  function handleCopyUpi() {
    navigator.clipboard.writeText(UPI_ID);
    setUpiCopied(true);
    setTimeout(() => setUpiCopied(false), 2000);
  }

  return (
    <section className="section" style={{ paddingTop: 28, paddingBottom: 40, position: 'relative', overflow: 'hidden' }}>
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
        {/* Top Row: Streak + @mission50lakhinr Instagram */}
        <div className="animate-fadeIn" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14, paddingRight: 110 }}>
          {streakDay > 0 && (
            <span className="badge badge-gold">
              🔥 Day {streakDay}
            </span>
          )}
          {mainInstagram && (
            <a
              href={mainInstagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="badge"
              style={{
                background: 'rgba(255,255,255,0.06)',
                color: 'var(--gold)',
                border: '1px solid rgba(255,213,79,0.28)',
                textDecoration: 'none',
              }}
            >
              📸 {mainInstagram.handle}
            </a>
          )}
        </div>

        {/* Headline */}
        <h1 className="animate-slideUp" style={{ marginBottom: 10, paddingRight: 110 }}>
          ₹50,00,000 Loan.
          <br />
          <span style={{ color: 'var(--gold)' }}>1 Son. 1 Mission.</span>
        </h1>

        {/* Identity Card (Shivam Gupta · DH Road, Kathua · No face photo) */}
        <div className="animate-fadeIn delay-100" style={{
          background: 'rgba(255,213,79,0.06)',
          border: '1px solid rgba(255,213,79,0.2)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 14px',
          marginBottom: 16,
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 4,
          }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 0.5, textTransform: 'uppercase' }}>
              📍 {CREATOR_NAME} · {CREATOR_LOCATION}
            </span>
            <span style={{
              fontSize: 11,
              background: 'rgba(255,255,255,0.06)',
              color: 'rgba(255,255,255,0.8)',
              padding: '2px 8px',
              borderRadius: '9999px',
            }}>
              🏪 {CREATOR_BUSINESS}
            </span>
          </div>
          <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.9)', margin: 0, lineHeight: 1.45 }}>
            {CREATOR_INTRO}
          </p>
        </div>

        {/* First-Screen QR + UPI ID + Copy Card */}
        <div className="animate-slideUp delay-200" style={{
          background: 'var(--navy-mid)',
          border: '1.5px solid rgba(255,213,79,0.32)',
          borderRadius: 'var(--radius-lg)',
          padding: '14px',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          flexWrap: 'wrap',
        }}>
          <div style={{
            background: '#FFFFFF',
            padding: 6,
            borderRadius: 10,
            flexShrink: 0,
            margin: '0 auto',
          }}>
            <img
              src={UPI_QR_IMAGE}
              alt="Mission 50 Lakh UPI QR Code"
              style={{ width: 104, height: 104, objectFit: 'contain', display: 'block' }}
            />
          </div>

          <div style={{ flex: 1, minWidth: 180 }}>
            <span className="mono" style={{ fontSize: 10, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 4 }}>
              📲 Scan karke support karo
            </span>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.82)', margin: '0 0 8px', lineHeight: 1.4 }}>
              UPI Payee Name: <strong style={{ color: 'white' }}>{UPI_PAYEE_NAME}</strong>
            </p>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--navy)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 8,
              padding: '7px 10px',
            }}>
              <span className="mono" style={{ fontSize: 12.5, color: 'white', flex: 1, wordBreak: 'break-all' }}>
                {UPI_ID}
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                style={{
                  background: upiCopied ? '#2E7D32' : 'var(--gold)',
                  color: upiCopied ? 'white' : 'var(--navy)',
                  border: 'none',
                  borderRadius: 6,
                  padding: '6px 10px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {upiCopied ? '✓ Copied' : '📋 Copy'}
              </button>
            </div>
          </div>
        </div>

        {/* Progress: Total UPI Payment Collected + ₹1 to ₹50,00,000 Bar */}
        <div className="animate-slideUp delay-300" style={{
          marginBottom: 14,
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,213,79,0.18)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 14px',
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
            <span className="mono" style={{ fontSize: 19, fontWeight: 700, color: 'var(--gold)' }}>
              ₹{totalCollected.toLocaleString('en-IN')}
            </span>
          </div>
          <ProgressBar current={totalCollected} total={TOTAL_GOAL} minLabel="₹1" height={12} />
          <p style={{
            textAlign: 'center',
            fontSize: 11.5,
            color: 'rgba(255,255,255,0.55)',
            marginTop: 6,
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
          marginBottom: 18,
        }}>
          <span className="mono" style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.55)' }}>
            🙏 {totalSupporters} supporters
          </span>
          <span style={{ color: 'rgba(255,255,255,0.15)' }}>•</span>
          <span className="mono" style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.55)' }}>
            📊 {percentage}% raised
          </span>
        </div>

        {/* CTA */}
        <div className="animate-slideUp delay-500">
          <button
            className="btn btn-gold btn-full animate-pulse-glow"
            onClick={onSupportClick}
            id="hero-support-btn"
            style={{ fontSize: 17, padding: '15px 28px' }}
          >
            Support Now →
          </button>
        </div>

        {/* Scroll hint -> Smooth scroll to Story */}
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button
            type="button"
            onClick={() => document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' })}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,213,79,0.25)',
              borderRadius: '9999px',
              padding: '7px 16px',
              fontSize: 12.5,
              color: 'var(--gold)',
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              fontWeight: 500,
            }}
          >
            ↓ Read the full story
          </button>
        </div>
      </div>
    </section>
  );
}
