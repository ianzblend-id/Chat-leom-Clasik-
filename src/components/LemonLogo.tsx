import React from 'react';

interface LemonLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const CONTAINER_SIZES: Record<NonNullable<LemonLogoProps['size']>, string> = {
  sm: 'w-8 h-8 rounded-xl',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
  xl: 'w-16 h-16 rounded-2xl',
};

const SVG_SIZES: Record<NonNullable<LemonLogoProps['size']>, string> = {
  sm: 'w-5 h-5',
  md: 'w-6 h-6',
  lg: 'w-7 h-7',
  xl: 'w-10 h-10',
};

export const LemonLogo: React.FC<LemonLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`${CONTAINER_SIZES[size]} bg-[#1B1D22] border border-zinc-700/80 flex items-center justify-center shadow-md shadow-black/40 shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={SVG_SIZES[size]}
      >
        <defs>
          <linearGradient id="lemonBodyGrad" x1="14" y1="16" x2="50" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id="lemonLeafGrad" x1="34" y1="8" x2="50" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDBA74" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>

        {/* Small stem */}
        <path
          d="M36 14C36.8 10.5 39 8 41.5 7"
          stroke="#A1A1AA"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Stylized lemon leaf (warm orange-amber tone on dark) */}
        <path
          d="M38 14C39.5 8.5 46.5 6.5 52 9.5C50.5 15 44 17.5 38 14Z"
          fill="url(#lemonLeafGrad)"
          stroke="#431407"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M40 13C43.5 11.8 46.5 11 49.5 10.2"
          stroke="#7C2D12"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Classic citrus lemon body with characteristic pointed ends */}
        <path
          d="M48.5 19.5C50.8 18.2 53.6 19.2 53.2 21.8C52.9 23.6 52.3 25.4 51.8 27.1C52.5 34.4 49.1 42.1 42.7 47.4C36.3 52.7 28.1 54.4 20.9 52.3C19.2 52.8 17.4 53.3 15.6 53.6C13 54 12 51.2 13.3 48.9C14.1 47.5 14.8 46 15.3 44.5C12.8 37.3 15.1 28.6 21.6 22.8C28.1 17 36.8 15.7 43.9 18.6C45.5 19.2 47 19.9 48.5 19.5Z"
          fill="url(#lemonBodyGrad)"
          stroke="#431407"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Subtle highlight along upper citrus curve */}
        <path
          d="M21 30C23.2 24.8 28.2 21.6 34 21"
          stroke="#FED7AA"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />

        {/* Subtle citrus dimples */}
        <circle cx="38" cy="39" r="1.3" fill="#FED7AA" fillOpacity="0.6" />
        <circle cx="42" cy="35" r="1.1" fill="#FED7AA" fillOpacity="0.5" />
        <circle cx="33" cy="43" r="1.1" fill="#FED7AA" fillOpacity="0.5" />
      </svg>
    </div>
  );
};
