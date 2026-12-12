'use client';

interface ProgressBarProps {
  current: number;
  total: number;
  showLabel?: boolean;
  height?: number;
  minLabel?: string;
}

export default function ProgressBar({ current, total, showLabel = true, height = 12, minLabel }: ProgressBarProps) {
  const rawPercentage = total > 0 ? Math.min((current / total) * 100, 100) : 0;
  // Ensure even a ₹1–₹100 contribution visibly moves the progress bar
  const visualWidth = current > 0 ? Math.max(rawPercentage, 2.5) : 0;

  return (
    <div>
      <div className="progress-wrap" style={{ height }}>
        <div
          className="progress-fill"
          style={{ width: `${visualWidth}%` }}
        />
      </div>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, gap: 8 }}>
          <span className="mono" style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>
            {minLabel ? `${minLabel} → ₹${current.toLocaleString('en-IN')}` : `₹${current.toLocaleString('en-IN')}`}
          </span>
          <span className="mono" style={{ fontSize: 12, color: 'var(--gold)' }}>
            {rawPercentage.toFixed(current > 0 && rawPercentage < 0.1 ? 3 : 1)}% · ₹{total.toLocaleString('en-IN')}
          </span>
        </div>
      )}
    </div>
  );
}
