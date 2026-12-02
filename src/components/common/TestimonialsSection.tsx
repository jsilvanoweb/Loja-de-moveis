import { useState } from 'react';
import { ChevronLeft, ChevronRight, MessageSquareQuote } from 'lucide-react';
import type { Testimonial } from '../../types';
import { RatingStars } from '../common/RatingStars';

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  const [startIndex, setStartIndex] = useState(0);

  if (testimonials.length === 0) return null;

  function handlePrev() {
    setStartIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  }

  function handleNext() {
    setStartIndex((prev) => (prev + 1) % testimonials.length);
  }

  const ordered = testimonials.map(
    (_, idx) => testimonials[(startIndex + idx) % testimonials.length]
  );

  return (
    <section className="max-w-7xl mx-auto px-4">
      {/* Cabeçalho da seção */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquareQuote size={20} className="text-brand-800 shrink-0" />
          <h2 className="text-lg sm:text-2xl font-extrabold text-stone-900">
            O que nossos clientes dizem
          </h2>
        </div>
        <div className="h-px bg-stone-200 flex-1 hidden sm:block" />
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Depoimento anterior"
            className="w-8 h-8 rounded-full border border-stone-200 bg-white hover:bg-brand-50 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Próximo depoimento"
            className="w-8 h-8 rounded-full border border-stone-200 bg-white hover:bg-brand-50 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Cards de avaliações */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {ordered.map((item) => (
          <article
            key={item.id}
            className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow flex items-center gap-3.5 sm:gap-4 min-w-0"
          >
            <img
              src={item.avatar}
              alt={item.name}
              loading="lazy"
              className="w-14 h-14 sm:w-20 sm:h-20 rounded-full object-cover shrink-0 ring-2 ring-brand-100"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm text-stone-700 italic leading-relaxed break-words">
                "{item.comment}"
              </p>
              <p className="mt-2 text-sm font-bold text-stone-900">{item.name}</p>
              <div className="mt-1">
                <RatingStars rating={item.rating} showNumeric={false} size={13} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
