import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Truck,
  Headphones,
  Award,
  Sparkles,
} from 'lucide-react';
import type { HeroSlide } from '../../types';
import { useStoreAppearance } from '../appearance/ThemeProvider';
import { sanitizeHref } from '../../services/appearanceService';

interface HeroBannerProps {
  slides: HeroSlide[];
}

const BENEFIT_ICONS = {
  shield: ShieldCheck,
  card: CreditCard,
  truck: Truck,
  headphones: Headphones,
  award: Award,
  sparkles: Sparkles,
};

export function HeroBanner({ slides }: HeroBannerProps) {
  const { config } = useStoreAppearance();
  const carousel = config.heroCarousel;
  const activeBenefits = [...config.benefits]
    .filter((b) => b.active)
    .sort((a, b) => a.order - b.order);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = activeIndex >= slides.length ? 0 : activeIndex;

  useEffect(() => {
    if (slides.length <= 1 || !carousel.autoplay) return;
    if (carousel.pauseOnHover && paused) return;

    const prefersReduced =
      carousel.respectReducedMotion &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) return;

    const interval = Math.max(2500, carousel.intervalMs || 6500);
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, interval);
    return () => window.clearInterval(timer);
  }, [
    slides.length,
    carousel.autoplay,
    carousel.intervalMs,
    carousel.pauseOnHover,
    carousel.respectReducedMotion,
    paused,
  ]);

  if (slides.length === 0) return null;

  const current = slides[safeIndex];

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  return (
    <section
      className="relative pb-2"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Banner Principal */}
      <div
        className="relative w-full overflow-hidden bg-cream-100 h-[430px] sm:h-[490px] lg:h-[540px]"
        style={{
          minHeight: `${Math.min(Math.max(carousel.heightMobilePx || 430, 340), 620)}px`,
        }}
      >
        {slides.map((slide, index) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.imageAlt}
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ${
              carousel.transition === 'slide'
                ? index === safeIndex
                  ? 'translate-x-0 opacity-100'
                  : 'translate-x-6 opacity-0 pointer-events-none'
                : index === safeIndex
                  ? 'opacity-100'
                  : 'opacity-0 pointer-events-none'
            }`}
          />
        ))}

        {/* Gradiente suave à esquerda para máxima legibilidade */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#f7f2eb]/95 via-[#f7f2eb]/75 sm:via-[#f7f2eb]/55 to-transparent" />

        {/* Conteúdo principal */}
        <div className="relative h-full max-w-7xl mx-auto px-5 sm:px-10 lg:px-14 flex items-center justify-between">
          <div className="max-w-lg z-10 pb-8 sm:pb-10">
            <span className="inline-block text-[10px] sm:text-xs font-bold tracking-[0.18em] sm:tracking-[0.2em] uppercase text-stone-600 mb-2">
              {current.eyebrow}
            </span>
            <h1
              className="text-3xl sm:text-5xl lg:text-[56px] font-extrabold text-brand-900 leading-[1.08] tracking-tight break-words"
              style={{ fontFamily: config.typography.headingFont }}
            >
              {current.titleLine1}
              <br />
              {current.titleLine2}
            </h1>
            <p className="mt-3 sm:mt-3.5 text-sm sm:text-base lg:text-lg text-stone-700 max-w-sm leading-relaxed font-medium">
              {current.subtitle}
            </p>
            {current.ctaLabel && (
              <div className="mt-5 sm:mt-6">
                <Link
                  to={sanitizeHref(current.ctaHref)}
                  className="inline-flex items-center gap-2.5 bg-brand-900 hover:bg-brand-800 text-white px-6 sm:px-7 py-3 sm:py-3.5 rounded-full text-sm sm:text-base font-semibold shadow-lg shadow-brand-900/20 transition-all hover:translate-y-[-1px]"
                  style={{
                    backgroundColor: config.colors.button,
                    color: config.colors.buttonText,
                  }}
                >
                  <span>{current.ctaLabel}</span>
                  <ArrowRight size={18} />
                </Link>
              </div>
            )}
          </div>

          {/* Selo circular de desconto */}
          {current.discountValue && (
            <div className="hidden sm:flex flex-col items-center justify-center w-28 h-28 lg:w-32 lg:h-32 rounded-full bg-[#1d2b22]/90 backdrop-blur-xs text-white shadow-2xl border border-gold-400/35 self-start mt-10 mr-4 lg:mr-10 shrink-0">
              <span className="text-xs font-semibold tracking-wide text-white/90">
                {current.discountPrefix}
              </span>
              <span className="text-3xl lg:text-4xl font-extrabold text-gold-400 leading-none my-0.5">
                {current.discountValue}
              </span>
              <span className="text-xs font-bold tracking-widest uppercase text-white/95">
                {current.discountSuffix}
              </span>
            </div>
          )}
        </div>

        {/* Setas do Carrossel (Desktop/Tablet) */}
        {slides.length > 1 && carousel.showArrows && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Banner anterior"
              className="hidden sm:flex absolute left-4 lg:left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-brand-900 shadow-md items-center justify-center transition-all cursor-pointer z-20"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Próximo banner"
              className="hidden sm:flex absolute right-4 lg:right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-brand-900 shadow-md items-center justify-center transition-all cursor-pointer z-20"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Indicadores de página */}
        {slides.length > 1 && carousel.showDots && (
          <div className="absolute bottom-11 sm:bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Ir para slide ${index + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  index === safeIndex
                    ? 'w-6 bg-brand-900 shadow-xs'
                    : 'w-2 bg-white/80 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Barra de Benefícios sobreposta */}
      {activeBenefits.length > 0 && (
        <div className="relative z-20 max-w-6xl mx-auto px-4 -mt-8">
          <div className="bg-white rounded-2xl shadow-lg shadow-stone-900/5 border border-stone-200/70 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-stone-200/80">
            {activeBenefits.map((benefit) => {
              const Icon = BENEFIT_ICONS[benefit.icon] ?? ShieldCheck;
              return (
                <div
                  key={benefit.id}
                  className="flex flex-col items-center text-center px-4 py-4 sm:py-5"
                >
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-brand-50 text-brand-900 flex items-center justify-center mb-2.5">
                    <Icon size={28} strokeWidth={2.1} />
                  </div>
                  <h2 className="text-xs sm:text-sm font-bold text-stone-900">
                    {benefit.title}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                    {benefit.subtitle}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
