import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Flame,
  SlidersHorizontal,
  Tag,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { formatPrice, getSavings } from '../data/catalog';
import { Product } from '../types/store';
import { DealBannerMeta, ProductCard } from './ProductCard';

interface DailyDealsSectionProps {
  dealProducts: Product[];
  getProductCartQty: (productId: string) => number;
  getTotalAvailableStock: (product: Product) => number;
  wishlistIds: string[];
  compareIds?: string[];
  onSelectProduct: (productId: string) => void;
  onQuickView?: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onQuickDecrement: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onToggleCompare?: (product: Product) => void;
  onViewAllDeals: () => void;
}

type DiscountTier =
  | 'all'
  | 'flash'
  | 'rollback'
  | '10plus'
  | '20plus'
  | '30plus'
  | 'save50';

type DealSort = 'biggest-pct' | 'biggest-savings' | 'lowest-price' | 'top-rated';

interface CountdownParts {
  hrs: string;
  mins: string;
  secs: string;
  totalSeconds: number;
  formatted: string;
}

function getCycleRemaining(nowMs: number, cycleHours: number, offsetMinutes = 0): CountdownParts {
  const cycleMs = cycleHours * 60 * 60 * 1000;
  const shifted = nowMs + offsetMinutes * 60 * 1000;
  const elapsed = ((shifted % cycleMs) + cycleMs) % cycleMs;
  const remainingMs = Math.max(1000, cycleMs - elapsed);
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const h = String(hrs).padStart(2, '0');
  const m = String(mins).padStart(2, '0');
  const s = String(secs).padStart(2, '0');
  return { hrs: h, mins: m, secs: s, totalSeconds, formatted: `${h}:${m}:${s}` };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getDiscountPct(product: Product): number {
  if (!product.originalPrice || product.originalPrice <= product.price) return 0;
  return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
}

function matchesTier(product: Product, tier: DiscountTier): boolean {
  const pct = getDiscountPct(product);
  const savings = getSavings(product);
  switch (tier) {
    case 'all':
      return true;
    case 'flash':
      return product.dealTag === 'Flash Deal' || pct >= 25;
    case 'rollback':
      return product.dealTag === 'Rollback' || (pct >= 12 && pct < 25);
    case '10plus':
      return pct >= 10;
    case '20plus':
      return pct >= 20;
    case '30plus':
      return pct >= 30;
    case 'save50':
      return savings >= 50;
  }
}

export function DailyDealsSection({
  dealProducts,
  getProductCartQty,
  getTotalAvailableStock,
  wishlistIds,
  compareIds = [],
  onSelectProduct,
  onQuickView,
  onQuickAdd,
  onQuickDecrement,
  onToggleWishlist,
  onToggleCompare,
  onViewAllDeals,
}: DailyDealsSectionProps) {
  const [selectedTier, setSelectedTier] = useState<DiscountTier>('all');
  const [sortBy, setSortBy] = useState<DealSort>('biggest-pct');
  const [showAll, setShowAll] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Three staggered live expiring wave timers
  const flashWave = useMemo(() => getCycleRemaining(nowMs, 3, 25), [nowMs]);
  const dailyWave = useMemo(() => getCycleRemaining(nowMs, 12, 0), [nowMs]);
  const rollbackWave = useMemo(() => getCycleRemaining(nowMs, 24, 180), [nowMs]);

  const enrichedDeals = useMemo(
    () =>
      dealProducts
        .map((product) => ({
          product,
          discountPct: getDiscountPct(product),
          savings: getSavings(product),
          seed: hashString(product.id),
        }))
        .filter((entry) => entry.discountPct > 0 || entry.product.isDeal),
    [dealProducts]
  );

  const tierDefinitions: { id: DiscountTier; label: string; badge?: string }[] = useMemo(
    () => [
      { id: 'all', label: 'All Deals' },
      { id: 'flash', label: 'Flash Drops', badge: 'Hot' },
      { id: 'rollback', label: 'Rollbacks' },
      { id: '10plus', label: '10%+ Off' },
      { id: '20plus', label: '20%+ Off' },
      { id: '30plus', label: '30%+ Off' },
      { id: 'save50', label: 'Save $50+' },
    ],
    []
  );

  const tierCounts = useMemo(() => {
    const counts: Record<DiscountTier, number> = {
      all: enrichedDeals.length,
      flash: 0,
      rollback: 0,
      '10plus': 0,
      '20plus': 0,
      '30plus': 0,
      save50: 0,
    };
    for (const item of enrichedDeals) {
      for (const tier of tierDefinitions) {
        if (tier.id !== 'all' && matchesTier(item.product, tier.id)) {
          counts[tier.id] += 1;
        }
      }
    }
    return counts;
  }, [enrichedDeals, tierDefinitions]);

  const filteredDeals = useMemo(() => {
    const list = enrichedDeals.filter((item) => matchesTier(item.product, selectedTier));
    list.sort((a, b) => {
      switch (sortBy) {
        case 'biggest-pct':
          return b.discountPct - a.discountPct || b.savings - a.savings;
        case 'biggest-savings':
          return b.savings - a.savings || b.discountPct - a.discountPct;
        case 'lowest-price':
          return a.product.price - b.product.price;
        case 'top-rated':
          return b.product.rating - a.product.rating || b.product.reviewCount - a.product.reviewCount;
      }
    });
    return list;
  }, [enrichedDeals, selectedTier, sortBy]);

  const visibleDeals = showAll ? filteredDeals : filteredDeals.slice(0, 8);
  const totalSavingsAvailable = useMemo(
    () => filteredDeals.reduce((sum, item) => sum + item.savings, 0),
    [filteredDeals]
  );

  const getItemBanner = (product: Product, seed: number): DealBannerMeta => {
    const pct = getDiscountPct(product);
    const isFlash = product.dealTag === 'Flash Deal' || pct >= 28;
    const isClearance = product.dealTag === 'Clearance' || pct >= 35;

    let timer: CountdownParts;
    let label: string;
    let tone: DealBannerMeta['tone'];

    if (isClearance) {
      timer = getCycleRemaining(nowMs, 2, seed % 55);
      label = 'Final Hours';
      tone = 'clearance';
    } else if (isFlash) {
      timer = getCycleRemaining(nowMs, 4, seed % 90);
      label = 'Flash Drop';
      tone = 'flash';
    } else {
      timer = getCycleRemaining(nowMs, 12, seed % 240);
      label = 'Daily Rollback';
      tone = 'rollback';
    }

    const claimedPct = Math.min(94, 48 + (seed % 44));
    const urgent = timer.totalSeconds < 3600;

    return {
      label,
      timeLeft: timer.formatted,
      urgent,
      tone,
      claimedPct,
    };
  };

  return (
    <section
      id="daily-deals"
      aria-label="Daily Deals and Rollbacks"
      className="max-w-[1440px] mx-auto px-4 md:px-6 pb-8 scroll-mt-32"
    >
      <div className="bg-white rounded-2xl border border-[#DDE2EA] shadow-sm overflow-hidden">
        {/* TOP SECTION HEADER + LIVE WAVE TIMERS */}
        <div className="bg-gradient-to-r from-[#004C91] via-[#0061B5] to-[#0071CE] text-white px-5 md:px-6 py-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFC220] text-[#1D2433] text-[10px] font-extrabold uppercase tracking-wider mb-2">
                <Flame className="w-3 h-3 fill-[#1D2433]" aria-hidden="true" />
                <span>Live Expiring Offers</span>
              </div>
              <h2 className="font-display text-2xl md:text-[26px] font-extrabold tracking-tight leading-tight">
                Daily Deals &amp; Rollbacks
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-1">
                Verified markdowns updated every hour —{' '}
                <strong className="text-[#FFC220] tabular-nums">
                  {formatPrice(totalSavingsAvailable)}
                </strong>{' '}
                in total savings across {filteredDeals.length} active offers
              </p>
            </div>

            {/* 3 Staggered Expiring Countdown Waves (clickable to filter) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedTier(selectedTier === 'flash' ? 'all' : 'flash');
                  setShowAll(false);
                }}
                aria-pressed={selectedTier === 'flash'}
                className={`rounded-xl px-3 py-2 text-left border transition-all ${
                  selectedTier === 'flash'
                    ? 'bg-[#FFC220] text-[#1D2433] border-[#FFC220] shadow-md'
                    : 'bg-[#0B2A4A]/70 hover:bg-[#0B2A4A] text-white border-white/15'
                }`}
              >
                <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide">
                  <Zap
                    className={`w-3 h-3 shrink-0 ${
                      selectedTier === 'flash' ? 'text-[#C81E1E] fill-[#C81E1E]' : 'text-[#FFC220]'
                    }`}
                  />
                  <span className="truncate">Flash Drop</span>
                </div>
                <div className="font-display text-sm sm:text-base font-extrabold tabular-nums mt-0.5 leading-none">
                  {flashWave.formatted}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedTier(selectedTier === 'rollback' ? 'all' : 'rollback');
                  setShowAll(false);
                }}
                aria-pressed={selectedTier === 'rollback'}
                className={`rounded-xl px-3 py-2 text-left border transition-all ${
                  selectedTier === 'rollback'
                    ? 'bg-[#FFC220] text-[#1D2433] border-[#FFC220] shadow-md'
                    : 'bg-[#0B2A4A]/70 hover:bg-[#0B2A4A] text-white border-white/15'
                }`}
              >
                <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide">
                  <TrendingDown
                    className={`w-3 h-3 shrink-0 ${
                      selectedTier === 'rollback' ? 'text-[#004C91]' : 'text-[#86EFAC]'
                    }`}
                  />
                  <span className="truncate">Rollbacks</span>
                </div>
                <div className="font-display text-sm sm:text-base font-extrabold tabular-nums mt-0.5 leading-none">
                  {rollbackWave.formatted}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedTier(selectedTier === '20plus' ? 'all' : '20plus');
                  setShowAll(false);
                }}
                aria-pressed={selectedTier === '20plus'}
                className={`rounded-xl px-3 py-2 text-left border transition-all ${
                  selectedTier === '20plus'
                    ? 'bg-[#FFC220] text-[#1D2433] border-[#FFC220] shadow-md'
                    : 'bg-[#0B2A4A]/70 hover:bg-[#0B2A4A] text-white border-white/15'
                }`}
              >
                <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide">
                  <Clock
                    className={`w-3 h-3 shrink-0 ${
                      selectedTier === '20plus' ? 'text-[#004C91]' : 'text-[#93C5FD]'
                    }`}
                  />
                  <span className="truncate">Daily Reset</span>
                </div>
                <div className="font-display text-sm sm:text-base font-extrabold tabular-nums mt-0.5 leading-none">
                  {dailyWave.formatted}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* FILTERABLE DISCOUNT TIERS + SORT BAR */}
        <div className="px-5 md:px-6 py-3.5 bg-[#F8FAFD] border-b border-[#DDE2EA] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
            role="tablist"
            aria-label="Filter deals by discount tier"
          >
            {tierDefinitions.map((tier) => {
              const active = selectedTier === tier.id;
              const count = tierCounts[tier.id];
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedTier(tier.id);
                    setShowAll(false);
                  }}
                  className={`shrink-0 h-8 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0071CE] border-[#0071CE] text-white shadow-sm'
                      : 'bg-white border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE] hover:text-[#0071CE]'
                  }`}
                >
                  <span>{tier.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F2F4F7] text-[#5A6478]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A6478]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0071CE]" aria-hidden="true" />
              <span className="hidden sm:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as DealSort)}
                aria-label="Sort daily deals"
                className="h-8 px-2.5 rounded-lg bg-white border border-[#DDE2EA] text-xs font-bold text-[#1D2433] focus:outline-none focus:border-[#0071CE]"
              >
                <option value="biggest-pct">Biggest % Off</option>
                <option value="biggest-savings">Highest Savings ($)</option>
                <option value="lowest-price">Lowest Price</option>
                <option value="top-rated">Top Rated</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onViewAllDeals}
              className="text-xs font-bold text-[#0071CE] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* DEAL CARDS GRID */}
        <div className="p-5 md:p-6">
          {filteredDeals.length === 0 ? (
            <div className="py-12 text-center bg-[#F8FAFD] rounded-xl border border-dashed border-[#DDE2EA]">
              <Tag className="w-8 h-8 text-[#5A6478] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#1D2433]">
                No deals match this discount tier right now
              </p>
              <p className="text-xs text-[#5A6478] mt-1">
                Try another discount filter or explore all active Rollbacks.
              </p>
              <button
                type="button"
                onClick={() => setSelectedTier('all')}
                className="mt-4 h-9 px-5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-bold transition-colors"
              >
                Show All Deals
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {visibleDeals.map(({ product, seed }) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartQtyForProduct={getProductCartQty(product.id)}
                    isWishlisted={wishlistIds.includes(product.id)}
                    isCompared={compareIds.includes(product.id)}
                    totalAvailableStock={getTotalAvailableStock(product)}
                    dealBanner={getItemBanner(product, seed)}
                    onSelectProduct={onSelectProduct}
                    onQuickView={onQuickView}
                    onQuickAdd={onQuickAdd}
                    onQuickDecrement={onQuickDecrement}
                    onToggleWishlist={onToggleWishlist}
                    onToggleCompare={onToggleCompare}
                  />
                ))}
              </div>

              {filteredDeals.length > 8 && (
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAll((s) => !s)}
                    className="h-10 px-6 rounded-full border-2 border-[#0071CE] text-[#0071CE] hover:bg-[#0071CE] hover:text-white text-xs font-extrabold transition-colors"
                  >
                    {showAll
                      ? 'Show fewer deals'
                      : `Show all ${filteredDeals.length} daily deals`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
