import {
  useCategoriesQuery,
  useProductsQuery,
  useTestimonialsQuery,
} from '../../hooks/useStoreQueries';
import { useStoreAppearance } from '../../components/appearance/ThemeProvider';
import { SectionRenderer } from '../../components/appearance/SectionRenderer';
import { EditorialInspirationSection } from '../../components/common/EditorialInspirationSection';

export function HomePage() {
  const { config } = useStoreAppearance();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: products = [] } = useProductsQuery();
  const { data: testimonials = [] } = useTestimonialsQuery();

  const orderedSections = [...config.sections].sort((a, b) => a.order - b.order);
  const preTestimonialSections = orderedSections.filter(
    (section) => section.type !== 'testimonials'
  );
  const testimonialSections = orderedSections.filter(
    (section) => section.type === 'testimonials'
  );

  return (
    <div className="space-y-12 sm:space-y-14 pb-4">
      {preTestimonialSections.map((section) => (
        <SectionRenderer
          key={section.id}
          section={section}
          config={config}
          categories={categories}
          products={products}
          testimonials={testimonials}
        />
      ))}

      {/* Seção editorial de inspiração antes dos depoimentos */}
      <EditorialInspirationSection />

      {/* Depoimentos ficam por último antes do rodapé */}
      {testimonialSections.map((section) => (
        <SectionRenderer
          key={section.id}
          section={section}
          config={config}
          categories={categories}
          products={products}
          testimonials={testimonials}
        />
      ))}
    </div>
  );
}
