import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Frame,
  Headphones,
  Leaf,
  Lock,
  RefreshCw,
} from 'lucide-react';
import decoracaoImg from '../../assets/images/decoracao.jpg';
import mesaCentroImg from '../../assets/images/mesa-centro.jpg';
import aparadorImg from '../../assets/images/aparador.jpg';
import heroLivingImg from '../../assets/images/hero-living-room.jpg';
import escritorioImg from '../../assets/images/escritorio.jpg';
import mesaJantarImg from '../../assets/images/mesa-jantar.jpg';
import sofaBegeImg from '../../assets/images/sofa-bege.jpg';
import quartoCamaImg from '../../assets/images/quarto-cama.jpg';
import camaQueenImg from '../../assets/images/cama-queen.jpg';
import poltronaBegeImg from '../../assets/images/poltrona-bege.jpg';

const EDITORIAL_CARDS = [
  {
    id: 'ed-verao',
    title: 'COLEÇÃO VERÃO',
    subtitle: 'Visual leve para ambientes iluminados.',
    ctaLabel: 'VER SELEÇÃO',
    href: '/ofertas',
    image: decoracaoImg,
    imageAlt: 'Vasos decorativos em ambiente iluminado',
    dark: false,
  },
  {
    id: 'ed-guia',
    title: 'GUIA DE DESIGN',
    subtitle: 'Dicas atemporais para uma casa com a sua cara.',
    ctaLabel: 'LER & INSPIRAR',
    href: '/categorias',
    image: mesaCentroImg,
    imageAlt: 'Mesa de centro e composição de design de interiores',
    dark: true,
  },
  {
    id: 'ed-novidades',
    title: 'NOVIDADES',
    subtitle: 'Descubra os últimos lançamentos da loja.',
    ctaLabel: 'VER LANÇAMENTOS',
    href: '/produtos',
    image: aparadorImg,
    imageAlt: 'Aparador e luminária minimalista',
    dark: false,
  },
];

const STYLED_GALLERY = [
  {
    id: 'gal-1',
    image: heroLivingImg,
    label: 'Sala de Estar',
    href: '/produtos?categoria=salas',
  },
  {
    id: 'gal-2',
    image: escritorioImg,
    label: 'Home Office',
    href: '/produtos?categoria=escritorios',
  },
  {
    id: 'gal-3',
    image: mesaJantarImg,
    label: 'Sala de Jantar',
    href: '/produtos?categoria=mesas-e-cadeiras',
  },
  {
    id: 'gal-4',
    image: sofaBegeImg,
    label: 'Sofás & Living',
    href: '/produtos?categoria=sofas',
  },
  {
    id: 'gal-5',
    image: quartoCamaImg,
    label: 'Quartos',
    href: '/produtos?categoria=quartos',
  },
  {
    id: 'gal-6',
    image: camaQueenImg,
    label: 'Camas',
    href: '/produtos?categoria=camas',
  },
  {
    id: 'gal-7',
    image: poltronaBegeImg,
    label: 'Poltronas',
    href: '/produtos?categoria=poltronas',
  },
];

const EDITORIAL_PILLARS = [
  {
    id: 'curadoria',
    icon: Frame,
    title: 'Curadoria Especial',
    subtitle: 'Peças escolhidas para o viver moderno.',
  },
  {
    id: 'sustentavel',
    icon: Leaf,
    title: 'Escolhas Sustentáveis',
    subtitle: 'Melhores materiais para um lar melhor.',
  },
  {
    id: 'trocas',
    icon: RefreshCw,
    title: 'Troca Facilitada',
    subtitle: 'Até 30 dias para trocas com tranquilidade.',
  },
  {
    id: 'checkout',
    icon: Lock,
    title: 'Checkout Seguro',
    subtitle: 'Pagamentos seguros em que você confia.',
  },
  {
    id: 'suporte',
    icon: Headphones,
    title: 'Suporte Especializado',
    subtitle: 'Precisa de ajuda? Estamos aqui por você.',
  },
];

export function EditorialInspirationSection() {
  const [galleryStart, setGalleryStart] = useState(0);

  function handlePrev() {
    setGalleryStart((prev) => (prev - 1 + STYLED_GALLERY.length) % STYLED_GALLERY.length);
  }

  function handleNext() {
    setGalleryStart((prev) => (prev + 1) % STYLED_GALLERY.length);
  }

  const visiblePhotos = Array.from({ length: 5 }).map(
    (_, idx) => STYLED_GALLERY[(galleryStart + idx) % STYLED_GALLERY.length]
  );

  return (
    <section className="max-w-7xl mx-auto px-4 space-y-10 pt-2">
      {/* 1. Galeria Estilizado por Você */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-[0.08em] text-[#1f2922]">
              ESTILIZADO POR VOCÊ
            </h2>
            <p className="text-xs sm:text-[13px] text-stone-600 mt-0.5">
              Casas reais. Inspiração real.
            </p>
          </div>
          <div className="flex sm:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Ambientes anteriores"
              className="w-8 h-8 rounded-full border border-stone-200 bg-white text-stone-700 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Próximos ambientes"
              className="w-8 h-8 rounded-full border border-stone-200 bg-white text-stone-700 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Ambientes anteriores"
            className="hidden sm:flex absolute sm:-left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-stone-200 text-stone-700 shadow-md items-center justify-center transition-all cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
            {visiblePhotos.map((photo, index) => (
              <Link
                key={`${photo.id}-${index}`}
                to={photo.href}
                className={`group relative aspect-[4/3] overflow-hidden rounded-sm bg-stone-200 ${
                  index === 4 ? 'hidden sm:block' : ''
                }`}
              >
                <img
                  src={photo.image}
                  alt={photo.label}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent p-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[11px] font-semibold text-white">
                    {photo.label} →
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Próximos ambientes"
            className="hidden sm:flex absolute sm:-right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-stone-200 text-stone-700 shadow-md items-center justify-center transition-all cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* 2. Faixa Editorial de 5 Diferenciais */}
      <div className="rounded-xl bg-[#f3efe6] border border-[#e7e0d2] px-4 sm:px-7 py-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          {EDITORIAL_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.id} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg border border-[#d9d1c2] bg-[#faf7f0] text-[#4c5741] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon size={17} strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-[#1e2720] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-[11px] text-stone-600 mt-0.5 leading-snug">
                    {pillar.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Três Cards Editoriais logo acima de O que nossos clientes dizem */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {EDITORIAL_CARDS.map((card) => (
          <Link
            key={card.id}
            to={card.href}
            className={`group relative overflow-hidden rounded-sm min-h-[164px] sm:min-h-[188px] grid grid-cols-12 items-stretch transition-shadow hover:shadow-md ${
              card.dark
                ? 'bg-[#555f47] text-white'
                : 'bg-[#ede6da] text-[#1e2720]'
            }`}
          >
            <div className="col-span-7 p-4 sm:p-6 flex flex-col justify-between z-10 min-w-0">
              <div>
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] opacity-90">
                  {card.title}
                </h3>
                <p
                  className={`mt-2.5 text-[15px] leading-snug font-normal ${
                    card.dark ? 'text-stone-100/95' : 'text-[#2b332c]'
                  }`}
                >
                  {card.subtitle}
                </p>
              </div>

              <span
                className={`mt-5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition-transform group-hover:translate-x-1 ${
                  card.dark ? 'text-white' : 'text-[#1e2720]'
                }`}
              >
                <span>{card.ctaLabel}</span>
                <ArrowRight size={13} />
              </span>
            </div>

            <div className="col-span-5 relative overflow-hidden">
              <img
                src={card.image}
                alt={card.imageAlt}
                loading="lazy"
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div
                className={`absolute inset-y-0 left-0 w-10 bg-gradient-to-r ${
                  card.dark
                    ? 'from-[#555f47] to-transparent'
                    : 'from-[#ede6da] to-transparent'
                }`}
              />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
