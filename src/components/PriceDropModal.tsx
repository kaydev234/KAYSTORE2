import { FormEvent, useEffect, useState } from 'react';
import { Bell, BellRing, Check, Mail, Trash2, X } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { PriceDropAlert, Product } from '../types/store';
import { StudioMedia } from './StudioMedia';

interface PriceDropModalProps {
  open: boolean;
  product: Product | null;
  alerts: PriceDropAlert[];
  onClose: () => void;
  onCreateAlert: (alert: Omit<PriceDropAlert, 'id' | 'createdAt'>) => void;
  onRemoveAlert: (alertId: string) => void;
  onSelectProduct: (productId: string) => void;
}

export function PriceDropModal({
  open,
  product,
  alerts,
  onClose,
  onCreateAlert,
  onRemoveAlert,
  onSelectProduct,
}: PriceDropModalProps) {
  const [email, setEmail] = useState('');
  const [targetPrice, setTargetPrice] = useState<number>(0);
  const [tab, setTab] = useState<'create' | 'manage'>('create');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (product) {
      setTab('create');
      setTargetPrice(Math.max(5, Math.round(product.price * 0.85)));
      setSubmitted(false);
    } else {
      setTab('manage');
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, product, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!product || !email.trim() || !email.includes('@')) return;
    const clampedTarget = Math.max(1, Math.min(product.price - 1, Math.round(targetPrice)));
    onCreateAlert({
      productId: product.id,
      productName: product.name,
      email: email.trim().toLowerCase(),
      currentPrice: product.price,
      targetPrice: clampedTarget,
      media: product.primaryMedia,
    });
    setSubmitted(true);
  };

  const applyPercentPreset = (pct: number) => {
    if (!product) return;
    setTargetPrice(Math.max(1, Math.round(product.price * (1 - pct))));
  };

  const dropPct =
    product && product.price > 0
      ? Math.max(1, Math.round(((product.price - targetPrice) / product.price) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Price drop alerts"
    >
      <div
        className="absolute inset-0 bg-[#1D2433]/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-[#DDE2EA] shadow-2xl overflow-hidden animate-pop-in flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0071CE] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#FFC220] text-[#1D2433] flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold leading-tight">
                Price Drop Alerts
              </h2>
              <p className="text-xs text-white/85">
                Get emailed immediately when prices drop to your target
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close price drop alerts"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        {product && (
          <div className="px-5 pt-3 border-b border-[#DDE2EA] flex gap-4 bg-[#F9FAFB]">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`pb-2.5 text-xs font-extrabold border-b-2 transition-colors ${
                tab === 'create'
                  ? 'border-[#0071CE] text-[#0071CE]'
                  : 'border-transparent text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              Set Alert
            </button>
            <button
              type="button"
              onClick={() => setTab('manage')}
              className={`pb-2.5 text-xs font-extrabold border-b-2 transition-colors ${
                tab === 'manage'
                  ? 'border-[#0071CE] text-[#0071CE]'
                  : 'border-transparent text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              My Active Alerts ({alerts.length})
            </button>
          </div>
        )}

        <div className="p-5 overflow-y-auto space-y-4">
          {tab === 'create' && product ? (
            submitted ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#E8F5EE] text-[#0E7B3F] mx-auto flex items-center justify-center">
                  <Check className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#1D2433]">
                  Price alert is active!
                </h3>
                <p className="text-xs text-[#5A6478] max-w-sm mx-auto leading-relaxed">
                  We&apos;ll email <strong className="text-[#1D2433]">{email}</strong> the moment{' '}
                  <strong className="text-[#1D2433]">{product.name.split('—')[0].trim()}</strong>{' '}
                  drops to <strong className="text-[#0E7B3F]">{formatPrice(targetPrice)}</strong> or lower.
                </p>
                <div className="pt-2 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('manage')}
                    className="h-9 px-4 rounded-full border border-[#DDE2EA] hover:bg-[#F2F4F7] text-xs font-bold text-[#1D2433]"
                  >
                    Manage alerts ({alerts.length})
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-9 px-5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-extrabold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Product preview */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F9FAFB] border border-[#DDE2EA]">
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-[#DDE2EA] shrink-0">
                    <StudioMedia media={product.primaryMedia} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#1D2433] line-clamp-2 leading-snug">
                      {product.name}
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-sm font-extrabold text-[#1D2433] tabular-nums">
                        Current: {formatPrice(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-[11px] text-[#5A6478] line-through tabular-nums">
                          {formatPrice(product.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick presets */}
                <div>
                  <label className="block text-xs font-bold text-[#1D2433] mb-2">
                    Notify me when price drops by:
                  </label>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {[
                      { pct: 0.1, label: '−10% off' },
                      { pct: 0.2, label: '−20% off' },
                      { pct: 0.3, label: '−30% off' },
                    ].map((preset) => {
                      const presetPrice = Math.max(1, Math.round(product.price * (1 - preset.pct)));
                      const active = Math.abs(targetPrice - presetPrice) <= 1;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyPercentPreset(preset.pct)}
                          className={`p-2 rounded-xl border text-center transition-colors ${
                            active
                              ? 'border-[#0071CE] bg-[#EBF4FC] text-[#004C91]'
                              : 'border-[#DDE2EA] hover:border-[#0071CE] text-[#1D2433]'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{preset.label}</div>
                          <div className="text-[11px] font-semibold tabular-nums">
                            {formatPrice(presetPrice)}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom slider & price box */}
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={Math.max(1, Math.round(product.price * 0.4))}
                      max={Math.max(2, product.price - 1)}
                      value={targetPrice}
                      onChange={(e) => setTargetPrice(Number(e.target.value))}
                      aria-label="Target price slider"
                      className="flex-1 accent-[#0071CE]"
                    />
                    <div className="flex items-center border border-[#DDE2EA] rounded-lg px-2.5 h-9 bg-white">
                      <span className="text-xs font-bold text-[#5A6478] mr-1">$</span>
                      <input
                        type="number"
                        min={1}
                        max={product.price - 1}
                        value={targetPrice}
                        onChange={(e) => setTargetPrice(Number(e.target.value))}
                        aria-label="Target price in US dollars"
                        className="w-16 text-xs font-extrabold text-[#1D2433] tabular-nums focus:outline-none"
                      />
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#0E7B3F] font-semibold tabular-nums">
                    That&apos;s {dropPct}% below today&apos;s price (save {formatPrice(Math.max(0, product.price - targetPrice))} more).
                  </p>
                </div>

                {/* Email input */}
                <div>
                  <label htmlFor="alert-email" className="block text-xs font-bold text-[#1D2433] mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#5A6478] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="alert-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#DDE2EA] text-xs font-medium text-[#1D2433] focus:outline-none focus:ring-2 focus:ring-[#0071CE]"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#5A6478]">
                    Zero spam — you can cancel any alert anytime from the bell icon in the header.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  <span>Create Price Drop Alert</span>
                </button>
              </form>
            )
          ) : (
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Bell className="w-8 h-8 text-[#DDE2EA] mx-auto" />
                  <h3 className="font-display text-sm font-extrabold text-[#1D2433]">
                    No active price alerts yet
                  </h3>
                  <p className="text-xs text-[#5A6478] max-w-xs mx-auto">
                    Open any product and click &ldquo;Price drop alert&rdquo; to track discounts automatically.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {alerts.map((alert) => (
                    <li
                      key={alert.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-[#DDE2EA] bg-[#F9FAFB]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(alert.productId);
                        }}
                        className="w-14 h-14 rounded-lg overflow-hidden bg-white border border-[#DDE2EA] shrink-0"
                      >
                        <StudioMedia media={alert.media} className="w-full h-full" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(alert.productId);
                          }}
                          className="text-left text-xs font-extrabold text-[#1D2433] hover:text-[#0071CE] hover:underline line-clamp-1"
                        >
                          {alert.productName}
                        </button>
                        <div className="mt-0.5 text-[11px] text-[#5A6478] truncate">
                          {alert.email}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] font-bold tabular-nums">
                          <span className="text-[#5A6478]">
                            Now {formatPrice(alert.currentPrice)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#E8F5EE] text-[#0E7B3F]">
                            Alert ≤ {formatPrice(alert.targetPrice)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveAlert(alert.id)}
                        aria-label={`Delete alert for ${alert.productName}`}
                        className="p-2 rounded-full text-[#5A6478] hover:text-[#C81E1E] hover:bg-white transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
