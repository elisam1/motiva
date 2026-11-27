import React from 'react';

export function AfroGeometricMotif({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 240"
      className={className}
      fill="none"
    >
      <circle cx="120" cy="120" r="96" stroke="#141414" strokeWidth="1" strokeDasharray="4 4" />
      <circle cx="120" cy="120" r="64" stroke="#C7A56B" strokeWidth="1.5" />
      <polygon points="120,24 203,168 37,168" stroke="#141414" strokeWidth="1.5" />
      <rect x="88" y="88" width="64" height="64" stroke="#547B70" strokeWidth="1.5" />
      <circle cx="120" cy="120" r="10" fill="#D0FF24" stroke="#141414" strokeWidth="1.5" />
    </svg>
  );
}
