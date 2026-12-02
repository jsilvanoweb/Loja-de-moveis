import type { Testimonial } from '../types';

import cliente1Img from '../assets/images/cliente-1.jpg';
import cliente2Img from '../assets/images/cliente-2.jpg';
import cliente3Img from '../assets/images/cliente-3.jpg';

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    name: 'Mariana Souza',
    city: 'São Paulo, SP',
    comment:
      'Amei minha compra! Móveis de excelente qualidade e entrega super rápida.',
    rating: 5,
    avatar: cliente1Img,
  },
  {
    id: 'test-2',
    name: 'Carlos Mendes',
    city: 'Curitiba, PR',
    comment:
      'Loja incrível! Atendimento nota 10 e produtos ainda melhores.',
    rating: 5,
    avatar: cliente2Img,
  },
  {
    id: 'test-3',
    name: 'Juliana Oliveira',
    city: 'Belo Horizonte, MG',
    comment:
      'Super recomendo! Minha sala ficou linda com os móveis da MeuLar Móveis.',
    rating: 5,
    avatar: cliente3Img,
  },
];
