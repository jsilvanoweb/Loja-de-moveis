import { AppearanceService } from './appearanceService';
import { BackendCatalogApi } from './backendApiClient';
import { ContentService } from './contentService';
import { productRepository } from './productRepository';
import { categoryRepository, slugifyText } from './categoryRepository';
import type { Category, HeroSlide, Product, PromoBannerData, Testimonial } from '../types';

/**
 * Camada de serviço conectada à API Laravel (/api/v1) com fallback local controlado
 * quando o servidor backend não estiver inicializado no ambiente do desenvolvedor.
 */
export const storeService = {
  async getCategories(): Promise<Category[]> {
    const localCategories = categoryRepository.getPublicCategories();
    try {
      const fromApi = await BackendCatalogApi.getCategories();
      if (
        Array.isArray(fromApi) &&
        fromApi.length >= localCategories.length &&
        fromApi.every((c) => Boolean(c.image))
      ) {
        return fromApi;
      }
    } catch {
      // Fallback local quando servidor PHP/Laravel estiver offline
    }
    return localCategories;
  },

  async getProducts(params?: {
    category?: string;
    subcategory?: string;
    search?: string;
    offersOnly?: boolean;
  }): Promise<Product[]> {
    const activeCategories = categoryRepository.getPublicCategories();
    const activeSlugs = new Set(activeCategories.map((c) => c.slug));

    let list = productRepository
      .getPublicCatalog()
      .filter((p) => activeSlugs.has(p.categorySlug));

    try {
      const fromApi = await BackendCatalogApi.getProducts({
        category: params?.category,
        search: params?.search,
        offers: params?.offersOnly,
      });
      if (
        Array.isArray(fromApi) &&
        fromApi.length >= list.length &&
        fromApi.every((p) => Boolean(p.image))
      ) {
        return fromApi;
      }
    } catch {
      // Fallback local quando servidor PHP/Laravel estiver offline
    }

    if (params?.category && params.category !== 'todas') {
      list = list.filter((p) => p.categorySlug === params.category);
    }

    if (params?.subcategory && params.subcategory.trim().length > 0) {
      const targetSubSlug = slugifyText(params.subcategory);
      list = list.filter((p) => slugifyText(p.subcategory) === targetSubSlug);
    }

    if (params?.offersOnly) {
      list = list.filter((p) => p.isPromotion || p.discountPercent > 0);
    }

    if (params?.search && params.search.trim().length > 0) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
      );
    }

    return list;
  },

  async getFeaturedProducts(): Promise<Product[]> {
    const activeSlugs = new Set(
      categoryRepository.getPublicCategories().map((c) => c.slug)
    );
    const localFeatured = productRepository
      .getPublicCatalog()
      .filter((p) => p.featured && activeSlugs.has(p.categorySlug));

    try {
      const fromApi = await BackendCatalogApi.getProducts({ featured: true });
      if (
        Array.isArray(fromApi) &&
        fromApi.length >= localFeatured.length &&
        fromApi.every((p) => Boolean(p.image))
      ) {
        return fromApi;
      }
    } catch {
      // Fallback local quando servidor PHP/Laravel estiver offline
    }
    return localFeatured;
  },

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const localMatch = productRepository
      .getPublicCatalog()
      .find((p) => p.slug === slug || p.id === slug);
    if (localMatch) {
      return localMatch;
    }
    try {
      const fromApi = await BackendCatalogApi.getProduct(slug);
      if (fromApi && fromApi.id) {
        return fromApi;
      }
    } catch {
      // Fallback local quando servidor PHP/Laravel estiver offline
    }
    return undefined;
  },

  async getHeroSlides(): Promise<HeroSlide[]> {
    const published = AppearanceService.getPublishedConfig();
    const heroBanners = AppearanceService.resolveActiveBanners(
      published.banners,
      'hero'
    );
    return heroBanners.map((b) => ({
      id: b.id,
      eyebrow: b.eyebrow,
      titleLine1: b.titleLine1,
      titleLine2: b.titleLine2,
      subtitle: b.subtitle,
      ctaLabel: b.ctaLabel,
      ctaHref: b.ctaHref,
      discountPrefix: b.discountPrefix,
      discountValue: b.discountValue,
      discountSuffix: b.discountSuffix,
      image: b.desktopImage,
      imageAlt: b.imageAlt,
    }));
  },

  async getPromoBanner(): Promise<PromoBannerData> {
    const published = AppearanceService.getPublishedConfig();
    const secondary = AppearanceService.resolveActiveBanners(
      published.banners,
      'secondary'
    )[0];
    if (secondary) {
      return {
        id: secondary.id,
        title: secondary.titleLine1 || secondary.title,
        subtitle: secondary.subtitle,
        ctaLabel: secondary.ctaLabel,
        ctaHref: secondary.ctaHref,
        sideTitle: secondary.sideTitle || 'Seu lar do seu jeito',
        sideSubtitle:
          secondary.sideSubtitle || 'Qualidade, beleza e conforto em um só lugar.',
        image: secondary.desktopImage,
        imageAlt: secondary.imageAlt,
      };
    }
    return {
      id: 'promo-fallback',
      title: 'Decore com Estilo',
      subtitle: 'Condições especiais para deixar sua casa ainda mais bonita!',
      ctaLabel: 'Aproveite Agora',
      ctaHref: '/produtos?ofertas=true',
      sideTitle: 'Seu lar do seu jeito',
      sideSubtitle: 'Qualidade, beleza e conforto em um só lugar.',
      image: '',
      imageAlt: 'Banner promocional',
    };
  },

  async getTestimonials(): Promise<Testimonial[]> {
    const approved = ContentService.getHomeTestimonials();
    return approved.map((r) => ({
      id: r.id,
      name: r.customerName,
      city: r.city,
      comment: r.comment,
      rating: r.rating,
      avatar: r.avatar,
    }));
  },

  async subscribeNewsletter(email: string): Promise<{ ok: boolean; message: string }> {
    const res = ContentService.addNewsletterSubscriber(email.trim(), 'Rodapé da Loja');
    if (res.alreadySubscribed) {
      return {
        ok: true,
        message: `O e-mail ${email} já está cadastrado em nossa lista demonstrativa!`,
      };
    }
    return {
      ok: true,
      message: `E-mail ${email} cadastrado com sucesso! Você receberá nossas melhores ofertas.`,
    };
  },
};
