'use client';

import { useState } from 'react';
import ProgressBar from './ProgressBar';
import {
  DONATION_BUTTONS,
  SMART_SUGGESTIONS,
  UPI_ID,
  UPI_QR_IMAGE,
  UPI_PAYEE_NAME,
  UPI_NAME,
  TOTAL_GOAL,
  getDialogue,
  getWhatsAppUrl,
} from '@/lib/constants';

interface DonationWidgetProps {
  onDonationComplete: (amount: number) => void;
  levelName?: string;
  levelId?: string;
  totalCollected?: number;
}

export default function DonationWidget({
  onDonationComplete: _onDonationComplete,
  levelId,
  totalCollected = 0,
}: DonationWidgetProps) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [currentSuggestion, setCurrentSuggestion] = useState<{ amount: number; copy: string } | null>(null);
  const [donorName, setDonorName] = useState('');
  const [requestShoutout, setRequestShoutout] = useState(false);
  const [profession, setProfession] = useState('');
  const [message, setMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [upiCopied, setUpiCopied] = useState(false);
  const [showUpiClaim, setShowUpiClaim] = useState(false);
  const [upiClaimAmount, setUpiClaimAmount] = useState('');
  const [upiClaimUtr, setUpiClaimUtr] = useState('');
  const [upiClaimSaving, setUpiClaimSaving] = useState(false);
  const [upiClaimSaved, setUpiClaimSaved] = useState(false);

  const activeAmount = selectedAmount || (customAmount ? parseInt(customAmount, 10) : null);

  function handleAmountSelect(amount: number) {
    setSelectedAmount(amount);
    setCustomAmount('');
    const suggestion = SMART_SUGGESTIONS.find((s) => amount >= s.from_min && amount <= s.from_max);
    if (suggestion) {
      setCurrentSuggestion({ amount: suggestion.suggest_amount, copy: suggestion.copy });
      setShowSuggestion(true);
    } else {
      setShowSuggestion(false);
    }
  }

  async function handleDonate() {
    if (!activeAmount || activeAmount <= 0) return;

    setIsProcessing(true);

    try {
      const response = await fetch('/donation/api/payment/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: activeAmount,
          levelId: levelId || null,
          message: requestShoutout ? message.trim() : 'Supporter',
          profession: requestShoutout ? profession.trim() : null,
          donorName: donorName.trim() || 'Anonymous',
        }),
      });

      const data = await response.json();

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        alert(
          `${data.error || 'Online gateway abhi available nahi hai.'}\n\nAap neeche diye gaye Direct UPI QR code ya UPI ID (7006506721@jkb) se seedha support kar sakte hain.`
        );
        document.getElementById('upi-section')?.scrollIntoView({ behavior: 'smooth' });
        setIsProcessing(false);
      }
    } catch (error) {
      console.error('Error initiating payment:', error);
      alert('Network error. Aap neeche Direct UPI QR ya 7006506721@jkb par seedha support kar sakte hain.');
      document.getElementById('upi-section')?.scrollIntoView({ behavior: 'smooth' });
      setIsProcessing(false);
    }
  }

  function handleCopyUpi() {
    if (!UPI_ID) return;
    navigator.clipboard.writeText(UPI_ID);
    setUpiCopied(true);
    setTimeout(() => setUpiCopied(false), 2000);
  }

  async function handleUpiClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(upiClaimAmount || activeAmount || 0);
    if (!amt || amt < 1) {
      alert('Kripya sahi amount (₹1 ya zyada) daalein.');
      return;
    }
    if (!upiClaimUtr.trim() || upiClaimUtr.trim().length < 6) {
      alert('UTR / UPI Reference Number compulsory hai (kam se kam 6 characters daalein).');
      return;
    }
    setUpiClaimSaving(true);
    try {
      const res = await fetch('/donation/api/upi/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amt,
          donorName: donorName.trim() || 'UPI Supporter',
          utr: upiClaimUtr.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Entry save karne mein problem aayi.');
      } else {
        setUpiClaimSaved(true);
        setUpiClaimAmount('');
        setUpiClaimUtr('');
      }
    } catch {
      alert('Network error. Aap WhatsApp par screenshot bhej sakte hain.');
    } finally {
      setUpiClaimSaving(false);
    }
  }

  function getMsg(amount: number): string {
    const btn = DONATION_BUTTONS.find((b) => b.amount === amount);
    if (btn) return btn.message;
    if (amount >= 5000) return 'Life Saver 🔥';
    if (amount >= 1000) return 'Bahut bada sahara diya ❤️';
    if (amount >= 199) return 'Aapke business ki poori Reel promotion milegi 🎬';
    if (amount >= 49) return 'Aapki dukaan/kaam ki Story promotion 🌟';
    return 'Har rupaya maayne rakhta hai 🙏';
  }

  const serviceWhatsAppUrl = getWhatsAppUrl(
    'Hi Shivam, mujhe Video Editing / Website banane ki service ke baare mein baat karni hai.'
  );

  return (
    <section className="section" style={{ background: 'var(--navy-mid)' }} id="donate">
      <div className="container">
        <span className="section-label">Support the Mission</span>
        <h2 className="section-title">Choose Your Impact</h2>
        <div className="section-divider" />

        {/* Live Total UPI Collected + ₹1 to ₹50,00,000 Bar */}
        <div
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,213,79,0.2)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', textTransform: 'uppercase', letterSpacing: 1 }}>
              💳 Total UPI Collected
            </span>
            <span className="mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--gold)' }}>
              ₹{totalCollected.toLocaleString('en-IN')} / ₹50,00,000
            </span>
          </div>
          <ProgressBar current={totalCollected} total={TOTAL_GOAL} minLabel="₹1" height={10} />
        </div>

        {/* Rewards Section (All tiers including ₹100 / ₹500 / ₹1K) */}
        <div
          style={{
            background: 'rgba(255,213,79,0.06)',
            border: '1px solid rgba(255,213,79,0.22)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            marginBottom: 16,
          }}
        >
          <p
            className="mono"
            style={{
              fontSize: 11,
              color: 'var(--gold)',
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              marginBottom: 10,
            }}
          >
            🎁 Saare Supporter Rewards
          </p>
          <ul
            style={{
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: 13,
              color: 'rgba(255,255,255,0.88)',
              lineHeight: 1.5,
            }}
          >
            <li>
              <strong style={{ color: 'var(--gold)' }}>₹1–₹10:</strong> Naam leaderboard mein + dhanyavaad reel mein zikr
            </li>
            <li>
              <strong style={{ color: 'var(--gold)' }}>₹49:</strong> Aapki dukaan/kaam ki Story promotion
            </li>
            <li>
              <strong style={{ color: 'var(--gold)' }}>₹100:</strong> Official Supporter badge + Leaderboard + Story promotion
            </li>
            <li>
              <strong style={{ color: 'var(--gold)' }}>₹199:</strong> Aapke business ki poori Reel bana kar promotion
            </li>
            <li>
              <strong style={{ color: 'var(--gold)' }}>₹500:</strong> Poori Reel promotion + Special shoutout &amp; zikr
            </li>
            <li>
              <strong style={{ color: 'var(--gold)' }}>₹1,000 (₹1K)+:</strong> Reel promotion + Top Supporter Spotlight
            </li>
            <li>
              <strong style={{ color: 'var(--gold)' }}>Services:</strong> Video editing aur Website banane ki service bhi available hai —{' '}
              <a
                href={serviceWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#48BB78', fontWeight: 600, textDecoration: 'underline' }}
              >
                WhatsApp karo
              </a>
            </li>
          </ul>
        </div>

        {/* 4-Step Payment Guide */}
        <div
          id="payment-guide"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
            marginBottom: 18,
          }}
        >
          <p className="mono" style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8 }}>
            📖 Payment Guide (4 Aasan Steps)
          </p>
          <ol style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, color: 'rgba(255,255,255,0.82)', lineHeight: 1.45 }}>
            <li><strong style={{ color: 'white' }}>Amount chuno</strong> (neeche buttons se ya custom amount)</li>
            <li><strong style={{ color: 'white' }}>UPI se pay karo</strong> (Payee Name: <strong style={{ color: 'var(--gold)' }}>{UPI_PAYEE_NAME}</strong>)</li>
            <li><strong style={{ color: 'white' }}>Screenshot / UTR WhatsApp par bhejo</strong> ya neeche UTR form submit karo (UTR compulsory hai)</li>
            <li><strong style={{ color: 'white' }}>Aapka naam Public Ledger mein aayega</strong> aur Total UPI Collected mein judega</li>
          </ol>
        </div>

        {/* Amount Grid with 1-line reward under every button */}
        <div className="donation-grid" style={{ marginBottom: 16 }}>
          {DONATION_BUTTONS.map((btn) => (
            <button
              key={btn.amount}
              type="button"
              className={`donation-btn ${selectedAmount === btn.amount ? 'selected' : ''}`}
              onClick={() => handleAmountSelect(btn.amount)}
            >
              {btn.badge && (
                <span className="badge-tag">{btn.badge === 'most-popular' ? '⭐ Popular' : '🙏 Best'}</span>
              )}
              <span className="amount">₹{btn.amount >= 1000 ? `${btn.amount / 1000}K` : btn.amount}</span>
              {btn.label && <span className="label">{btn.label}</span>}
              <span className="reward-line">{btn.reward}</span>
            </button>
          ))}
        </div>

        {/* Custom Amount */}
        <div className="custom-input-wrap" style={{ marginBottom: 16 }}>
          <span style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 18 }}>₹</span>
          <input
            type="text"
            inputMode="numeric"
            className="custom-input"
            placeholder="Apni marzi ka amount daalein"
            value={customAmount}
            onChange={(e) => {
              setCustomAmount(e.target.value.replace(/\D/g, ''));
              setSelectedAmount(null);
              setShowSuggestion(false);
            }}
          />
        </div>

        {activeAmount && (
          <div
            style={{
              textAlign: 'center',
              padding: '10px 16px',
              background: 'rgba(255,213,79,0.06)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 16,
            }}
          >
            <p style={{ fontSize: 14, color: 'var(--gold)', fontStyle: 'italic', margin: 0 }}>{getMsg(activeAmount)}</p>
          </div>
        )}

        {showSuggestion && currentSuggestion && (
          <div className="suggestion-bar" style={{ marginBottom: 16 }}>
            <p>{currentSuggestion.copy}</p>
            <button
              type="button"
              className="suggestion-btn"
              onClick={() => {
                setSelectedAmount(currentSuggestion.amount);
                setShowSuggestion(false);
              }}
            >
              ₹{currentSuggestion.amount}
            </button>
          </div>
        )}

        {activeAmount && activeAmount >= 50 && (
          <div style={{ marginBottom: 20 }}>
            <div className="dialogue-bubble dialogue-father">
              <span className="dialogue-label">👨‍🦳 Papa</span>
              {getDialogue(activeAmount).father}
            </div>
            <div className="dialogue-bubble dialogue-son">
              <span className="dialogue-label">👨 Beta</span>
              {getDialogue(activeAmount).son}
            </div>
          </div>
        )}

        {/* Donor Info & Shoutout */}
        <div
          style={{
            background: 'rgba(0,0,0,0.2)',
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            marginBottom: 20,
            border: '1px solid var(--border)',
          }}
        >
          <div style={{ marginBottom: 12 }}>
            <input
              type="text"
              placeholder="Aapka Naam (Optional)"
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              maxLength={40}
              style={{
                width: '100%',
                padding: '14px 16px',
                background: 'var(--navy)',
                border: '1px solid var(--border)',
                color: 'white',
                borderRadius: '8px',
                fontSize: 15,
                outline: 'none',
              }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--gold)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            />
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              userSelect: 'none',
              fontSize: 14,
              color: 'rgba(255,255,255,0.8)',
            }}
          >
            <input
              type="checkbox"
              checked={requestShoutout}
              onChange={(e) => setRequestShoutout(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: 'var(--gold)' }}
            />
            📢 Wall of Love par apna Shoutout dikhayein
          </label>

          {requestShoutout && (
            <div style={{ marginTop: 16, animation: 'fade-in 0.3s ease-out' }}>
              <input
                type="text"
                placeholder="Aap kya karte hain? (e.g. Dukaan, Creator, Student)"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                maxLength={30}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--navy)',
                  border: '1px solid var(--border)',
                  color: 'white',
                  borderRadius: '8px',
                  fontSize: 14,
                  marginBottom: 12,
                  outline: 'none',
                }}
              />
              <textarea
                placeholder="Chhota sa message (Max 100 chars)"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={100}
                rows={2}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--navy)',
                  border: '1px solid var(--border)',
                  color: 'white',
                  borderRadius: '8px',
                  fontSize: 14,
                  outline: 'none',
                  resize: 'none',
                }}
              />
            </div>
          )}
        </div>

        {/* PhonePe / Online Payment CTA */}
        <button
          type="button"
          className={`btn btn-gold btn-full ${activeAmount && !isProcessing ? 'animate-pulse-glow' : ''}`}
          onClick={handleDonate}
          disabled={!activeAmount || isProcessing}
          style={{
            fontSize: 18,
            padding: '16px 32px',
            opacity: activeAmount ? 1 : 0.4,
            cursor: activeAmount && !isProcessing ? 'pointer' : 'not-allowed',
          }}
        >
          {isProcessing
            ? 'PhonePe se connect ho raha hai...'
            : activeAmount
              ? `₹${activeAmount.toLocaleString('en-IN')} Support Karein →`
              : 'Amount select karein'}
        </button>

        {/* Direct UPI QR & Copy Section */}
        <div
          id="upi-section"
          style={{
            marginTop: 20,
            background: 'var(--navy)',
            border: '1px solid rgba(255,213,79,0.22)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px 16px',
            textAlign: 'center',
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
              marginBottom: 6,
            }}
          >
            📲 Direct UPI Support · {UPI_NAME}
          </span>
          <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.8)', marginBottom: 12 }}>
            UPI App mein dikhne wala Payee Name: <strong style={{ color: 'var(--gold)' }}>{UPI_PAYEE_NAME}</strong>
          </p>

          {UPI_QR_IMAGE ? (
            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: 'inline-block',
                  background: '#FFFFFF',
                  padding: 10,
                  borderRadius: 12,
                }}
              >
                <img
                  src={UPI_QR_IMAGE}
                  alt="Mission 50 Lakh UPI QR Code"
                  style={{ width: 210, maxWidth: '100%', height: 'auto', objectFit: 'contain', display: 'block' }}
                />
              </div>
              <p
                style={{
                  marginTop: 10,
                  marginBottom: 0,
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--gold)',
                  fontFamily: 'var(--font-display)',
                }}
              >
                Scan karke support karo
              </p>
            </div>
          ) : (
            <div
              style={{
                width: 170,
                height: 170,
                margin: '0 auto 10px',
                borderRadius: 12,
                border: '1.5px dashed rgba(255,213,79,0.35)',
                background: 'rgba(255,255,255,0.03)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 12,
              }}
            >
              <span style={{ fontSize: 32, marginBottom: 6 }}>📷</span>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', lineHeight: 1.4 }}>
                QR code jald update hoga
              </span>
            </div>
          )}

          {!UPI_QR_IMAGE && (
            <p
              style={{
                marginTop: 4,
                marginBottom: 12,
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--gold)',
                fontFamily: 'var(--font-display)',
              }}
            >
              Scan karke support karo
            </p>
          )}

          {UPI_ID ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                flexWrap: 'wrap',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10,
                padding: '10px 12px',
                marginTop: 8,
              }}
            >
              <span className="mono" style={{ fontSize: 13, color: 'white', wordBreak: 'break-all' }}>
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
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                  cursor: 'pointer',
                }}
              >
                {upiCopied ? '✓ Copied' : '📋 Copy'}
              </button>
            </div>
          ) : (
            <div style={{ marginTop: 8 }}>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginBottom: 10 }}>
                Direct UPI ID ya QR ke liye WhatsApp par message karein — turant bhej dunga.
              </p>
              <a
                href={getWhatsAppUrl('Hi Shivam, mujhe direct UPI se support karna hai. Please apni UPI ID / QR bhej do.')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
                style={{ padding: '10px 18px', fontSize: 13 }}
              >
                💬 WhatsApp par UPI ID maango
              </a>
            </div>
          )}

          {/* Direct UPI QR Confirmation Box */}
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            {upiClaimSaved ? (
              <p style={{ fontSize: 13, color: '#68D391', margin: 0 }}>
                ✅ Dhanyavaad! Aapki UPI payment verify hote hi Total UPI Collected aur Public Ledger mein jud jayegi.
              </p>
            ) : !showUpiClaim ? (
              <button
                type="button"
                onClick={() => {
                  setShowUpiClaim(true);
                  if (activeAmount && !upiClaimAmount) setUpiClaimAmount(String(activeAmount));
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,213,79,0.35)',
                  color: 'var(--gold)',
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                }}
              >
                ✓ QR se pay kar diya? Yahan details daalein
              </button>
            ) : (
              <form onSubmit={handleUpiClaimSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'left' }}>
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Kitna amount bheja? (₹)"
                  value={upiClaimAmount}
                  onChange={(e) => setUpiClaimAmount(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: 'var(--navy-mid)',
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
                  placeholder="12-digit UPI Ref / UTR Number (Compulsory)*"
                  value={upiClaimUtr}
                  onChange={(e) => setUpiClaimUtr(e.target.value)}
                  maxLength={32}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: 'var(--navy-mid)',
                    border: '1px solid rgba(255,213,79,0.35)',
                    color: 'white',
                    borderRadius: 8,
                    fontSize: 13,
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  disabled={upiClaimSaving}
                  className="btn btn-gold"
                  style={{ padding: '10px 14px', fontSize: 13, width: '100%' }}
                >
                  {upiClaimSaving ? 'Saving...' : 'Submit UPI Payment Details →'}
                </button>
                <a
                  href={getWhatsAppUrl(
                    `Hi Shivam Gupta, maine ₹${upiClaimAmount || activeAmount || ''} UPI (${UPI_ID}) par pay kiya hai. Mera UTR: ${upiClaimUtr || 'screenshot attach kar raha hoon'}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                  style={{ padding: '9px 14px', fontSize: 12.5, width: '100%', borderColor: 'rgba(72,187,120,0.5)', color: '#68D391' }}
                >
                  💬 Screenshot / UTR WhatsApp par bhejo
                </a>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
