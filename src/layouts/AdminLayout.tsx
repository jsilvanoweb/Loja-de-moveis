import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import { AdminHeader } from '../components/admin/AdminHeader';
import { ProtectedRoute } from '../components/admin/security/RouteGuards';
import { ToastContainer } from '../components/common/ToastContainer';

export function AdminLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex max-w-full overflow-x-clip bg-[#f6f3eb] text-[#18241e]">
      <AdminSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onToggleDesktopSidebar={() => setSidebarCollapsed((prev) => !prev)}
        />

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:px-7 lg:py-6 max-w-[1600px] w-full mx-auto">
          <ProtectedRoute>
            <Outlet />
          </ProtectedRoute>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}
