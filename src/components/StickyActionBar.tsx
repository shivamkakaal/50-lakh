'use client';

import { useState } from 'react';
import { UPI_ID } from '@/lib/constants';

interface StickyActionBarProps {
  onDonateClick: () => void;
}

export default function StickyActionBar({ onDonateClick }: StickyActionBarProps) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 950,
        background: 'rgba(11, 29, 42, 0.97)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: '1px solid rgba(255, 213, 79, 0.3)',
        padding: '10px 12px',
        boxShadow: '0 -6px 24px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        style={{
          maxWidth: 560,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1.35fr 1fr',
          gap: 8,
        }}
      >
        <button
          type="button"
          onClick={onDonateClick}
          className="btn btn-gold"
          style={{
            padding: '11px 12px',
            fontSize: 13,
            borderRadius: 10,
            width: '100%',
            whiteSpace: 'nowrap',
          }}
        >
          ₹1 bhi chalega — Donate
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="btn btn-outline"
          style={{
            padding: '11px 10px',
            fontSize: 13,
            borderRadius: 10,
            width: '100%',
            background: copied ? 'rgba(46, 125, 50, 0.25)' : 'rgba(255, 213, 79, 0.08)',
            borderColor: copied ? '#48BB78' : 'rgba(255, 213, 79, 0.5)',
            color: copied ? '#68D391' : 'var(--gold)',
            whiteSpace: 'nowrap',
          }}
        >
          {copied ? '✓ Copied!' : '📋 Copy UPI'}
        </button>
      </div>
    </div>
  );
}
