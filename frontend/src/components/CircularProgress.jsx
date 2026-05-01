import React from 'react';

/**
 * CircularProgress – SVG ring showing a percentage.
 * Props: pct (0-100), size (px), stroke (px), color (css string), label (string)
 */
const CircularProgress = ({ pct = 0, size = 100, stroke = 8, color = '#4F46E5', label }) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const getColor = (p) => {
    if (p >= 100) return '#10B981';
    if (p >= 60)  return '#4F46E5';
    if (p >= 30)  return '#F59E0B';
    return '#EF4444';
  };

  const ringColor = color || getColor(pct);

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Track */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={ringColor} strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease' }}
        />
        {/* Center text (un-rotate) */}
        <text
          x="50%" y="50%"
          dominantBaseline="middle" textAnchor="middle"
          fill="#F8FAFC" fontSize={size * 0.2} fontWeight="700"
          style={{ transform: 'rotate(90deg)', transformOrigin: 'center', fontFamily: 'Inter, sans-serif' }}
        >
          {pct}%
        </text>
      </svg>
      {label && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', maxWidth: size }}>{label}</span>}
    </div>
  );
};

export default CircularProgress;
