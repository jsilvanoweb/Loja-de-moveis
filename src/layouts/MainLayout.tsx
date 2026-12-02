import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Header } from '../components/header/Header';
import { Footer } from '../components/footer/Footer';
import { ToastContainer } from '../components/common/ToastContainer';
import { ThemeProvider } from '../components/appearance/ThemeProvider';
import { WhatsAppFloatingButton } from '../components/appearance/WhatsAppFloatingButton';
import { MaintenanceScreen } from '../components/common/MaintenanceScreen';
import { useStoreRuntimeSettings } from '../hooks/useSettings';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const [searchParams] = useSearchParams();
  const isDraftPreview = searchParams.get('preview') === 'draft';
  const { settings, maintenance } = useStoreRuntimeSettings();

  const isMaintenanceActive =
    maintenance.maintenanceMode ||
    settings.storeOperation.operationalStatus === 'maintenance';

  if (isMaintenanceActive && !isDraftPreview) {
    return (
      <MaintenanceScreen
        maintenance={maintenance}
        business={settings.business}
      />
    );
  }

  return (
    <ThemeProvider mode={isDraftPreview ? 'draft' : 'published'}>
      <div className="min-h-screen flex flex-col max-w-full overflow-x-clip">
        {settings.storeOperation.operationalStatus === 'temp_closed' && (
          <div className="bg-stone-900 text-amber-300 text-xs font-semibold py-2 px-4 text-center border-b border-amber-500/30">
            {settings.storeOperation.closedNoticeMessage}
          </div>
        )}
        {isDraftPreview && (
          <div className="bg-amber-400 text-stone-950 text-xs font-bold py-1.5 px-4 text-center">
            Modo Pré-visualização de Rascunho — As alterações ainda não foram publicadas na loja oficial.
          </div>
        )}
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <WhatsAppFloatingButton />
        <ToastContainer />
      </div>
    </ThemeProvider>
  );
}
