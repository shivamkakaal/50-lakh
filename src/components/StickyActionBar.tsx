'use client';

import { useState } from 'react';
import { UPI_ID } from '@/lib/constants';

interface StickyActionBarProps {
  onSupportClick: () => void;
}

export default function StickyActionBar({ onSupportClick }: StickyActionBarProps) {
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
        background: 'rgba(11, 29, 42, 0.96)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: '1px solid rgba(255, 213, 79, 0.28)',
        padding: '10px 14px',
        boxShadow: '0 -6px 24px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        style={{
          maxWidth: 560,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1.15fr 1fr',
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={onSupportClick}
          className="btn btn-gold"
          style={{
            padding: '12px 14px',
            fontSize: 14,
            borderRadius: 10,
            width: '100%',
          }}
        >
          💛 Support
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="btn btn-outline"
          style={{
            padding: '12px 14px',
            fontSize: 13.5,
            borderRadius: 10,
            width: '100%',
            background: copied ? 'rgba(46, 125, 50, 0.25)' : 'rgba(255, 213, 79, 0.08)',
            borderColor: copied ? '#48BB78' : 'rgba(255, 213, 79, 0.5)',
            color: copied ? '#68D391' : 'var(--gold)',
          }}
        >
          {copied ? '✓ UPI Copied' : '📋 Copy UPI'}
        </button>
      </div>
    </div>
  );
}
