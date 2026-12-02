import { Link } from 'react-router-dom';
import { useStoreAppearance } from '../appearance/ThemeProvider';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  floating?: boolean;
  className?: string;
}

export function BrandLogo({ variant = 'dark', floating = false, className = '' }: BrandLogoProps) {
  const { config } = useStoreAppearance();
  const { brand, colors } = config;
  const isLight = variant === 'light';
  const strokeColor = isLight ? '#ffffff' : colors.primary || '#103b24';

  const customLogoSrc = isLight
    ? brand.darkLogo || brand.altLogo || brand.mainLogo
    : brand.mainLogo || brand.altLogo;

  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2.5 group focus:outline-none ${className}`}
      aria-label={`${brand.storeName} — Página inicial`}
    >
      {customLogoSrc ? (
        floating ? (
          <span className="inline-block overflow-hidden rounded-md bg-white shadow-sm lg:shadow-md shrink-0">
            <img
              src={customLogoSrc}
              alt={brand.logoAltText || brand.storeName}
              className="h-11 sm:h-12 lg:h-[100px] w-auto max-w-[115px] lg:max-w-[125px] object-contain scale-[1.07] transition-transform duration-200 group-hover:scale-[1.11]"
            />
          </span>
        ) : (
          <img
            src={customLogoSrc}
            alt={brand.logoAltText || brand.storeName}
            className={`h-12 sm:h-14 w-auto max-w-[170px] object-contain shrink-0 transition-transform duration-200 group-hover:scale-105 ${
              isLight ? 'bg-white rounded-md p-0.5 shadow-xs' : ''
            }`}
          />
        )
      ) : (
        <svg
          width="44"
          height="40"
          viewBox="0 0 64 56"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 transition-transform duration-200 group-hover:scale-105"
        >
          {/* Telhado / Casa */}
          <path
            d="M6 25L32 5L58 25"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 21V48C12 49.6569 13.3431 51 15 51H49C50.6569 51 52 49.6569 52 48V21"
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Sofá interno */}
          <path
            d="M21 31C21 28.7909 22.7909 27 25 27H39C41.2091 27 43 28.7909 43 31V35H21V31Z"
            fill={strokeColor}
          />
          <rect x="17" y="33" width="5" height="9" rx="2" fill={strokeColor} />
          <rect x="42" y="33" width="5" height="9" rx="2" fill={strokeColor} />
          <rect x="20" y="36" width="24" height="6" rx="1.5" fill={strokeColor} />
          <path
            d="M22 42V45M42 42V45"
            stroke={strokeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      )}

      {(!customLogoSrc || brand.logoMode === 'svg_plus_text') && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
              isLight ? 'text-white' : 'text-brand-900'
            }`}
            style={{
              fontFamily: config.typography.headingFont,
              color: isLight ? '#ffffff' : colors.primary,
            }}
          >
            {brand.storeName}
          </span>
          <span
            className={`text-[11px] font-medium tracking-wide mt-0.5 ${
              isLight ? 'text-emerald-100/80' : 'text-stone-500'
            }`}
          >
            {brand.slogan}
          </span>
        </div>
      )}
    </Link>
  );
}
