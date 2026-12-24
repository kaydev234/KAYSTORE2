import { useEffect, useMemo, useState } from 'react';
import { BookmarkCheck, Check, Ruler, X } from 'lucide-react';
import { Product } from '../types/store';
import {
  APPAREL_CHART,
  calculateFitRecommendation,
  FitProfile,
  FOOTWEAR_CHART,
  TROUSER_CHART,
} from '../utils/fitProfile';

interface SizeAdvisorModalProps {
  open: boolean;
  product: Product;
  fitProfile: FitProfile;
  onSaveProfile: (next: FitProfile) => void;
  getAvailableStock: (productId: string, size: string) => number;
  onClose: () => void;
  onApplySize: (size: string) => void;
  onApplyAndAdd?: (size: string) => void;
}

type ModalTab = 'calculator' | 'chart';

export function SizeAdvisorModal({
  open,
  product,
  fitProfile,
  onSaveProfile,
  getAvailableStock,
  onClose,
  onApplySize,
  onApplyAndAdd,
}: SizeAdvisorModalProps) {
  const [tab, setTab] = useState<ModalTab>('calculator');
  const [draft, setDraft] = useState<FitProfile>(fitProfile);

  useEffect(() => {
    if (!open) return;
    setTab('calculator');
    setDraft(fitProfile);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, fitProfile, onClose]);

  const recommendation = useMemo(
    () => calculateFitRecommendation(product, draft),
    [product, draft]
  );

  if (!open) return null;

  const update = <K extends keyof FitProfile>(key: K, value: FitProfile[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const availableQty = getAvailableStock(product.id, recommendation.size);
  const canPurchase = availableQty > 0;
  const isBelt = product.id.includes('belt');
  const isWatch = product.id.includes('chrono');
  const isSunglasses = product.id.includes('sunglasses');

  const displayFootLength =
    draft.unit === 'metric'
      ? `${draft.footLengthCm.toFixed(1)} cm`
      : `${(draft.footLengthCm / 2.54).toFixed(2)} in`;

  const displayHeight =
    draft.unit === 'metric'
      ? `${draft.heightCm} cm`
      : `${Math.floor(draft.heightCm / 30.48)}' ${Math.round((draft.heightCm % 30.48) / 2.54)}"`;

  const displayWeight =
    draft.unit === 'metric'
      ? `${draft.weightKg} kg`
      : `${Math.round(draft.weightKg * 2.2046)} lbs`;

  const displayWaist =
    draft.unit === 'metric'
      ? `${draft.waistCm} cm`
      : `${(draft.waistCm / 2.54).toFixed(1)} in`;

  const displayWrist =
    draft.unit === 'metric'
      ? `${draft.wristCm.toFixed(1)} cm`
      : `${(draft.wristCm / 2.54).toFixed(2)} in`;

  const handleApply = (shouldAdd: boolean) => {
    onSaveProfile(draft);
    if (shouldAdd && onApplyAndAdd) onApplyAndAdd(recommendation.size);
    else onApplySize(recommendation.size);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-advisor-title"
    >
      <div
        className="absolute inset-0 bg-[#1D2433]/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl bg-[#F2F4F7] text-[#1D2433] rounded-2xl border border-[#DDE2EA] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        {/* Top bar */}
        <div className="px-6 py-5 bg-[#0071CE] text-white flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] tracking-wider uppercase text-[#FFC220] font-bold mb-0.5">
              <Ruler className="w-3.5 h-3.5" />
              <span>Personalized Fit Finder</span>
            </div>
            <h2
              id="size-advisor-title"
              className="font-display text-2xl font-extrabold tracking-tight"
            >
              Size &amp; Fit Advisor
            </h2>
            <p className="text-xs text-white/85 mt-0.5 truncate max-w-md">
              {product.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#004C91] transition-colors"
            aria-label="Close sizing advisor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-nav: Tabs + Metric/Imperial switch */}
        <div className="px-6 border-b border-[#DDE2EA] flex items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-6 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTab('calculator')}
              className={`py-3.5 border-b-2 transition-colors ${
                tab === 'calculator'
                  ? 'border-[#0071CE] text-[#0071CE]'
                  : 'border-transparent text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              Fit Calculator
            </button>
            <button
              type="button"
              onClick={() => setTab('chart')}
              className={`py-3.5 border-b-2 transition-colors ${
                tab === 'chart'
                  ? 'border-[#0071CE] text-[#0071CE]'
                  : 'border-transparent text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              Size Chart
            </button>
          </div>

          <div className="inline-flex border border-[#DDE2EA] bg-[#F2F4F7] rounded-full p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => update('unit', 'metric')}
              className={`px-2.5 py-1 rounded-full transition-colors ${
                draft.unit === 'metric'
                  ? 'bg-[#0071CE] text-white'
                  : 'text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              cm / kg
            </button>
            <button
              type="button"
              onClick={() => update('unit', 'imperial')}
              className={`px-2.5 py-1 rounded-full transition-colors ${
                draft.unit === 'imperial'
                  ? 'bg-[#0071CE] text-white'
                  : 'text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              in / lbs
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {tab === 'calculator' ? (
            <>
              {/* Footwear Inputs */}
              {product.category === 'footwear' && (
                <div className="bg-white rounded-xl border border-[#DDE2EA] p-5 space-y-5">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <label htmlFor="foot-len" className="font-bold text-[#1D2433]">
                        Foot Length (heel to longest toe)
                      </label>
                      <span className="text-[#0071CE] font-extrabold tabular-nums">
                        {displayFootLength}
                      </span>
                    </div>
                    <input
                      id="foot-len"
                      type="range"
                      min={23.5}
                      max={29.2}
                      step={0.1}
                      value={draft.footLengthCm}
                      onChange={(e) => update('footLengthCm', parseFloat(e.target.value))}
                      className="w-full accent-[#0071CE]"
                    />
                    <div className="flex justify-between text-[11px] text-[#5A6478] mt-1 tabular-nums">
                      <span>{draft.unit === 'metric' ? '23.5 cm' : '9.25 in'}</span>
                      <span>{draft.unit === 'metric' ? '29.2 cm' : '11.5 in'}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-bold text-[#1D2433] mb-2">Foot Width</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['narrow', 'standard', 'wide'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => update('footWidth', opt)}
                            className={`py-2 text-xs font-bold capitalize border rounded-lg transition-colors ${
                              draft.footWidth === opt
                                ? 'bg-[#0071CE] text-white border-[#0071CE]'
                                : 'bg-white text-[#1D2433] border-[#DDE2EA] hover:border-[#0071CE]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#1D2433] mb-2">Preferred Fit</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['snug', 'regular', 'roomy'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => update('shoeFitPref', opt)}
                            className={`py-2 text-xs font-bold capitalize border rounded-lg transition-colors ${
                              draft.shoeFitPref === opt
                                ? 'bg-[#0071CE] text-white border-[#0071CE]'
                                : 'bg-white text-[#1D2433] border-[#DDE2EA] hover:border-[#0071CE]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Trousers / Belt Waist Inputs */}
              {(recommendation.isTrouser || isBelt) && (
                <div className="bg-white rounded-xl border border-[#DDE2EA] p-5 space-y-5">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <label htmlFor="fit-waist" className="font-bold text-[#1D2433]">
                        Natural Waist Circumference
                      </label>
                      <span className="text-[#0071CE] font-extrabold tabular-nums">
                        {displayWaist}
                      </span>
                    </div>
                    <input
                      id="fit-waist"
                      type="range"
                      min={68}
                      max={106}
                      step={1}
                      value={draft.waistCm}
                      onChange={(e) => update('waistCm', parseInt(e.target.value, 10))}
                      className="w-full accent-[#0071CE]"
                    />
                    <div className="flex justify-between text-[11px] text-[#5A6478] mt-1 tabular-nums">
                      <span>{draft.unit === 'metric' ? '68 cm' : '26.8 in'}</span>
                      <span>{draft.unit === 'metric' ? '106 cm' : '41.7 in'}</span>
                    </div>
                  </div>

                  {recommendation.isTrouser && (
                    <div>
                      <div className="text-xs font-bold text-[#1D2433] mb-2">Preferred Fit</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['tailored', 'regular', 'relaxed'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => update('drapePref', opt)}
                            className={`py-2 text-xs font-bold capitalize border rounded-lg transition-colors ${
                              draft.drapePref === opt
                                ? 'bg-[#0071CE] text-white border-[#0071CE]'
                                : 'bg-white text-[#1D2433] border-[#DDE2EA] hover:border-[#0071CE]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tops / Outerwear Inputs */}
              {(product.category === 'outerwear' || product.category === 'apparel') &&
                !recommendation.isTrouser && (
                  <div className="bg-white rounded-xl border border-[#DDE2EA] p-5 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2">
                          <label htmlFor="fit-height" className="font-bold text-[#1D2433]">
                            Height
                          </label>
                          <span className="text-[#0071CE] font-extrabold tabular-nums">
                            {displayHeight}
                          </span>
                        </div>
                        <input
                          id="fit-height"
                          type="range"
                          min={155}
                          max={200}
                          step={1}
                          value={draft.heightCm}
                          onChange={(e) => update('heightCm', parseInt(e.target.value, 10))}
                          className="w-full accent-[#0071CE]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-2">
                          <label htmlFor="fit-weight" className="font-bold text-[#1D2433]">
                            Weight
                          </label>
                          <span className="text-[#0071CE] font-extrabold tabular-nums">
                            {displayWeight}
                          </span>
                        </div>
                        <input
                          id="fit-weight"
                          type="range"
                          min={48}
                          max={115}
                          step={1}
                          value={draft.weightKg}
                          onChange={(e) => update('weightKg', parseInt(e.target.value, 10))}
                          className="w-full accent-[#0071CE]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#1D2433] mb-2">
                        Shoulder &amp; Chest Build
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(['slim', 'average', 'athletic', 'broad'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => update('build', opt)}
                            className={`py-2 text-xs font-bold capitalize border rounded-lg transition-colors ${
                              draft.build === opt
                                ? 'bg-[#0071CE] text-white border-[#0071CE]'
                                : 'bg-white text-[#1D2433] border-[#DDE2EA] hover:border-[#0071CE]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#1D2433] mb-2">Preferred Fit</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['tailored', 'regular', 'relaxed'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => update('drapePref', opt)}
                            className={`py-2 text-xs font-bold capitalize border rounded-lg transition-colors ${
                              draft.drapePref === opt
                                ? 'bg-[#0071CE] text-white border-[#0071CE]'
                                : 'bg-white text-[#1D2433] border-[#DDE2EA] hover:border-[#0071CE]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

              {/* Watch Wrist Input */}
              {isWatch && (
                <div className="bg-white rounded-xl border border-[#DDE2EA] p-5">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="wrist-cm" className="font-bold text-[#1D2433]">
                      Wrist Circumference
                    </label>
                    <span className="text-[#0071CE] font-extrabold tabular-nums">
                      {displayWrist}
                    </span>
                  </div>
                  <input
                    id="wrist-cm"
                    type="range"
                    min={14.5}
                    max={21.5}
                    step={0.5}
                    value={draft.wristCm}
                    onChange={(e) => update('wristCm', parseFloat(e.target.value))}
                    className="w-full accent-[#0071CE]"
                  />
                </div>
              )}

              {/* Sunglasses Face Width */}
              {isSunglasses && (
                <div className="bg-white rounded-xl border border-[#DDE2EA] p-5">
                  <div className="text-xs font-bold text-[#1D2433] mb-2">
                    Face Width Profile
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['narrow', 'medium', 'wide'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => update('faceWidth', opt)}
                        className={`py-2 text-xs font-bold capitalize border rounded-lg transition-colors ${
                          draft.faceWidth === opt
                            ? 'bg-[#0071CE] text-white border-[#0071CE]'
                            : 'bg-white text-[#1D2433] border-[#DDE2EA] hover:border-[#0071CE]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Recommendation Card with Visual Fit Scale */}
              <div className="bg-white rounded-xl border-2 border-[#0071CE] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="inline-block px-2 py-0.5 rounded-sm bg-[#EBF4FC] text-[#0071CE] text-[11px] font-bold uppercase tracking-wide">
                      Best Match · {recommendation.confidence}% Confidence
                    </div>
                    <div className="mt-2 font-display text-4xl font-extrabold text-[#1D2433]">
                      {recommendation.size}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#5A6478] tabular-nums">
                      {recommendation.summary}
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold tabular-nums ${
                      canPurchase
                        ? 'bg-[#E8F5EE] text-[#0E7B3F]'
                        : 'bg-[#FEF2F2] text-[#C81E1E]'
                    }`}
                  >
                    {canPurchase ? `${availableQty} in stock` : 'Sold out'}
                  </span>
                </div>

                {/* Visual Fit Scale */}
                <div>
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-wide text-[#5A6478] mb-1.5">
                    <span>Snug</span>
                    <span className="text-[#0E7B3F]">Ideal Fit</span>
                    <span>Roomy</span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[#DDE2EA] via-[#A7F3D0] to-[#DDE2EA]">
                    <div
                      className="w-4 h-4 rounded-full bg-[#0071CE] border-2 border-white shadow absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-200"
                      style={{ left: `${recommendation.fitScalePos}%` }}
                    />
                  </div>
                </div>

                <p className="pt-3 border-t border-[#F2F4F7] text-xs text-[#5A6478] leading-relaxed">
                  {recommendation.rationale}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0071CE]">
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Your fit profile saves automatically across every product page.</span>
                </div>
              </div>
            </>
          ) : (
            /* Reference Size Chart */
            <div className="bg-white rounded-xl border border-[#DDE2EA] overflow-x-auto">
              {product.category === 'footwear' ? (
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="border-b border-[#DDE2EA] bg-[#F2F4F7] text-[11px] uppercase tracking-wide text-[#5A6478]">
                    <tr>
                      <th className="py-3 px-4 font-bold">EU Size</th>
                      <th className="py-3 px-4 font-bold">US</th>
                      <th className="py-3 px-4 font-bold">UK</th>
                      <th className="py-3 px-4 font-bold">
                        Insole ({draft.unit === 'metric' ? 'cm' : 'in'})
                      </th>
                      <th className="py-3 px-4 font-bold text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {FOOTWEAR_CHART.filter((r) => product.sizes.includes(r.eu)).map((row) => {
                      const isRec = row.eu === recommendation.size;
                      const qty = getAvailableStock(product.id, row.eu);
                      return (
                        <tr
                          key={row.eu}
                          className={isRec ? 'bg-[#EBF4FC] font-bold text-[#004C91]' : ''}
                        >
                          <td className="py-3 px-4">
                            {row.eu}
                            {isRec && (
                              <span className="ml-2 px-1.5 py-0.5 rounded-sm bg-[#0071CE] text-white text-[10px]">
                                Your fit
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">{row.us}</td>
                          <td className="py-3 px-4">{row.uk}</td>
                          <td className="py-3 px-4">
                            {draft.unit === 'metric'
                              ? `${row.cm.toFixed(1)}`
                              : `${(row.cm / 2.54).toFixed(2)}`}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {qty > 0 ? `${qty} left` : 'Out'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : recommendation.isTrouser ? (
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="border-b border-[#DDE2EA] bg-[#F2F4F7] text-[11px] uppercase tracking-wide text-[#5A6478]">
                    <tr>
                      <th className="py-3 px-4 font-bold">Size</th>
                      <th className="py-3 px-4 font-bold">Waist</th>
                      <th className="py-3 px-4 font-bold">Inseam</th>
                      <th className="py-3 px-4 font-bold">Hip</th>
                      <th className="py-3 px-4 font-bold text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {TROUSER_CHART.filter((r) => product.sizes.includes(r.size)).map((row) => {
                      const isRec = row.size === recommendation.size;
                      const qty = getAvailableStock(product.id, row.size);
                      return (
                        <tr
                          key={row.size}
                          className={isRec ? 'bg-[#EBF4FC] font-bold text-[#004C91]' : ''}
                        >
                          <td className="py-3 px-4">
                            {row.size}
                            {isRec && (
                              <span className="ml-2 px-1.5 py-0.5 rounded-sm bg-[#0071CE] text-white text-[10px]">
                                Your fit
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">{row.waistCm} cm</td>
                          <td className="py-3 px-4">{row.inseam} cm</td>
                          <td className="py-3 px-4">{row.hip} cm</td>
                          <td className="py-3 px-4 text-right">
                            {qty > 0 ? `${qty} left` : 'Out'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : product.category === 'outerwear' || product.category === 'apparel' ? (
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="border-b border-[#DDE2EA] bg-[#F2F4F7] text-[11px] uppercase tracking-wide text-[#5A6478]">
                    <tr>
                      <th className="py-3 px-4 font-bold">Size</th>
                      <th className="py-3 px-4 font-bold">Chest (cm)</th>
                      <th className="py-3 px-4 font-bold">Shoulder (cm)</th>
                      <th className="py-3 px-4 font-bold">Length (cm)</th>
                      <th className="py-3 px-4 font-bold text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {APPAREL_CHART.filter((r) => product.sizes.includes(r.size)).map((row) => {
                      const isRec = row.size === recommendation.size;
                      const qty = getAvailableStock(product.id, row.size);
                      return (
                        <tr
                          key={row.size}
                          className={isRec ? 'bg-[#EBF4FC] font-bold text-[#004C91]' : ''}
                        >
                          <td className="py-3 px-4">
                            {row.size}
                            {isRec && (
                              <span className="ml-2 px-1.5 py-0.5 rounded-sm bg-[#0071CE] text-white text-[10px]">
                                Your fit
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">{row.chest}</td>
                          <td className="py-3 px-4">{row.shoulder}</td>
                          <td className="py-3 px-4">{row.length}</td>
                          <td className="py-3 px-4 text-right">
                            {qty > 0 ? `${qty} left` : 'Out'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <dl className="divide-y divide-[#F2F4F7] text-xs">
                  {product.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="py-3 px-5 flex items-baseline justify-between gap-4"
                    >
                      <dt className="text-[#5A6478]">{spec.label}</dt>
                      <dd className="text-[#1D2433] font-bold text-right">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-[#DDE2EA] bg-white flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => handleApply(false)}
            className="flex-1 h-10 px-5 rounded-full border border-[#DDE2EA] hover:border-[#0071CE] text-[#1D2433] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Check className="w-3.5 h-3.5 text-[#0071CE]" />
            <span>Save profile &amp; select {recommendation.size}</span>
          </button>

          {onApplyAndAdd && (
            <button
              type="button"
              disabled={!canPurchase}
              onClick={() => handleApply(true)}
              className={`flex-1 h-10 px-5 rounded-full text-xs font-extrabold transition-colors ${
                canPurchase
                  ? 'bg-[#0071CE] hover:bg-[#004C91] text-white'
                  : 'bg-[#F2F4F7] text-[#5A6478] cursor-not-allowed'
              }`}
            >
              {canPurchase
                ? `Apply & add ${recommendation.size} to cart`
                : `${recommendation.size} sold out`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
