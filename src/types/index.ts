export interface StoreInfo {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  cnpj: string;
  address: string;
  copyrightYear: number;
  colors: {
    primaryDark: string;
    primary: string;
    primaryLight: string;
    accentGold: string;
    wood: string;
    background: string;
  };
  topBarItems: {
    id: string;
    text: string;
    icon: 'truck' | 'shield' | 'card' | 'headphones';
  }[];
  socialLinks: {
    name: string;
    href: string;
    platform: 'facebook' | 'instagram' | 'youtube' | 'whatsapp';
  }[];
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  active: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  productCount: number;
  featuredOnHome: boolean;
  active: boolean;
  displayOrder: number;
  iconName: string;
  subcategories?: string[];
  subcategoryItems: Subcategory[];
  createdAt: string;
}

export type ProductStatus = 'active' | 'inactive' | 'out_of_stock';

export type ProductVariationType = 'Cor' | 'Tamanho' | 'Modelo';

export interface ProductVariation {
  id: string;
  type: ProductVariationType;
  name: string;
  sku: string;
  price: number;
  stock: number;
  image?: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  shortDescription: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  subcategory: string;
  costPrice: number;
  salePrice: number;
  promoPrice: number | null;
  price: number;
  originalPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  image: string;
  gallery: string[];
  badge?: string;
  inStock: boolean;
  stockQuantity: number;
  minStock: number;
  status: ProductStatus;
  featured: boolean;
  isLaunch: boolean;
  isPromotion: boolean;
  dimensions: string;
  heightCm: number;
  widthCm: number;
  depthCm: number;
  weightKg: number;
  material: string;
  color: string;
  recommendedEnvironments: string[];
  assemblyInfo: string;
  warranty: string;
  installments: number;
  shippingWeightKg: number;
  packageDimensions: string;
  specialDeliveryInfo: string;
  variations: ProductVariation[];
  primarySupplierId?: string;
  supplierIds?: string[];
  createdAt: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  discountPrefix: string;
  discountValue: string;
  discountSuffix: string;
  image: string;
  imageAlt: string;
}

export interface PromoBannerData {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  sideTitle: string;
  sideSubtitle: string;
  image: string;
  imageAlt: string;
}

export interface Testimonial {
  id: string;
  name: string;
  city: string;
  comment: string;
  rating: number;
  avatar: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}
