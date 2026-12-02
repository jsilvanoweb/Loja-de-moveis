import { useQuery } from '@tanstack/react-query';
import { storeService } from '../services/storeService';

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => storeService.getCategories(),
  });
}

export function useProductsQuery(params?: {
  category?: string;
  subcategory?: string;
  search?: string;
  offersOnly?: boolean;
}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => storeService.getProducts(params),
  });
}

export function useFeaturedProductsQuery() {
  return useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => storeService.getFeaturedProducts(),
  });
}

export function useProductQuery(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => storeService.getProductBySlug(slug),
    enabled: Boolean(slug),
  });
}

export function useHomeBannersQuery() {
  return useQuery({
    queryKey: ['banners', 'home'],
    queryFn: async () => {
      const [slides, promo] = await Promise.all([
        storeService.getHeroSlides(),
        storeService.getPromoBanner(),
      ]);
      return { slides, promo };
    },
  });
}

export function useTestimonialsQuery() {
  return useQuery({
    queryKey: ['testimonials'],
    queryFn: () => storeService.getTestimonials(),
  });
}
