import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { PromoBannerData } from '../../types';

interface PromoBannerProps {
  banner: PromoBannerData;
}

export function PromoBanner({ banner }: PromoBannerProps) {
  return (
    <section className="max-w-7xl mx-auto px-4">
      <div className="rounded-2xl overflow-hidden shadow-md border border-stone-200/70 grid grid-cols-1 lg:grid-cols-12 bg-white">
        {/* Bloco visual com fotografia e chamada */}
        <div className="lg:col-span-8 relative min-h-[230px] sm:min-h-[250px] flex items-center overflow-hidden">
          <img
            src={banner.image}
            alt={banner.imageAlt}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-950/95 via-brand-900/75 to-transparent" />

          <div className="relative z-10 p-7 sm:p-10 max-w-md text-white">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {banner.title}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-emerald-50/90 leading-relaxed">
              {banner.subtitle}
            </p>
            <Link
              to={banner.ctaHref}
              className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gold-500 hover:bg-gold-400 text-brand-950 font-bold text-sm shadow-md transition-all"
            >
              <span>{banner.ctaLabel}</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Card lateral institucional em tom bege/madeira */}
        <div className="lg:col-span-4 bg-gradient-to-br from-[#f4ede2] to-[#e9dfd0] p-7 sm:p-8 flex items-center justify-center">
          <div className="flex items-center gap-4">
            <svg
              width="52"
              height="48"
              viewBox="0 0 64 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0 text-brand-900"
              aria-hidden="true"
            >
              <path
                d="M8 25L32 7L56 25"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M14 21V47C14 48.6569 15.3431 50 17 50H47C48.6569 50 50 48.6569 50 47V21"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="21" y="29" width="22" height="10" rx="2.5" stroke="currentColor" strokeWidth="2.4" />
              <path d="M18 35V42M46 35V42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>

            <div>
              <h3 className="text-lg font-extrabold text-brand-900 leading-tight">
                {banner.sideTitle}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-snug max-w-[200px]">
                {banner.sideSubtitle}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
