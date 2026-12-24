export type ActiveView =
  | 'home'
  | 'collection'
  | 'deals'
  | 'product';

export type ProductCategory =
  | 'all'
  | 'footwear'
  | 'outerwear'
  | 'apparel'
  | 'bags'
  | 'watches'
  | 'accessories'
  | 'electronics'
  | 'home';

export type ColorTint =
  | 'none'
  | 'white'
  | 'grey'
  | 'navy'
  | 'tan'
  | 'olive'
  | 'burgundy'
  | 'silver'
  | 'obsidian';

export type FulfillmentMethod = 'delivery' | 'pickup';

export type CartDrawerTab = 'bag' | 'wishlist' | 'orders';

export interface ProductColorway {
  name: string;
  hex: string;
  imageMode: 'primary' | 'secondary' | 'obsidian-tint';
  tint?: ColorTint;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductMediaSource {
  type: 'image' | 'model-crop' | 'macro-crop';
  src: string;
  alt: string;
  objectPosition?: string;
  modelIndex?: 0 | 1 | 2 | 3;
  cropScale?: number;
  cropOrigin?: string;
  bgTone?: string;
  fit?: 'cover' | 'contain';
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  body: string;
  verified: boolean;
  helpfulCount?: number;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  brand?: string;
  name: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  subtitle: string;
  price: number;
  /** Higher original price when product is on Rollback / Flash Deal */
  originalPrice?: number;
  dealTag?: 'Rollback' | 'Flash Deal' | 'Best Seller' | 'New Arrival' | 'Clearance' | 'Top Pick';
  rating: number;
  reviewCount: number;
  deliveryText: string;
  pickupText: string;
  material: string;
  origin: string;
  weight: string;
  description: string;
  highlights: string[];
  sizes: string[];
  stockBySize: Record<string, number>;
  colorways: ProductColorway[];
  primaryMedia: ProductMediaSource;
  secondaryMedia: ProductMediaSource;
  gallery: ProductMediaSource[];
  specs: ProductSpec[];
  featured: boolean;
  isDeal?: boolean;
  keywords?: string[];
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  price: number;
  originalPrice?: number;
  size: string;
  colorway: string;
  quantity: number;
  fulfillment: FulfillmentMethod;
  media: ProductMediaSource;
}

export interface PlacedOrder {
  orderNumber: string;
  createdAt: number;
  customerName: string;
  email: string;
  address: string;
  city: string;
  fulfillment: FulfillmentMethod;
  items: CartItem[];
  subtotal: number;
  productSavings: number;
  discount: number;
  promoCode: string | null;
  shipping: number;
  total: number;
}

export interface PriceDropAlert {
  id: string;
  productId: string;
  productName: string;
  email: string;
  currentPrice: number;
  targetPrice: number;
  createdAt: number;
  media: ProductMediaSource;
}
