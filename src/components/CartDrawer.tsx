import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Heart,
  MapPin,
  Minus,
  Package,
  PackageCheck,
  Plus,
  ShoppingCart,
  Store,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { formatPrice, getProductById, PROMO_CODES } from '../data/catalog';
import {
  CartDrawerTab,
  CartItem,
  FulfillmentMethod,
  PlacedOrder,
  Product,
} from '../types/store';
import { StudioMedia } from './StudioMedia';

interface CartDrawerProps {
  open: boolean;
  activeTab: CartDrawerTab;
  initialStep?: 'bag' | 'checkout';
  fulfillment: FulfillmentMethod;
  onChangeTab: (tab: CartDrawerTab) => void;
  items: CartItem[];
  wishlistIds: string[];
  orders: PlacedOrder[];
  findProduct?: (productId: string) => Product | undefined;
  getAvailableStock: (productId: string, size: string) => number;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onMoveWishlistToBag: (product: Product) => void;
  onRemoveWishlist: (product: Product) => void;
  onPlaceOrder: (order: PlacedOrder) => void;
  onSelectProduct: (productId: string) => void;
}

const FREE_SHIPPING_THRESHOLD = 100;
interface TrackingStage {
  key: string;
  label: string;
  shortLabel: string;
  unlockSec: number;
  icon: typeof Package;
  getMessage: (city: string) => string;
}

const DELIVERY_STAGES: TrackingStage[] = [
  {
    key: 'confirmed',
    label: 'Order Confirmed',
    shortLabel: 'Confirmed',
    unlockSec: 0,
    icon: Check,
    getMessage: () => 'Order verified and sent to fulfillment center.',
  },
  {
    key: 'packed',
    label: 'Packed & Checked',
    shortLabel: 'Packed',
    unlockSec: 12,
    icon: Package,
    getMessage: () => 'Items scanned, sealed, and labeled for dispatch.',
  },
  {
    key: 'shipped',
    label: 'In Transit',
    shortLabel: 'Shipped',
    unlockSec: 28,
    icon: Truck,
    getMessage: () => 'Carrier picked up package — en route to local sorting hub.',
  },
  {
    key: 'out',
    label: 'Out for Delivery',
    shortLabel: 'Nearby',
    unlockSec: 50,
    icon: MapPin,
    getMessage: (city) => `Courier is nearby and heading to ${city}.`,
  },
  {
    key: 'delivered',
    label: 'Delivered',
    shortLabel: 'Delivered',
    unlockSec: 80,
    icon: PackageCheck,
    getMessage: (city) => `Delivered to ${city}. Thank you for shopping with KAYVORA!`,
  },
];

const PICKUP_STAGES: TrackingStage[] = [
  {
    key: 'confirmed',
    label: 'Order Confirmed',
    shortLabel: 'Confirmed',
    unlockSec: 0,
    icon: Check,
    getMessage: () => 'Pickup order confirmed at your selected store.',
  },
  {
    key: 'picking',
    label: 'Picking Items',
    shortLabel: 'Picking',
    unlockSec: 12,
    icon: Package,
    getMessage: () => 'Store associate is gathering your items from shelves.',
  },
  {
    key: 'qc',
    label: 'Quality Check',
    shortLabel: 'Checked',
    unlockSec: 28,
    icon: MapPin,
    getMessage: () => 'Items verified and staged at pickup desk.',
  },
  {
    key: 'ready',
    label: 'Ready for Pickup',
    shortLabel: 'Ready',
    unlockSec: 50,
    icon: Store,
    getMessage: (city) => `Ready for curbside or counter pickup in ${city}.`,
  },
  {
    key: 'picked',
    label: 'Picked Up',
    shortLabel: 'Complete',
    unlockSec: 80,
    icon: PackageCheck,
    getMessage: () => 'Order collected. Enjoy your purchase!',
  },
];

function getTrackingSnapshot(
  createdAt: number,
  now: number,
  fulfillment: FulfillmentMethod
): {
  stages: TrackingStage[];
  stageIdx: number;
  progressPct: number;
  isComplete: boolean;
  etaText: string;
  countdownText: string;
  estimatedArrivalAt: number;
} {
  const stages = fulfillment === 'pickup' ? PICKUP_STAGES : DELIVERY_STAGES;
  const elapsedSec = Math.max(0, (now - createdAt) / 1000);
  const totalSec = stages[stages.length - 1].unlockSec;

  let stageIdx = 0;
  for (let i = 0; i < stages.length; i++) {
    if (elapsedSec >= stages[i].unlockSec) stageIdx = i;
  }

  const isComplete = stageIdx === stages.length - 1;
  const progressPct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));
  const remainingSec = Math.max(0, Math.ceil(totalSec - elapsedSec));
  const estimatedArrivalAt = createdAt + totalSec * 1000;

  const arrivalLabel = new Date(estimatedArrivalAt).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const countdownText = isComplete
    ? fulfillment === 'pickup'
      ? 'Collected'
      : 'Arrived'
    : mins > 0
    ? `${mins}m ${String(secs).padStart(2, '0')}s`
    : `${secs}s`;

  const etaText = isComplete
    ? fulfillment === 'pickup'
      ? `Completed at ${arrivalLabel}`
      : `Delivered at ${arrivalLabel}`
    : fulfillment === 'pickup'
    ? `Est. ready by ${arrivalLabel}`
    : `Est. delivery by ${arrivalLabel}`;

  return {
    stages,
    stageIdx,
    progressPct,
    isComplete,
    etaText,
    countdownText,
    estimatedArrivalAt,
  };
}

function formatStageTimestamp(createdAt: number, unlockSec: number): string {
  return new Date(createdAt + unlockSec * 1000).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function CartDrawer({
  open,
  activeTab,
  initialStep = 'bag',
  fulfillment,
  onChangeTab,
  items,
  wishlistIds,
  orders,
  findProduct = getProductById,
  getAvailableStock,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onMoveWishlistToBag,
  onRemoveWishlist,
  onPlaceOrder,
  onSelectProduct,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [latestOrder, setLatestOrder] = useState<PlacedOrder | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [formError, setFormError] = useState('');

  // Promo code state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoFeedback, setPromoFeedback] = useState('');

  // Sync step when drawer opens via "Buy now"
  useEffect(() => {
    if (open && activeTab === 'bag' && initialStep === 'checkout' && items.length > 0) {
      setStep('checkout');
    } else if (!open) {
      setStep('bag');
    }
  }, [open, activeTab, initialStep, items.length]);

  // Live 1s clock tick for smooth real-time order tracking progress & ETA countdown
  const [now, setNow] = useState(Date.now());
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!open || (activeTab !== 'orders' && step !== 'confirmed')) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, activeTab, step]);

  const toggleOrderTimeline = (orderNumber: string, defaultExpanded: boolean) => {
    setExpandedOrderIds((prev) => {
      const current = prev[orderNumber] ?? defaultExpanded;
      return { ...prev, [orderNumber]: !current };
    });
  };

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const productSavings = items.reduce((sum, item) => {
    const unitSave =
      item.originalPrice && item.originalPrice > item.price
        ? item.originalPrice - item.price
        : 0;
    return sum + unitSave * item.quantity;
  }, 0);

  const promoRule = appliedPromo ? PROMO_CODES[appliedPromo] : null;
  const discount = promoRule?.percentOff ? subtotal * promoRule.percentOff : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const qualifiesFreeShipping =
    fulfillment === 'pickup' ||
    promoRule?.freeShipping ||
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping = qualifiesFreeShipping || subtotal === 0 ? 0 : 9;
  const total = discountedSubtotal + shipping;
  const remainingForFree = Math.max(FREE_SHIPPING_THRESHOLD - discountedSubtotal, 0);

  const wishlistProducts = wishlistIds
    .map((id) => findProduct(id))
    .filter((p): p is Product => Boolean(p));

  const bagCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleApplyPromo = (e: FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoFeedback(`Applied: ${PROMO_CODES[code].label}`);
      setPromoInput('');
    } else {
      setPromoFeedback('Invalid code. Try SAVE10, KAYVORA10, or FREESHIP.');
    }
  };

  const handleResetAndClose = () => {
    setStep('bag');
    setFormError('');
    onClose();
  };

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.includes('@') || !address.trim() || !city.trim()) {
      setFormError('Please enter your name, a valid email address, street address, and city.');
      return;
    }
    setFormError('');
    const order: PlacedOrder = {
      orderNumber: `NR-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: Date.now(),
      customerName: fullName.trim(),
      email: email.trim(),
      address: address.trim(),
      city: city.trim(),
      fulfillment,
      items: [...items],
      subtotal,
      productSavings,
      discount,
      promoCode: appliedPromo,
      shipping,
      total,
    };
    setLatestOrder(order);
    onPlaceOrder(order);
    setAppliedPromo(null);
    setPromoFeedback('');
    setStep('confirmed');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart, Saved Items, and Orders"
    >
      <div
        className="absolute inset-0 bg-[#1D2433]/50 backdrop-blur-[2px]"
        onClick={handleResetAndClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-[#F2F4F7] text-[#1D2433] h-full flex flex-col shadow-2xl animate-drawer-in">
        {/* Top Blue Retail Header */}
        <div className="bg-[#0071CE] text-white px-5 pt-4">
          <div className="flex items-center justify-between pb-3">
            <h2 className="font-display text-lg font-extrabold tracking-tight flex items-center gap-2">
              {activeTab === 'wishlist' ? (
                <>
                  <Heart className="w-5 h-5" />
                  <span>Saved Items</span>
                </>
              ) : activeTab === 'orders' ? (
                <>
                  <Package className="w-5 h-5" />
                  <span>Your Orders</span>
                </>
              ) : step === 'checkout' ? (
                <span>Checkout</span>
              ) : step === 'confirmed' ? (
                <span>Order Confirmed</span>
              ) : (
                <>
                  <ShoppingCart className="w-5 h-5" />
                  <span>Cart ({bagCount} {bagCount === 1 ? 'item' : 'items'})</span>
                </>
              )}
            </h2>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="p-1.5 rounded-full hover:bg-[#004C91] transition-colors"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-3 text-xs font-bold">
            {(
              [
                { id: 'bag', label: `Cart (${bagCount})` },
                { id: 'wishlist', label: `Saved (${wishlistProducts.length})` },
                { id: 'orders', label: `Orders (${orders.length})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onChangeTab(tab.id);
                    if (tab.id !== 'bag') setStep('bag');
                  }}
                  className={`pb-3 text-center border-b-2 transition-colors whitespace-nowrap tabular-nums ${
                    active
                      ? 'border-[#FFC220] text-white'
                      : 'border-transparent text-white/75 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* SAVED / WISHLIST TAB */}
          {activeTab === 'wishlist' ? (
            wishlistProducts.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#DDE2EA] p-10 text-center">
                <Heart className="w-8 h-8 mx-auto text-[#0071CE]/40 mb-3" />
                <p className="text-sm font-bold text-[#1D2433]">No saved items yet</p>
                <p className="text-xs text-[#5A6478] mt-1">
                  Tap the heart icon on any product to save it for later.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {wishlistProducts.map((product) => (
                  <li
                    key={product.id}
                    className="bg-white rounded-xl border border-[#DDE2EA] p-3 flex gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProduct(product.id);
                        handleResetAndClose();
                      }}
                      className="w-20 h-20 rounded-lg border border-[#F2F4F7] shrink-0 overflow-hidden bg-[#F9FAFB]"
                    >
                      <StudioMedia media={product.primaryMedia} className="w-full h-full" />
                    </button>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProduct(product.id);
                            handleResetAndClose();
                          }}
                          className="text-left text-xs font-bold text-[#1D2433] hover:text-[#0071CE] hover:underline line-clamp-2 leading-snug"
                        >
                          {product.name}
                        </button>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-sm font-extrabold tabular-nums text-[#1D2433]">
                            {formatPrice(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] text-[#5A6478] line-through tabular-nums">
                              {formatPrice(product.originalPrice)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onMoveWishlistToBag(product)}
                          className="h-7 px-3 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-[11px] font-bold transition-colors"
                        >
                          Move to cart
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveWishlist(product)}
                          className="text-[11px] font-semibold text-[#5A6478] hover:text-[#C81E1E]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : activeTab === 'orders' ? (
            /* REAL-TIME ORDER TRACKING TAB */
            orders.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#DDE2EA] p-10 text-center">
                <Package className="w-8 h-8 mx-auto text-[#0071CE]/40 mb-3" />
                <p className="text-sm font-bold text-[#1D2433]">No orders yet</p>
                <p className="text-xs text-[#5A6478] mt-1">
                  Completed orders and live delivery tracking will show up here.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {orders.map((order, orderIndex) => {
                  const orderFulfill: FulfillmentMethod = order.fulfillment ?? 'delivery';
                  const snap = getTrackingSnapshot(order.createdAt, now, orderFulfill);
                  const activeStage = snap.stages[snap.stageIdx];
                  const orderSavings = (order.productSavings ?? 0) + (order.discount ?? 0);
                  const trackingCode = `TRK-${order.orderNumber.replace(/[^A-Z0-9]/gi, '')}`;
                  const defaultExpanded = orderIndex === 0;
                  const timelineOpen = expandedOrderIds[order.orderNumber] ?? defaultExpanded;

                  return (
                    <div
                      key={order.orderNumber}
                      className="bg-white rounded-xl border border-[#DDE2EA] p-4 space-y-3.5 shadow-2xs"
                    >
                      {/* Header Row */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold text-[#0071CE] tabular-nums">
                              Order #{order.orderNumber}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                                snap.isComplete
                                  ? 'bg-[#E8F5EE] text-[#0E7B3F]'
                                  : 'bg-[#EBF4FC] text-[#0071CE]'
                              }`}
                            >
                              {!snap.isComplete && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-[#0071CE] animate-pulse"
                                  aria-hidden="true"
                                />
                              )}
                              {snap.isComplete ? 'Completed' : 'Live'}
                            </span>
                          </div>
                          <div className="mt-0.5 text-sm font-extrabold text-[#1D2433]">
                            {activeStage.label}
                          </div>
                          <div className="text-[11px] text-[#5A6478] tabular-nums">
                            Tracking: {trackingCode}
                          </div>
                        </div>
                        <span className="text-sm font-extrabold tabular-nums text-[#1D2433] shrink-0">
                          {formatPrice(order.total)}
                        </span>
                      </div>

                      {/* Live Estimated Delivery / Pickup Banner */}
                      <div
                        className={`rounded-lg px-3 py-2 flex items-center justify-between gap-2 border ${
                          snap.isComplete
                            ? 'bg-[#E8F5EE] border-[#0E7B3F]/20 text-[#0E7B3F]'
                            : 'bg-[#F0F6FC] border-[#0071CE]/15 text-[#004C91]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="text-xs font-bold truncate">{snap.etaText}</span>
                        </div>
                        <span className="text-[11px] font-extrabold tabular-nums shrink-0 px-2 py-0.5 rounded-full bg-white/80">
                          {snap.isComplete ? snap.countdownText : `${snap.progressPct}% · ${snap.countdownText}`}
                        </span>
                      </div>

                      {/* Animated 5-Stage Live Progress Bar */}
                      <div className="pt-1 pb-0.5" aria-label={`Order progress: ${snap.progressPct}%`}>
                        <div className="relative px-2">
                          {/* Background track */}
                          <div
                            className="absolute left-3 right-3 top-3.5 h-1.5 rounded-full bg-[#E5E9F0]"
                            aria-hidden="true"
                          />
                          {/* Smooth active fill track */}
                          <div
                            className={`absolute left-3 top-3.5 h-1.5 rounded-full transition-all duration-700 ease-out ${
                              snap.isComplete ? 'bg-[#0E7B3F]' : 'bg-[#0071CE]'
                            }`}
                            style={{
                              width: `calc((100% - 24px) * ${snap.progressPct / 100})`,
                            }}
                            aria-hidden="true"
                          />

                          {/* Stage Nodes */}
                          <div className="relative flex items-start justify-between">
                            {snap.stages.map((st, idx) => {
                              const Icon = st.icon;
                              const completed = idx < snap.stageIdx || (idx === snap.stageIdx && snap.isComplete);
                              const active = idx === snap.stageIdx && !snap.isComplete;
                              return (
                                <div key={st.key} className="flex flex-col items-center w-12">
                                  <div
                                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                                      completed
                                        ? 'bg-[#0E7B3F] border-[#0E7B3F] text-white'
                                        : active
                                        ? 'bg-[#0071CE] border-[#0071CE] text-white tracking-active-ring'
                                        : 'bg-white border-[#DDE2EA] text-[#98A2B3]'
                                    }`}
                                  >
                                    {completed ? (
                                      <Check className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
                                    ) : (
                                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                  </div>
                                  <span
                                    className={`mt-1.5 text-[10px] text-center leading-tight ${
                                      completed
                                        ? 'text-[#0E7B3F] font-bold'
                                        : active
                                        ? 'text-[#0071CE] font-extrabold'
                                        : 'text-[#5A6478]'
                                    }`}
                                  >
                                    {st.shortLabel}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <p className="mt-2.5 text-[11px] font-medium text-[#1D2433] bg-[#F8FAFD] border border-[#EEF1F5] rounded-lg px-2.5 py-2 leading-snug">
                          {activeStage.getMessage(order.city)}
                        </p>
                      </div>

                      {/* Expandable Live Updates Timeline */}
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleOrderTimeline(order.orderNumber, defaultExpanded)}
                          aria-expanded={timelineOpen}
                          className="w-full flex items-center justify-between text-[11px] font-bold text-[#0071CE] hover:text-[#004C91] py-1"
                        >
                          <span>
                            Delivery updates ({snap.stageIdx + 1} of {snap.stages.length})
                          </span>
                          {timelineOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>

                        {timelineOpen && (
                          <ol className="mt-1.5 space-y-2 border-l-2 border-[#DDE2EA] ml-2 pl-3.5">
                            {snap.stages
                              .slice(0, snap.stageIdx + 1)
                              .reverse()
                              .map((st, revIdx) => {
                                const isLatest = revIdx === 0;
                                return (
                                  <li key={`log-${st.key}`} className="relative text-[11px]">
                                    <span
                                      className={`absolute -left-[19px] top-1 w-2.5 h-2.5 rounded-full border-2 border-white ${
                                        isLatest
                                          ? snap.isComplete
                                            ? 'bg-[#0E7B3F]'
                                            : 'bg-[#0071CE]'
                                          : 'bg-[#0E7B3F]/70'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    <div className="flex items-center justify-between gap-2">
                                      <span
                                        className={`font-bold ${
                                          isLatest ? 'text-[#1D2433]' : 'text-[#5A6478]'
                                        }`}
                                      >
                                        {st.label}
                                      </span>
                                      <span className="text-[10px] text-[#5A6478] tabular-nums shrink-0">
                                        {formatStageTimestamp(order.createdAt, st.unlockSec)}
                                      </span>
                                    </div>
                                    <p className="text-[#5A6478] leading-snug mt-0.5">
                                      {st.getMessage(order.city)}
                                    </p>
                                  </li>
                                );
                              })}
                          </ol>
                        )}
                      </div>

                      {/* Order Items Summary */}
                      <div className="pt-2.5 border-t border-[#F2F4F7] text-xs text-[#5A6478] space-y-1">
                        {order.items.map((item) => (
                          <div key={item.key} className="flex justify-between gap-2">
                            <span className="truncate text-[#1D2433]">
                              {item.quantity}× {item.name} ({item.size})
                            </span>
                            <span className="tabular-nums shrink-0 font-semibold">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#5A6478]">
                        <span className="inline-flex items-center gap-1 capitalize">
                          {orderFulfill === 'pickup' ? (
                            <Store className="w-3 h-3 text-[#0071CE]" />
                          ) : (
                            <Truck className="w-3 h-3 text-[#0071CE]" />
                          )}
                          {orderFulfill} · {order.city}
                        </span>
                        {orderSavings > 0 && (
                          <span className="font-bold text-[#0E7B3F]">
                            Saved {formatPrice(orderSavings)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : step === 'confirmed' && latestOrder ? (
            <div className="bg-white rounded-xl border border-[#DDE2EA] p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#E8F5EE] text-[#0E7B3F] flex items-center justify-center mx-auto">
                <Check className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#0071CE] tabular-nums">
                  Order #{latestOrder.orderNumber}
                </div>
                <h3 className="mt-1 font-display text-2xl font-extrabold text-[#1D2433]">
                  Thanks for your order!
                </h3>
                <p className="mt-2 text-xs text-[#5A6478] leading-relaxed">
                  We&apos;ve sent confirmation to <strong>{latestOrder.email}</strong>. Track your{' '}
                  {latestOrder.fulfillment} progress live in the Orders tab.
                </p>
              </div>
              {(latestOrder.productSavings + latestOrder.discount > 0) && (
                <div className="px-3 py-2 rounded-lg bg-[#E8F5EE] text-[#0E7B3F] text-xs font-bold">
                  Total saved on this order: {formatPrice(latestOrder.productSavings + latestOrder.discount)}
                </div>
              )}
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep('bag');
                    onChangeTab('orders');
                  }}
                  className="w-full h-10 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-sm font-bold transition-colors"
                >
                  Track live order
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full h-10 rounded-full border border-[#DDE2EA] hover:bg-[#F2F4F7] text-[#1D2433] text-sm font-bold transition-colors"
                >
                  Continue shopping
                </button>
              </div>
            </div>
          ) : step === 'checkout' ? (
            <form
              id="noire-checkout-form"
              onSubmit={handleCheckoutSubmit}
              className="bg-white rounded-xl border border-[#DDE2EA] p-4 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#0071CE] bg-[#EBF4FC] px-3 py-2 rounded-lg">
                {fulfillment === 'pickup' ? (
                  <>
                    <Store className="w-4 h-4 shrink-0" />
                    <span>Free same-day store pickup selected</span>
                  </>
                ) : (
                  <>
                    <Truck className="w-4 h-4 shrink-0" />
                    <span>Delivery selected — arrives tomorrow</span>
                  </>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D2433] mb-1" htmlFor="chk-name">
                  Full name
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full h-10 px-3 bg-white border border-[#DDE2EA] rounded-lg text-sm focus:border-[#0071CE]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D2433] mb-1" htmlFor="chk-email">
                  Email address
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full h-10 px-3 bg-white border border-[#DDE2EA] rounded-lg text-sm focus:border-[#0071CE]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D2433] mb-1" htmlFor="chk-address">
                  Street address
                </label>
                <input
                  id="chk-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="42 Via Montenapoleone"
                  className="w-full h-10 px-3 bg-white border border-[#DDE2EA] rounded-lg text-sm focus:border-[#0071CE]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D2433] mb-1" htmlFor="chk-city">
                  City &amp; postal code
                </label>
                <input
                  id="chk-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Milan 20121"
                  className="w-full h-10 px-3 bg-white border border-[#DDE2EA] rounded-lg text-sm focus:border-[#0071CE]"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-[#C81E1E] bg-[#FEF2F2] px-3 py-2 rounded-lg border border-[#C81E1E]/25">
                  {formError}
                </p>
              )}

              <button
                type="button"
                onClick={() => setStep('bag')}
                className="text-xs font-bold text-[#0071CE] hover:underline"
              >
                ← Back to cart
              </button>
            </form>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#DDE2EA] p-10 text-center">
              <ShoppingCart className="w-10 h-10 mx-auto text-[#0071CE]/35 mb-3" />
              <p className="text-sm font-bold text-[#1D2433]">Your cart is empty</p>
              <p className="text-xs text-[#5A6478] mt-1">
                Explore Flash Deals &amp; Rollbacks for up to 30% off.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-5 h-10 px-6 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-sm font-bold transition-colors"
              >
                Start shopping
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Free shipping meter */}
              <div className="bg-white rounded-xl border border-[#DDE2EA] p-3.5">
                <div className="text-xs font-bold text-[#1D2433] flex items-center gap-1.5">
                  {fulfillment === 'pickup' ? (
                    <>
                      <Store className="w-4 h-4 text-[#0E7B3F]" />
                      <span className="text-[#0E7B3F]">Free same-day pickup unlocked!</span>
                    </>
                  ) : qualifiesFreeShipping ? (
                    <>
                      <Truck className="w-4 h-4 text-[#0E7B3F]" />
                      <span className="text-[#0E7B3F]">You unlocked free next-day delivery!</span>
                    </>
                  ) : (
                    <span>
                      Add <strong className="text-[#0071CE]">{formatPrice(remainingForFree)}</strong> more for free next-day delivery
                    </span>
                  )}
                </div>
                <div className="mt-2 h-2 rounded-full bg-[#DDE2EA] overflow-hidden">
                  <div
                    className="h-full bg-[#0E7B3F] transition-all duration-300"
                    style={{
                      width: `${
                        qualifiesFreeShipping
                          ? 100
                          : Math.min((discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100, 100)
                      }%`,
                    }}
                  />
                </div>
              </div>

              {/* Rollback Savings Callout */}
              {productSavings > 0 && (
                <div className="bg-[#E8F5EE] border border-[#0E7B3F]/20 rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#0E7B3F] flex items-center justify-between">
                  <span>Rollback &amp; Deal savings in cart</span>
                  <span className="tabular-nums">−{formatPrice(productSavings)}</span>
                </div>
              )}

              {/* Cart Items */}
              <ul className="space-y-2.5">
                {items.map((item) => {
                  const remaining = getAvailableStock(item.productId, item.size);
                  const canIncrement = remaining > 0;
                  const lineOriginal =
                    item.originalPrice && item.originalPrice > item.price
                      ? item.originalPrice * item.quantity
                      : null;
                  return (
                    <li
                      key={item.key}
                      className="bg-white rounded-xl border border-[#DDE2EA] p-3 flex gap-3"
                    >
                      <div className="w-20 h-20 rounded-lg border border-[#F2F4F7] shrink-0 overflow-hidden bg-[#F9FAFB]">
                        <StudioMedia media={item.media} className="w-full h-full" />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-xs font-bold text-[#1D2433] line-clamp-2 leading-snug">
                              {item.name}
                            </h3>
                            <div className="text-right shrink-0">
                              <div className="text-sm font-extrabold tabular-nums text-[#1D2433]">
                                {formatPrice(item.price * item.quantity)}
                              </div>
                              {lineOriginal && (
                                <div className="text-[11px] text-[#5A6478] line-through tabular-nums">
                                  {formatPrice(lineOriginal)}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="mt-1 text-[11px] text-[#5A6478]">
                            {item.colorway} · {item.size} ·{' '}
                            <span className="capitalize">{item.fulfillment ?? 'delivery'}</span>
                          </div>
                          {remaining <= 1 && (
                            <div className="mt-0.5 text-[11px] font-bold text-[#C81E1E]">
                              {remaining === 0
                                ? 'Last available unit in cart'
                                : 'Only 1 more left'}
                            </div>
                          )}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-[#DDE2EA] bg-white h-8 px-1">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, -1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#F2F4F7]"
                              aria-label={`Decrease quantity of ${item.name}`}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={!canIncrement}
                              onClick={() => onUpdateQty(item.key, 1)}
                              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                canIncrement
                                  ? 'hover:bg-[#F2F4F7]'
                                  : 'text-[#DDE2EA] cursor-not-allowed'
                              }`}
                              aria-label={`Increase quantity of ${item.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5A6478] hover:text-[#C81E1E]"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Promo Code Input */}
              <div className="bg-white rounded-xl border border-[#DDE2EA] p-3">
                {appliedPromo ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#0E7B3F]">
                      <Tag className="w-3.5 h-3.5" />
                      <span>
                        {appliedPromo} — {PROMO_CODES[appliedPromo].label}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null);
                        setPromoFeedback('');
                      }}
                      className="text-[#5A6478] hover:text-[#1D2433]"
                      aria-label="Remove promo code"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyPromo} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Promo code (e.g. SAVE10)"
                        aria-label="Promo code"
                        className="flex-1 min-w-0 h-9 px-3 bg-[#F2F4F7] border border-[#DDE2EA] rounded-full text-xs font-semibold uppercase focus:bg-white focus:border-[#0071CE]"
                      />
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-full bg-[#1D2433] hover:bg-[#0071CE] text-white text-xs font-bold shrink-0 transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                    {promoFeedback && (
                      <p className="text-[11px] font-medium text-[#5A6478] px-1">
                        {promoFeedback}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Checkout Footer */}
        {activeTab === 'bag' && step !== 'confirmed' && items.length > 0 && (
          <div className="p-4 border-t border-[#DDE2EA] bg-white space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#5A6478]">
                <span>Subtotal ({bagCount} {bagCount === 1 ? 'item' : 'items'})</span>
                <span className="tabular-nums font-semibold text-[#1D2433]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {productSavings > 0 && (
                <div className="flex justify-between text-[#0E7B3F] font-semibold">
                  <span>Savings</span>
                  <span className="tabular-nums">−{formatPrice(productSavings)}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-[#0E7B3F] font-semibold">
                  <span>Promo ({appliedPromo})</span>
                  <span className="tabular-nums">−{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5A6478]">
                <span>{fulfillment === 'pickup' ? 'Store pickup' : 'Delivery'}</span>
                <span className="tabular-nums font-semibold text-[#0E7B3F]">
                  {shipping === 0 ? 'Free' : formatPrice(shipping)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#DDE2EA] flex justify-between text-base font-extrabold text-[#1D2433]">
                <span>Estimated total</span>
                <span className="tabular-nums">{formatPrice(total)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-11 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-sm font-extrabold transition-colors"
              >
                Continue to checkout
              </button>
            ) : (
              <button
                type="submit"
                form="noire-checkout-form"
                className="w-full h-11 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-sm font-extrabold transition-colors"
              >
                Place order · {formatPrice(total)}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
