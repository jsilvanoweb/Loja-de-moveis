import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Facebook,
  Instagram,
  Youtube,
  MessageCircle,
  Heart,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { storeService } from '../../services/storeService';
import { useToast } from '../../contexts/ToastContext';
import { isValidEmail } from '../../utils/formatters';
import { useStoreAppearance } from '../appearance/ThemeProvider';
import { sanitizeHref } from '../../services/appearanceService';
import { PaymentService } from '../../services/paymentService';

export function Footer() {
  const { showToast } = useToast();
  const { config } = useStoreAppearance();
  const { brand, footer, social, colors } = config;

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const [feedback, setFeedback] = useState('');

  const activePaymentMethods = PaymentService.getMethods().filter((m) => m.enabled);

  async function handleNewsletterSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setStatus('error');
      setFeedback('Por favor, informe um e-mail válido.');
      return;
    }

    const res = await storeService.subscribeNewsletter(email.trim());
    if (res.ok) {
      setStatus('success');
      setFeedback(footer.newsletterSuccessMessage || 'E-mail cadastrado com sucesso!');
      setEmail('');
      showToast(res.message, 'success');
    }
  }

  const socialItems = [
    { name: 'Facebook', href: social.facebookUrl || '#facebook', platform: 'facebook' as const },
    { name: 'Instagram', href: social.instagramUrl || '#instagram', platform: 'instagram' as const },
    { name: 'YouTube', href: social.youtubeUrl || '#youtube', platform: 'youtube' as const },
    {
      name: 'WhatsApp',
      href: `https://wa.me/${brand.whatsapp.replace(/\D/g, '')}`,
      platform: 'whatsapp' as const,
    },
  ];

  return (
    <footer className="mt-16">
      {/* Faixa de Newsletter */}
      {footer.showNewsletterInFooter && (
        <section
          className="relative bg-brand-900 text-white overflow-hidden border-t border-white/10"
          style={{ backgroundColor: colors.primary }}
        >
          {/* Detalhes botânicos discretos nas laterais */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 180"
            className="pointer-events-none hidden md:block absolute -left-8 -bottom-6 w-40 h-40 text-brand-700/40"
            fill="currentColor"
          >
            <path d="M20 160 C40 90, 95 45, 160 20 C130 85, 85 135, 20 160 Z" />
            <path d="M5 120 C35 75, 70 50, 125 45 C95 85, 60 110, 5 120 Z" opacity="0.65" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 180 180"
            className="pointer-events-none hidden md:block absolute -right-8 -top-6 w-40 h-40 text-brand-700/40 rotate-180"
            fill="currentColor"
          >
            <path d="M20 160 C40 90, 95 45, 160 20 C130 85, 85 135, 20 160 Z" />
            <path d="M5 120 C35 75, 70 50, 125 45 C95 85, 60 110, 5 120 Z" opacity="0.65" />
          </svg>

          <div className="relative max-w-7xl mx-auto px-4 py-8 flex flex-col lg:flex-row items-center justify-between gap-6">
            {/* Chamada Newsletter */}
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <Mail size={24} className="text-gold-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold leading-tight">
                  {footer.newsletterTitle}
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100/80 mt-0.5">
                  {footer.newsletterSubtitle}
                </p>
              </div>
            </div>

            {/* Formulário */}
            <div className="w-full max-w-md">
              <form
                onSubmit={handleNewsletterSubmit}
                noValidate
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white/10 sm:bg-white p-1.5 rounded-2xl sm:rounded-full shadow-lg"
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status !== 'idle') {
                      setStatus('idle');
                      setFeedback('');
                    }
                  }}
                  placeholder="Digite seu e-mail"
                  aria-label="Digite seu e-mail para newsletter"
                  className="flex-1 bg-white text-stone-800 placeholder:text-stone-400 text-sm px-4 py-2.5 rounded-full focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-gold-500 hover:bg-gold-400 text-brand-950 font-bold text-sm transition-colors shrink-0 cursor-pointer"
                >
                  {footer.newsletterButtonText || 'Inscrever-se'}
                </button>
              </form>

              {status === 'error' && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-300 font-medium pl-2">
                  <AlertCircle size={14} />
                  <span>{feedback}</span>
                </p>
              )}
              {status === 'success' && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-200 font-medium pl-2">
                  <CheckCircle2 size={14} />
                  <span>{feedback}</span>
                </p>
              )}
            </div>

            {/* Redes Sociais */}
            {footer.showSocialLinks && (
              <div className="flex flex-col items-center lg:items-end gap-2">
                <span className="text-xs font-semibold text-emerald-100/90">
                  Siga-nos nas redes sociais
                </span>
                <div className="flex items-center gap-2.5">
                  {socialItems.map((item) => {
                    const Icon = {
                      facebook: Facebook,
                      instagram: Instagram,
                      youtube: Youtube,
                      whatsapp: MessageCircle,
                    }[item.platform];

                    return (
                      <a
                        key={item.platform}
                        href={sanitizeHref(item.href)}
                        onClick={(e) => {
                          e.preventDefault();
                          showToast(`Abrindo ${item.name} da ${brand.storeName}`, 'info');
                        }}
                        aria-label={item.name}
                        className="w-8 h-8 rounded-full bg-white text-brand-900 hover:bg-gold-400 hover:text-brand-950 flex items-center justify-center transition-colors shadow-xs"
                      >
                        <Icon size={16} />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Rodapé Principal */}
      <div
        className="bg-brand-950 text-white"
        style={{ backgroundColor: colors.footerBg, color: colors.footerText }}
      >
        <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Logo e contato */}
          <div className="space-y-4">
            <BrandLogo variant="light" />
            <p className="text-xs text-emerald-100/70 leading-relaxed max-w-xs">
              {footer.institutionalText}
            </p>
            <div className="text-xs text-emerald-100/80 space-y-1">
              <p>{brand.phone}</p>
              <p>{brand.email}</p>
              {footer.businessHours && (
                <p className="text-[11px] text-emerald-100/60">{footer.businessHours}</p>
              )}
            </div>
          </div>

          {/* Colunas configuráveis */}
          {footer.columns.slice(0, 2).map((col) => (
            <div key={col.id}>
              <h4 className="text-sm font-bold text-white mb-4">{col.title}</h4>
              <ul className="space-y-2.5 text-xs text-emerald-100/75">
                {col.links.map((link) => (
                  <li key={link.id}>
                    <Link
                      to={sanitizeHref(link.href)}
                      className="hover:text-gold-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Formas de pagamento */}
          <div>
            <h4 className="text-sm font-bold text-white mb-4">Pagamento Seguro</h4>
            {footer.showPaymentMethods && (
              <div className="flex flex-wrap items-center gap-2.5">
                {activePaymentMethods.some((m) => m.code === 'pix') && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 border border-white/10 text-xs font-semibold text-white">
                    <span className="w-2.5 h-2.5 rotate-45 bg-teal-400 inline-block rounded-[2px]" />
                    pix
                  </span>
                )}
                <span className="inline-flex items-center px-3 py-1.5 rounded-md bg-white text-[#1a1f71] text-xs font-extrabold italic tracking-tight">
                  VISA
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/10 border border-white/10">
                  <span className="w-3.5 h-3.5 rounded-full bg-red-500 inline-block" />
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-400 -ml-2 inline-block opacity-90" />
                </span>
                <span className="inline-flex items-center px-3 py-1.5 rounded-md bg-white/10 border border-white/10 text-xs font-bold tracking-tight text-white">
                  <span className="text-sky-400 mr-0.5">e</span>
                  <span className="text-amber-400 mr-0.5">l</span>
                  <span className="text-red-400">o</span>
                </span>
                {activePaymentMethods.some((m) => m.code === 'boleto') && (
                  <span className="inline-flex items-center px-2.5 py-1.5 rounded-md bg-white/10 border border-white/10 text-[11px] font-semibold text-white">
                    Boleto
                  </span>
                )}
              </div>
            )}
            {footer.showSecuritySeals && (
              <p className="text-[11px] text-emerald-100/60 mt-4 leading-relaxed">
                {footer.securitySealText}
              </p>
            )}
          </div>
        </div>

        {/* Direitos reservados */}
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-100/65">
            <p>{footer.copyrightText}</p>
            <p className="inline-flex items-center gap-1">
              <span>{footer.madeWithText || 'Desenvolvido com'}</span>
              <Heart size={12} className="fill-red-500 text-red-500" />
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
