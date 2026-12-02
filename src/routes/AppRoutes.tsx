import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { HomePage } from '../pages/Home/HomePage';
import { ProductsPage } from '../pages/Products/ProductsPage';
import { ProductDetailsPage } from '../pages/ProductDetails/ProductDetailsPage';
import { CategoriesPage } from '../pages/Categories/CategoriesPage';
import { CartPage } from '../pages/Cart/CartPage';
import { CheckoutPage } from '../pages/Checkout/CheckoutPage';
import { LoginPage } from '../pages/Login/LoginPage';
import { RegisterPage } from '../pages/Register/RegisterPage';
import { AccountPage } from '../pages/Account/AccountPage';
import { InstitutionalPage } from '../pages/Institutional/InstitutionalPage';
import { TrackingPage } from '../pages/Tracking/TrackingPage';
import { OffersPage } from '../pages/Offers/OffersPage';

const AdminLoginPage = lazy(() =>
  import('../pages/Admin/Auth/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const Dashboard = lazy(() =>
  import('../pages/Admin/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const AdminProductsPage = lazy(() =>
  import('../pages/Admin/Products/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('../pages/Admin/Categories/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminInventoryPage = lazy(() =>
  import('../pages/Admin/Inventory/AdminInventoryPage').then((m) => ({
    default: m.AdminInventoryPage,
  }))
);
const AdminSuppliersPage = lazy(() =>
  import('../pages/Admin/Suppliers/AdminSuppliersPage').then((m) => ({
    default: m.AdminSuppliersPage,
  }))
);
const AdminCustomersPage = lazy(() =>
  import('../pages/Admin/Customers/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import('../pages/Admin/Orders/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('../pages/Admin/Payments/AdminPaymentsPage').then((m) => ({
    default: m.AdminPaymentsPage,
  }))
);
const AdminShippingPage = lazy(() =>
  import('../pages/Admin/Shipping/AdminShippingPage').then((m) => ({
    default: m.AdminShippingPage,
  }))
);
const AdminPromotionsPage = lazy(() =>
  import('../pages/Admin/Promotions/AdminPromotionsPage').then((m) => ({
    default: m.AdminPromotionsPage,
  }))
);
const AdminAppearancePage = lazy(() =>
  import('../pages/Admin/Appearance/AdminAppearancePage').then((m) => ({
    default: m.AdminAppearancePage,
  }))
);
const AdminFinancePage = lazy(() =>
  import('../pages/Admin/Finance/AdminFinancePage').then((m) => ({ default: m.AdminFinancePage }))
);
const AdminReportsPage = lazy(() =>
  import('../pages/Admin/Reports/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminUsersPage = lazy(() =>
  import('../pages/Admin/Users/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminSettingsPage = lazy(() =>
  import('../pages/Admin/Settings/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const AdminWhatsAppPage = lazy(() =>
  import('../pages/Admin/WhatsApp/AdminWhatsAppPage').then((m) => ({
    default: m.AdminWhatsAppPage,
  }))
);

function RouteLoader() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center p-8 text-sm font-semibold text-stone-500">
      Carregando módulo...
    </div>
  );
}

function StorefrontLayoutWrapper() {
  return (
    <MainLayout>
      <Outlet />
    </MainLayout>
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Rotas Públicas da Loja (PROMPT 01 preservado) */}
          <Route element={<StorefrontLayoutWrapper />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/produtos" element={<ProductsPage />} />
            <Route path="/ofertas" element={<OffersPage />} />
            <Route path="/produto/:slug" element={<ProductDetailsPage />} />
            <Route path="/categorias" element={<CategoriesPage />} />
            <Route path="/carrinho" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/rastreio" element={<TrackingPage />} />
            <Route path="/rastreio/:code" element={<TrackingPage />} />
            <Route path="/pagina/:slug" element={<InstitutionalPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/cadastro" element={<RegisterPage />} />
            <Route path="/minha-conta" element={<AccountPage defaultTab="overview" />} />
            <Route path="/minha-conta/dados" element={<AccountPage defaultTab="data" />} />
            <Route
              path="/minha-conta/enderecos"
              element={<AccountPage defaultTab="addresses" />}
            />
            <Route path="/minha-conta/pedidos" element={<AccountPage defaultTab="orders" />} />
          </Route>

          {/* Rotas de Autenticação Administrativa (PROMPT 16 + Sanctum) */}
          <Route path="/admin/login" element={<AdminLoginPage mode="login" />} />
          <Route
            path="/admin/recuperar-senha"
            element={<AdminLoginPage mode="forgot-password" />}
          />

          {/* Rotas do Painel Administrativo (PROMPT 02..18 preservados com code-splitting) */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="produtos" element={<AdminProductsPage />} />
            <Route path="categorias" element={<AdminCategoriesPage />} />
            <Route path="estoque" element={<AdminInventoryPage defaultTab="overview" />} />
            <Route path="estoque/historico" element={<AdminInventoryPage defaultTab="history" />} />
            <Route path="pedidos" element={<AdminOrdersPage />} />
            <Route path="pagamentos" element={<AdminPaymentsPage />} />
            <Route path="clientes" element={<AdminCustomersPage />} />
            <Route path="fornecedores" element={<AdminSuppliersPage />} />
            <Route path="financeiro" element={<AdminFinancePage />} />
            <Route path="entregas" element={<AdminShippingPage />} />
            <Route path="aparencia" element={<AdminAppearancePage />} />
            <Route path="banners" element={<AdminAppearancePage defaultTab="banners" />} />
            <Route path="promocoes" element={<AdminPromotionsPage />} />
            <Route path="relatorios" element={<AdminReportsPage />} />
            <Route path="whatsapp" element={<AdminWhatsAppPage />} />
            <Route path="usuarios" element={<AdminUsersPage />} />
            <Route path="configuracoes" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
