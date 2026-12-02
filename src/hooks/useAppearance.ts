import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  APPEARANCE_UPDATED_EVENT,
  AppearanceService,
} from '../services/appearanceService';
import { CONTENT_UPDATED_EVENT, ContentService } from '../services/contentService';
import { MediaService } from '../services/mediaService';
import { ThemeService } from '../services/themeService';
import type {
  CustomerReviewRecord,
  InstitutionalPage,
  MediaFolder,
  StoreAppearanceConfig,
  StylePreset,
  ThemeKey,
} from '../types/appearance';

export const APPEARANCE_QUERY_KEYS = {
  published: ['appearance', 'published'] as const,
  draft: ['appearance', 'draft'] as const,
  versions: ['appearance', 'versions'] as const,
  pages: ['appearance', 'pages'] as const,
  reviews: ['appearance', 'reviews'] as const,
  newsletter: ['appearance', 'newsletter'] as const,
  media: ['appearance', 'media'] as const,
};

export function useAppearanceSyncListener() {
  const queryClient = useQueryClient();

  useEffect(() => {
    function handleAppearanceChange() {
      queryClient.invalidateQueries({ queryKey: ['appearance'] });
    }
    window.addEventListener(APPEARANCE_UPDATED_EVENT, handleAppearanceChange);
    window.addEventListener(CONTENT_UPDATED_EVENT, handleAppearanceChange);
    return () => {
      window.removeEventListener(APPEARANCE_UPDATED_EVENT, handleAppearanceChange);
      window.removeEventListener(CONTENT_UPDATED_EVENT, handleAppearanceChange);
    };
  }, [queryClient]);
}

export function usePublishedAppearanceQuery() {
  useAppearanceSyncListener();
  return useQuery({
    queryKey: APPEARANCE_QUERY_KEYS.published,
    queryFn: async () => AppearanceService.getPublishedConfig(),
    staleTime: 0,
  });
}

export function useDraftAppearanceQuery() {
  useAppearanceSyncListener();
  return useQuery({
    queryKey: APPEARANCE_QUERY_KEYS.draft,
    queryFn: async () => AppearanceService.getDraftConfig(),
    staleTime: 0,
  });
}

export function useAppearanceVersionsQuery() {
  return useQuery({
    queryKey: APPEARANCE_QUERY_KEYS.versions,
    queryFn: async () => AppearanceService.getVersionHistory(),
  });
}

export function useInstitutionalPagesQuery() {
  useAppearanceSyncListener();
  return useQuery({
    queryKey: APPEARANCE_QUERY_KEYS.pages,
    queryFn: async () => ContentService.getPages(),
  });
}

export function useCustomerReviewsQuery() {
  useAppearanceSyncListener();
  return useQuery({
    queryKey: APPEARANCE_QUERY_KEYS.reviews,
    queryFn: async () => ContentService.getReviews(),
  });
}

export function useNewsletterSubscribersQuery() {
  useAppearanceSyncListener();
  return useQuery({
    queryKey: APPEARANCE_QUERY_KEYS.newsletter,
    queryFn: async () => ContentService.getNewsletterSubscribers(),
  });
}

export function useMediaLibraryQuery() {
  return useQuery({
    queryKey: APPEARANCE_QUERY_KEYS.media,
    queryFn: async () => MediaService.listAssets(),
  });
}

export function useAppearanceMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['appearance'] });
  };

  const saveDraftMutation = useMutation({
    mutationFn: async (nextConfig: StoreAppearanceConfig) =>
      AppearanceService.saveDraft(nextConfig),
    onSuccess: invalidateAll,
  });

  const patchDraftMutation = useMutation({
    mutationFn: async (
      updater: (current: StoreAppearanceConfig) => StoreAppearanceConfig
    ) => AppearanceService.patchDraft(updater),
    onSuccess: invalidateAll,
  });

  const publishMutation = useMutation({
    mutationFn: async (summary?: string) => AppearanceService.publishDraft(summary),
    onSuccess: invalidateAll,
  });

  const discardMutation = useMutation({
    mutationFn: async () => AppearanceService.discardDraftChanges(),
    onSuccess: invalidateAll,
  });

  const restoreVersionMutation = useMutation({
    mutationFn: async (versionId: string) =>
      AppearanceService.restoreVersionToDraft(versionId),
    onSuccess: invalidateAll,
  });

  const resetDefaultMutation = useMutation({
    mutationFn: async () => AppearanceService.resetToInitialDefault(),
    onSuccess: invalidateAll,
  });

  const applyThemeMutation = useMutation({
    mutationFn: async (payload: {
      themeId: ThemeKey;
      updateRecommendedHeroCopy?: boolean;
    }) =>
      ThemeService.applyThemeToDraft(payload.themeId, {
        updateRecommendedHeroCopy: payload.updateRecommendedHeroCopy,
      }),
    onSuccess: invalidateAll,
  });

  const applyStylePresetMutation = useMutation({
    mutationFn: async (preset: StylePreset) =>
      ThemeService.applyStylePresetToDraft(preset),
    onSuccess: invalidateAll,
  });

  const savePageMutation = useMutation({
    mutationFn: async (page: InstitutionalPage) => ContentService.savePage(page),
    onSuccess: invalidateAll,
  });

  const deletePageMutation = useMutation({
    mutationFn: async (id: string) => ContentService.deletePage(id),
    onSuccess: invalidateAll,
  });

  const saveReviewMutation = useMutation({
    mutationFn: async (review: CustomerReviewRecord) => ContentService.saveReview(review),
    onSuccess: invalidateAll,
  });

  const deleteReviewMutation = useMutation({
    mutationFn: async (id: string) => ContentService.deleteReview(id),
    onSuccess: invalidateAll,
  });

  const uploadMediaMutation = useMutation({
    mutationFn: async (payload: { file: File; folder: MediaFolder; altText?: string }) =>
      MediaService.uploadImageFile(payload.file, payload.folder, payload.altText),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: APPEARANCE_QUERY_KEYS.media });
    },
  });

  return {
    saveDraftMutation,
    patchDraftMutation,
    publishMutation,
    discardMutation,
    restoreVersionMutation,
    resetDefaultMutation,
    applyThemeMutation,
    applyStylePresetMutation,
    savePageMutation,
    deletePageMutation,
    saveReviewMutation,
    deleteReviewMutation,
    uploadMediaMutation,
  };
}
