import { BedDouble, Sofa, Utensils } from 'lucide-react';
import {
  useCategoriesQuery,
  useProductsQuery,
  useTestimonialsQuery,
} from '../../hooks/useStoreQueries';
import { useStoreAppearance } from '../../components/appearance/ThemeProvider';
import { SectionRenderer } from '../../components/appearance/SectionRenderer';
import { FeaturedProductsSection } from '../../components/products/FeaturedProductsSection';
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

  const livingRoomProducts = products.filter((p) =>
    ['sofas', 'poltronas', 'salas'].includes(p.categorySlug)
  );
  const diningAndTableProducts = products.filter(
    (p) =>
      p.categorySlug === 'mesas-e-cadeiras' ||
      ['prod-7', 'prod-9', 'prod-8'].includes(p.id)
  );
  const bedroomAndHomeOfficeProducts = products.filter((p) =>
    ['quartos', 'guarda-roupas', 'camas', 'escritorios', 'decoracao'].includes(
      p.categorySlug
    )
  );

  return (
    <div className="space-y-12 sm:space-y-14 pb-4">
      {preTestimonialSections.map((section) => (
        <div key={section.id} className="space-y-12 sm:space-y-14">
          <SectionRenderer
            section={section}
            config={config}
            categories={categories}
            products={products}
            testimonials={testimonials}
          />

          {section.type === 'featured_products' && livingRoomProducts.length > 0 && (
            <FeaturedProductsSection
              title="Sala de Estar & Estofados"
              icon={<Sofa size={17} className="text-brand-900" />}
              viewAllHref="/produtos?categoria=sofas"
              products={livingRoomProducts}
            />
          )}

          {section.type === 'secondary_banner' && (
            <>
              {diningAndTableProducts.length > 0 && (
                <FeaturedProductsSection
                  title="Mesas & Sala de Jantar"
                  icon={<Utensils size={17} className="text-brand-900" />}
                  viewAllHref="/produtos?categoria=mesas-e-cadeiras"
                  products={diningAndTableProducts}
                />
              )}

              {bedroomAndHomeOfficeProducts.length > 0 && (
                <FeaturedProductsSection
                  title="Quartos, Home Office & Decor"
                  icon={<BedDouble size={17} className="text-brand-900" />}
                  viewAllHref="/produtos?categoria=quartos"
                  products={bedroomAndHomeOfficeProducts}
                />
              )}
            </>
          )}
        </div>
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
