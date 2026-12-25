'use client';

import { useState, useEffect, useRef } from 'react';
import ProgressBar from './ProgressBar';
import CountdownTimer from './CountdownTimer';
import {
  DONATION_BUTTONS,
  TOTAL_GOAL,
  CREATOR_NAME,
  CREATOR_LOCATION,
  CREATOR_BUSINESS,
  UPI_ID,
  UPI_QR_IMAGE,
  UPI_PAYEE_NAME,
  INSTAGRAM_HANDLES,
  getWhatsAppUrl,
} from '@/lib/constants';
import { MISSION_TOTAL_DAYS, getLevelTimingSummary } from '@/lib/level-schedule';
import type { Level } from '@/lib/types';

interface ScreenOneDonateProps {
  totalCollected: number;
  totalSupporters: number;
  level: Level;
  focusCustomSignal?: number;
  onLevelExpire?: () => void;
}

export default function ScreenOneDonate({
  totalCollected,
  totalSupporters,
  level,
  focusCustomSignal = 0,
  onLevelExpire,
}: ScreenOneDonateProps) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(10);
  const [customAmount, setCustomAmount] = useState('');
  const [donorName, setDonorName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [upiCopied, setUpiCopied] = useState(false);

  const customInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusCustomSignal > 0) {
      setSelectedAmount(null);
      setTimeout(() => customInputRef.current?.focus(), 200);
    }
  }, [focusCustomSignal]);

  // Compulsory UTR claim state
  const [showUtrForm, setShowUtrForm] = useState(false);
  const [utrAmount, setUtrAmount] = useState('');
  const [utrValue, setUtrValue] = useState('');
  const [utrSaving, setUtrSaving] = useState(false);
  const [utrSaved, setUtrSaved] = useState(false);

  const activeAmount = selectedAmount || (customAmount ? parseInt(customAmount, 10) : null);
  const mainInstagram = INSTAGRAM_HANDLES[0];
  const levelCollected = Math.max(Number(level.collected_amount || 0), level.level_number === 1 ? totalCollected : 0);
  const [timing, setTiming] = useState(() => getLevelTimingSummary(level));

  useEffect(() => {
    setTiming(getLevelTimingSummary(level));
    const timer = setInterval(() => setTiming(getLevelTimingSummary(level)), 60_000);
    return () => clearInterval(timer);
  }, [level]);

  function handleCopyUpi() {
    navigator.clipboard.writeText(UPI_ID);
    setUpiCopied(true);
    setTimeout(() => setUpiCopied(false), 2000);
  }

  async function handleDonate() {
    if (!activeAmount || activeAmount < 1) {
      alert('Kam se kam ₹1 select ya enter karein.');
      return;
    }
    setIsProcessing(true);
    try {
      const res = await fetch('/donation/api/payment/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: activeAmount,
          levelId: level.id !== 'mock-level-1' ? level.id : null,
          message: 'Mission 50 Lakh Support',
          donorName: donorName.trim() || 'Anonymous',
        }),
      });
      const data = await res.json();
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        alert(
          `${data.error || 'Online gateway abhi busy hai.'}\n\nUpar QR code scan karein ya ${UPI_ID} copy karke seedha UPI pay karein.`
        );
        setIsProcessing(false);
      }
    } catch {
      alert(`Network error. QR scan karein ya ${UPI_ID} par seedha UPI pay karein.`);
      setIsProcessing(false);
    }
  }

  async function handleUtrSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(utrAmount || activeAmount || 0);
    if (!amt || amt < 1) {
      alert('Sahi amount (₹1 ya zyada) daalein.');
      return;
    }
    if (!utrValue.trim() || utrValue.trim().length < 6) {
      alert('UTR / UPI Reference Number compulsory hai (kam se kam 6 characters).');
      return;
    }
    setUtrSaving(true);
    try {
      const res = await fetch('/donation/api/upi/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amt,
          donorName: donorName.trim() || 'UPI Supporter',
          utr: utrValue.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'UTR save karne mein error aaya.');
      } else {
        setUtrSaved(true);
        setUtrAmount('');
        setUtrValue('');
      }
    } catch {
      alert('Network error. Screenshot/UTR WhatsApp par bhej dein.');
    } finally {
      setUtrSaving(false);
    }
  }

  return (
    <section id="donate" style={{ padding: '16px 0 28px', background: 'var(--navy)' }}>
      <div className="container">
        {/* Top Row: @mission50lakhinr + Live Stats (No hamburger menu) */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <a
            href={mainInstagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="badge badge-gold"
            style={{ textDecoration: 'none', fontSize: 11 }}
          >
            📸 {mainInstagram.handle}
          </a>

          <div
            className="mono"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(72,187,120,0.12)',
              border: '1px solid rgba(72,187,120,0.35)',
              color: '#68D391',
              padding: '4px 10px',
              borderRadius: 9999,
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#48BB78' }} />
            ₹{totalCollected.toLocaleString('en-IN')} · {totalSupporters} {totalSupporters === 1 ? 'supporter' : 'supporters'}
          </div>
        </div>

        {/* Compact Headline with Logo & Full Identity */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <img
            src="/donation/logo.png"
            alt="Mission 50 Lakh Logo"
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              objectFit: 'cover',
              flexShrink: 0,
              boxShadow: '0 0 14px rgba(255,213,79,0.2)',
            }}
          />
          <div>
            <h1 style={{ fontSize: 'clamp(22px, 5.8vw, 32px)', marginBottom: 4, lineHeight: 1.15 }}>
              ₹50,00,000 Loan. <span style={{ color: 'var(--gold)' }}>1 Son. 1 Mission.</span>
            </h1>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 0, fontFamily: 'var(--font-display)' }}>
              <strong style={{ color: 'var(--gold)' }}>{CREATOR_NAME}</strong> · {CREATOR_BUSINESS} · {CREATOR_LOCATION}
            </p>
          </div>
        </div>

        {/* Progress Bar + Level 1 Status + Timer */}
        <div
          style={{
            background: 'var(--navy-mid)',
            border: '1px solid rgba(255,213,79,0.22)',
            borderRadius: 12,
            padding: '12px 14px',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>
              Level {level.level_number} ({level.name}):{' '}
              <strong style={{ color: 'var(--gold)' }}>
                ₹{levelCollected.toLocaleString('en-IN')}/₹{Number(level.target_amount).toLocaleString('en-IN')}
              </strong>
              <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 10 }}>
                {' '}· {timing.durationDays}d target
              </span>
            </span>
            <span className="mono" style={{ fontSize: 11, color: '#68D391' }}>
              Total: ₹{totalCollected.toLocaleString('en-IN')}
            </span>
          </div>

          <ProgressBar current={totalCollected} total={TOTAL_GOAL} minLabel="₹1" height={11} />

          <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.65)' }}>
              ⏱️ Level {level.level_number} Timer ({timing.currentDeadlineLabel}):
            </span>
            <div style={{ transform: 'scale(0.8)', transformOrigin: 'right center' }}>
              <CountdownTimer deadline={level.deadline} onExpire={onLevelExpire} />
            </div>
          </div>

          {/* Original Deadline vs Delay vs Current Level Window & Fixed Mission Total */}
          <div
            style={{
              marginTop: 8,
              padding: '8px 10px',
              borderRadius: 8,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              fontSize: 11,
              lineHeight: 1.4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ color: 'rgba(255,255,255,0.72)' }}>
                🎯 Original Target: <strong style={{ color: 'white' }}>{timing.plannedDateLabel}</strong>
              </span>
              <span
                className="mono"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: 9999,
                  background: timing.isBehind ? 'rgba(245, 101, 101, 0.16)' : 'rgba(72, 187, 120, 0.16)',
                  color: timing.isBehind ? '#FC8181' : '#68D391',
                  border: timing.isBehind ? '1px solid rgba(245,101,101,0.35)' : '1px solid rgba(72,187,120,0.35)',
                }}
              >
                {timing.isBehind ? `⚠️ ${timing.delayBadgeText}` : `✅ ${timing.delayBadgeText}`}
              </span>
            </div>

            <div style={{ color: 'rgba(255,255,255,0.82)' }}>
              🚀 Level {level.level_number} abhi <strong style={{ color: 'var(--gold)' }}>{timing.startedDateLabel}</strong> ko start hua — isko{' '}
              <strong style={{ color: 'var(--gold)' }}>{timing.durationDays} din</strong> ({timing.currentDeadlineLabel} tak) mein complete karna hai.
            </div>

            <div
              className="mono"
              style={{
                fontSize: 10.5,
                color: '#90CDF4',
                borderTop: '1px dashed rgba(255,255,255,0.08)',
                paddingTop: 4,
              }}
            >
              🏁 Total Mission Fixed Deadline: <strong>{timing.missionEndDateLabel}</strong> ({MISSION_TOTAL_DAYS} Din / ~6.5 Mahine Fixed ·{' '}
              <strong>{timing.missionDaysRemaining} din baaki</strong>)
            </div>
          </div>
        </div>

        {/* BIG QR Code + UPI ID + Copy + Payee Name */}
        <div
          id="upi-section"
          style={{
            background: 'var(--navy-mid)',
            border: '1.5px solid rgba(255,213,79,0.35)',
            borderRadius: 14,
            padding: '14px',
            marginBottom: 14,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              background: '#FFFFFF',
              padding: 8,
              borderRadius: 12,
              marginBottom: 8,
            }}
          >
            <img
              src={UPI_QR_IMAGE}
              alt="Mission 50 Lakh UPI QR Code"
              style={{ width: 170, height: 170, objectFit: 'contain', display: 'block' }}
            />
          </div>

          <p style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--gold)', margin: '0 0 3px', fontFamily: 'var(--font-display)' }}>
            Scan karke support karo
          </p>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', margin: '0 0 10px' }}>
            UPI App Payee Name: <strong style={{ color: 'white' }}>{UPI_PAYEE_NAME}</strong>
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              background: 'var(--navy)',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 10,
              padding: '8px 12px',
            }}
          >
            <span className="mono" style={{ fontSize: 14, color: 'white', fontWeight: 600 }}>
              {UPI_ID}
            </span>
            <button
              type="button"
              onClick={handleCopyUpi}
              style={{
                background: upiCopied ? '#2E7D32' : 'var(--gold)',
                color: upiCopied ? 'white' : 'var(--navy)',
                border: 'none',
                borderRadius: 8,
                padding: '8px 14px',
                fontSize: 12.5,
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {upiCopied ? '✓ Copied' : '📋 Copy UPI'}
            </button>
          </div>
        </div>

        {/* Screen 1 Amount Buttons: ₹1 / ₹10 / ₹49 / ₹100 / ₹199 / Custom + Donate */}
        <div
          style={{
            background: 'var(--navy-mid)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 14,
            padding: '14px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
              marginBottom: 10,
            }}
          >
            {DONATION_BUTTONS.map((btn) => {
              const selected = selectedAmount === btn.amount;
              return (
                <button
                  key={btn.amount}
                  type="button"
                  onClick={() => {
                    setSelectedAmount(btn.amount);
                    setCustomAmount('');
                  }}
                  style={{
                    background: selected ? 'rgba(255,213,79,0.14)' : 'var(--navy)',
                    border: selected ? '1.5px solid var(--gold)' : '1px solid rgba(255,255,255,0.14)',
                    borderRadius: 10,
                    padding: '10px 6px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    color: 'white',
                  }}
                >
                  <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: selected ? 'var(--gold)' : 'white' }}>
                    ₹{btn.amount}
                  </span>
                  <span style={{ display: 'block', fontSize: 10, color: 'rgba(255,255,255,0.65)', marginTop: 2, lineHeight: 1.2 }}>
                    {btn.reward}
                  </span>
                </button>
              );
            })}

            {/* Custom Amount tile in slot 6 */}
            <div
              style={{
                background: customAmount ? 'rgba(255,213,79,0.12)' : 'var(--navy)',
                border: customAmount ? '1.5px solid var(--gold)' : '1px solid rgba(255,255,255,0.14)',
                borderRadius: 10,
                padding: '6px 8px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--gold)', marginBottom: 2 }}>
                Custom ₹
              </span>
              <input
                id="custom-amount-input"
                ref={customInputRef}
                type="text"
                inputMode="numeric"
                placeholder="₹ Amount"
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value.replace(/\D/g, ''));
                  setSelectedAmount(null);
                }}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 14,
                  fontWeight: 700,
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <input
            type="text"
            placeholder="Aapka Naam (Ledger mein dikhne ke liye - Optional)"
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
            maxLength={40}
            style={{
              width: '100%',
              padding: '10px 12px',
              background: 'var(--navy)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: 'white',
              borderRadius: 8,
              fontSize: 13.5,
              outline: 'none',
              marginBottom: 10,
            }}
          />

          <button
            type="button"
            onClick={handleDonate}
            disabled={!activeAmount || isProcessing}
            className="btn btn-gold btn-full"
            style={{
              padding: '14px 20px',
              fontSize: 16,
              borderRadius: 10,
              opacity: activeAmount ? 1 : 0.5,
            }}
          >
            {isProcessing
              ? 'PhonePe open ho raha hai...'
              : activeAmount
                ? `Donate ₹${activeAmount.toLocaleString('en-IN')} →`
                : 'Amount chuno'}
          </button>

          {/* Compact Mandatory UTR Form */}
          <div style={{ marginTop: 10, textAlign: 'center' }}>
            {utrSaved ? (
              <p style={{ fontSize: 12.5, color: '#68D391', margin: 0 }}>
                ✅ Dhanyavaad! UTR submit ho gaya — verification ke baad Ledger aur Total mein jud jayega.
              </p>
            ) : !showUtrForm ? (
              <button
                type="button"
                onClick={() => {
                  setShowUtrForm(true);
                  if (activeAmount && !utrAmount) setUtrAmount(String(activeAmount));
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--gold)',
                  fontSize: 12.5,
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                }}
              >
                ✓ UPI QR se pay kar diya? UTR submit karein (Compulsory)
              </button>
            ) : (
              <form onSubmit={handleUtrSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8, textAlign: 'left' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 8 }}>
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Amount ₹*"
                    value={utrAmount}
                    onChange={(e) => setUtrAmount(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 10px',
                      background: 'var(--navy)',
                      border: '1px solid rgba(255,255,255,0.18)',
                      color: 'white',
                      borderRadius: 8,
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                  <input
                    type="text"
                    required
                    minLength={6}
                    placeholder="UTR / Ref No. (Compulsory)*"
                    value={utrValue}
                    onChange={(e) => setUtrValue(e.target.value)}
                    maxLength={32}
                    style={{
                      width: '100%',
                      padding: '9px 10px',
                      background: 'var(--navy)',
                      border: '1px solid rgba(255,213,79,0.45)',
                      color: 'white',
                      borderRadius: 8,
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button type="submit" disabled={utrSaving} className="btn btn-gold" style={{ padding: '9px 10px', fontSize: 12.5, borderRadius: 8 }}>
                    {utrSaving ? 'Saving...' : 'Submit UTR →'}
                  </button>
                  <a
                    href={getWhatsAppUrl(
                      `Hi Shivam Gupta, maine ₹${utrAmount || activeAmount || ''} UPI (${UPI_ID}) par pay kiya hai. UTR: ${utrValue || 'screenshot bhej raha hoon'}`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                    style={{ padding: '9px 10px', fontSize: 12, borderRadius: 8, borderColor: 'rgba(72,187,120,0.5)', color: '#68D391' }}
                  >
                    💬 WhatsApp UTR/Photo
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
