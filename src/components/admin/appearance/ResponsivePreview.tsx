import { useState } from 'react';
import {
  ExternalLink,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';
import {
  useCategoriesQuery,
  useProductsQuery,
} from '../../../hooks/useStoreQueries';
import { useCustomerReviewsQuery } from '../../../hooks/useAppearance';
import type { StoreAppearanceConfig } from '../../../types/appearance';
import { ThemeProvider } from '../../appearance/ThemeProvider';
import { SectionRenderer } from '../../appearance/SectionRenderer';
import { WhatsAppFloatingButton } from '../../appearance/WhatsAppFloatingButton';
import { Header } from '../../header/Header';
import { Footer } from '../../footer/Footer';

interface ResponsivePreviewProps {
  config: StoreAppearanceConfig;
  editorMode?: boolean;
  selectedSectionId?: string | null;
  onSelectSection?: (sectionId: string) => void;
  showChrome?: boolean;
}

type ViewportDevice = 'desktop' | 'tablet' | 'mobile';

export function ResponsivePreview({
  config,
  editorMode = false,
  selectedSectionId,
  onSelectSection,
  showChrome = true,
}: ResponsivePreviewProps) {
  const [device, setDevice] = useState<ViewportDevice>('desktop');
  const { data: categories = [] } = useCategoriesQuery();
  const { data: products = [] } = useProductsQuery();
  const { data: reviews = [] } = useCustomerReviewsQuery();

  const testimonials = reviews
    .filter((r) => r.approved && r.featuredOnHome)
    .map((r) => ({
      id: r.id,
      name: r.customerName,
      city: r.city,
      comment: r.comment,
      rating: r.rating,
      avatar: r.avatar,
    }));

  const orderedSections = [...config.sections].sort((a, b) => a.order - b.order);

  const frameWidthClass =
    device === 'mobile'
      ? 'w-[390px]'
      : device === 'tablet'
        ? 'w-[768px]'
        : 'w-full';

  return (
    <div className="space-y-3">
      {/* Barra de viewport */}
      <div className="bg-white rounded-2xl border border-stone-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              device === 'desktop'
                ? 'bg-brand-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Monitor size={14} />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('tablet')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              device === 'tablet'
                ? 'bg-brand-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Tablet size={14} />
            <span>Tablet (768px)</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              device === 'mobile'
                ? 'bg-brand-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Smartphone size={14} />
            <span>Mobile (390px)</span>
          </button>
        </div>

        <a
          href="/?preview=draft"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-900 hover:underline"
        >
          <span>Abrir Rascunho em Nova Aba</span>
          <ExternalLink size={13} />
        </a>
      </div>

      {/* Container da vitrine */}
      <div className="rounded-2xl border border-stone-300 bg-stone-200/70 p-3 sm:p-4 overflow-x-auto">
        <div
          className={`${frameWidthClass} mx-auto rounded-xl overflow-hidden shadow-xl border border-stone-300 bg-white max-h-[76vh] overflow-y-auto`}
        >
          <ThemeProvider mode="draft" overrideConfig={config} scopedOnly>
            <div className="min-h-[600px] flex flex-col">
              {showChrome && <Header />}
              <main className="flex-1 space-y-10 pb-6">
                {orderedSections.map((section) => (
                  <SectionRenderer
                    key={section.id}
                    section={section}
                    config={config}
                    categories={categories}
                    products={products}
                    testimonials={testimonials}
                    editorMode={editorMode}
                    isSelected={selectedSectionId === section.id}
                    onSelectSection={onSelectSection}
                  />
                ))}
              </main>
              {showChrome && <Footer />}
              <WhatsAppFloatingButton />
            </div>
          </ThemeProvider>
        </div>
      </div>
    </div>
  );
}
