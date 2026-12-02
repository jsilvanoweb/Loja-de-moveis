import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SECURITY_QUERY_KEYS } from './useSecurity';
import {
  BackupService,
} from '../services/backupService';
import {
  ConfigurationService,
  SETTINGS_UPDATED_EVENT,
} from '../services/configurationService';
import {
  INTEGRATIONS_UPDATED_EVENT,
  IntegrationService,
} from '../services/integrationService';
import { MaintenanceService } from '../services/maintenanceService';
import type { PlatformSettingsBundle } from '../types/settings';

export const SETTINGS_QUERY_KEYS = {
  root: ['platform-settings'] as const,
  bundle: ['platform-settings', 'bundle'] as const,
  overview: ['platform-settings', 'overview'] as const,
  integrations: ['platform-settings', 'integrations'] as const,
  backups: ['platform-settings', 'backups'] as const,
  maintenance: ['platform-settings', 'maintenance'] as const,
};

export function useSettingsSyncListener() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.root });
      queryClient.invalidateQueries({ queryKey: SECURITY_QUERY_KEYS.activities });
      queryClient.invalidateQueries({ queryKey: SECURITY_QUERY_KEYS.audits });
    };
    window.addEventListener(SETTINGS_UPDATED_EVENT, refresh);
    window.addEventListener(INTEGRATIONS_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener(SETTINGS_UPDATED_EVENT, refresh);
      window.removeEventListener(INTEGRATIONS_UPDATED_EVENT, refresh);
    };
  }, [queryClient]);
}

export function usePlatformSettingsQuery() {
  useSettingsSyncListener();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.bundle,
    queryFn: async () => ConfigurationService.getSettings(),
  });
}

export function useSettingsOverviewQuery() {
  useSettingsSyncListener();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.overview,
    queryFn: async () => ConfigurationService.getPendingOverview(),
  });
}

export function useIntegrationsQuery() {
  useSettingsSyncListener();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.integrations,
    queryFn: async () => IntegrationService.getIntegrations(),
  });
}

export function useBackupsQuery() {
  useSettingsSyncListener();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.backups,
    queryFn: async () => BackupService.getBackupHistory(),
  });
}

export function useMaintenanceQuery() {
  useSettingsSyncListener();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.maintenance,
    queryFn: async () => MaintenanceService.getState(),
  });
}

export function useSettingsMutationHelper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (fn: () => unknown | Promise<unknown>) => await fn(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.root });
      queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
    },
  });
}

/**
 * Hook reativo leve para a vitrine pública ler imediatamente o modo de manutenção,
 * status de loja aberta/fechada e preferências de exibição de produtos.
 */
export function useStoreRuntimeSettings(): {
  settings: PlatformSettingsBundle;
  maintenance: ReturnType<typeof MaintenanceService.getState>;
} {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener(SETTINGS_UPDATED_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(SETTINGS_UPDATED_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  void tick;
  return {
    settings: ConfigurationService.getSettings(),
    maintenance: MaintenanceService.getState(),
  };
}
