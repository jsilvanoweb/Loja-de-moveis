import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useToast } from './ToastContext';

interface FavoritesContextValue {
  favoriteIds: string[];
  favoriteCount: number;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (productId: string, productName?: string) => void;
}

const STORAGE_KEY = 'meular_moveis_favorites_v1';

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  const isFavorite = useCallback(
    (productId: string) => favoriteIds.includes(productId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    (productId: string, productName?: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast(
            productName
              ? `"${productName}" removido dos favoritos.`
              : 'Removido dos favoritos.',
            'info'
          );
          return prev.filter((id) => id !== productId);
        }
        showToast(
          productName
            ? `"${productName}" salvo nos favoritos!`
            : 'Salvo nos favoritos!',
          'success'
        );
        return [...prev, productId];
      });
    },
    [showToast]
  );

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        favoriteCount: favoriteIds.length,
        isFavorite,
        toggleFavorite,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites deve ser usado dentro de FavoritesProvider');
  }
  return context;
}
