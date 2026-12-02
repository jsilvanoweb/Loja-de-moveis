import type { Category, Product } from '../types';
import { api, ensureSanctumCsrf, unwrapApiData, type ApiEnvelope } from './api';

export interface BackendAuthenticatedUser {
  id: string;
  fullName: string;
  displayName: string;
  email: string;
  phone?: string;
  status: string;
  jobTitle?: string;
  departmentName?: string;
  roles: Array<{ id: string; slug: string; name: string; isSystemOwner: boolean }>;
  permissions: string[];
  isOwner: boolean;
}

export const BackendAuthApi = {
  async login(email: string, password: string): Promise<BackendAuthenticatedUser> {
    await ensureSanctumCsrf();
    const res = await api.post<
      ApiEnvelope<{ user: BackendAuthenticatedUser; expiresInMinutes: number }>
    >('/auth/login', {
      email,
      password,
      issue_token: false, // Usa sessão HTTP-only cookie + CSRF do Laravel Sanctum
    });
    return res.data.data.user;
  },

  async me(): Promise<BackendAuthenticatedUser> {
    const res = await api.get<ApiEnvelope<BackendAuthenticatedUser>>('/auth/me');
    return unwrapApiData(res);
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async forgotPassword(email: string): Promise<string> {
    await ensureSanctumCsrf();
    const res = await api.post<ApiEnvelope<null>>('/auth/forgot-password', { email });
    return res.data.message;
  },
};

export const BackendCatalogApi = {
  async getCategories(): Promise<Category[]> {
    const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>('/categories');
    return unwrapApiData(res).map((c) => {
      const subs = Array.isArray(c.subcategories) ? (c.subcategories as string[]) : [];
      return {
        id: String(c.id),
        name: String(c.name),
        slug: String(c.slug),
        description: String(c.description ?? ''),
        image: String(c.image_path ?? ''),
        iconName: String(c.icon_name ?? 'Sofa'),
        productCount: Number(c.products_count ?? 0),
        displayOrder: Number(c.display_order ?? 0),
        active: Boolean(c.active),
        featuredOnHome: Boolean(c.featured_on_home),
        subcategories: subs,
        subcategoryItems: subs.map((s, idx) => ({
          id: `${c.id}-sub-${idx + 1}`,
          name: s,
          slug: s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'),
          active: true,
          createdAt: String(c.created_at ?? new Date().toISOString()),
        })),
        createdAt: String(c.created_at ?? new Date().toISOString()),
      };
    });
  },

  async getProducts(params?: {
    category?: string;
    search?: string;
    offers?: boolean;
    featured?: boolean;
    per_page?: number;
  }): Promise<Product[]> {
    const res = await api.get<ApiEnvelope<Product[]>>('/products', { params });
    return unwrapApiData(res);
  },

  async getProduct(idOrSlug: string): Promise<Product> {
    const res = await api.get<ApiEnvelope<Product>>(`/products/${idOrSlug}`);
    return unwrapApiData(res);
  },

  async createProduct(payload: Record<string, unknown>): Promise<Product> {
    const res = await api.post<ApiEnvelope<Product>>('/products', payload);
    return unwrapApiData(res);
  },

  async updateProduct(id: string, payload: Record<string, unknown>): Promise<Product> {
    const res = await api.put<ApiEnvelope<Product>>(`/products/${id}`, payload);
    return unwrapApiData(res);
  },

  async uploadProductImage(productId: string, file: File, altText?: string) {
    const form = new FormData();
    form.append('image', file);
    if (altText) form.append('alt_text', altText);
    const res = await api.post(`/products/${productId}/images`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrapApiData(res);
  },
};

export const BackendCustomersApi = {
  async create(payload: {
    name: string;
    email: string;
    phone?: string;
    whatsapp?: string;
    document?: string;
    person_type?: 'PF' | 'PJ';
  }): Promise<{ id: number | string; email: string }> {
    const res = await api.post('/customers', payload);
    return unwrapApiData(res);
  },
};

export const BackendOrdersApi = {
  async list(params?: Record<string, unknown>) {
    const res = await api.get('/orders', { params });
    return unwrapApiData(res);
  },

  async create(payload: Record<string, unknown>, idempotencyKey?: string) {
    const res = await api.post('/orders', payload, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    });
    return unwrapApiData(res);
  },

  async approve(orderId: string, notes?: string) {
    const res = await api.post(`/orders/${orderId}/approve`, { notes });
    return unwrapApiData(res);
  },

  async cancel(orderId: string, reason: string) {
    const res = await api.post(`/orders/${orderId}/cancel`, { reason });
    return unwrapApiData(res);
  },

  async validateCoupon(code: string, subtotalCents: number, shippingCents = 0) {
    const res = await api.post('/coupons/validate', {
      code,
      subtotal_cents: subtotalCents,
      shipping_cents: shippingCents,
    });
    return unwrapApiData(res);
  },
};

export const BackendOperationsApi = {
  async getInventory() {
    return unwrapApiData(await api.get('/inventory'));
  },
  async recordStockMovement(payload: Record<string, unknown>) {
    return unwrapApiData(await api.post('/inventory/movements', payload));
  },
  async getSuppliers() {
    return unwrapApiData(await api.get('/suppliers'));
  },
  async receivePurchaseOrder(purchaseOrderId: string) {
    return unwrapApiData(await api.post(`/purchase-orders/${purchaseOrderId}/receive`));
  },
  async getPayments() {
    return unwrapApiData(await api.get('/payments'));
  },
  async confirmPayment(paymentId: string, payload?: Record<string, unknown>) {
    return unwrapApiData(await api.post(`/payments/${paymentId}/confirm`, payload));
  },
  async refundPayment(paymentId: string, payload: Record<string, unknown>) {
    return unwrapApiData(await api.post(`/payments/${paymentId}/refund`, payload));
  },
  async quoteShipping(payload: { zip_code: string; weight_kg?: number; subtotal_cents?: number }) {
    return unwrapApiData(await api.post('/logistics/quote', payload));
  },
  async getShipments() {
    return unwrapApiData(await api.get('/logistics/shipments'));
  },
  async updateShipmentStatus(shipmentId: string, payload: Record<string, unknown>) {
    return unwrapApiData(await api.put(`/logistics/shipments/${shipmentId}/status`, payload));
  },
};

export const BackendFinanceAndBiApi = {
  async getFinanceDashboard() {
    return unwrapApiData(await api.get('/finance/dashboard'));
  },
  async getCashFlow() {
    return unwrapApiData(await api.get('/finance/cash-flow'));
  },
  async createIncome(payload: Record<string, unknown>) {
    return unwrapApiData(await api.post('/finance/incomes', payload));
  },
  async createExpense(payload: Record<string, unknown>) {
    return unwrapApiData(await api.post('/finance/expenses', payload));
  },
  async getExecutiveReport(params?: { start_date?: string; end_date?: string }) {
    return unwrapApiData(await api.get('/reports/executive', { params }));
  },
};

export const BackendSecuritySettingsWhatsAppApi = {
  async getUsers() {
    return unwrapApiData(await api.get('/users'));
  },
  async getRoles() {
    return unwrapApiData(await api.get('/roles'));
  },
  async syncRolePermissions(roleId: string, permissionKeys: string[]) {
    return unwrapApiData(
      await api.put(`/roles/${roleId}/permissions`, { permission_keys: permissionKeys })
    );
  },
  async getAuditLogs() {
    return unwrapApiData(await api.get('/audit-logs'));
  },
  async getSettings() {
    return unwrapApiData(await api.get('/settings'));
  },
  async updateSettingsSection(section: string, payload: Record<string, unknown>) {
    return unwrapApiData(await api.put(`/settings/${section}`, { payload }));
  },
  async getWhatsAppConversations() {
    return unwrapApiData(await api.get('/whatsapp/conversations'));
  },
  async sendWhatsAppMessage(conversationId: string, body: string, isPromotional = false) {
    return unwrapApiData(
      await api.post('/whatsapp/messages', {
        conversation_id: Number(conversationId),
        body,
        is_promotional: isPromotional,
      })
    );
  },
};
