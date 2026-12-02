import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calendar, FileQuestion } from 'lucide-react';
import { useInstitutionalPagesQuery } from '../../hooks/useAppearance';
import { useStoreAppearance } from '../../components/appearance/ThemeProvider';

export function InstitutionalPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: pages = [], isLoading } = useInstitutionalPagesQuery();
  const { config } = useStoreAppearance();

  const page = pages.find((p) => p.slug === slug && p.active);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14 space-y-4">
        <div className="h-8 w-48 bg-stone-200 rounded-lg animate-pulse" />
        <div className="h-6 w-full bg-stone-200 rounded-lg animate-pulse" />
        <div className="h-44 w-full bg-stone-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-50 text-brand-900 flex items-center justify-center">
          <FileQuestion size={28} />
        </div>
        <h1 className="text-2xl font-extrabold text-stone-900">
          Página institucional não encontrada
        </h1>
        <p className="text-sm text-stone-600 max-w-md mx-auto">
          Esta página pode estar desativada ou ter tido o endereço atualizado no painel de Aparência da Loja.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-900 text-white text-sm font-bold hover:bg-brand-800 transition-colors"
        >
          <ArrowLeft size={16} />
          Voltar para a página inicial
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto px-4 py-10 sm:py-14 space-y-8">
      <div className="space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-900 hover:underline"
        >
          <ArrowLeft size={14} />
          Voltar para {config.brand.storeName}
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-900 text-[11px] font-bold uppercase tracking-wider">
            <BookOpen size={13} />
            {page.eyebrow || 'Institucional'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
            <Calendar size={13} />
            Atualizado em {new Date(page.updatedAt).toLocaleDateString('pt-BR')}
          </span>
        </div>

        <h1
          className="text-3xl sm:text-4xl font-extrabold tracking-tight"
          style={{
            color: config.colors.headingText,
            fontFamily: config.typography.headingFont,
          }}
        >
          {page.title}
        </h1>
        <p className="text-base text-stone-600 leading-relaxed">{page.summary}</p>
      </div>

      {page.featuredImage && (
        <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-sm max-h-[340px]">
          <img
            src={page.featuredImage}
            alt={page.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200/80 p-6 sm:p-8 shadow-xs space-y-6">
        {page.blocks.map((block) => (
          <section key={block.id} className="space-y-2 border-b border-stone-100 last:border-b-0 pb-5 last:pb-0">
            {block.heading && (
              <h2 className="text-lg font-extrabold text-stone-900">{block.heading}</h2>
            )}
            <p className="text-sm sm:text-base text-stone-700 leading-relaxed whitespace-pre-line">
              {block.body}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
