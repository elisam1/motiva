import React, { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectLabel?: string;
  loading?: 'eager' | 'lazy';
}

export function SafeImage({
  src,
  alt,
  className = '',
  aspectLabel,
  loading = 'lazy',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative overflow-hidden bg-[#141414] text-[#F2EBDD] flex items-end p-5 ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 400 300"
          className="absolute inset-0 w-full h-full opacity-80"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="motivaFallbackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#141414" />
              <stop offset="60%" stopColor="#252320" />
              <stop offset="100%" stopColor="#547B70" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#motivaFallbackGrad)" />
          <circle cx="310" cy="85" r="70" fill="none" stroke="#D0FF24" strokeWidth="1.5" opacity="0.7" />
          <polygon points="70,250 165,85 260,250" fill="none" stroke="#C7A56B" strokeWidth="1.5" opacity="0.65" />
          <rect x="260" y="160" width="90" height="90" fill="#FF6848" opacity="0.22" />
        </svg>
        <span className="relative z-10 text-xs font-mono text-[#D0FF24]">
          {aspectLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
