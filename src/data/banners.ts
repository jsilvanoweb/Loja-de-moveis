import type { HeroSlide, PromoBannerData } from '../types';

import heroLivingImg from '../assets/images/hero-living-room.jpg';
import heroBedroomImg from '../assets/images/hero-bedroom.jpg';
import mesaJantarImg from '../assets/images/mesa-jantar.jpg';
import promoArmchairsImg from '../assets/images/promo-armchairs.jpg';

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-conforto',
    eyebrow: 'TRANSFORME SEU AMBIENTE',
    titleLine1: 'Conforto e',
    titleLine2: 'Elegância',
    subtitle: 'Móveis modernos para uma casa ainda mais especial.',
    ctaLabel: 'Ver Ofertas',
    ctaHref: '/produtos?ofertas=true',
    discountPrefix: 'Até',
    discountValue: '50%',
    discountSuffix: 'OFF',
    image: heroLivingImg,
    imageAlt: 'Sala moderna com sofá bege em linho, almofadas verdes e mesa de centro em madeira',
  },
  {
    id: 'slide-jantar',
    eyebrow: 'COLEÇÃO MADEIRA NOBRE',
    titleLine1: 'Design que',
    titleLine2: 'Acolhe',
    subtitle: 'Mesas e cadeiras em carvalho natural com até 10x sem juros.',
    ctaLabel: 'Explorar Coleção',
    ctaHref: '/produtos?categoria=mesas-e-cadeiras',
    discountPrefix: 'Até',
    discountValue: '35%',
    discountSuffix: 'OFF',
    image: mesaJantarImg,
    imageAlt: 'Sala de jantar com mesa em madeira maciça e cadeiras estofadas',
  },
  {
    id: 'slide-estar',
    eyebrow: 'SEMANA DO ESTOFADO',
    titleLine1: 'Estilo em',
    titleLine2: 'Cada Detalhe',
    subtitle: 'Poltronas e conjuntos exclusivos com entrega para todo o Brasil.',
    ctaLabel: 'Conferir Poltronas',
    ctaHref: '/produtos?categoria=poltronas',
    discountPrefix: 'Até',
    discountValue: '40%',
    discountSuffix: 'OFF',
    image: heroBedroomImg,
    imageAlt: 'Ambiente claro com poltronas modernas e piso em madeira quente',
  },
];

export const PROMO_BANNER: PromoBannerData = {
  id: 'promo-decore-estilo',
  title: 'Decore com Estilo',
  subtitle: 'Condições especiais para deixar sua casa ainda mais bonita!',
  ctaLabel: 'Aproveite Agora',
  ctaHref: '/produtos?ofertas=true',
  sideTitle: 'Seu lar do seu jeito',
  sideSubtitle: 'Qualidade, beleza e conforto em um só lugar.',
  image: promoArmchairsImg,
  imageAlt: 'Poltrona verde musgo e poltrona reclinável bege em sala aconchegante',
};
