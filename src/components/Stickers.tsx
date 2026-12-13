import React from 'react';

export interface LemonStickerDef {
  id: string;
  label: string;
}

export const LEMON_STICKERS: LemonStickerDef[] = [
  { id: 'lemon-senang', label: 'Senang' },
  { id: 'lemon-jempol', label: 'Mantap' },
  { id: 'lemon-cinta', label: 'Suka' },
  { id: 'lemon-kopi', label: 'Ngopi' },
  { id: 'lemon-semangat', label: 'Semangat' },
  { id: 'lemon-kaget', label: 'Kaget' },
];

export const LemonSticker: React.FC<{
  stickerId: string;
  size?: 'sm' | 'lg';
}> = ({ stickerId, size = 'lg' }) => {
  const dim = size === 'sm' ? 'w-12 h-12' : 'w-24 h-24';

  const getExpression = () => {
    switch (stickerId) {
      case 'lemon-jempol':
        return (
          <>
            <circle cx="26" cy="33" r="2.2" fill="#18181B" />
            <circle cx="38" cy="33" r="2.2" fill="#18181B" />
            <path d="M27 40C30 43 34 43 37 40" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="44" y="34" width="11" height="9" rx="4" fill="#FDBA74" stroke="#431407" strokeWidth="1.5" />
            <path d="M48 34V27C48 25.5 51 25.5 51 28V34" fill="#FDBA74" stroke="#431407" strokeWidth="1.5" strokeLinecap="round" />
          </>
        );
      case 'lemon-cinta':
        return (
          <>
            <path d="M23 32c0-2 2.5-3 3.5-1 1-2 3.5-1 3.5 1 0 2.5-3.5 4.5-3.5 4.5S23 34.5 23 32z" fill="#7C2D12" />
            <path d="M35 32c0-2 2.5-3 3.5-1 1-2 3.5-1 3.5 1 0 2.5-3.5 4.5-3.5 4.5S35 34.5 35 32z" fill="#7C2D12" />
            <path d="M28 41C30.5 43.5 34.5 43.5 37 41" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case 'lemon-kopi':
        return (
          <>
            <path d="M24 33c1.5-1.5 3-1.5 4.5 0" stroke="#18181B" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M36 33c1.5-1.5 3-1.5 4.5 0" stroke="#18181B" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M28 40C30.5 42.5 34 42.5 36.5 40" stroke="#18181B" strokeWidth="2.3" strokeLinecap="round" />
            <rect x="42" y="37" width="12" height="12" rx="3" fill="#27272A" stroke="#FDBA74" strokeWidth="1.4" />
            <path d="M54 40h2.5a2 2 0 0 1 0 4H54" stroke="#FDBA74" strokeWidth="1.4" />
          </>
        );
      case 'lemon-semangat':
        return (
          <>
            <path d="M23 31l5 2.5-5 2" stroke="#18181B" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M41 31l-5 2.5 5 2" stroke="#18181B" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M26 40c2.5 4 9.5 4 12 0z" fill="#7C2D12" stroke="#18181B" strokeWidth="1.8" strokeLinejoin="round" />
          </>
        );
      case 'lemon-kaget':
        return (
          <>
            <circle cx="26" cy="33" r="3" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.8" />
            <circle cx="26" cy="33" r="1.2" fill="#18181B" />
            <circle cx="38" cy="33" r="3" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.8" />
            <circle cx="38" cy="33" r="1.2" fill="#18181B" />
            <ellipse cx="32" cy="42" rx="3" ry="4" fill="#7C2D12" stroke="#18181B" strokeWidth="1.6" />
          </>
        );
      default:
        return (
          <>
            <circle cx="26" cy="33" r="2.2" fill="#18181B" />
            <circle cx="38" cy="33" r="2.2" fill="#18181B" />
            <path d="M26 39C29 43.5 35 43.5 38 39" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 64 64" fill="none" className={dim} aria-label={stickerId}>
      <defs>
        <linearGradient id={`stk-${stickerId}`} x1="14" y1="16" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="60%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <path d="M34 15c1-3.5 3-6 5.5-7" stroke="#A1A1AA" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M36 15c1.5-5.5 8.5-7.5 14-4.5-1.5 5.5-8 8-14 4.5z" fill="#FDBA74" stroke="#431407" strokeWidth="1.2" />
      <path
        d="M47 20C49.3 18.7 52.1 19.7 51.7 22.3C51.4 24.1 50.8 25.9 50.3 27.6C51 34.9 47.6 42.6 41.2 47.9C34.8 53.2 26.6 54.9 19.4 52.8C17.7 53.3 15.9 53.8 14.1 54.1C11.5 54.5 10.5 51.7 11.8 49.4C12.6 48 13.3 46.5 13.8 45C11.3 37.8 13.6 29.1 20.1 23.3C26.6 17.5 35.3 16.2 42.4 19.1C44 19.7 45.5 20.4 47 20Z"
        fill={`url(#stk-${stickerId})`}
        stroke="#431407"
        strokeWidth="1.8"
      />
      {getExpression()}
    </svg>
  );
};
