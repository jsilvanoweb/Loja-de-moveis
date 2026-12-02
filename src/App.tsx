import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from './contexts/ToastContext';
import { CartProvider } from './contexts/CartContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { CustomerSessionProvider } from './contexts/CustomerSessionContext';
import { AuthenticationProvider } from './contexts/AuthSecurityContext';
import { AppRoutes } from './routes/AppRoutes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <CustomerSessionProvider>
          <FavoritesProvider>
            <CartProvider>
              <AuthenticationProvider>
                <AppRoutes />
              </AuthenticationProvider>
            </CartProvider>
          </FavoritesProvider>
        </CustomerSessionProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
