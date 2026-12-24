import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Clock,
  GitCompareArrows,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Table2,
  ThumbsUp,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { formatPrice, getSavings, PRODUCTS } from '../data/catalog';
import {
  FulfillmentMethod,
  Product,
  ProductCategory,
  ProductReview,
} from '../types/store';
import { calculateFitRecommendation, FitProfile } from '../utils/fitProfile';
import { ImageZoomModal } from './ImageZoomModal';
import { ProductCard } from './ProductCard';
import { ProductQASection } from './ProductQASection';
import { SizeAdvisorModal } from './SizeAdvisorModal';
import { SizeGuideModal } from './SizeGuideModal';
import { StarRating } from './StarRating';
import { StudioMedia } from './StudioMedia';

export interface ProductDetailViewProps {
  product: Product;
  allProducts?: Product[];
  reviews: ProductReview[];
  recentlyViewedIds: string[];
  wishlistIds: string[];
  compareIds?: string[];
  hasPriceAlert?: boolean;
  fulfillment: FulfillmentMethod;
  fitProfile: FitProfile;
  fitProfileSaved: boolean;
  onSaveFitProfile: (next: FitProfile) => void;
  onChangeFulfillment: (method: FulfillmentMethod) => void;
  getAvailableStock: (productId: string, size: string) => number;
  getVariantCartQty: (productId: string, size: string, colorway: string) => number;
  getProductCartQty: (productId: string) => number;
  getTotalAvailableStock: (product: Product) => number;
  onAddToCart: (product: Product, size: string, colorway: string, qty?: number) => void;
  onDecrementVariant: (productId: string, size: string, colorway: string) => void;
  onBuyNow: (product: Product, size: string, colorway: string) => void;
  onQuickAdd: (product: Product) => void;
  onQuickDecrement: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onToggleCompare?: (product: Product) => void;
  onOpenPriceAlert?: (product: Product) => void;
  onSubmitReview: (
    productId: string,
    review: Omit<ProductReview, 'id' | 'date' | 'verified'>
  ) => void;
  onUpvoteReview: (productId: string, reviewId: string) => void;
  onSelectCategory: (cat: ProductCategory) => void;
  onSelectProduct: (productId: string) => void;
  onBackHome: () => void;
}

export function ProductDetailView({
  product,
  allProducts = PRODUCTS,
  reviews,
  recentlyViewedIds,
  wishlistIds,
  compareIds = [],
  hasPriceAlert = false,
  fulfillment,
  fitProfile,
  fitProfileSaved,
  onSaveFitProfile,
  onChangeFulfillment,
  getAvailableStock,
  getVariantCartQty,
  getProductCartQty,
  getTotalAvailableStock,
  onAddToCart,
  onDecrementVariant,
  onBuyNow,
  onQuickAdd,
  onQuickDecrement,
  onQuickView,
  onToggleWishlist,
  onToggleCompare,
  onOpenPriceAlert,
  onSubmitReview,
  onUpvoteReview,
  onSelectCategory,
  onSelectProduct,
  onBackHome,
}: ProductDetailViewProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState(product.sizes[0]);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [addQty, setAddQty] = useState(1);
  const [sizeAdvisorOpen, setSizeAdvisorOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [isZooming, setIsZooming] = useState(false);

  // Bundle selection state
  const [bundleChecked, setBundleChecked] = useState<Record<string, boolean>>({});

  // Review state
  const [reviewFilter, setReviewFilter] = useState<'all' | '5' | 'verified'>('all');
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');
  const [revSubmitted, setRevSubmitted] = useState(false);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedColorIdx(0);
    setAddQty(1);
    const firstInStock =
      product.sizes.find((sz) => getAvailableStock(product.id, sz) > 0) ??
      product.sizes[0];
    setSelectedSize(firstInStock);
    setReviewFormOpen(false);
    setRevSubmitted(false);
    setLightboxOpen(false);
    setSizeGuideOpen(false);
    setBundleChecked({ [product.id]: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const activeColor = product.colorways[selectedColorIdx] ?? product.colorways[0];
  const activeMedia = product.gallery[selectedImageIdx] ?? product.primaryMedia;
  const availableQty = getAvailableStock(product.id, selectedSize);
  const variantCartQty = getVariantCartQty(product.id, selectedSize, activeColor.name);
  const savings = getSavings(product);
  const isWishlisted = wishlistIds.includes(product.id);
  const totalReviewsCount = product.reviewCount + reviews.length;

  // Compute personalized fit badge from saved profile
  const savedFit = useMemo(
    () => calculateFitRecommendation(product, fitProfile),
    [product, fitProfile]
  );

  // Delivery cutoff timer
  const cutoffLabel = useMemo(() => {
    const now = new Date();
    const target = new Date(now);
    target.setHours(18, 0, 0, 0);
    if (now >= target) target.setDate(target.getDate() + 1);
    const diffMins = Math.max(15, Math.floor((target.getTime() - now.getTime()) / 60000));
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hrs} hr ${mins} min`;
  }, []);

  // Frequently Bought Together items
  const bundleItems = useMemo(() => {
    const complementary = PRODUCTS.filter(
      (p) => p.id !== product.id && p.category !== product.category && getTotalAvailableStock(p) > 0
    );
    const pick1 =
      complementary.find((p) => p.id === 'leather-bifold-wallet') ?? complementary[0];
    const pick2 =
      complementary.find((p) => p.id === 'core-cotton-tshirt') ?? complementary[1];
    return [product, pick1, pick2].filter((p): p is Product => Boolean(p));
  }, [product, getTotalAvailableStock]);

  // Keep bundleChecked initialized for companions
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    bundleItems.forEach((b) => {
      initial[b.id] = true;
    });
    setBundleChecked(initial);
  }, [bundleItems]);

  const selectedBundleProducts = bundleItems.filter((b) => bundleChecked[b.id]);
  const bundleTotal = selectedBundleProducts.reduce((s, p) => s + p.price, 0);
  const bundleSavings = selectedBundleProducts.reduce((s, p) => s + getSavings(p), 0);

  const handleAddBundle = () => {
    selectedBundleProducts.forEach((item) => {
      const sz =
        item.id === product.id
          ? selectedSize
          : item.sizes.find((s) => getAvailableStock(item.id, s) > 0) ?? item.sizes[0];
      const clr =
        item.id === product.id
          ? activeColor.name
          : item.colorways[0]?.name ?? 'Standard';
      onAddToCart(item, sz, clr, 1);
    });
  };

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id && p.category === product.category)
    .concat(allProducts.filter((p) => p.id !== product.id && p.category !== product.category))
    .slice(0, 4);

  const recentProducts = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  const filteredReviews = useMemo(() => {
    if (reviewFilter === '5') return reviews.filter((r) => r.rating === 5);
    if (reviewFilter === 'verified') return reviews.filter((r) => r.verified);
    return reviews;
  }, [reviews, reviewFilter]);

  const ratingBars = [
    { stars: 5, pct: product.rating >= 4.9 ? 88 : 79 },
    { stars: 4, pct: product.rating >= 4.9 ? 9 : 15 },
    { stars: 3, pct: 4 },
    { stars: 2, pct: 1 },
    { stars: 1, pct: 1 },
  ];

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!revAuthor.trim() || !revTitle.trim() || !revBody.trim()) return;
    onSubmitReview(product.id, {
      author: revAuthor.trim(),
      rating: revRating,
      title: revTitle.trim(),
      body: revBody.trim(),
      helpfulCount: 0,
    });
    setRevAuthor('');
    setRevTitle('');
    setRevBody('');
    setRevRating(5);
    setReviewFormOpen(false);
    setRevSubmitted(true);
  };

  const handleGalleryMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-5 pb-24 lg:pb-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-[#5A6478] mb-4"
      >
        <button type="button" onClick={onBackHome} className="hover:text-[#0071CE] hover:underline">
          Home
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => onSelectCategory(product.category)}
          className="hover:text-[#0071CE] hover:underline"
        >
          {product.categoryLabel}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#1D2433] font-medium truncate max-w-[300px]">
          {product.name}
        </span>
      </nav>

      {/* 3-COLUMN WALMART PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COL 1: Interactive Zoom Gallery + Lightbox */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DDE2EA] p-4 flex flex-col-reverse sm:flex-row gap-3">
          <div className="flex sm:flex-col gap-2 overflow-x-auto no-scrollbar sm:w-[74px] shrink-0">
            {product.gallery.map((media, idx) => (
              <button
                key={`${product.id}-thumb-${idx}`}
                type="button"
                onClick={() => setSelectedImageIdx(idx)}
                aria-label={`View photo ${idx + 1} of ${product.name}`}
                className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${
                  selectedImageIdx === idx
                    ? 'border-[#0071CE]'
                    : 'border-[#DDE2EA] hover:border-[#1D2433]'
                }`}
              >
                <StudioMedia
                  media={media}
                  tint={activeColor?.tint}
                  grayscale={activeColor.imageMode === 'obsidian-tint'}
                  className="w-full h-full"
                />
              </button>
            ))}
          </div>

          <div
            className="relative flex-1 aspect-square rounded-xl overflow-hidden bg-[#F9FAFB] border border-[#F2F4F7] cursor-zoom-in group"
            onMouseEnter={() => setIsZooming(true)}
            onMouseLeave={() => setIsZooming(false)}
            onMouseMove={handleGalleryMouseMove}
            onClick={() => setLightboxOpen(true)}
          >
            <div
              className="w-full h-full transition-transform duration-150 ease-out"
              style={{
                transform: isZooming ? 'scale(1.6)' : 'scale(1)',
                transformOrigin: zoomOrigin,
              }}
            >
              <StudioMedia
                media={activeMedia}
                tint={activeColor?.tint}
                grayscale={activeColor.imageMode === 'obsidian-tint'}
                className="w-full h-full"
                priority
              />
            </div>

            {product.dealTag && (
              <div className="absolute top-3 left-3 flex items-center gap-1.5 pointer-events-none">
                <span className="px-2.5 py-1 rounded-sm bg-[#0071CE] text-white text-xs font-bold">
                  {product.dealTag}
                </span>
                {discountPct > 0 && (
                  <span className="px-2 py-1 rounded-sm bg-[#C81E1E] text-white text-xs font-bold tabular-nums">
                    −{discountPct}%
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              aria-label="Open high-resolution fabric and material zoom viewer"
              className="absolute bottom-3 right-3 h-9 px-3 rounded-full bg-white/95 hover:bg-[#0071CE] text-[#1D2433] hover:text-white border border-[#DDE2EA] hover:border-[#0071CE] shadow-sm inline-flex items-center gap-1.5 text-xs font-bold transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
              <span>Inspect &amp; Zoom</span>
            </button>
          </div>
        </div>

        {/* COL 2: Product Info, Variants, Personalized Fit Banner, Highlights & Specs */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-[#DDE2EA] p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#5A6478]">
                <span className="font-bold text-[#0071CE]">
                  {product.brand ?? 'KAYVORA'}
                </span>
                <span className="tabular-nums">SKU: {product.sku}</span>
              </div>
              <h1 className="mt-1 font-display text-xl md:text-2xl font-extrabold text-[#1D2433] leading-snug tracking-tight">
                {product.name}
              </h1>
              <div className="mt-2 flex items-center gap-3 flex-wrap">
                <StarRating rating={product.rating} reviewCount={totalReviewsCount} size="md" />
                <a
                  href="#customer-reviews"
                  className="text-xs font-semibold text-[#0071CE] hover:underline"
                >
                  Read reviews
                </a>
                <span className="text-[#DDE2EA]" aria-hidden="true">·</span>
                <a
                  href="#customer-qa"
                  className="text-xs font-semibold text-[#0071CE] hover:underline"
                >
                  Ask a question
                </a>
              </div>
            </div>

            {/* Mobile/Tablet Price */}
            <div className="lg:hidden pt-3 border-t border-[#F2F4F7]">
              <div className="flex items-baseline flex-wrap gap-2">
                <span className="font-display text-3xl font-extrabold text-[#1D2433] tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-[#5A6478] line-through tabular-nums">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
                {savings > 0 && (
                  <span className="px-2 py-0.5 rounded-sm bg-[#E8F5EE] text-[#0E7B3F] text-xs font-bold tabular-nums">
                    You save {formatPrice(savings)}
                  </span>
                )}
              </div>
            </div>

            {/* Colorways */}
            {product.colorways.length > 0 && (
              <div className="pt-3 border-t border-[#F2F4F7]">
                <div className="text-xs text-[#5A6478] mb-2">
                  Color: <span className="font-bold text-[#1D2433]">{activeColor.name}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colorways.map((color, idx) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => {
                        setSelectedColorIdx(idx);
                        if (color.imageMode === 'secondary' && product.gallery.length > 1) {
                          setSelectedImageIdx(1);
                        } else {
                          setSelectedImageIdx(0);
                        }
                      }}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        selectedColorIdx === idx
                          ? 'border-[#0071CE] bg-[#EBF4FC] text-[#004C91]'
                          : 'border-[#DDE2EA] text-[#1D2433] hover:border-[#1D2433]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes + Prominent Size & Fit Advisor Widget */}
            <div className="pt-3 border-t border-[#F2F4F7] space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs text-[#5A6478]">
                  Size: <span className="font-bold text-[#1D2433]">{selectedSize}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#DDE2EA] hover:border-[#0071CE] text-[#1D2433] hover:text-[#0071CE] text-xs font-bold transition-colors"
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Size Guide</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSizeAdvisorOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EBF4FC] hover:bg-[#0071CE] text-[#0071CE] hover:text-white text-xs font-bold transition-colors"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Fit Advisor</span>
                  </button>
                </div>
              </div>

              {/* Personalized saved fit hint banner */}
              {fitProfileSaved && (
                <button
                  type="button"
                  onClick={() => setSizeAdvisorOpen(true)}
                  className="w-full px-3 py-2 rounded-lg bg-[#E8F5EE] border border-[#0E7B3F]/20 flex items-center justify-between text-xs hover:bg-[#d8efe2] transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0E7B3F]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Your recommended fit: <u>{savedFit.size}</u> ({savedFit.confidence}% match)
                  </span>
                  <span className="text-[11px] font-bold text-[#0071CE]">Edit</span>
                </button>
              )}

              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => {
                  const qty = getAvailableStock(product.id, sz);
                  const active = sz === selectedSize;
                  const isFitMatch = fitProfileSaved && sz === savedFit.size;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setSelectedSize(sz);
                        setAddQty(1);
                      }}
                      className={`relative min-w-[54px] h-9 px-3 rounded-lg border text-xs font-bold transition-colors tabular-nums ${
                        active
                          ? 'border-[#0071CE] bg-[#0071CE] text-white'
                          : qty === 0
                          ? 'border-[#DDE2EA] bg-[#F2F4F7] text-[#5A6478] line-through'
                          : isFitMatch
                          ? 'border-[#0E7B3F] bg-[#E8F5EE] text-[#0E7B3F]'
                          : 'border-[#DDE2EA] bg-white text-[#1D2433] hover:border-[#0071CE]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* About this item */}
            <div className="pt-4 border-t border-[#F2F4F7]">
              <h2 className="font-display text-sm font-extrabold text-[#1D2433] mb-2">
                About this item
              </h2>
              <p className="text-xs text-[#5A6478] leading-relaxed mb-3">
                {product.description}
              </p>
              <ul className="space-y-2 text-xs text-[#1D2433]">
                {product.highlights.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0E7B3F] shrink-0 mt-0.5" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Specifications Table */}
          <div className="bg-white rounded-2xl border border-[#DDE2EA] p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-sm font-extrabold text-[#1D2433]">
                Specifications
              </h2>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0071CE] hover:underline"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Inspect material close-up</span>
              </button>
            </div>
            <dl className="divide-y divide-[#F2F4F7] text-xs">
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#5A6478]">Materials</dt>
                <dd className="text-[#1D2433] font-semibold text-right">{product.material}</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#5A6478]">Made in</dt>
                <dd className="text-[#1D2433] font-semibold text-right">{product.origin}</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#5A6478]">Weight</dt>
                <dd className="text-[#1D2433] font-semibold text-right">{product.weight}</dd>
              </div>
              {product.specs.map((spec) => (
                <div key={spec.label} className="py-2 flex justify-between gap-4">
                  <dt className="text-[#5A6478]">{spec.label}</dt>
                  <dd className="text-[#1D2433] font-semibold text-right">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* COL 3: STICKY WALMART BUY BOX */}
        <aside className="lg:col-span-3 lg:sticky lg:top-[132px]">
          <div className="bg-white rounded-2xl border border-[#DDE2EA] shadow-sm p-5 space-y-4">
            {/* Price & Savings */}
            <div>
              <div className="flex items-baseline flex-wrap gap-2">
                <span className="font-display text-3xl font-extrabold text-[#1D2433] tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-[#5A6478] line-through tabular-nums">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
              </div>
              {savings > 0 && (
                <div className="mt-1 inline-block px-2 py-0.5 rounded-sm bg-[#E8F5EE] text-[#0E7B3F] text-xs font-bold tabular-nums">
                  You save {formatPrice(savings)} ({discountPct}%)
                </div>
              )}
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#0E7B3F] font-semibold">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Order within {cutoffLabel} for next-day arrival</span>
              </div>
            </div>

            {/* Fulfillment Selector Cards */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeFulfillment('delivery')}
                className={`p-3 rounded-xl border-2 text-left transition-colors ${
                  fulfillment === 'delivery'
                    ? 'border-[#0071CE] bg-[#EBF4FC]'
                    : 'border-[#DDE2EA] hover:border-[#1D2433]'
                }`}
              >
                <Truck className="w-4 h-4 text-[#0071CE] mb-1" />
                <div className="text-xs font-bold text-[#1D2433]">Delivery</div>
                <div className="text-[11px] text-[#0E7B3F] font-semibold mt-0.5">
                  Arrives tomorrow
                </div>
              </button>
              <button
                type="button"
                onClick={() => onChangeFulfillment('pickup')}
                className={`p-3 rounded-xl border-2 text-left transition-colors ${
                  fulfillment === 'pickup'
                    ? 'border-[#0071CE] bg-[#EBF4FC]'
                    : 'border-[#DDE2EA] hover:border-[#1D2433]'
                }`}
              >
                <Store className="w-4 h-4 text-[#0071CE] mb-1" />
                <div className="text-xs font-bold text-[#1D2433]">Pickup</div>
                <div className="text-[11px] text-[#0E7B3F] font-semibold mt-0.5">
                  {product.pickupText}
                </div>
              </button>
            </div>

            {/* Live Stock Status */}
            <div className="text-xs font-bold">
              {availableQty > 0 ? (
                <span className={availableQty <= 3 ? 'text-[#C81E1E]' : 'text-[#0E7B3F]'}>
                  {availableQty <= 3
                    ? `Hurry — only ${availableQty} left in ${selectedSize}!`
                    : `In stock (${availableQty} ready in ${selectedSize})`}
                </span>
              ) : (
                <span className="text-[#C81E1E]">
                  {selectedSize} is currently out of stock
                </span>
              )}
            </div>

            {/* Quantity Picker + Add to Cart */}
            <div className="space-y-2.5">
              {variantCartQty > 0 ? (
                <div className="flex items-center justify-between h-11 px-2 rounded-full bg-[#0071CE] text-white font-bold">
                  <button
                    type="button"
                    onClick={() => onDecrementVariant(product.id, selectedSize, activeColor.name)}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#004C91]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-sm tabular-nums">{variantCartQty} in cart</span>
                  <button
                    type="button"
                    disabled={availableQty <= 0}
                    onClick={() => onAddToCart(product, selectedSize, activeColor.name, 1)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      availableQty <= 0 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#004C91]'
                    }`}
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  {availableQty > 1 && (
                    <select
                      aria-label="Quantity"
                      value={Math.min(addQty, availableQty)}
                      onChange={(e) => setAddQty(parseInt(e.target.value, 10))}
                      className="h-11 px-3 rounded-full border border-[#DDE2EA] bg-white text-xs font-extrabold text-[#1D2433] shrink-0"
                    >
                      {Array.from({ length: Math.min(availableQty, 8) }, (_, i) => i + 1).map(
                        (n) => (
                          <option key={n} value={n}>
                            Qty {n}
                          </option>
                        )
                      )}
                    </select>
                  )}
                  <button
                    type="button"
                    disabled={availableQty <= 0}
                    onClick={() => onAddToCart(product, selectedSize, activeColor.name, addQty)}
                    className={`flex-1 h-11 rounded-full text-sm font-extrabold transition-colors ${
                      availableQty > 0
                        ? 'bg-[#0071CE] hover:bg-[#004C91] text-white'
                        : 'bg-[#F2F4F7] text-[#5A6478] cursor-not-allowed'
                    }`}
                  >
                    {availableQty > 0 ? 'Add to cart' : 'Out of stock'}
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={availableQty <= 0 && variantCartQty === 0}
                onClick={() => onBuyNow(product, selectedSize, activeColor.name)}
                className="w-full h-10 rounded-full bg-[#FFC220] hover:bg-[#f5b400] text-[#1D2433] text-sm font-extrabold transition-colors disabled:opacity-50"
              >
                Buy now
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product)}
                className="w-full h-10 rounded-full border border-[#DDE2EA] hover:border-[#0071CE] bg-white text-[#1D2433] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isWishlisted ? 'text-[#0071CE] fill-[#0071CE]' : 'text-[#5A6478]'
                  }`}
                />
                <span>{isWishlisted ? 'Saved to list' : 'Add to list'}</span>
              </button>

              {(onToggleCompare || onOpenPriceAlert) && (
                <div className="grid grid-cols-2 gap-2">
                  {onToggleCompare && (
                    <button
                      type="button"
                      onClick={() => onToggleCompare(product)}
                      className={`h-9 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        compareIds.includes(product.id)
                          ? 'border-[#0071CE] bg-[#EBF4FC] text-[#0071CE]'
                          : 'border-[#DDE2EA] hover:border-[#0071CE] bg-white text-[#1D2433]'
                      }`}
                    >
                      <GitCompareArrows className="w-3.5 h-3.5" />
                      <span>{compareIds.includes(product.id) ? 'Comparing' : 'Compare'}</span>
                    </button>
                  )}
                  {onOpenPriceAlert && (
                    <button
                      type="button"
                      onClick={() => onOpenPriceAlert(product)}
                      className={`h-9 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        hasPriceAlert
                          ? 'border-[#0E7B3F] bg-[#E8F5EE] text-[#0E7B3F]'
                          : 'border-[#DDE2EA] hover:border-[#0071CE] bg-white text-[#1D2433]'
                      }`}
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>{hasPriceAlert ? 'Alert active' : 'Price alert'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#F2F4F7] space-y-2 text-[11px] text-[#5A6478]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0071CE] shrink-0" />
                <span>Sold and shipped by <strong className="text-[#1D2433]">KAYVORA</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-3.5 h-3.5 text-[#0E7B3F] shrink-0" />
                <span>Free 30-day returns with prepaid label</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* FREQUENTLY BOUGHT TOGETHER BUNDLE */}
      {bundleItems.length >= 2 && (
        <section className="mt-8 bg-white rounded-2xl border border-[#DDE2EA] p-5 md:p-6">
          <h2 className="font-display text-lg font-extrabold text-[#1D2433] mb-4">
            Frequently bought together
          </h2>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-3 md:gap-4">
              {bundleItems.map((item, idx) => (
                <div key={item.id} className="flex items-center gap-3">
                  {idx > 0 && <Plus className="w-5 h-5 text-[#5A6478] shrink-0" />}
                  <label className="relative flex flex-col w-28 sm:w-32 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={Boolean(bundleChecked[item.id])}
                      onChange={(e) =>
                        setBundleChecked((prev) => ({
                          ...prev,
                          [item.id]: e.target.checked,
                        }))
                      }
                      className="absolute top-1.5 left-1.5 z-10 w-4 h-4 accent-[#0071CE]"
                    />
                    <div
                      className={`aspect-square rounded-xl border-2 overflow-hidden bg-[#F9FAFB] transition-colors ${
                        bundleChecked[item.id] ? 'border-[#0071CE]' : 'border-[#DDE2EA] opacity-60'
                      }`}
                    >
                      <StudioMedia media={item.primaryMedia} className="w-full h-full" />
                    </div>
                    <span className="mt-1.5 text-[11px] font-bold text-[#1D2433] line-clamp-1">
                      {idx === 0 ? 'This item' : item.name}
                    </span>
                    <span className="text-xs font-extrabold text-[#0071CE] tabular-nums">
                      {formatPrice(item.price)}
                    </span>
                  </label>
                </div>
              ))}
            </div>

            <div className="bg-[#F2F4F7] rounded-xl p-4 min-w-[230px] border border-[#DDE2EA] space-y-2.5">
              <div>
                <div className="text-xs text-[#5A6478]">
                  Total for {selectedBundleProducts.length}{' '}
                  {selectedBundleProducts.length === 1 ? 'item' : 'items'}:
                </div>
                <div className="font-display text-2xl font-extrabold text-[#1D2433] tabular-nums">
                  {formatPrice(bundleTotal)}
                </div>
                {bundleSavings > 0 && (
                  <div className="text-xs font-bold text-[#0E7B3F] tabular-nums">
                    Total Rollback savings: {formatPrice(bundleSavings)}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={selectedBundleProducts.length === 0}
                onClick={handleAddBundle}
                className="w-full h-10 rounded-full bg-[#0071CE] hover:bg-[#004C91] disabled:opacity-50 text-white text-xs font-extrabold transition-colors"
              >
                Add selected ({selectedBundleProducts.length}) to cart
              </button>
            </div>
          </div>
        </section>
      )}

      {/* CUSTOMER REVIEWS WITH DISTRIBUTION BARS & HELPFUL VOTING */}
      <section
        id="customer-reviews"
        className="mt-8 bg-white rounded-2xl border border-[#DDE2EA] p-5 md:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-5 border-b border-[#F2F4F7]">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="font-display text-xl font-extrabold text-[#1D2433]">
              Customer reviews
            </h2>
            <div className="flex items-center gap-2">
              <span className="font-display text-4xl font-extrabold text-[#1D2433] tabular-nums">
                {product.rating}
              </span>
              <div>
                <StarRating rating={product.rating} size="md" />
                <div className="text-xs text-[#5A6478] mt-0.5 tabular-nums">
                  {totalReviewsCount} verified ratings
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReviewFormOpen((o) => !o)}
              className="mt-3 h-9 px-5 rounded-full border-2 border-[#1D2433] text-xs font-extrabold text-[#1D2433] hover:bg-[#1D2433] hover:text-white transition-colors"
            >
              {reviewFormOpen ? 'Cancel review' : 'Write a review'}
            </button>
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            {ratingBars.map((row) => (
              <div key={row.stars} className="flex items-center gap-2.5 text-xs">
                <span className="w-8 font-bold text-[#1D2433] tabular-nums">{row.stars} ★</span>
                <div className="flex-1 h-2.5 rounded-full bg-[#F2F4F7] overflow-hidden">
                  <div
                    className="h-full bg-[#FFC220] rounded-full"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[#5A6478] tabular-nums">{row.pct}%</span>
              </div>
            ))}
          </div>

          <div className="lg:col-span-3 flex lg:flex-col justify-start lg:justify-center gap-2">
            {(
              [
                { id: 'all', label: `All (${reviews.length})` },
                { id: '5', label: '5-star only' },
                { id: 'verified', label: 'Verified buyers' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReviewFilter(f.id)}
                className={`h-8 px-3.5 rounded-full text-xs font-bold transition-colors text-left ${
                  reviewFilter === f.id
                    ? 'bg-[#0071CE] text-white'
                    : 'bg-[#F2F4F7] text-[#1D2433] hover:bg-[#EBF4FC]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {revSubmitted && (
          <div className="mt-4 px-4 py-3 rounded-xl bg-[#E8F5EE] text-[#0E7B3F] text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>Thank you! Your review has been posted and saved.</span>
          </div>
        )}

        {reviewFormOpen && (
          <form
            onSubmit={handleReviewSubmit}
            className="mt-5 p-4 rounded-xl bg-[#F2F4F7] border border-[#DDE2EA] space-y-3 max-w-2xl"
          >
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label htmlFor="rev-author" className="block text-xs font-bold text-[#1D2433] mb-1">
                  Your name
                </label>
                <input
                  id="rev-author"
                  type="text"
                  required
                  value={revAuthor}
                  onChange={(e) => setRevAuthor(e.target.value)}
                  placeholder="Alex T."
                  className="h-9 px-3 rounded-lg bg-white border border-[#DDE2EA] text-xs text-[#1D2433]"
                />
              </div>
              <div>
                <span className="block text-xs font-bold text-[#1D2433] mb-1">Rating</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= revRating ? 'text-[#FFC220] fill-[#FFC220]' : 'text-[#DDE2EA]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="rev-title" className="block text-xs font-bold text-[#1D2433] mb-1">
                Review headline
              </label>
              <input
                id="rev-title"
                type="text"
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Great quality and fast shipping"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#DDE2EA] text-xs text-[#1D2433]"
              />
            </div>

            <div>
              <label htmlFor="rev-body" className="block text-xs font-bold text-[#1D2433] mb-1">
                Details
              </label>
              <textarea
                id="rev-body"
                required
                rows={3}
                value={revBody}
                onChange={(e) => setRevBody(e.target.value)}
                placeholder="Share how it fits, looks, and performs..."
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#DDE2EA] text-xs text-[#1D2433]"
              />
            </div>

            <button
              type="submit"
              className="h-9 px-5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-bold transition-colors"
            >
              Submit review
            </button>
          </form>
        )}

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReviews.length === 0 ? (
            <p className="text-xs text-[#5A6478]">
              Be the first to share a detailed review for this filter! Rated {product.rating}★ across {product.reviewCount} quick buyer ratings.
            </p>
          ) : (
            filteredReviews.map((rev) => (
              <article
                key={rev.id}
                className="p-4 rounded-xl border border-[#DDE2EA] bg-[#F9FAFB] flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating ? 'text-[#FFC220] fill-[#FFC220]' : 'text-[#DDE2EA]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-[#5A6478]">{rev.date}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#1D2433]">{rev.title}</h3>
                  <p className="text-xs text-[#5A6478] leading-relaxed">{rev.body}</p>
                </div>

                <div className="pt-2 border-t border-[#DDE2EA]/70 flex items-center justify-between text-[11px]">
                  <div className="text-[#5A6478] flex items-center gap-2">
                    <span className="font-semibold text-[#1D2433]">{rev.author}</span>
                    {rev.verified && (
                      <span className="text-[#0E7B3F] font-semibold">Verified</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpvoteReview(product.id, rev.id)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#DDE2EA] hover:border-[#0071CE] text-[#5A6478] hover:text-[#0071CE] font-semibold transition-colors"
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span className="tabular-nums">Helpful ({rev.helpfulCount ?? 0})</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* INTERACTIVE CUSTOMER QUESTIONS & ANSWERS ACCORDION */}
      <ProductQASection product={product} />

      {/* CUSTOMERS ALSO BOUGHT */}
      <section className="mt-8">
        <h2 className="font-display text-xl font-extrabold text-[#1D2433] mb-4">
          Customers also bought
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {relatedProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              cartQtyForProduct={getProductCartQty(p.id)}
              isWishlisted={wishlistIds.includes(p.id)}
              isCompared={compareIds.includes(p.id)}
              totalAvailableStock={getTotalAvailableStock(p)}
              onSelectProduct={onSelectProduct}
              onQuickView={onQuickView}
              onQuickAdd={onQuickAdd}
              onQuickDecrement={onQuickDecrement}
              onToggleWishlist={onToggleWishlist}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      </section>

      {/* RECENTLY VIEWED */}
      {recentProducts.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-extrabold text-[#1D2433] mb-4">
            Recently viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                cartQtyForProduct={getProductCartQty(p.id)}
                isWishlisted={wishlistIds.includes(p.id)}
                isCompared={compareIds.includes(p.id)}
                totalAvailableStock={getTotalAvailableStock(p)}
                onSelectProduct={onSelectProduct}
                onQuickView={onQuickView}
                onQuickAdd={onQuickAdd}
                onQuickDecrement={onQuickDecrement}
                onToggleWishlist={onToggleWishlist}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </section>
      )}

      {/* STICKY MOBILE BOTTOM BUY BAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DDE2EA] px-4 py-3 shadow-lg flex items-center justify-between gap-3">
        <div>
          <div className="font-display text-xl font-extrabold text-[#1D2433] tabular-nums leading-none">
            {formatPrice(product.price)}
          </div>
          <div className="text-[11px] font-semibold text-[#5A6478] mt-0.5">
            Size {selectedSize} · {availableQty > 0 ? 'In stock' : 'Out'}
          </div>
        </div>
        <button
          type="button"
          disabled={availableQty <= 0}
          onClick={() => onAddToCart(product, selectedSize, activeColor.name, 1)}
          className="h-10 px-6 rounded-full bg-[#0071CE] hover:bg-[#004C91] disabled:opacity-50 text-white text-sm font-extrabold"
        >
          Add to cart
        </button>
      </div>

      {/* High-Resolution Interactive Material & Fabric Zoom Modal */}
      <ImageZoomModal
        open={lightboxOpen}
        product={product}
        selectedImageIdx={selectedImageIdx}
        selectedColorIdx={selectedColorIdx}
        selectedSize={selectedSize}
        availableQty={availableQty}
        onClose={() => setLightboxOpen(false)}
        onSelectImage={setSelectedImageIdx}
        onSelectColor={setSelectedColorIdx}
        onAddToCart={() => {
          onAddToCart(product, selectedSize, activeColor.name, 1);
          setLightboxOpen(false);
        }}
      />

      {/* Interactive Size & Fit Advisor Modal */}
      <SizeAdvisorModal
        open={sizeAdvisorOpen}
        product={product}
        fitProfile={fitProfile}
        onSaveProfile={onSaveFitProfile}
        getAvailableStock={getAvailableStock}
        onClose={() => setSizeAdvisorOpen(false)}
        onApplySize={(size) => setSelectedSize(size)}
        onApplyAndAdd={(size) => {
          setSelectedSize(size);
          onAddToCart(product, size, activeColor.name, 1);
        }}
      />

      {/* Detailed Interactive Size Guide Modal (Metric & Imperial) */}
      <SizeGuideModal
        open={sizeGuideOpen}
        product={product}
        selectedSize={selectedSize}
        getAvailableStock={getAvailableStock}
        onClose={() => setSizeGuideOpen(false)}
        onSelectSize={(size) => setSelectedSize(size)}
      />
    </div>
  );
}
