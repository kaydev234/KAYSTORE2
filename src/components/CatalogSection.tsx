import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Briefcase,
  Coffee,
  Footprints,
  Glasses,
  LayoutGrid,
  Loader2,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  Star,
  Tag,
  Watch,
  Wind,
  X,
} from 'lucide-react';
import { formatPrice, getSavings } from '../data/catalog';
import { Product, ProductCategory } from '../types/store';
import { matchesCategory, searchProducts } from '../utils/search';
import { ProductCard } from './ProductCard';

const SIDEBAR_DEPARTMENTS: Array<{
  id: ProductCategory;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'all', label: 'All Departments', icon: LayoutGrid },
  { id: 'electronics', label: 'Electronics', icon: Smartphone },
  { id: 'home', label: 'Home & Kitchen', icon: Coffee },
  { id: 'footwear', label: 'Footwear', icon: Footprints },
  { id: 'apparel', label: 'Apparel', icon: Shirt },
  { id: 'bags', label: 'Bags', icon: Briefcase },
  { id: 'watches', label: 'Watches', icon: Watch },
  { id: 'outerwear', label: 'Outerwear', icon: Wind },
  { id: 'accessories', label: 'All Accessories', icon: Glasses },
];

interface CatalogSectionProps {
  products: Product[];
  selectedCategory: ProductCategory;
  searchQuery: string;
  isSearchingLive?: boolean;
  dealsOnlyMode?: boolean;
  heading: string;
  subheading?: string;
  wishlistIds: string[];
  compareIds?: string[];
  getProductCartQty: (productId: string) => number;
  getTotalAvailableStock: (product: Product) => number;
  onSelectCategory: (cat: ProductCategory) => void;
  onClearSearch: () => void;
  onSelectProduct: (productId: string) => void;
  onQuickView?: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onQuickDecrement: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onToggleCompare?: (product: Product) => void;
}

type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'savings';

const PRICE_PRESETS: Array<{ id: string; label: string; min: number; max: number | null }> = [
  { id: 'all', label: 'Any', min: 0, max: null },
  { id: 'under-75', label: '< $75', min: 0, max: 75 },
  { id: '75-150', label: '$75–$150', min: 75, max: 150 },
  { id: '150-350', label: '$150–$350', min: 150, max: 350 },
  { id: '350-plus', label: '$350+', min: 350, max: null },
];

export function CatalogSection({
  products,
  selectedCategory,
  searchQuery,
  isSearchingLive = false,
  dealsOnlyMode = false,
  heading,
  subheading,
  wishlistIds,
  compareIds = [],
  getProductCartQty,
  getTotalAvailableStock,
  onSelectCategory,
  onClearSearch,
  onSelectProduct,
  onQuickView,
  onQuickAdd,
  onQuickDecrement,
  onToggleWishlist,
  onToggleCompare,
}: CatalogSectionProps) {
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [dealsToggle, setDealsToggle] = useState(dealsOnlyMode);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Dynamic price ceiling computed from active product set so slider always spans real prices
  const priceBounds = useMemo(() => {
    const prices = products.map((p) => p.price).filter((n) => Number.isFinite(n) && n > 0);
    const highest = prices.length > 0 ? Math.max(...prices) : 1000;
    const roundedMax = Math.max(100, Math.ceil(highest / 50) * 50);
    return { min: 0, max: roundedMax, step: roundedMax > 600 ? 10 : 5 };
  }, [products]);

  const [priceMin, setPriceMin] = useState<number>(0);
  const [priceMax, setPriceMax] = useState<number | null>(null);

  const effectivePriceMax = priceMax === null ? priceBounds.max : Math.min(priceMax, priceBounds.max);
  const effectivePriceMin = Math.max(priceBounds.min, Math.min(priceMin, effectivePriceMax));
  const isPriceFiltered = effectivePriceMin > priceBounds.min || (priceMax !== null && effectivePriceMax < priceBounds.max);

  // Keep custom upper bound inside new ceiling if catalog shrinks
  useEffect(() => {
    if (priceMax !== null && priceMax > priceBounds.max) {
      setPriceMax(priceBounds.max);
    }
    if (priceMin > priceBounds.max) {
      setPriceMin(0);
    }
  }, [priceBounds.max, priceMax, priceMin]);

  const effectiveDealsOnly = dealsOnlyMode || dealsToggle;

  const filteredProducts = useMemo(() => {
    const scoredHits = searchProducts(products, searchQuery, selectedCategory);

    const list = scoredHits
      .map((hit) => hit.product)
      .filter((p) => {
        if (effectiveDealsOnly && !p.isDeal && !p.originalPrice) return false;
        if (inStockOnly && getTotalAvailableStock(p) <= 0) return false;
        if (minRating > 0 && p.rating < minRating) return false;
        if (p.price < effectivePriceMin) return false;
        if (p.price > effectivePriceMax) return false;
        return true;
      });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating')
      return [...list].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    if (sortBy === 'savings')
      return [...list].sort((a, b) => getSavings(b) - getSavings(a));
    if (searchQuery.trim()) return list; // keep relevance order from searchProducts
    return [...list].sort(
      (a, b) => Number(b.featured) - Number(a.featured) || getSavings(b) - getSavings(a)
    );
  }, [
    products,
    selectedCategory,
    searchQuery,
    effectiveDealsOnly,
    inStockOnly,
    minRating,
    effectivePriceMin,
    effectivePriceMax,
    sortBy,
    getTotalAvailableStock,
  ]);

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (isPriceFiltered ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (!dealsOnlyMode && dealsToggle ? 1 : 0);

  const handleResetPrice = () => {
    setPriceMin(priceBounds.min);
    setPriceMax(null);
  };

  const handleClearAllFilters = () => {
    onSelectCategory('all');
    handleResetPrice();
    setMinRating(0);
    setInStockOnly(false);
    setDealsToggle(false);
    if (searchQuery) onClearSearch();
  };

  const minPercent =
    priceBounds.max > priceBounds.min
      ? ((effectivePriceMin - priceBounds.min) / (priceBounds.max - priceBounds.min)) * 100
      : 0;
  const maxPercent =
    priceBounds.max > priceBounds.min
      ? ((effectivePriceMax - priceBounds.min) / (priceBounds.max - priceBounds.min)) * 100
      : 100;

  const renderFilterControls = () => (
    <div className="space-y-6 text-sm">
      {/* Dedicated Department Filter */}
      <div>
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1D2433] mb-2.5">
          Department
        </h3>
        <ul className="space-y-1">
          {SIDEBAR_DEPARTMENTS.map((dept) => {
            const Icon = dept.icon;
            const count = products.filter((p) => matchesCategory(p, dept.id)).length;
            const active = selectedCategory === dept.id;
            return (
              <li key={dept.id}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(dept.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                    active
                      ? 'bg-[#0071CE] text-white font-bold shadow-xs'
                      : 'text-[#1D2433] hover:bg-[#F2F4F7] font-semibold'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon
                      className={`w-3.5 h-3.5 ${active ? 'text-[#FFC220]' : 'text-[#0071CE]'}`}
                      aria-hidden="true"
                    />
                    <span>{dept.label}</span>
                  </span>
                  <span
                    className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F2F4F7] text-[#5A6478]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Dual-Handle Price Range Slider */}
      <div className="pt-5 border-t border-[#DDE2EA] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1D2433]">
            Price Range
          </h3>
          {isPriceFiltered && (
            <button
              type="button"
              onClick={handleResetPrice}
              className="text-[11px] font-bold text-[#0071CE] hover:underline"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs font-extrabold text-[#1D2433] tabular-nums">
          <span>{formatPrice(effectivePriceMin)}</span>
          <span className="text-[11px] font-semibold text-[#5A6478]">to</span>
          <span>
            {formatPrice(effectivePriceMax)}
            {effectivePriceMax >= priceBounds.max ? '+' : ''}
          </span>
        </div>

        {/* Overlapping Dual Slider Track */}
        <div className="relative h-6 flex items-center">
          <div className="absolute inset-x-0 h-1.5 rounded-full bg-[#DDE2EA]" aria-hidden="true" />
          <div
            className="absolute h-1.5 rounded-full bg-[#0071CE]"
            style={{
              left: `${minPercent}%`,
              width: `${Math.max(0, maxPercent - minPercent)}%`,
            }}
            aria-hidden="true"
          />
          <input
            type="range"
            min={priceBounds.min}
            max={priceBounds.max}
            step={priceBounds.step}
            value={effectivePriceMin}
            onChange={(e) => {
              const next = Math.min(Number(e.target.value), effectivePriceMax - priceBounds.step);
              setPriceMin(Math.max(priceBounds.min, next));
            }}
            aria-label="Minimum price"
            className="price-range-slider absolute inset-0 w-full z-20"
          />
          <input
            type="range"
            min={priceBounds.min}
            max={priceBounds.max}
            step={priceBounds.step}
            value={effectivePriceMax}
            onChange={(e) => {
              const next = Math.max(Number(e.target.value), effectivePriceMin + priceBounds.step);
              setPriceMax(next >= priceBounds.max ? null : next);
            }}
            aria-label="Maximum price"
            className="price-range-slider absolute inset-0 w-full z-30"
          />
        </div>

        {/* Exact Min / Max Inputs */}
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="sr-only">Minimum price in dollars</span>
            <div className="flex items-center h-8 px-2 rounded-lg border border-[#DDE2EA] bg-[#F8FAFD] focus-within:bg-white focus-within:border-[#0071CE]">
              <span className="text-[11px] font-bold text-[#5A6478] mr-1">$</span>
              <input
                type="number"
                min={priceBounds.min}
                max={effectivePriceMax}
                value={effectivePriceMin}
                onChange={(e) => {
                  const val = Math.max(priceBounds.min, Math.min(Number(e.target.value) || 0, effectivePriceMax));
                  setPriceMin(val);
                }}
                placeholder="Min"
                className="w-full min-w-0 bg-transparent text-xs font-bold text-[#1D2433] tabular-nums focus:outline-none"
              />
            </div>
          </label>
          <label className="block">
            <span className="sr-only">Maximum price in dollars</span>
            <div className="flex items-center h-8 px-2 rounded-lg border border-[#DDE2EA] bg-[#F8FAFD] focus-within:bg-white focus-within:border-[#0071CE]">
              <span className="text-[11px] font-bold text-[#5A6478] mr-1">$</span>
              <input
                type="number"
                min={effectivePriceMin}
                max={priceBounds.max}
                value={effectivePriceMax}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  if (!Number.isFinite(raw) || raw >= priceBounds.max) {
                    setPriceMax(null);
                  } else {
                    setPriceMax(Math.max(effectivePriceMin, raw));
                  }
                }}
                placeholder="Max"
                className="w-full min-w-0 bg-transparent text-xs font-bold text-[#1D2433] tabular-nums focus:outline-none"
              />
            </div>
          </label>
        </div>

        {/* Quick Preset Chips */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {PRICE_PRESETS.map((preset) => {
            const presetMax = preset.max === null ? priceBounds.max : Math.min(preset.max, priceBounds.max);
            const active =
              preset.id === 'all'
                ? !isPriceFiltered
                : effectivePriceMin === preset.min &&
                  (preset.max === null ? priceMax === null : effectivePriceMax === presetMax);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setPriceMin(Math.min(preset.min, priceBounds.max));
                  setPriceMax(preset.max === null ? null : Math.min(preset.max, priceBounds.max));
                }}
                aria-pressed={active}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                  active
                    ? 'bg-[#0071CE] border-[#0071CE] text-white'
                    : 'bg-white border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE] hover:text-[#0071CE]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Rating */}
      <div className="pt-5 border-t border-[#DDE2EA]">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1D2433] mb-2.5">
          Customer Rating
        </h3>
        <div className="space-y-1.5">
          {[
            { value: 0, label: 'All ratings' },
            { value: 4.8, label: '4.8 & up' },
            { value: 4.5, label: '4.5 & up' },
          ].map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 text-xs text-[#1D2433] cursor-pointer py-0.5"
            >
              <input
                type="radio"
                name="rating-filter"
                checked={minRating === opt.value}
                onChange={() => setMinRating(opt.value)}
                className="accent-[#0071CE]"
              />
              {opt.value > 0 && (
                <Star className="w-3.5 h-3.5 text-[#FFC220] fill-[#FFC220]" aria-hidden="true" />
              )}
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability & Deals */}
      <div className="pt-5 border-t border-[#DDE2EA] space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1D2433]">
          Offers &amp; Stock
        </h3>
        {!dealsOnlyMode && (
          <label className="flex items-center gap-2.5 text-xs text-[#1D2433] cursor-pointer">
            <input
              type="checkbox"
              checked={dealsToggle}
              onChange={(e) => setDealsToggle(e.target.checked)}
              className="accent-[#0071CE] rounded"
            />
            <span>Rollbacks &amp; Flash Deals only</span>
          </label>
        )}
        <label className="flex items-center gap-2.5 text-xs text-[#1D2433] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-[#0071CE] rounded"
          />
          <span>In stock only</span>
        </label>
      </div>

      {(activeFilterCount > 0 || searchQuery) && (
        <button
          type="button"
          onClick={handleClearAllFilters}
          className="w-full py-2 px-3 rounded-full border border-[#DDE2EA] text-xs font-bold text-[#1D2433] hover:bg-[#F2F4F7] transition-colors"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <section
      id="catalog-section"
      aria-label={heading}
      className="max-w-[1440px] mx-auto px-4 md:px-6 py-6"
    >
      {/* Top Toolbar */}
      <div className="bg-white rounded-xl border border-[#DDE2EA] px-4 md:px-5 py-4 mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-display text-xl md:text-2xl font-extrabold text-[#1D2433] tracking-tight">
              {heading}
            </h2>
            <span className="text-xs font-semibold text-[#5A6478] tabular-nums">
              ({filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'})
            </span>
          </div>
          {subheading && (
            <p className="text-xs text-[#5A6478] mt-0.5">{subheading}</p>
          )}
          {searchQuery && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF4FC] text-[#004C91] text-xs font-semibold">
                <span>Results for &ldquo;{searchQuery}&rdquo;</span>
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="p-0.5 hover:text-[#1D2433]"
                  aria-label="Clear search query"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {isSearchingLive && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071CE]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Searching global catalog...</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((o) => !o)}
            className="lg:hidden inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#DDE2EA] bg-white text-xs font-bold text-[#1D2433] hover:bg-[#F2F4F7]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          <label className="inline-flex items-center gap-2 text-xs text-[#5A6478] font-semibold">
            <span className="hidden sm:inline">Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-9 pl-3 pr-8 rounded-full border border-[#DDE2EA] bg-white text-xs font-bold text-[#1D2433] focus:outline-none focus:ring-2 focus:ring-[#0071CE]"
            >
              <option value="relevance">Best match</option>
              <option value="savings">Biggest savings</option>
              <option value="rating">Top rated</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      {/* Horizontal Quick-Filter Category + Instant Price & Rating Sort Pills */}
      <div
        role="region"
        aria-label="Quick category, price, and rating filters"
        className="mb-5 bg-white rounded-xl border border-[#DDE2EA] px-3.5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        {/* Instant Sort & Rating Pills */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSortBy(sortBy === 'price-asc' ? 'relevance' : 'price-asc')}
            aria-pressed={sortBy === 'price-asc'}
            className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
              sortBy === 'price-asc'
                ? 'bg-[#0071CE] border-[#0071CE] text-white shadow-xs'
                : 'bg-[#F8FAFD] border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE] hover:text-[#0071CE]'
            }`}
          >
            <ArrowUpNarrowWide className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Price: Low</span>
          </button>

          <button
            type="button"
            onClick={() => setSortBy(sortBy === 'price-desc' ? 'relevance' : 'price-desc')}
            aria-pressed={sortBy === 'price-desc'}
            className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
              sortBy === 'price-desc'
                ? 'bg-[#0071CE] border-[#0071CE] text-white shadow-xs'
                : 'bg-[#F8FAFD] border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE] hover:text-[#0071CE]'
            }`}
          >
            <ArrowDownWideNarrow className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Price: High</span>
          </button>

          <button
            type="button"
            onClick={() => setSortBy(sortBy === 'rating' ? 'relevance' : 'rating')}
            aria-pressed={sortBy === 'rating'}
            className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
              sortBy === 'rating'
                ? 'bg-[#0071CE] border-[#0071CE] text-white shadow-xs'
                : 'bg-[#F8FAFD] border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE] hover:text-[#0071CE]'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                sortBy === 'rating' ? 'text-[#FFC220] fill-[#FFC220]' : 'text-[#F59E0B] fill-[#F59E0B]'
              }`}
              aria-hidden="true"
            />
            <span>Top Rated</span>
          </button>

          <button
            type="button"
            onClick={() => setMinRating(minRating === 4.5 ? 0 : 4.5)}
            aria-pressed={minRating === 4.5}
            className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1 border whitespace-nowrap transition-colors ${
              minRating === 4.5
                ? 'bg-[#FFC220] border-[#FFC220] text-[#1D2433]'
                : 'bg-[#F8FAFD] border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE]'
            }`}
          >
            <span>4.5★+</span>
          </button>

          <button
            type="button"
            onClick={() => setSortBy(sortBy === 'savings' ? 'relevance' : 'savings')}
            aria-pressed={sortBy === 'savings'}
            className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
              sortBy === 'savings'
                ? 'bg-[#0E7B3F] border-[#0E7B3F] text-white'
                : 'bg-[#F8FAFD] border-[#DDE2EA] text-[#1D2433] hover:border-[#0E7B3F] hover:text-[#0E7B3F]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Biggest Savings</span>
          </button>
        </div>

        <div className="h-5 w-px bg-[#DDE2EA] shrink-0 mx-0.5" aria-hidden="true" />

        {/* Quick Category Pills */}
        <div className="flex items-center gap-1.5 shrink-0">
          {SIDEBAR_DEPARTMENTS.map((dept) => {
            const active = selectedCategory === dept.id;
            const count = products.filter((p) => matchesCategory(p, dept.id)).length;
            return (
              <button
                key={`pill-${dept.id}`}
                type="button"
                onClick={() => onSelectCategory(dept.id)}
                aria-pressed={active}
                className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1D2433] border-[#1D2433] text-white'
                    : 'bg-white border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE] hover:text-[#0071CE]'
                }`}
              >
                <span>{dept.id === 'all' ? 'All' : dept.label}</span>
                <span
                  className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                    active ? 'bg-white/20 text-white' : 'bg-[#F2F4F7] text-[#5A6478]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Left Sidebar + Right Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
        <aside className="hidden lg:block bg-white rounded-xl border border-[#DDE2EA] p-4 sticky top-[132px]">
          {renderFilterControls()}
        </aside>

        {mobileFiltersOpen && (
          <div className="lg:hidden bg-white rounded-xl border border-[#DDE2EA] p-4 animate-pop-in">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-sm font-extrabold">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-[#5A6478]"
                aria-label="Close filters"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderFilterControls()}
          </div>
        )}

        <div>
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#DDE2EA] p-12 text-center">
              <h3 className="font-display text-lg font-extrabold text-[#1D2433]">
                No matching items found
              </h3>
              <p className="text-sm text-[#5A6478] mt-1">
                Try clearing a filter or searching for phone, laptop, earbuds, headphones, smartwatch, coffee maker, sneakers, tote, or backpack.
              </p>
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="mt-5 h-10 px-6 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-sm font-bold transition-colors"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQtyForProduct={getProductCartQty(product.id)}
                  isWishlisted={wishlistIds.includes(product.id)}
                  isCompared={compareIds.includes(product.id)}
                  totalAvailableStock={getTotalAvailableStock(product)}
                  onSelectProduct={onSelectProduct}
                  onQuickView={onQuickView}
                  onQuickAdd={onQuickAdd}
                  onQuickDecrement={onQuickDecrement}
                  onToggleWishlist={onToggleWishlist}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
