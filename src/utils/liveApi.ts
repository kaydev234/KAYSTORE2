import { Product, ProductCategory, ProductMediaSource, ProductReview } from '../types/store';

interface WalmartApiItem {
  id: string;
  usItemId: string;
  productId: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  image: string;
  sellerName: string;
  brand: string;
  category: string;
  inStock: boolean;
  isRollback: boolean;
  isFlashDeal: boolean;
  deliveryText: string;
  pickupText: string;
  priceNote?: string;
}

interface WalmartApiResponse {
  products?: WalmartApiItem[];
  error?: string;
}

interface DummyJsonReview {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

interface DummyJsonProduct {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage?: number;
  rating: number;
  stock: number;
  tags?: string[];
  brand?: string;
  sku?: string;
  weight?: number;
  dimensions?: { width: number; height: number; depth: number };
  warrantyInformation?: string;
  shippingInformation?: string;
  availabilityStatus?: string;
  returnPolicy?: string;
  reviews?: DummyJsonReview[];
  images?: string[];
  thumbnail: string;
}

interface DummyJsonSearchResponse {
  products: DummyJsonProduct[];
  total: number;
}

interface FakeStoreProduct {
  id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  rating?: { rate: number; count: number };
}

interface OpenEcosystemProduct {
  code?: string;
  product_name?: string;
  brands?: string;
  categories?: string;
  image_url?: string;
  image_front_url?: string;
  nutriscore_grade?: string;
  quantity?: string;
}

interface OpenEcosystemResponse {
  products?: OpenEcosystemProduct[];
}

interface PlatziProduct {
  id: number;
  title: string;
  price: number;
  description: string;
  images?: string[];
  category?: {
    id?: number;
    name?: string;
  };
}

export interface LiveSearchResult {
  products: Product[];
  reviews: Record<string, ProductReview[]>;
}

const searchCache = new Map<string, LiveSearchResult>();
let cachedBrowse: LiveSearchResult | null = null;
let cachedFakeStore: Product[] | null = null;

function hashCode(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function mapCategory(rawCategory: string): Exclude<ProductCategory, 'all'> {
  const c = rawCategory.toLowerCase();
  if (
    c.includes('smartphone') ||
    c.includes('laptop') ||
    c.includes('tablet') ||
    c.includes('mobile') ||
    c.includes('electronic') ||
    c.includes('tech') ||
    c.includes('ssd') ||
    c.includes('monitor')
  ) {
    return 'electronics';
  }
  if (
    c.includes('furniture') ||
    c.includes('home') ||
    c.includes('kitchen') ||
    c.includes('lighting') ||
    c.includes('grocer') ||
    c.includes('food') ||
    c.includes('snack') ||
    c.includes('drink') ||
    c.includes('beverage') ||
    c.includes('chocolate') ||
    c.includes('breakfast') ||
    c.includes('spread') ||
    c.includes('dairy') ||
    c.includes('cereal') ||
    c.includes('household')
  ) {
    return 'home';
  }
  if (c.includes('shoe') || c.includes('sneaker') || c.includes('boot') || c.includes('footwear')) {
    return 'footwear';
  }
  if (c.includes('bag') || c.includes('luggage') || c.includes('backpack')) return 'bags';
  if (c.includes('watch')) return 'watches';
  if (c.includes('jacket') || c.includes('coat') || c.includes('outerwear')) return 'outerwear';
  if (
    c.includes('shirt') ||
    c.includes('dress') ||
    c.includes('top') ||
    c.includes('cloth') ||
    c.includes('apparel') ||
    c.includes('hoodie')
  ) {
    return 'apparel';
  }
  return 'accessories';
}

function formatCategoryLabel(raw: string): string {
  return raw
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatReviewDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Verified Buyer';
  }
}

function cleanImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^\[?"?|"?\]?$/g, '').replace(/\\"/g, '');
  if (!cleaned.startsWith('https://')) return null;
  if (cleaned.includes('placeimg.com') || cleaned.includes('example.com')) return null;
  return cleaned;
}

function mapWalmartProduct(item: WalmartApiItem): Product | null {
  const image = cleanImageUrl(item.image);
  if (!item.id || !item.title || !image) return null;

  const dealTag: Product['dealTag'] = item.isFlashDeal
    ? 'Flash Deal'
    : item.isRollback
    ? 'Rollback'
    : item.rating >= 4.7
    ? 'Best Seller'
    : 'Top Pick';

  const media: ProductMediaSource = {
    type: 'image',
    src: image,
    alt: item.title,
    objectPosition: '50% 50%',
    bgTone: '#FFFFFF',
    fit: 'contain',
  };

  return {
    id: item.id,
    slug: item.id,
    sku: item.usItemId || item.productId,
    brand: item.brand || item.sellerName || 'Walmart',
    name: item.title,
    category: mapCategory(item.category),
    categoryLabel: `Walmart · ${formatCategoryLabel(item.category)}`,
    subtitle: `Sold by ${item.sellerName} · Live Walmart catalog`,
    price: item.price,
    originalPrice: item.originalPrice,
    dealTag,
    rating: item.rating || 4.5,
    reviewCount: item.reviewCount,
    deliveryText: item.deliveryText,
    pickupText: item.pickupText,
    material: 'Standard retail finish',
    origin: `Sold by ${item.sellerName}`,
    weight: 'Standard retail pack',
    description: item.description,
    highlights: [
      `Real-time listing via Walmart Search API`,
      `Sold & fulfilled by ${item.sellerName}`,
      item.deliveryText,
      item.pickupText,
    ],
    sizes: ['Standard'],
    stockBySize: { Standard: item.inStock ? 20 : 0 },
    colorways: [{ name: 'Original', hex: '#1D2433', imageMode: 'primary', tint: 'none' }],
    primaryMedia: media,
    secondaryMedia: media,
    gallery: [media],
    specs: [
      { label: 'Source', value: 'Walmart Live API' },
      { label: 'Seller', value: item.sellerName },
      { label: 'Walmart Item ID', value: item.usItemId },
      { label: 'Department', value: formatCategoryLabel(item.category) },
      ...(item.priceNote ? [{ label: 'Pricing', value: item.priceNote }] : []),
    ],
    featured: true,
    isDeal: item.isRollback || item.isFlashDeal || Boolean(item.originalPrice),
    keywords: ['walmart', item.category, item.brand, item.sellerName].filter(Boolean),
  };
}

const ACCESSORY_TITLE_RE =
  /\b(case|cover|shell|sleeve|pouch|screen protector|tempered glass|film|charger|cable|cord|adapter|mount|holder|stand|dock|strap|band|skin|decal|power bank|wallet|parts|replacement|dummy|toy|box only)\b/i;

function isUnrealisticallyLowDevicePrice(title: string, price: number): boolean {
  if (ACCESSORY_TITLE_RE.test(title)) return false;
  const t = title.toLowerCase();
  if (/\biphone\s*(1[5-9]|20)\b/.test(t) && /\b(pro\s*max|pro|ultra)\b/.test(t)) return price < 550;
  if (/\biphone\s*(1[5-9]|20)\b/.test(t)) return price < 350;
  if (/\biphone\s*(1[1-4])\b/.test(t)) return price < 120;
  if (/\bgalaxy\s*s2[3-6]\b/.test(t)) return price < 260;
  if (/\bmacbook\s*(pro|air)\b/.test(t)) return price < 380;
  if (/\bipad\s*(pro|air)\b/.test(t)) return price < 240;
  if (/\b(playstation\s*5|ps5|xbox\s*series\s*x)\b/.test(t)) return price < 280;
  return false;
}

function pickHighResOpenImage(item: OpenEcosystemProduct): string | null {
  const full = cleanImageUrl(item.image_url);
  if (full) return full;
  const front = cleanImageUrl(item.image_front_url);
  if (!front) return null;
  return front.replace(/\.200\.jpg$/i, '.full.jpg').replace(/\.400\.jpg$/i, '.full.jpg');
}

function mapDummyProduct(item: DummyJsonProduct): { product: Product; reviews: ProductReview[] } {
  const id = `live-${item.id}`;
  const discount = item.discountPercentage ?? 0;
  const price = Math.max(0.99, Math.round(item.price * 100) / 100);
  const originalPrice =
    discount >= 4
      ? Math.max(price + 1, Math.round((price / (1 - Math.min(discount, 65) / 100)) * 100) / 100)
      : undefined;

  const dealTag: Product['dealTag'] =
    discount >= 15
      ? 'Flash Deal'
      : discount >= 8
      ? 'Rollback'
      : item.rating >= 4.7
      ? 'Top Pick'
      : 'New Arrival';

  const highResUrls = (item.images && item.images.length > 0 ? item.images : [item.thumbnail])
    .map(cleanImageUrl)
    .filter((u): u is string => Boolean(u))
    .slice(0, 5);

  const mediaList: ProductMediaSource[] = highResUrls.map((src, idx) => ({
    type: 'image',
    src,
    alt: `${item.title} — photo ${idx + 1}`,
    objectPosition: '50% 50%',
    bgTone: '#FFFFFF',
    fit: 'contain',
  }));

  const primaryMedia: ProductMediaSource = mediaList[0] ?? {
    type: 'image',
    src: item.thumbnail,
    alt: item.title,
    objectPosition: '50% 50%',
    bgTone: '#FFFFFF',
    fit: 'contain',
  };

  const secondaryMedia: ProductMediaSource = mediaList[1] ?? primaryMedia;
  const safeStock = Math.max(1, Math.min(40, Math.round(item.stock || 8)));
  const reviews: ProductReview[] = (item.reviews ?? []).map((rev, idx) => ({
    id: `${id}-rev-${idx}`,
    author: rev.reviewerName || 'Verified Shopper',
    rating: Math.max(1, Math.min(5, Math.round(rev.rating || 5))),
    date: formatReviewDate(rev.date),
    title: rev.rating >= 4 ? 'Recommended purchase' : 'Customer feedback',
    body: rev.comment,
    verified: true,
    helpfulCount: (item.id + idx) % 7,
  }));

  const specs: Product['specs'] = [
    { label: 'Category', value: formatCategoryLabel(item.category) },
    { label: 'Source', value: 'DummyJSON Live API' },
    ...(item.brand ? [{ label: 'Brand', value: item.brand }] : []),
    ...(item.warrantyInformation ? [{ label: 'Warranty', value: item.warrantyInformation }] : []),
    ...(item.returnPolicy ? [{ label: 'Returns', value: item.returnPolicy }] : []),
    ...(item.dimensions
      ? [
          {
            label: 'Dimensions',
            value: `${item.dimensions.width} × ${item.dimensions.height} × ${item.dimensions.depth} cm`,
          },
        ]
      : []),
  ];

  const product: Product = {
    id,
    slug: id,
    sku: item.sku || `GL-${item.id}`,
    brand: item.brand || formatCategoryLabel(item.category),
    name: item.title,
    category: mapCategory(item.category),
    categoryLabel: formatCategoryLabel(item.category),
    subtitle: item.description.slice(0, 88),
    price,
    originalPrice,
    dealTag,
    rating: Math.round((item.rating || 4.5) * 10) / 10,
    reviewCount: Math.max(reviews.length, 18 + (item.id % 190)),
    deliveryText: item.shippingInformation || 'Free delivery, arrives in 2–4 days',
    pickupText: item.stock > 5 ? 'Free pickup available' : 'Ships from partner warehouse',
    material: item.tags?.length ? item.tags.map(formatCategoryLabel).join(' · ') : 'Standard retail finish',
    origin: item.warrantyInformation || 'Global Catalog Item',
    weight: item.weight ? `${item.weight * 100} g` : 'Standard weight',
    description: item.description,
    highlights: [
      item.availabilityStatus || 'In stock and ready to dispatch',
      item.shippingInformation || 'Fast tracked delivery available',
      item.returnPolicy || '30-day hassle-free returns',
      item.warrantyInformation || 'Manufacturer quality guarantee',
    ],
    sizes: ['Standard'],
    stockBySize: { Standard: safeStock },
    colorways: [{ name: 'Original', hex: '#1D2433', imageMode: 'primary', tint: 'none' }],
    primaryMedia,
    secondaryMedia,
    gallery: mediaList.length > 0 ? mediaList : [primaryMedia],
    specs,
    featured: false,
    isDeal: discount >= 8,
    keywords: [item.category, ...(item.tags ?? []), item.brand ?? ''].filter(Boolean),
  };

  return { product, reviews };
}

function mapFakeStoreProduct(item: FakeStoreProduct): Product | null {
  const img = cleanImageUrl(item.image);
  if (!item.title || !img) return null;
  const id = `fs-${item.id}`;
  const price = Math.max(1, Math.round(item.price * 100) / 100);
  if (isUnrealisticallyLowDevicePrice(item.title, price)) return null;
  const hasDeal = item.id % 3 === 0;
  const originalPrice = hasDeal ? Math.round(price * 1.2 * 100) / 100 : undefined;
  const media: ProductMediaSource = {
    type: 'image',
    src: img,
    alt: item.title,
    objectPosition: '50% 50%',
    bgTone: '#FFFFFF',
    fit: 'contain',
  };

  return {
    id,
    slug: id,
    sku: `FS-${item.id}`,
    brand: formatCategoryLabel(item.category),
    name: item.title,
    category: mapCategory(item.category),
    categoryLabel: formatCategoryLabel(item.category),
    subtitle: item.description.slice(0, 88),
    price,
    originalPrice,
    dealTag: hasDeal ? 'Rollback' : 'Best Seller',
    rating: Math.round((item.rating?.rate ?? 4.4) * 10) / 10,
    reviewCount: item.rating?.count ?? 85,
    deliveryText: 'Free delivery, arrives in 2–4 days',
    pickupText: 'Free store pickup',
    material: 'Retail-grade finish',
    origin: 'FakeStoreAPI Live Catalog',
    weight: 'Standard retail weight',
    description: item.description,
    highlights: [
      'Fetched live from FakeStoreAPI',
      'Free 30-day returns',
      'Verified customer ratings included',
    ],
    sizes: ['Standard'],
    stockBySize: { Standard: 14 },
    colorways: [{ name: 'Original', hex: '#1D2433', imageMode: 'primary', tint: 'none' }],
    primaryMedia: media,
    secondaryMedia: media,
    gallery: [media],
    specs: [
      { label: 'Category', value: formatCategoryLabel(item.category) },
      { label: 'Source', value: 'FakeStoreAPI' },
    ],
    featured: false,
    isDeal: hasDeal,
    keywords: [item.category, item.title],
  };
}

function mapPlatziProduct(item: PlatziProduct): Product | null {
  const validImages = (item.images ?? [])
    .map(cleanImageUrl)
    .filter((u): u is string => Boolean(u))
    .slice(0, 4);

  if (!item.title || validImages.length === 0) return null;

  const rawCat = item.category?.name || 'General';
  const id = `platzi-${item.id}`;
  const price = Math.max(5, Math.round((Number(item.price) || 29) * 100) / 100);
  if (isUnrealisticallyLowDevicePrice(item.title, price)) return null;
  const seed = hashCode(id);
  const hasDeal = seed % 3 === 0;
  const originalPrice = hasDeal ? Math.round(price * 1.22 * 100) / 100 : undefined;

  const mediaList: ProductMediaSource[] = validImages.map((src, idx) => ({
    type: 'image',
    src,
    alt: `${item.title} — angle ${idx + 1}`,
    objectPosition: '50% 50%',
    bgTone: '#FFFFFF',
    fit: 'contain',
  }));

  return {
    id,
    slug: id,
    sku: `PL-${item.id}`,
    brand: rawCat,
    name: item.title,
    category: mapCategory(rawCat),
    categoryLabel: rawCat,
    subtitle: (item.description || '').slice(0, 88),
    price,
    originalPrice,
    dealTag: hasDeal ? 'Rollback' : 'New Arrival',
    rating: Math.round((4.2 + (seed % 7) * 0.1) * 10) / 10,
    reviewCount: 24 + (seed % 140),
    deliveryText: 'Free delivery, arrives in 3–5 days',
    pickupText: 'Online exclusive item',
    material: `${rawCat} grade build`,
    origin: 'Platzi Live Catalog',
    weight: 'Standard retail weight',
    description: item.description || `${item.title} sourced live from the global product catalog.`,
    highlights: [
      'Fetched live from Platzi Store API',
      'Free 30-day returns on eligible items',
      'Standard retail warranty coverage',
    ],
    sizes: ['Standard'],
    stockBySize: { Standard: 6 + (seed % 18) },
    colorways: [{ name: 'Original', hex: '#1D2433', imageMode: 'primary', tint: 'none' }],
    primaryMedia: mediaList[0],
    secondaryMedia: mediaList[1] ?? mediaList[0],
    gallery: mediaList,
    specs: [
      { label: 'Category', value: rawCat },
      { label: 'Source', value: 'Platzi Live API' },
      { label: 'Availability', value: 'In stock online' },
    ],
    featured: false,
    isDeal: hasDeal,
    keywords: [rawCat, 'live', item.title],
  };
}

function mapOpenEcosystemProduct(
  item: OpenEcosystemProduct,
  source: 'food' | 'beauty' | 'general'
): Product | null {
  const name = item.product_name?.trim();
  const img = pickHighResOpenImage(item);
  if (!name || !img || !item.code) return null;

  const prefix = source === 'food' ? 'off' : source === 'beauty' ? 'obf' : 'opf';
  const sourceLabel =
    source === 'food'
      ? 'Open Food Facts'
      : source === 'beauty'
      ? 'Open Beauty Facts'
      : 'Open Products Facts';
  const mappedCategory: Exclude<ProductCategory, 'all'> =
    source === 'beauty' ? 'accessories' : 'home';
  const categoryLabel =
    source === 'food'
      ? 'Groceries & Food'
      : source === 'beauty'
      ? 'Beauty & Skincare'
      : 'Household & Everyday';

  const id = `${prefix}-${item.code}`;
  const seed = hashCode(item.code);
  const brand = item.brands?.split(',')[0]?.trim() || categoryLabel;
  const rawCats = item.categories?.split(',').map((c) => c.trim()).filter(Boolean) ?? [];
  const price =
    source === 'food'
      ? Math.max(2, 3 + (seed % 18))
      : source === 'beauty'
      ? Math.max(6, 8 + (seed % 42))
      : Math.max(5, 7 + (seed % 34));
  const hasDeal = seed % 4 === 0;
  const originalPrice = hasDeal ? price + Math.max(2, Math.round(price * 0.2)) : undefined;
  const nutri = item.nutriscore_grade?.toUpperCase();

  const media: ProductMediaSource = {
    type: 'image',
    src: img,
    alt: `${brand} ${name}`,
    objectPosition: '50% 50%',
    bgTone: '#FFFFFF',
    fit: 'contain',
  };

  return {
    id,
    slug: id,
    sku: item.code,
    brand,
    name: item.quantity ? `${name} (${item.quantity})` : name,
    category: mappedCategory,
    categoryLabel,
    subtitle: `${brand} · Real-world product from ${sourceLabel}`,
    price,
    originalPrice,
    dealTag: hasDeal ? 'Rollback' : 'Top Pick',
    rating: Math.round((4.1 + (seed % 8) * 0.1) * 10) / 10,
    reviewCount: 42 + (seed % 310),
    deliveryText: source === 'food' ? 'Same-day grocery delivery' : 'Free delivery, arrives in 2–4 days',
    pickupText: 'Free curbside pickup',
    material: item.quantity ? `Size / Pack: ${item.quantity}` : 'Retail packaging',
    origin: nutri ? `Nutri-Score: ${nutri}` : sourceLabel,
    weight: item.quantity || 'Standard pack',
    description: `${brand} ${name}. Real-world product retrieved live from ${sourceLabel}${
      rawCats.length > 0 ? ` — listed under ${rawCats.slice(0, 4).join(', ')}.` : '.'
    }`,
    highlights: [
      `Real-world item from ${sourceLabel} API`,
      `Barcode: ${item.code}`,
      ...(nutri ? [`Nutri-Score Rating: Grade ${nutri}`] : []),
      'Available for fast pickup or delivery',
    ],
    sizes: [item.quantity || 'Standard'],
    stockBySize: { [item.quantity || 'Standard']: 12 + (seed % 20) },
    colorways: [{ name: 'Original', hex: '#1D2433', imageMode: 'primary', tint: 'none' }],
    primaryMedia: media,
    secondaryMedia: media,
    gallery: [media],
    specs: [
      { label: 'Brand', value: brand },
      { label: 'Barcode', value: item.code },
      { label: 'Category', value: rawCats[0] || categoryLabel },
      ...(nutri ? [{ label: 'Nutri-Score', value: `Grade ${nutri}` }] : []),
      { label: 'Source', value: sourceLabel },
    ],
    featured: false,
    isDeal: hasDeal,
    keywords: [categoryLabel, brand, ...rawCats.slice(0, 5)],
  };
}

async function queryWalmartProxy(q: string, signal?: AbortSignal): Promise<Product[]> {
  const res = await fetch(`/api/walmart/search?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as WalmartApiResponse;
  return (data.products ?? [])
    .map(mapWalmartProduct)
    .filter((p): p is Product => Boolean(p));
}

async function queryWalmartFeatured(): Promise<Product[]> {
  const res = await fetch('/api/walmart/featured');
  if (!res.ok) return [];
  const data = (await res.json()) as WalmartApiResponse;
  return (data.products ?? [])
    .map(mapWalmartProduct)
    .filter((p): p is Product => Boolean(p));
}

async function queryDummyJson(q: string, signal?: AbortSignal): Promise<LiveSearchResult> {
  const res = await fetch(
    `https://dummyjson.com/products/search?q=${encodeURIComponent(q)}&limit=18`,
    { signal }
  );
  if (!res.ok) return { products: [], reviews: {} };
  const data = (await res.json()) as DummyJsonSearchResponse;
  const products: Product[] = [];
  const reviews: Record<string, ProductReview[]> = {};
  for (const item of data.products ?? []) {
    const mapped = mapDummyProduct(item);
    products.push(mapped.product);
    if (mapped.reviews.length > 0) {
      reviews[mapped.product.id] = mapped.reviews;
    }
  }
  return { products, reviews };
}

async function queryFakeStore(q: string, signal?: AbortSignal): Promise<Product[]> {
  if (!cachedFakeStore) {
    const res = await fetch('https://fakestoreapi.com/products', { signal });
    if (!res.ok) return [];
    const data = (await res.json()) as FakeStoreProduct[];
    cachedFakeStore = Array.isArray(data)
      ? data.map(mapFakeStoreProduct).filter((p): p is Product => Boolean(p))
      : [];
  }
  const needle = q.toLowerCase();
  return cachedFakeStore.filter(
    (p) =>
      p.name.toLowerCase().includes(needle) ||
      p.categoryLabel.toLowerCase().includes(needle) ||
      p.description.toLowerCase().includes(needle)
  );
}

async function queryPlatzi(q: string, signal?: AbortSignal): Promise<Product[]> {
  const res = await fetch(
    `https://api.escuelajs.co/api/v1/products/?title=${encodeURIComponent(q)}&limit=10`,
    { signal }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as PlatziProduct[];
  if (!Array.isArray(data)) return [];
  return data.map(mapPlatziProduct).filter((p): p is Product => Boolean(p));
}

async function queryOpenEcosystem(
  q: string,
  domain: string,
  source: 'food' | 'beauty' | 'general',
  signal?: AbortSignal
): Promise<Product[]> {
  const url = `https://${domain}/cgi/search.pl?search_terms=${encodeURIComponent(
    q
  )}&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,brands,categories,image_url,image_front_url,nutriscore_grade,quantity`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as OpenEcosystemResponse;
  return (data.products ?? [])
    .map((item) => mapOpenEcosystemProduct(item, source))
    .filter((p): p is Product => Boolean(p));
}

/**
 * Searches real-time Walmart products FIRST via our secure backend proxy (/api/walmart/search)
 * in parallel with open public APIs as bonus/fallback coverage.
 */
export async function searchLiveCatalog(
  rawQuery: string,
  signal?: AbortSignal
): Promise<LiveSearchResult> {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) return { products: [], reviews: {} };

  const cached = searchCache.get(q);
  if (cached) return cached;

  const [walmartRes, dummyRes, fakeRes, platziRes, foodRes, beautyRes, generalRes] =
    await Promise.allSettled([
      queryWalmartProxy(q, signal),
      queryDummyJson(q, signal),
      queryFakeStore(q, signal),
      queryPlatzi(q, signal),
      queryOpenEcosystem(q, 'world.openfoodfacts.org', 'food', signal),
      queryOpenEcosystem(q, 'world.openbeautyfacts.org', 'beauty', signal),
      queryOpenEcosystem(q, 'world.openproductsfacts.org', 'general', signal),
    ]);

  if (signal?.aborted) return { products: [], reviews: {} };

  const products: Product[] = [];
  const seenIds = new Set<string>();
  const reviews: Record<string, ProductReview[]> = {};

  const pushUnique = (item: Product) => {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      products.push(item);
    }
  };

  // Real Walmart live results take top priority!
  if (walmartRes.status === 'fulfilled') {
    for (const p of walmartRes.value) pushUnique(p);
  }
  if (dummyRes.status === 'fulfilled') {
    for (const p of dummyRes.value.products) pushUnique(p);
    Object.assign(reviews, dummyRes.value.reviews);
  }
  if (fakeRes.status === 'fulfilled') {
    for (const p of fakeRes.value) pushUnique(p);
  }
  if (platziRes.status === 'fulfilled') {
    for (const p of platziRes.value) pushUnique(p);
  }
  if (beautyRes.status === 'fulfilled') {
    for (const p of beautyRes.value) pushUnique(p);
  }
  if (foodRes.status === 'fulfilled') {
    for (const p of foodRes.value) pushUnique(p);
  }
  if (generalRes.status === 'fulfilled') {
    for (const p of generalRes.value) pushUnique(p);
  }

  const result: LiveSearchResult = { products, reviews };
  if (products.length > 0) {
    searchCache.set(q, result);
  }
  return result;
}

/**
 * Loads featured live Walmart products (cached 12h server-side) alongside the full open catalog.
 */
export async function fetchTrendingLiveCatalog(): Promise<LiveSearchResult> {
  if (cachedBrowse) return cachedBrowse;
  try {
    const [walmartRes, dummyBatch1, dummyBatch2, fakeRes] = await Promise.allSettled([
      queryWalmartFeatured(),
      fetch('https://dummyjson.com/products?limit=100&skip=0').then(
        (r) => r.json() as Promise<DummyJsonSearchResponse>
      ),
      fetch('https://dummyjson.com/products?limit=100&skip=100').then(
        (r) => r.json() as Promise<DummyJsonSearchResponse>
      ),
      fetch('https://fakestoreapi.com/products').then(
        (r) => r.json() as Promise<FakeStoreProduct[]>
      ),
    ]);

    const products: Product[] = [];
    const seen = new Set<string>();
    const reviews: Record<string, ProductReview[]> = {};

    // Put real Walmart featured products first!
    if (walmartRes.status === 'fulfilled') {
      for (const p of walmartRes.value) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          products.push(p);
        }
      }
    }

    const addDummyBatch = (batch: PromiseSettledResult<DummyJsonSearchResponse>) => {
      if (batch.status !== 'fulfilled' || !batch.value?.products) return;
      for (const item of batch.value.products) {
        const mapped = mapDummyProduct(item);
        if (!seen.has(mapped.product.id)) {
          seen.add(mapped.product.id);
          products.push(mapped.product);
        }
        if (mapped.reviews.length > 0) {
          reviews[mapped.product.id] = mapped.reviews;
        }
      }
    };

    addDummyBatch(dummyBatch1);
    addDummyBatch(dummyBatch2);

    if (fakeRes.status === 'fulfilled' && Array.isArray(fakeRes.value)) {
      cachedFakeStore = fakeRes.value
        .map(mapFakeStoreProduct)
        .filter((p): p is Product => Boolean(p));
      for (const p of cachedFakeStore) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          products.push(p);
        }
      }
    }

    cachedBrowse = { products, reviews };
    return cachedBrowse;
  } catch {
    return { products: [], reviews: {} };
  }
}
