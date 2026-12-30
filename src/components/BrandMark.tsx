import { useState } from 'react';
import { BUSINESS } from '../config/business';

interface BrandMarkProps {
  variant?: 'dark' | 'light';
  className?: string;
}

const LOGO_SRC = '/src/assets/images/baker_brand_logo_1798636086018.jpg';

/**
 * Bespoke architectural B monogram for Baker Bookkeeping & Tax.
 * Renders the generated antique-gold emblem on obsidian ground with a matching vector fallback.
 */
export function BrandMark({ variant = 'dark', className = 'h-9 w-9' }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (variant === 'dark' && !imgFailed) {
    return (
      <span
        className={`relative inline-flex items-center justify-center overflow-hidden rounded-[8px] bg-[#0B0F15] shrink-0 ${className}`}
      >
        <img
          src={LOGO_SRC}
          alt={`${BUSINESS.name} monogram`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover scale-[1.34]"
        />
      </span>
    );
  }

  const strokeColor = variant === 'dark' ? '#D4A853' : '#1B3B6F';
  const bgColor = variant === 'dark' ? '#0B0F15' : '#F8FAFC';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`rounded-[8px] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" fill={bgColor} />
      <path
        d="M20 6V34"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <path
        d="M12 10H22.5C26.2 10 28.5 12.1 28.5 15.1C28.5 17.5 26.8 19.3 24.4 19.8C27.4 20.4 29.5 22.5 29.5 25.3C29.5 28.6 26.9 30.8 22.8 30.8H12M14.4 10V30.8M14.4 19.9H23.2"
        stroke={strokeColor}
        strokeWidth="1.85"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
