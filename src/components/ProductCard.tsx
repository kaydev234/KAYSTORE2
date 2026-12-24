import { Clock, Eye, Flame, GitCompareArrows, Heart, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { formatPrice, getSavings } from '../data/catalog';
import { Product } from '../types/store';
import { StarRating } from './StarRating';
import { StudioMedia } from './StudioMedia';

export interface DealBannerMeta {
  label: string;
  timeLeft: string;
  urgent?: boolean;
  tone?: 'flash' | 'rollback' | 'clearance';
  claimedPct: number;
}

interface ProductCardProps {
  product: Product;
  cartQtyForProduct: number;
  isWishlisted: boolean;
  isCompared?: boolean;
  totalAvailableStock: number;
  dealBanner?: DealBannerMeta;
  onSelectProduct: (productId: string) => void;
  onQuickView?: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onQuickDecrement: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onToggleCompare?: (product: Product) => void;
}

export function ProductCard({
  product,
  cartQtyForProduct,
  isWishlisted,
  isCompared = false,
  totalAvailableStock,
  dealBanner,
  onSelectProduct,
  onQuickView,
  onQuickAdd,
  onQuickDecrement,
  onToggleWishlist,
  onToggleCompare,
}: ProductCardProps) {
  const [swatchIdx, setSwatchIdx] = useState(0);
  const savings = getSavings(product);
  const soldOut = totalAvailableStock <= 0 && cartQtyForProduct === 0;
  const maxReached = totalAvailableStock <= 0;
  const activeColor = product.colorways[swatchIdx] ?? product.colorways[0];
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const badgeStyles: Record<string, string> = {
    Rollback: 'bg-[#0071CE] text-white',
    'Flash Deal': 'bg-[#FFC220] text-[#1D2433]',
    Clearance: 'bg-[#C81E1E] text-white',
    'Best Seller': 'bg-[#EBF4FC] text-[#004C91]',
    'Top Pick': 'bg-[#EBF4FC] text-[#004C91]',
    'New Arrival': 'bg-[#E8F5EE] text-[#0E7B3F]',
  };

  return (
    <article className="group bg-white rounded-xl border border-[#DDE2EA] p-3.5 flex flex-col justify-between hover:shadow-md hover:border-[#0071CE]/40 transition-all duration-200 relative overflow-hidden">
      {/* Optional Live Expiring Deal Countdown Strip */}
      {dealBanner && (
        <div
          className={`-mx-3.5 -mt-3.5 mb-3 px-3 pt-2 pb-1.5 border-b ${
            dealBanner.urgent || dealBanner.tone === 'clearance'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              : dealBanner.tone === 'flash'
              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              : 'bg-[#EBF4FC] border-[#CBE2F6] text-[#004C91]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold tracking-tight">
            <span className="inline-flex items-center gap-1 uppercase truncate">
              {dealBanner.urgent || dealBanner.tone === 'flash' || dealBanner.tone === 'clearance' ? (
                <Flame className="w-3 h-3 shrink-0 fill-current" aria-hidden="true" />
              ) : (
                <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
              )}
              <span>{dealBanner.label}</span>
            </span>
            <span className="tabular-nums font-bold px-1.5 py-0.5 rounded bg-white/80 text-[#1D2433] shrink-0">
              {dealBanner.timeLeft}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-black/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  dealBanner.urgent || dealBanner.tone === 'clearance'
                    ? 'bg-[#C81E1E]'
                    : dealBanner.tone === 'flash'
                    ? 'bg-[#D97706]'
                    : 'bg-[#0071CE]'
                }`}
                style={{ width: `${Math.min(100, Math.max(12, dealBanner.claimedPct))}%` }}
              />
            </div>
            <span className="text-[9px] font-bold tabular-nums opacity-85 shrink-0">
              {dealBanner.claimedPct}% claimed
            </span>
          </div>
        </div>
      )}
      {/* Top section */}
      <div>
        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#F9FAFB] mb-3">
          <button
            type="button"
            onClick={() => onSelectProduct(product.id)}
            className="block w-full h-full text-left"
            aria-label={`View ${product.name}`}
          >
            <StudioMedia
              media={
                activeColor?.imageMode === 'secondary'
                  ? product.secondaryMedia
                  : product.primaryMedia
              }
              tint={activeColor?.tint}
              grayscale={activeColor?.imageMode === 'obsidian-tint'}
              className="w-full h-full"
              imgClassName="group-hover:scale-105"
            />
            {swatchIdx === 0 && (
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                <StudioMedia media={product.secondaryMedia} className="w-full h-full" />
              </div>
            )}
          </button>

          {/* Deal / Rollback Tag + Percent Off */}
          <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
            {product.dealTag && (
              <span
                className={`px-2 py-0.5 rounded-sm text-[11px] font-bold tracking-tight ${
                  badgeStyles[product.dealTag] ?? 'bg-[#0071CE] text-white'
                }`}
              >
                {product.dealTag}
              </span>
            )}
            {discountPct >= 15 && (
              <span className="px-1.5 py-0.5 rounded-sm bg-[#1D2433]/85 text-white text-[10px] font-bold tabular-nums">
                −{discountPct}%
              </span>
            )}
          </div>

          {/* Save Heart + Quick View Actions */}
          <div className="absolute top-2 right-2 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onToggleWishlist(product)}
              aria-label={isWishlisted ? `Remove ${product.name} from saved` : `Save ${product.name}`}
              aria-pressed={isWishlisted}
              className="w-8 h-8 rounded-full bg-white/95 border border-[#DDE2EA] flex items-center justify-center shadow-sm hover:border-[#0071CE] transition-colors"
            >
              <Heart
                className={`w-4 h-4 ${
                  isWishlisted ? 'text-[#0071CE] fill-[#0071CE]' : 'text-[#5A6478]'
                }`}
              />
            </button>

            {onQuickView && (
              <button
                type="button"
                onClick={() => onQuickView(product)}
                aria-label={`Quick view ${product.name}`}
                className="w-8 h-8 rounded-full bg-white/95 border border-[#DDE2EA] flex items-center justify-center shadow-sm hover:border-[#0071CE] text-[#5A6478] hover:text-[#0071CE] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all"
              >
                <Eye className="w-4 h-4" />
              </button>
            )}

            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(product)}
                aria-label={
                  isCompared
                    ? `Remove ${product.name} from compare`
                    : `Compare ${product.name}`
                }
                aria-pressed={isCompared}
                title={isCompared ? 'Added to compare' : 'Compare product'}
                className={`w-8 h-8 rounded-full border flex items-center justify-center shadow-sm transition-all ${
                  isCompared
                    ? 'bg-[#0071CE] border-[#0071CE] text-white opacity-100'
                    : 'bg-white/95 border-[#DDE2EA] text-[#5A6478] hover:border-[#0071CE] hover:text-[#0071CE] opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* + Add Pill / Live Quantity Stepper + Color Swatches */}
        <div className="mb-3 flex items-center justify-between gap-2">
          {soldOut ? (
            <button
              type="button"
              disabled
              className="h-9 px-4 rounded-full bg-[#F2F4F7] text-[#5A6478] text-xs font-bold cursor-not-allowed"
            >
              Out of stock
            </button>
          ) : cartQtyForProduct > 0 ? (
            <div className="inline-flex items-center h-9 bg-[#0071CE] text-white rounded-full px-1 shadow-sm">
              <button
                type="button"
                onClick={() => onQuickDecrement(product)}
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#004C91] transition-colors"
                aria-label={`Remove one ${product.name}`}
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <span className="px-2.5 text-xs font-bold tabular-nums">
                {cartQtyForProduct}
              </span>
              <button
                type="button"
                disabled={maxReached}
                onClick={() => onQuickAdd(product)}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  maxReached ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#004C91]'
                }`}
                aria-label={`Add one more ${product.name}`}
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onQuickAdd(product)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add</span>
            </button>
          )}

          {product.colorways.length > 1 && (
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {product.colorways.slice(0, 6).map((c, idx) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSwatchIdx(idx)}
                  aria-label={`Preview color ${c.name}`}
                  title={c.name}
                  className={`w-4 h-4 rounded-full border transition-transform ${
                    swatchIdx === idx
                      ? 'border-[#0071CE] ring-2 ring-[#0071CE]/30 scale-110'
                      : 'border-black/20 hover:scale-110'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>
        {product.colorways.length > 1 && (
          <div className="mb-1.5 text-[10px] font-semibold text-[#5A6478] truncate">
            Color: <span className="text-[#1D2433]">{activeColor?.name}</span>
          </div>
        )}

        {/* Big Bold Retail Price + Savings */}
        <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
          <span className="font-display text-xl font-extrabold text-[#1D2433] tabular-nums">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-xs text-[#5A6478] line-through tabular-nums">
              {formatPrice(product.originalPrice)}
            </span>
          )}
          {savings > 0 && (
            <span className="text-xs font-bold text-[#0E7B3F] tabular-nums">
              Save {formatPrice(savings)}
            </span>
          )}
        </div>

        {/* Product Title */}
        <button
          type="button"
          onClick={() => onSelectProduct(product.id)}
          className="mt-1.5 text-left text-sm font-medium text-[#1D2433] hover:text-[#0071CE] hover:underline line-clamp-2 leading-snug block w-full"
        >
          {product.name}
        </button>

        {/* Star Ratings */}
        <div className="mt-1.5">
          <StarRating rating={product.rating} reviewCount={product.reviewCount} />
        </div>
      </div>

      {/* Bottom Fulfillment & Scarcity Info */}
      <div className="mt-3 pt-2.5 border-t border-[#F2F4F7] space-y-1 text-xs">
        <div className="text-[#0E7B3F] font-semibold">
          {product.deliveryText}
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#5A6478]">
          <span>{product.pickupText}</span>
          {totalAvailableStock > 0 && totalAvailableStock <= 5 && (
            <span className="text-[#C81E1E] font-semibold tabular-nums">
              Only {totalAvailableStock} left
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
