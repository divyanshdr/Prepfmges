import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  showText = false,
  subtitle,
}) => {
  const dimensions =
    size === 'lg'
      ? 'w-20 h-20 rounded-[22px]'
      : size === 'md'
        ? 'w-10 h-10 rounded-xl'
        : 'w-7 h-7 rounded-lg';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <div
        className={`${dimensions} relative flex items-center justify-center bg-gradient-to-br from-teal-600 to-teal-800 shadow-sm ring-1 ring-teal-900/10 dark:ring-white/10 shrink-0 overflow-hidden`}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[74%] h-[74%]"
          aria-hidden="true"
        >
          <path
            d="M8 35H19L25 18L33.5 47L41 26L46 35H56"
            stroke="#FFFFFF"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="45.5" cy="17.5" r="4" fill="#5EEAD4" />
        </svg>
      </div>

      {showText && (
        <div className="min-w-0">
          <div
            className={`font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight ${
              size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-base'
            }`}
          >
            PulsePrep <span className="text-teal-700 dark:text-teal-400">FMGE</span>
          </div>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
