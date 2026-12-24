import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// In-memory cache saves monthly SerpApi quota (1-hour TTL for searches, 12-hour for featured)
interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

interface NormalizedWalmartProduct {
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

interface SerpApiWalmartOffer {
  offer_price?: number;
  min_price?: number;
  was_price?: number;
}

interface SerpApiWalmartResult {
  us_item_id?: string;
  product_id?: string;
  title?: string;
  description?: string;
  thumbnail?: string;
  rating?: number;
  reviews?: number;
  seller_name?: string;
  brand?: string;
  primary_offer?: SerpApiWalmartOffer;
  price_map?: { price?: number; was_price?: { price?: number } };
  out_of_stock?: boolean;
  fulfillment?: {
    shipping?: boolean;
    pickup?: boolean;
    delivery?: boolean;
    free_shipping?: boolean;
  };
  special_offer_text?: string[];
  flag?: string;
}

interface SerpApiWalmartResponse {
  organic_results?: SerpApiWalmartResult[];
  error?: string;
}

const MAX_CACHE_ENTRIES = 160;
const responseCache = new Map<string, CacheEntry<NormalizedWalmartProduct[]>>();

function getCached(key: string): NormalizedWalmartProduct[] | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key: string, data: NormalizedWalmartProduct[], ttlMs: number): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { expiresAt: Date.now() + ttlMs, data });
}

/**
 * Validates image URLs are strict HTTPS and upgrades Walmart CDN thumbnails
 * (default 180x180) to crisp 1000x1000 studio-resolution images.
 */
function upgradeWalmartImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname.endsWith('walmartimages.com')) {
      parsed.searchParams.set('odnHeight', '1000');
      parsed.searchParams.set('odnWidth', '1000');
      parsed.searchParams.set('odnBg', 'FFFFFF');
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function inferDepartment(title: string, query: string): string {
  const text = `${title} ${query}`.toLowerCase();
  if (/(iphone|samsung|phone|laptop|macbook|tablet|ipad|headphone|earbud|airpod|tv|television|monitor|camera|speaker|console|xbox|playstation|charger|cable|electronic|ssd|keyboard|mouse)/.test(text)) {
    return 'electronics';
  }
  if (/(watch|smartwatch|rolex|casio|seiko|apple watch|garmin)/.test(text)) {
    return 'watches';
  }
  if (/(shoe|sneaker|boot|sandal|heel|runner|nike|adidas|jordan|footwear|slipper)/.test(text)) {
    return 'footwear';
  }
  if (/(backpack|tote|handbag|purse|luggage|suitcase|duffel|bag|wallet)/.test(text)) {
    return 'bags';
  }
  if (/(jacket|coat|puffer|parka|windbreaker|trench|blazer)/.test(text)) {
    return 'outerwear';
  }
  if (/(shirt|t-shirt|hoodie|sweater|dress|jeans|pants|shorts|jacket|apparel|clothing|sock)/.test(text)) {
    return 'apparel';
  }
  if (/(sofa|chair|desk|table|bed|mattress|lamp|coffee|kitchen|blender|air fryer|vacuum|toaster|microwave|grocery|food|snack|cereal|drink|milk|chocolate|furniture|pillow|blanket|towel|pan|pot)/.test(text)) {
    return 'home';
  }
  return 'accessories';
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .trim();
}

const ACCESSORY_REGEX =
  /\b(case|cover|shell|bumper|sleeve|pouch|holster|screen protector|tempered glass|film|lens protector|charger|charging|cable|cord|adapter|plug|usb|magsafe|mount|holder|stand|dock|tripod|strap|band|skin|decal|sticker|battery pack|power bank|card holder|wallet|ear tip|replacement|repair|parts|screen replacement|lcd|digitizer|tool|box only|empty box|sim card|dummy|toy|model)\b/i;

const CARRIER_FINANCE_REGEX =
  /(\/mo\b|per month|monthly|installment|financing|a month|mo\.?\s+for|with activation|24[- ]?mo|36[- ]?mo|down payment)/i;

const CARRIER_NAME_REGEX =
  /\b(verizon|at&t|t-mobile|boost mobile|cricket|metro by t-mobile|xfinity|spectrum|straight talk|total wireless|tracfone|mint mobile|us cellular)\b/i;

function getFlagshipMinRetailPrice(title: string): number | null {
  if (ACCESSORY_REGEX.test(title)) return null;
  const t = title.toLowerCase();

  // Smartphones (tiered realistically by generation)
  if (/\biphone\s*(1[5-9]|20)\b/.test(t) && /\b(pro\s*max|pro|ultra)\b/.test(t)) return 550;
  if (/\biphone\s*(1[5-9]|20)\b/.test(t)) return 350;
  if (/\biphone\s*(1[3-4])\b/.test(t)) return 190;
  if (/\biphone\s*(1[1-2])\b/.test(t)) return 120;
  if (/\bgalaxy\s*s2[3-6]\s*(ultra|plus|\+)?\b/.test(t)) return 300;
  if (/\bgalaxy\s*(z\s*fold|z\s*flip)\b/.test(t)) return 280;
  if (/\bpixel\s*(8|9|10)\b/.test(t)) return 220;

  // Laptops / Tablets / Consoles / Flagship Wearables
  if (/\bmacbook\s*(pro|air)\b/.test(t)) return 380;
  if (/\bipad\s*(pro|air)\b/.test(t)) return 240;
  if (/\b(playstation\s*5|ps5|xbox\s*series\s*x)\b/.test(t)) return 280;
  if (/\bapple\s*watch\s*(ultra|series\s*(8|9|10|11))\b/.test(t)) return 150;

  return null;
}

function normalizeWalmartItems(
  items: SerpApiWalmartResult[],
  query: string
): NormalizedWalmartProduct[] {
  const normalized: NormalizedWalmartProduct[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    const rawId = item.us_item_id || item.product_id;
    const title = item.title ? decodeHtmlEntities(item.title) : '';
    const image = upgradeWalmartImageUrl(item.thumbnail);
    const offerPrice =
      typeof item.primary_offer?.offer_price === 'number'
        ? item.primary_offer.offer_price
        : typeof item.price_map?.price === 'number'
        ? item.price_map.price
        : 0;

    if (!rawId || !title || !image || offerPrice <= 0) continue;
    const id = `wm-${rawId}`;
    if (seen.has(id)) continue;

    const rawWas =
      typeof item.primary_offer?.was_price === 'number'
        ? item.primary_offer.was_price
        : typeof item.price_map?.was_price?.price === 'number'
        ? item.price_map.was_price.price
        : undefined;

    const flagText = decodeHtmlEntities(
      `${item.flag ?? ''} ${(item.special_offer_text ?? []).join(' ')}`
    ).toLowerCase();

    const sellerName = decodeHtmlEntities(item.seller_name?.trim() || 'Walmart.com');
    const brandName = decodeHtmlEntities(item.brand?.trim() || sellerName);
    const deviceFloor = getFlagshipMinRetailPrice(title);
    const isAccessory = ACCESSORY_REGEX.test(title);
    const isCarrierListing = CARRIER_NAME_REGEX.test(`${title} ${sellerName}`);

    // Detect Walmart carrier monthly installment prices (e.g., $12.25/mo or $33.31/mo vs $1,249 full retail)
    const isExtremeMarkdown =
      !isAccessory && typeof rawWas === 'number' && rawWas >= 150 && offerPrice < rawWas * 0.28;
    const isMonthlyKeyword = CARRIER_FINANCE_REGEX.test(`${flagText} ${title}`);
    const isCarrierLowball =
      deviceFloor !== null && (isCarrierListing || offerPrice < deviceFloor * 0.5) && offerPrice < deviceFloor;

    let price = Math.max(0.01, Math.round(offerPrice * 100) / 100);
    let originalPrice: number | undefined =
      rawWas && rawWas > price ? Math.round(rawWas * 100) / 100 : undefined;
    let priceNote: string | undefined;

    if (isExtremeMarkdown || isMonthlyKeyword || isCarrierLowball) {
      if (typeof rawWas === 'number' && rawWas >= (deviceFloor ?? 120)) {
        // Use true full retail price instead of the monthly carrier installment amount
        price = Math.round(rawWas * 100) / 100;
        originalPrice = undefined;
        priceNote = 'Full retail price';
      } else if (deviceFloor !== null && price < deviceFloor * 0.65) {
        // Skip misleading monthly-only/low-value listings with no verified full retail price
        continue;
      }
    }

    seen.add(id);

    const isRollback =
      !priceNote && (flagText.includes('rollback') || Boolean(originalPrice && originalPrice > price));
    const isFlashDeal =
      !priceNote &&
      (flagText.includes('flash') || flagText.includes('clearance') || flagText.includes('save'));

    const rating =
      typeof item.rating === 'number' && item.rating > 0
        ? Math.round(Math.min(5, item.rating) * 10) / 10
        : 4.5;
    const reviewCount =
      typeof item.reviews === 'number' && item.reviews >= 0
        ? Math.round(item.reviews)
        : 0;

    const freeShip = item.fulfillment?.free_shipping !== false;
    const deliveryText = freeShip
      ? 'Free shipping via Walmart'
      : 'Fast shipping available';
    const pickupText = item.fulfillment?.pickup
      ? 'Free pickup today'
      : 'Online delivery';

    const cleanDesc = item.description ? decodeHtmlEntities(item.description) : '';

    normalized.push({
      id,
      usItemId: item.us_item_id || rawId,
      productId: item.product_id || rawId,
      title,
      description:
        cleanDesc ||
        `${title} — real-time product listing retrieved via Walmart search (Sold by ${sellerName}).`,
      price,
      originalPrice,
      rating,
      reviewCount,
      image,
      sellerName,
      brand: brandName,
      category: inferDepartment(title, query),
      inStock: item.out_of_stock !== true,
      isRollback,
      isFlashDeal,
      deliveryText,
      pickupText,
      ...(priceNote ? { priceNote } : {}),
    });
  }

  return normalized;
}

async function fetchWalmartFromSerpApi(
  query: string,
  ttlMs: number
): Promise<NormalizedWalmartProduct[]> {
  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_KEY');
  }

  const cacheKey = `wm::${query.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url = new URL('https://serpapi.com/search.json');
  url.searchParams.set('engine', 'walmart');
  url.searchParams.set('query', query);
  url.searchParams.set('ps', '24');
  url.searchParams.set('api_key', apiKey);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    const json = (await res.json()) as SerpApiWalmartResponse;

    if (!res.ok || json.error) {
      const errMsg = res.status === 401 || res.status === 403 ? 'INVALID_KEY' : res.status === 429 ? 'RATE_LIMIT' : 'UPSTREAM_ERROR';
      throw new Error(errMsg);
    }

    const items = normalizeWalmartItems(json.organic_results ?? [], query);
    setCached(cacheKey, items, ttlMs);
    return items;
  } finally {
    clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Status check (never leaks the API key)
  app.get('/api/walmart/status', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(process.env.SERPAPI_API_KEY?.trim()),
      provider: 'walmart',
    });
  });

  // Live Walmart product search proxy
  app.get('/api/walmart/search', async (req: Request, res: Response) => {
    const rawQ = req.query.q;
    if (typeof rawQ !== 'string') {
      res.status(400).json({ error: 'Search query parameter "q" is required.' });
      return;
    }

    const query = rawQ.trim();
    if (query.length < 2 || query.length > 120) {
      res.status(400).json({ error: 'Search query must be between 2 and 120 characters.' });
      return;
    }

    try {
      const products = await fetchWalmartFromSerpApi(query, 60 * 60 * 1000);
      res.json({ query, count: products.length, products });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UPSTREAM_ERROR';
      if (code === 'MISSING_KEY') {
        res.status(503).json({
          error: 'Walmart API key is not configured on the server yet.',
          configured: false,
        });
        return;
      }
      if (code === 'INVALID_KEY') {
        res.status(401).json({
          error: 'The configured SERPAPI_API_KEY was rejected. Please verify it in Secrets.',
        });
        return;
      }
      if (code === 'RATE_LIMIT') {
        res.status(429).json({
          error: 'Monthly Walmart search quota reached. Showing cached & public catalog items.',
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to reach Walmart live search right now.',
      });
    }
  });

  // One heavily cached featured Walmart showcase (12h TTL so it barely uses quota)
  app.get('/api/walmart/featured', async (_req: Request, res: Response) => {
    try {
      const products = await fetchWalmartFromSerpApi('top trending deals electronics home', 12 * 60 * 60 * 1000);
      res.json({ count: products.length, products });
    } catch {
      res.json({ count: 0, products: [] });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // HMR is disabled in this preview environment: preserve Vite's style/module helpers
    // (updateStyle, removeStyle, injectQuery, createHotContext) while skipping the
    // failing WebSocket connection attempt to port 24678.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled */'
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
