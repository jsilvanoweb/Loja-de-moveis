import { useQuery } from '@tanstack/react-query';
import { adminService } from '../services/adminService';
import type { AdminPeriodFilter } from '../types/admin';

export function useAdminDashboardQuery(period: AdminPeriodFilter) {
  return useQuery({
    queryKey: ['admin', 'dashboard', period],
    queryFn: () => adminService.getDashboardData(period),
  });
}

export function useAdminNotificationsQuery() {
  return useQuery({
    queryKey: ['admin', 'notifications'],
    queryFn: () => adminService.getNotifications(),
  });
}
