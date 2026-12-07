// Type definitions for the application

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  addresses: Address[];
  role: 'user' | 'admin';
  isEmailVerified?: boolean;
}

export interface Address {
  id: string;
  name: string;
  email?: string;
  contactNo?: string;
  altContactNo?: string;
  line1: string;
  line2?: string;
  locality?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  addressType?: string;
  isDefault: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  salePrice?: number;
  images: string[];
  category: string;
  categorySlug?: string;
  brand: string;
  brandSlug?: string;
  tags: string[];
  stock: number;
  quantity: number;
  ratings: number;
  reviewCount?: number;
  reviews: Review[];
  specifications?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  /** Set for school-specific uniform items. */
  school?: SchoolRef | null;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  salePrice?: number;
  image: string;
  quantity: number;
  availableQuantity?: number;
  /** Chosen size; missing for products without sizes (and in carts saved before sizes existed). */
  size?: string;
  /** Product slug, for linking the line back to its product page. */
  slug?: string;
}

export interface WishlistItem {
  id: string;
  productId: string;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  status: OrderStatus;
  shippingAddress: Address;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  trackingNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  /** Size the customer chose; null for products without sizes. */
  size?: string | null;
}

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'on_hold'
  | 'returned';

export type PaymentMethod =
  | 'online'
  | 'card'
  | 'upi'
  | 'wallet'
  | 'netbanking'
  | 'cod';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'refunded';

export interface Category {
  id: string;
  name: string;
  slug: string;
  image?: string;
  mobileImage?: string;
  description?: string;
  parentId?: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'promotion' | 'system';
  read: boolean;
  createdAt: string;
}

export interface FilterOptions {
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  tags?: string[];
  search?: string;
  sortBy?: 'price-asc' | 'price-desc' | 'newest' | 'popular';
}

/** Short reference to a school, as embedded in a product. */
export interface SchoolRef {
  id: number;
  name: string;
  slug: string;
}

/** A school whose uniforms the store stocks (GET /api/schools). */
export interface School extends SchoolRef {
  area: string;
  board: string;
  logo?: string | null;
  primaryColor?: string;
  description?: string | null;
  displayOrder: number;
  productCount: number;
}

/** GET /api/schools/:slug: the school with its uniform items. */
export interface SchoolDetail extends School {
  products: Product[];
}
