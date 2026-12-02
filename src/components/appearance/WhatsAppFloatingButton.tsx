import { useState } from 'react';
import { ExternalLink, Headphones, MessageCircle, Sparkles, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useWhatsAppRuntimeWidget } from '../../hooks/useWhatsApp';
import { WhatsAppService } from '../../services/whatsappService';
import { useStoreAppearance } from './ThemeProvider';

export function WhatsAppFloatingButton() {
  const location = useLocation();
  const { config, isPreview } = useStoreAppearance();
  const { floatingWidget, isWithinHours } = useWhatsAppRuntimeWidget();
  const [open, setOpen] = useState(false);

  const widgetEnabled = floatingWidget.enabled && config.social.whatsappWidget.enabled;
  if (!widgetEnabled) return null;

  // Respeita escopo de páginas configurado no módulo WhatsApp
  const path = location.pathname;
  if (
    floatingWidget.displayScope === 'home_and_catalog' &&
    !['/', '/produtos', '/ofertas', '/categorias'].some((p) =>
      p === '/' ? path === '/' : path.startsWith(p)
    )
  ) {
    return null;
  }
  if (
    floatingWidget.displayScope === 'product_and_checkout' &&
    !path.startsWith('/produto/') &&
    !path.startsWith('/carrinho') &&
    !path.startsWith('/checkout')
  ) {
    return null;
  }

  const rawNumber =
    floatingWidget.phoneNumber ||
    config.social.whatsappWidget.phoneNumber ||
    config.brand.whatsapp;
  const pageTitleHint =
    path === '/'
      ? 'Página Inicial'
      : path.startsWith('/produto/')
        ? `Produto (${path.replace('/produto/', '')})`
        : path.startsWith('/checkout')
          ? 'Checkout'
          : path;

  const baseMessage =
    floatingWidget.initialMessage ||
    config.social.whatsappWidget.defaultMessage ||
    `Olá! Vim da loja ${config.brand.storeName}.`;
  const contextualMessage = `${baseMessage} (Origem: ${pageTitleHint})`;
  const waHref = WhatsAppService.buildOfficialWhatsAppUrl(rawNumber, contextualMessage);

  const positionClass =
    floatingWidget.position === 'bottom-left'
      ? 'left-4 sm:left-6'
      : 'right-4 sm:right-6';
  const visibilityClass = config.social.whatsappWidget.showOnMobile
    ? 'flex'
    : 'hidden md:flex';

  const sizeClass =
    floatingWidget.size === 'sm'
      ? 'px-3 py-2 text-xs'
      : floatingWidget.size === 'lg'
        ? 'px-5 py-3.5 text-sm'
        : 'px-4 py-3 text-xs sm:text-sm';

  const IconComp =
    floatingWidget.iconStyle === 'headphones'
      ? Headphones
      : floatingWidget.iconStyle === 'sparkles'
        ? Sparkles
        : MessageCircle;

  return (
    <div
      className={`${isPreview ? 'sticky bottom-4 ml-auto mr-4 w-fit' : `fixed bottom-5 ${positionClass}`} z-40 ${visibilityClass} flex-col items-end gap-2`}
    >
      {open && (
        <div className="w-80 rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden text-stone-800 animate-in fade-in slide-in-from-bottom-2">
          <div className="bg-[#075e54] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold">{config.brand.storeName}</p>
              <p className="text-[11px] text-emerald-100">
                {floatingWidget.greetingText}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar janela de WhatsApp"
              className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
          <div className="p-4 space-y-3 bg-[#efeae2]">
            <div className="bg-white rounded-xl p-3 text-xs text-stone-700 shadow-xs space-y-1.5">
              <p>{baseMessage}</p>
              <p className="text-[10px] text-stone-500">
                Horário: {floatingWidget.businessHoursSummary}
              </p>
              {!isWithinHours && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                  {floatingWidget.outOfHoursNotice}
                </p>
              )}
            </div>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-full text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow-sm transition-opacity hover:opacity-95"
              style={{ backgroundColor: floatingWidget.buttonColor || '#25d366' }}
            >
              <IconComp size={15} />
              <span>Abrir conversa no WhatsApp</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-2 rounded-full text-white font-bold shadow-lg shadow-emerald-900/20 transition-transform hover:scale-105 cursor-pointer ${sizeClass}`}
        style={{ backgroundColor: floatingWidget.buttonColor || '#25d366' }}
        aria-label={config.social.whatsappWidget.buttonLabel || 'Atendimento WhatsApp'}
      >
        <IconComp size={19} />
        <span className="hidden sm:inline">
          {config.social.whatsappWidget.buttonLabel || 'WhatsApp'}
        </span>
      </button>
    </div>
  );
}
