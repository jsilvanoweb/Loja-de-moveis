import {
  INITIAL_CUSTOMER_REVIEWS,
  INITIAL_INSTITUTIONAL_PAGES,
  INITIAL_NEWSLETTER_SUBSCRIBERS,
} from '../data/appearanceSeed';
import type {
  CustomerReviewRecord,
  InstitutionalPage,
  NewsletterSubscriberDemo,
} from '../types/appearance';

const PAGES_KEY = 'meular_demo_institutional_pages_v1';
const REVIEWS_KEY = 'meular_demo_testimonials_v1';
const NEWSLETTER_KEY = 'meular_demo_newsletter_demo_v1';

export const CONTENT_UPDATED_EVENT = 'meular:content-updated';

function emitContentUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CONTENT_UPDATED_EVENT));
  }
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return JSON.parse(JSON.stringify(fallback)) as T;
    }
    return JSON.parse(raw) as T;
  } catch {
    return JSON.parse(JSON.stringify(fallback)) as T;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // noop
  }
  emitContentUpdated();
}

export function slugifyPageTitle(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const ContentService = {
  // === PÁGINAS INSTITUCIONAIS ===
  getPages(): InstitutionalPage[] {
    return readStorage<InstitutionalPage[]>(PAGES_KEY, INITIAL_INSTITUTIONAL_PAGES);
  },

  getActivePageBySlug(slug: string): InstitutionalPage | undefined {
    return this.getPages().find((p) => p.slug === slug && p.active);
  },

  savePage(page: InstitutionalPage): InstitutionalPage {
    const pages = this.getPages();
    const cleanSlug = slugifyPageTitle(page.slug || page.title) || `pagina-${Date.now()}`;
    const updated: InstitutionalPage = {
      ...page,
      slug: cleanSlug,
      updatedAt: new Date().toISOString(),
    };
    const idx = pages.findIndex((p) => p.id === updated.id);
    if (idx >= 0) pages[idx] = updated;
    else pages.unshift(updated);
    writeStorage(PAGES_KEY, pages);
    return updated;
  },

  deletePage(id: string): void {
    const next = this.getPages().filter((p) => p.id !== id);
    writeStorage(PAGES_KEY, next);
  },

  // === AVALIAÇÕES E DEPOIMENTOS ===
  getReviews(): CustomerReviewRecord[] {
    return readStorage<CustomerReviewRecord[]>(REVIEWS_KEY, INITIAL_CUSTOMER_REVIEWS);
  },

  getHomeTestimonials(): CustomerReviewRecord[] {
    return this.getReviews().filter((r) => r.approved && r.featuredOnHome);
  },

  saveReview(review: CustomerReviewRecord): CustomerReviewRecord {
    const list = this.getReviews();
    const idx = list.findIndex((r) => r.id === review.id);
    if (idx >= 0) list[idx] = review;
    else list.unshift(review);
    writeStorage(REVIEWS_KEY, list);
    return review;
  },

  deleteReview(id: string): void {
    writeStorage(
      REVIEWS_KEY,
      this.getReviews().filter((r) => r.id !== id)
    );
  },

  // === NEWSLETTER (DEMONSTRAÇÃO) ===
  getNewsletterSubscribers(): NewsletterSubscriberDemo[] {
    return readStorage<NewsletterSubscriberDemo[]>(
      NEWSLETTER_KEY,
      INITIAL_NEWSLETTER_SUBSCRIBERS
    );
  },

  addNewsletterSubscriber(
    email: string,
    origin = 'Rodapé da Loja',
    name = 'Assinante Demo'
  ): { ok: boolean; alreadySubscribed: boolean; record: NewsletterSubscriberDemo } {
    const cleanEmail = email.trim().toLowerCase();
    const list = this.getNewsletterSubscribers();
    const existing = list.find((s) => s.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { ok: true, alreadySubscribed: true, record: existing };
    }
    const record: NewsletterSubscriberDemo = {
      id: `news-${Date.now()}`,
      email: cleanEmail,
      name,
      origin,
      acceptedPolicy: true,
      subscribedAt: new Date().toISOString(),
    };
    writeStorage(NEWSLETTER_KEY, [record, ...list]);
    return { ok: true, alreadySubscribed: false, record };
  },

  removeNewsletterSubscriber(id: string): void {
    writeStorage(
      NEWSLETTER_KEY,
      this.getNewsletterSubscribers().filter((s) => s.id !== id)
    );
  },
};
