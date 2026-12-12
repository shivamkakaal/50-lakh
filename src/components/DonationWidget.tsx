'use client';

import { useState } from 'react';
import {
  DONATION_BUTTONS,
  SMART_SUGGESTIONS,
  UPI_ID,
  UPI_QR_IMAGE,
  UPI_NAME,
  getDialogue,
  getWhatsAppUrl,
} from '@/lib/constants';

interface DonationWidgetProps {
  onDonationComplete: (amount: number) => void;
  levelName?: string;
  levelId?: string;
}

export default function DonationWidget({ onDonationComplete: _onDonationComplete, levelId }: DonationWidgetProps) {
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
          levelId: levelId || 'a6bb1144-76d0-4378-ba92-4a9cea73b578',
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

        {/* Rewards Section */}
        <div
          style={{
            background: 'rgba(255,213,79,0.06)',
            border: '1px solid rgba(255,213,79,0.22)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            marginBottom: 20,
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
            🎁 Supporter Rewards
          </p>
          <ul
            style={{
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: 13,
              color: 'rgba(255,255,255,0.85)',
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
              <strong style={{ color: 'var(--gold)' }}>₹199:</strong> Aapke business ki poori Reel bana kar promotion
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
              marginBottom: 12,
            }}
          >
            📲 Direct UPI Support · {UPI_NAME}
          </span>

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
        </div>
      </div>
    </section>
  );
}
