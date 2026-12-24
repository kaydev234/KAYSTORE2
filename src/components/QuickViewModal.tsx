import { useEffect, useState } from 'react';
import { Bell, Check, ExternalLink, GitCompareArrows, Heart, Ruler, X } from 'lucide-react';
import { formatPrice, getSavings } from '../data/catalog';
import { Product } from '../types/store';
import { StarRating } from './StarRating';
import { StudioMedia } from './StudioMedia';

interface QuickViewModalProps {
  product: Product | null;
  isWishlisted: boolean;
  isCompared?: boolean;
  getAvailableStock: (productId: string, size: string) => number;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, colorway: string) => void;
  onToggleWishlist: (product: Product) => void;
  onToggleCompare?: (product: Product) => void;
  onOpenPriceAlert?: (product: Product) => void;
  onOpenFullPage: (productId: string) => void;
}

export function QuickViewModal({
  product,
  isWishlisted,
  isCompared = false,
  getAvailableStock,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onToggleCompare,
  onOpenPriceAlert,
  onOpenFullPage,
}: QuickViewModalProps) {
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);

  useEffect(() => {
    if (!product) return;
    const firstInStock =
      product.sizes.find((s) => getAvailableStock(product.id, s) > 0) ?? product.sizes[0];
    setSelectedSize(firstInStock);
    setSelectedColorIdx(0);
    setSelectedImgIdx(0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!product) return null;

  const activeColor = product.colorways[selectedColorIdx] ?? product.colorways[0];
  const activeMedia = product.gallery[selectedImgIdx] ?? product.primaryMedia;
  const available = getAvailableStock(product.id, selectedSize);
  const savings = getSavings(product);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
    >
      <div
        className="absolute inset-0 bg-[#1D2433]/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-3xl bg-white rounded-2xl border border-[#DDE2EA] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-pop-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-white/95 border border-[#DDE2EA] flex items-center justify-center text-[#1D2433] hover:border-[#0071CE]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 overflow-y-auto">
          {/* Left: Gallery */}
          <div className="p-5 bg-[#F9FAFB] border-b md:border-b-0 md:border-r border-[#DDE2EA] flex flex-col gap-3">
            <div className="relative aspect-square rounded-xl overflow-hidden bg-white border border-[#DDE2EA]">
              <StudioMedia
                media={activeMedia}
                tint={activeColor?.tint}
                grayscale={activeColor.imageMode === 'obsidian-tint'}
                className="w-full h-full"
                priority
              />
              {product.dealTag && (
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-sm bg-[#0071CE] text-white text-[11px] font-bold">
                  {product.dealTag}
                </span>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {product.gallery.map((m, idx) => (
                <button
                  key={`${product.id}-qv-${idx}`}
                  type="button"
                  onClick={() => setSelectedImgIdx(idx)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                    selectedImgIdx === idx ? 'border-[#0071CE]' : 'border-[#DDE2EA]'
                  }`}
                >
                  <StudioMedia
                    media={m}
                    tint={activeColor?.tint}
                    grayscale={activeColor.imageMode === 'obsidian-tint'}
                    className="w-full h-full"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Info & Actions */}
          <div className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-bold text-[#0071CE]">
                  {product.categoryLabel} · {product.brand ?? 'NOIRÉ'}
                </div>
                <h2 className="mt-1 font-display text-lg font-extrabold text-[#1D2433] leading-snug pr-6">
                  {product.name}
                </h2>
                <div className="mt-1.5">
                  <StarRating rating={product.rating} reviewCount={product.reviewCount} />
                </div>
              </div>

              <div className="flex items-baseline flex-wrap gap-2">
                <span className="font-display text-2xl font-extrabold text-[#1D2433] tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-[#5A6478] line-through tabular-nums">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
                {savings > 0 && (
                  <span className="px-2 py-0.5 rounded-sm bg-[#E8F5EE] text-[#0E7B3F] text-xs font-bold">
                    Save {formatPrice(savings)}
                  </span>
                )}
              </div>

              {/* Colorway Picker */}
              {product.colorways.length > 0 && (
                <div>
                  <div className="text-xs text-[#5A6478] mb-1.5">
                    Color: <span className="font-bold text-[#1D2433]">{activeColor.name}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.colorways.map((c, idx) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold ${
                          idx === selectedColorIdx
                            ? 'border-[#0071CE] bg-[#EBF4FC] text-[#004C91]'
                            : 'border-[#DDE2EA] text-[#1D2433]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/15"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Picker */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#5A6478]">
                    Size: <strong className="text-[#1D2433]">{selectedSize}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFullPage(product.id);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0071CE] hover:underline"
                  >
                    <Ruler className="w-3 h-3" />
                    Fit Advisor
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {product.sizes.map((sz) => {
                    const qty = getAvailableStock(product.id, sz);
                    const active = sz === selectedSize;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`min-w-[44px] h-8 px-2.5 rounded-lg border text-[11px] font-bold tabular-nums ${
                          active
                            ? 'border-[#0071CE] bg-[#0071CE] text-white'
                            : qty === 0
                            ? 'border-[#DDE2EA] bg-[#F2F4F7] text-[#5A6478] line-through'
                            : 'border-[#DDE2EA] bg-white text-[#1D2433] hover:border-[#0071CE]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ul className="space-y-1 text-xs text-[#1D2433] pt-2 border-t border-[#F2F4F7]">
                {product.highlights.slice(0, 3).map((h) => (
                  <li key={h} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#0E7B3F] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#F2F4F7]">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={available <= 0}
                  onClick={() => {
                    onAddToCart(product, selectedSize, activeColor.name);
                    onClose();
                  }}
                  className={`flex-1 h-10 rounded-full text-xs font-extrabold transition-colors ${
                    available > 0
                      ? 'bg-[#0071CE] hover:bg-[#004C91] text-white'
                      : 'bg-[#F2F4F7] text-[#5A6478] cursor-not-allowed'
                  }`}
                >
                  {available > 0 ? `Add to cart · ${formatPrice(product.price)}` : 'Out of stock'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product)}
                  aria-label="Save item"
                  className="w-10 h-10 rounded-full border border-[#DDE2EA] hover:border-[#0071CE] flex items-center justify-center shrink-0"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isWishlisted ? 'text-[#0071CE] fill-[#0071CE]' : 'text-[#5A6478]'
                    }`}
                  />
                </button>
              </div>
              {(onToggleCompare || onOpenPriceAlert) && (
                <div className="grid grid-cols-2 gap-2">
                  {onToggleCompare && (
                    <button
                      type="button"
                      onClick={() => onToggleCompare(product)}
                      className={`h-9 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        isCompared
                          ? 'border-[#0071CE] bg-[#EBF4FC] text-[#0071CE]'
                          : 'border-[#DDE2EA] hover:border-[#0071CE] text-[#1D2433]'
                      }`}
                    >
                      <GitCompareArrows className="w-3.5 h-3.5" />
                      <span>{isCompared ? 'In compare' : 'Compare'}</span>
                    </button>
                  )}
                  {onOpenPriceAlert && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPriceAlert(product);
                      }}
                      className="h-9 rounded-full border border-[#DDE2EA] hover:border-[#0071CE] text-[#1D2433] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Bell className="w-3.5 h-3.5 text-[#0071CE]" />
                      <span>Price alert</span>
                    </button>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullPage(product.id);
                }}
                className="w-full h-9 rounded-full border border-[#DDE2EA] hover:bg-[#F2F4F7] text-[#1D2433] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>View full product details</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
