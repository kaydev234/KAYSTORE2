import { Product, ProductCategory } from '../types/store';

export interface SearchHit {
  product: Product;
  score: number;
  matchedFields: string[];
}

export const TRENDING_SEARCHES = [
  'Phone',
  'Laptop',
  'Perfume',
  'Sofa',
  'Earbuds',
  'Mascara',
  'Watch',
  'Leather tote',
  'Sneakers',
  'Chair',
];

/** Everyday retail synonyms so predictive search feels smart and forgiving */
const SYNONYMS: Record<string, string[]> = {
  // Tech & Electronics
  phone: ['smartphone', 'mobile', '5g', 'nova', 'cell'],
  phones: ['smartphone', 'mobile', '5g', 'nova', 'cell'],
  mobile: ['smartphone', 'phone', '5g'],
  cell: ['smartphone', 'phone', '5g'],
  iphone: ['smartphone', 'phone', '5g', 'nova'],
  android: ['smartphone', 'phone', '5g', 'nova'],
  smartphone: ['phone', '5g', 'nova'],
  laptop: ['ultrabook', 'notebook', 'computer', 'zenbook', 'aero'],
  laptops: ['ultrabook', 'notebook', 'computer', 'zenbook', 'aero'],
  pc: ['laptop', 'ultrabook', 'computer'],
  computer: ['laptop', 'ultrabook', 'notebook'],
  macbook: ['laptop', 'ultrabook', 'notebook'],
  notebook: ['laptop', 'ultrabook'],
  earbuds: ['wireless', 'anc', 'pulse', 'audio', 'earphone'],
  earphones: ['earbuds', 'headphones', 'audio'],
  airpods: ['earbuds', 'wireless', 'anc'],
  buds: ['earbuds', 'wireless', 'anc'],
  headphone: ['headphones', 'over-ear', 'studio', 'audio'],
  headphones: ['over-ear', 'studio', 'audio', 'wireless'],
  headset: ['headphones', 'earbuds', 'audio'],
  audio: ['headphones', 'earbuds', 'wireless', 'anc'],
  music: ['headphones', 'earbuds', 'wireless'],
  smartwatch: ['watch', 'series', 'gps', 'fitness', 'wearable'],
  wearable: ['smartwatch', 'watch', 'fitness'],
  fitness: ['smartwatch', 'trail', 'runner'],
  // Home & Kitchen
  coffee: ['espresso', 'barista', 'coffee maker', 'appliance', 'brew'],
  espresso: ['coffee', 'barista', 'coffee maker', 'kitchen'],
  appliance: ['coffee', 'espresso', 'kitchen'],
  kitchen: ['coffee', 'espresso', 'barista', 'home'],
  home: ['coffee', 'espresso', 'kitchen', 'appliance'],
  // Fashion & Carry
  shoe: ['sneaker', 'runner', 'boot', 'chelsea', 'footwear'],
  shoes: ['sneaker', 'runner', 'boot', 'chelsea', 'footwear'],
  kicks: ['sneaker', 'runner', 'footwear'],
  trainers: ['sneaker', 'runner', 'footwear'],
  coat: ['jacket', 'overcoat', 'puffer', 'parka', 'shell', 'outerwear'],
  coats: ['jacket', 'overcoat', 'puffer', 'parka', 'shell', 'outerwear'],
  pants: ['trousers', 'cargo', 'chino'],
  trouser: ['trousers', 'cargo'],
  jeans: ['trousers', 'cargo'],
  sweater: ['cashmere', 'turtleneck', 'knit', 'pullover'],
  jumper: ['cashmere', 'turtleneck', 'knit', 'pullover'],
  sweatshirt: ['hoodie', 'pullover'],
  shirt: ['t-shirt', 'tee', 'overshirt', 'crewneck'],
  tee: ['t-shirt', 'crewneck', 'cotton'],
  tshirt: ['t-shirt', 'crewneck', 'cotton'],
  purse: ['tote', 'crossbody', 'sling', 'handbag', 'bag'],
  luggage: ['weekender', 'duffle', 'carry-on', 'backpack', 'travel'],
  hat: ['beanie', 'wool'],
  cap: ['beanie'],
  glasses: ['sunglasses', 'polarized', 'eyewear', 'uv400'],
  shades: ['sunglasses', 'polarized', 'eyewear'],
  watch: ['chronograph', 'chrono', 'titanium', 'sapphire', 'smartwatch'],
  sale: ['rollback', 'flash deal', 'clearance', 'discount'],
  deal: ['rollback', 'flash deal', 'clearance'],
  deals: ['rollback', 'flash deal', 'clearance'],
  cheap: ['under', 'clearance', 'rollback'],
  gift: ['set', 'wallet', 'belt', 'scarf', 'watch', 'earbuds'],
};

function expandToken(token: string): string[] {
  const extras = SYNONYMS[token];
  return extras ? [token, ...extras] : [token];
}

export function matchesCategory(product: Product, category: ProductCategory): boolean {
  if (category === 'all') return true;
  if (category === 'watches') {
    return (
      product.id.includes('chrono') ||
      product.name.toLowerCase().includes('watch')
    );
  }
  return product.category === category;
}

export function searchProducts(
  products: Product[],
  rawQuery: string,
  category: ProductCategory = 'all'
): SearchHit[] {
  const query = rawQuery.trim().toLowerCase();
  const pool =
    category === 'all'
      ? products
      : products.filter((p) => matchesCategory(p, category));

  if (!query) {
    return pool.map((product) => ({
      product,
      score: product.featured ? 2 : 1,
      matchedFields: [],
    }));
  }

  const tokens = query
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9$€-]/g, ''))
    .filter(Boolean);

  if (tokens.length === 0) return [];

  const hits: SearchHit[] = [];

  for (const product of pool) {
    const name = product.name.toLowerCase();
    const dept = product.categoryLabel.toLowerCase();
    const brand = (product.brand ?? '').toLowerCase();
    const sku = product.sku.toLowerCase();
    const subtitle = product.subtitle.toLowerCase();
    const material = product.material.toLowerCase();
    const desc = product.description.toLowerCase();
    const deal = (product.dealTag ?? '').toLowerCase();
    const colors = product.colorways.map((c) => c.name.toLowerCase()).join(' ');
    const sizes = product.sizes.join(' ').toLowerCase();
    const keywords = (product.keywords ?? []).join(' ').toLowerCase();
    const highlights = product.highlights.join(' ').toLowerCase();
    const origin = product.origin.toLowerCase();

    let totalScore = 0;
    const matchedFields = new Set<string>();
    let allTokensMatched = true;

    // Exact phrase bonus
    if (name.includes(query)) {
      totalScore += 40;
      matchedFields.add('Name');
    } else if (dept.includes(query)) {
      totalScore += 28;
      matchedFields.add('Department');
    } else if (sku === query) {
      totalScore += 60;
      matchedFields.add('SKU');
    }

    for (const rawToken of tokens) {
      const candidates = expandToken(rawToken);
      let tokenScore = 0;

      for (const term of candidates) {
        const isExact = term === rawToken;
        const mult = isExact ? 1 : 0.65;

        if (name.startsWith(term) || name.includes(` ${term}`)) {
          tokenScore = Math.max(tokenScore, 24 * mult);
          matchedFields.add('Name');
        } else if (name.includes(term)) {
          tokenScore = Math.max(tokenScore, 18 * mult);
          matchedFields.add('Name');
        }
        if (dept.includes(term)) {
          tokenScore = Math.max(tokenScore, 16 * mult);
          matchedFields.add('Department');
        }
        if (keywords.includes(term)) {
          tokenScore = Math.max(tokenScore, 15 * mult);
          matchedFields.add('Keyword');
        }
        if (brand.includes(term)) {
          tokenScore = Math.max(tokenScore, 12 * mult);
          matchedFields.add('Brand');
        }
        if (sku.includes(term)) {
          tokenScore = Math.max(tokenScore, 25 * mult);
          matchedFields.add('SKU');
        }
        if (deal.includes(term) || (rawToken === 'sale' && product.originalPrice)) {
          tokenScore = Math.max(tokenScore, 12 * mult);
          matchedFields.add('Deal');
        }
        if (colors.includes(term)) {
          tokenScore = Math.max(tokenScore, 11 * mult);
          matchedFields.add('Color');
        }
        if (material.includes(term) || subtitle.includes(term)) {
          tokenScore = Math.max(tokenScore, 10 * mult);
          matchedFields.add('Details');
        }
        if (sizes.includes(term)) {
          tokenScore = Math.max(tokenScore, 9 * mult);
          matchedFields.add('Size');
        }
        if (desc.includes(term) || highlights.includes(term) || origin.includes(term)) {
          tokenScore = Math.max(tokenScore, 7 * mult);
          matchedFields.add('Description');
        }
      }

      if (tokenScore === 0) {
        allTokensMatched = false;
        break;
      }
      totalScore += tokenScore;
    }

    if (allTokensMatched && totalScore > 0) {
      // Gentle boost for best sellers / deals / top rated
      totalScore += product.featured ? 2 : 0;
      totalScore += product.rating >= 4.8 ? 1.5 : 0;
      hits.push({
        product,
        score: totalScore,
        matchedFields: Array.from(matchedFields).slice(0, 2),
      });
    }
  }

  hits.sort((a, b) => b.score - a.score || b.product.reviewCount - a.product.reviewCount);
  return hits;
}

/** Split text into plain & highlighted chunks for predictive dropdown highlighting */
export function splitHighlightParts(
  text: string,
  query: string
): Array<{ text: string; match: boolean }> {
  const trimmed = query.trim();
  if (!trimmed) return [{ text, match: false }];

  const tokens = trimmed
    .split(/\s+/)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter(Boolean);

  if (tokens.length === 0) return [{ text, match: false }];
  const regex = new RegExp(`(${tokens.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      match: tokens.some((t) => new RegExp(`^${t}$`, 'i').test(part)),
    }));
}
