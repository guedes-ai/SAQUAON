import React from 'react';

export const WaterEdge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true" className={`-mt-px block h-16 w-full md:h-24 ${className}`}>
    <path d="M0 0H1440V62C1290 88 1130 40 950 56S640 90 470 70 160 34 0 64Z" style={{ fill: 'var(--areia-molhada)' }} />
    <path d="M0 0H1440V48C1290 74 1130 26 950 42S640 78 470 56 160 20 0 50Z" style={{ fill: 'var(--espuma)' }} />
    <path d="M0 0H1440V39C1290 63 1130 18 950 33S640 67 470 46 160 11 0 41Z" style={{ fill: 'var(--raso)' }} />
  </svg>
);
