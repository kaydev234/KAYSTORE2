import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Footprints, Ruler, Shirt, X } from 'lucide-react';
import { Product } from '../types/store';

interface SizeGuideModalProps {
  open: boolean;
  product: Product;
  selectedSize: string;
  getAvailableStock: (productId: string, size: string) => number;
  onClose: () => void;
  onSelectSize: (size: string) => void;
}

type GuideTab = 'tops' | 'bottoms' | 'footwear';
type Unit = 'metric' | 'imperial';

interface TopRow {
  size: string;
  eu: string;
  usUk: string;
  chestCm: [number, number];
  waistCm: [number, number];
  shoulderCm: number;
  sleeveCm: number;
}

interface BottomRow {
  size: string;
  waistLabel: string;
  eu: string;
  waistCm: [number, number];
  hipCm: [number, number];
  inseamCm: number;
}

interface ShoeRow {
  eu: string;
  usMen: string;
  usWomen: string;
  uk: string;
  footCm: number;
  jp: string;
}

const TOP_ROWS: TopRow[] = [
  { size: 'XS', eu: '44', usUk: '34', chestCm: [84, 89], waistCm: [70, 75], shoulderCm: 42.5, sleeveCm: 61.5 },
  { size: 'S', eu: '46', usUk: '36', chestCm: [90, 95], waistCm: [76, 81], shoulderCm: 44.0, sleeveCm: 63.0 },
  { size: 'M', eu: '48–50', usUk: '38–40', chestCm: [96, 101], waistCm: [82, 87], shoulderCm: 45.8, sleeveCm: 64.5 },
  { size: 'L', eu: '52', usUk: '42', chestCm: [102, 107], waistCm: [88, 93], shoulderCm: 47.6, sleeveCm: 66.0 },
  { size: 'XL', eu: '54', usUk: '44', chestCm: [108, 114], waistCm: [94, 100], shoulderCm: 49.4, sleeveCm: 67.5 },
  { size: 'XXL', eu: '56', usUk: '46', chestCm: [115, 121], waistCm: [101, 107], shoulderCm: 51.2, sleeveCm: 68.5 },
];

const BOTTOM_ROWS: BottomRow[] = [
  { size: 'XS', waistLabel: '28', eu: '44', waistCm: [70, 74], hipCm: [86, 90], inseamCm: 76.0 },
  { size: 'S', waistLabel: '30', eu: '46', waistCm: [75, 79], hipCm: [91, 95], inseamCm: 77.5 },
  { size: 'M', waistLabel: '32', eu: '48', waistCm: [80, 84], hipCm: [96, 100], inseamCm: 79.0 },
  { size: 'L', waistLabel: '34', eu: '50', waistCm: [85, 90], hipCm: [101, 106], inseamCm: 80.5 },
  { size: 'XL', waistLabel: '36', eu: '52', waistCm: [91, 96], hipCm: [107, 112], inseamCm: 81.5 },
  { size: 'XXL', waistLabel: '38', eu: '54', waistCm: [97, 102], hipCm: [113, 118], inseamCm: 82.0 },
];

const SHOE_ROWS: ShoeRow[] = [
  { eu: '38', usMen: '6', usWomen: '7.5', uk: '5', footCm: 24.0, jp: '24' },
  { eu: '39', usMen: '6.5', usWomen: '8', uk: '5.5', footCm: 24.6, jp: '24.5' },
  { eu: '40', usMen: '7.5', usWomen: '9', uk: '6.5', footCm: 25.3, jp: '25.5' },
  { eu: '41', usMen: '8', usWomen: '9.5', uk: '7', footCm: 26.0, jp: '26' },
  { eu: '42', usMen: '9', usWomen: '10.5', uk: '8', footCm: 26.7, jp: '26.5' },
  { eu: '43', usMen: '10', usWomen: '11.5', uk: '9', footCm: 27.3, jp: '27.5' },
  { eu: '44', usMen: '10.5', usWomen: '12', uk: '9.5', footCm: 28.0, jp: '28' },
  { eu: '45', usMen: '11.5', usWomen: '13', uk: '10.5', footCm: 28.7, jp: '28.5' },
  { eu: '46', usMen: '12', usWomen: '13.5', uk: '11', footCm: 29.3, jp: '29.5' },
];

const CM_PER_IN = 2.54;

function formatMeasure(cm: number, unit: Unit): string {
  if (unit === 'metric') return `${cm.toFixed(1)} cm`;
  return `${(cm / CM_PER_IN).toFixed(1)} in`;
}

function formatRange(pair: [number, number], unit: Unit): string {
  if (unit === 'metric') return `${pair[0]}–${pair[1]} cm`;
  return `${(pair[0] / CM_PER_IN).toFixed(1)}–${(pair[1] / CM_PER_IN).toFixed(1)} in`;
}

function detectInitialTab(product: Product): GuideTab {
  const hay = `${product.category} ${product.name} ${product.categoryLabel}`.toLowerCase();
  if (product.category === 'footwear' || /shoe|sneaker|boot|runner|loafer/.test(hay)) {
    return 'footwear';
  }
  if (/trouser|pant|jean|short|jogger|chino/.test(hay)) {
    return 'bottoms';
  }
  return 'tops';
}

export function SizeGuideModal({
  open,
  product,
  selectedSize,
  getAvailableStock,
  onClose,
  onSelectSize,
}: SizeGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>(() => detectInitialTab(product));
  const [unit, setUnit] = useState<Unit>('metric');
  const [inputValue, setInputValue] = useState<string>('');
  const [pickedRowKey, setPickedRowKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const initial = detectInitialTab(product);
    setTab(initial);
    setPickedRowKey(selectedSize);
    setInputValue(
      initial === 'footwear'
        ? unit === 'metric'
          ? '26.7'
          : '10.5'
        : initial === 'bottoms'
        ? unit === 'metric'
          ? '82'
          : '32.3'
        : unit === 'metric'
        ? '98'
        : '38.6'
    );
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product.id]);

  // Convert input value live when toggling Metric <-> Imperial
  const handleToggleUnit = (nextUnit: Unit) => {
    if (nextUnit === unit) return;
    const num = parseFloat(inputValue);
    if (!Number.isNaN(num) && num > 0) {
      const converted = nextUnit === 'imperial' ? num / CM_PER_IN : num * CM_PER_IN;
      setInputValue(converted.toFixed(1));
    }
    setUnit(nextUnit);
  };

  // Update sensible default when switching tab
  const handleSwitchTab = (nextTab: GuideTab) => {
    setTab(nextTab);
    setPickedRowKey(null);
    const defaultCm = nextTab === 'footwear' ? 26.7 : nextTab === 'bottoms' ? 82 : 98;
    setInputValue(unit === 'metric' ? defaultCm.toFixed(1) : (defaultCm / CM_PER_IN).toFixed(1));
  };

  // Find closest matching row based on live measurement converter
  const parsedCm = useMemo(() => {
    const num = parseFloat(inputValue);
    if (Number.isNaN(num) || num <= 0) return null;
    return unit === 'metric' ? num : num * CM_PER_IN;
  }, [inputValue, unit]);

  const convertedPartnerValue = useMemo(() => {
    const num = parseFloat(inputValue);
    if (Number.isNaN(num) || num <= 0) return '—';
    return unit === 'metric'
      ? `${(num / CM_PER_IN).toFixed(2)} in`
      : `${(num * CM_PER_IN).toFixed(1)} cm`;
  }, [inputValue, unit]);

  const recommendedKey = useMemo(() => {
    if (parsedCm === null) return null;
    if (tab === 'footwear') {
      let best = SHOE_ROWS[0];
      let minDiff = Math.abs(best.footCm - parsedCm);
      for (const row of SHOE_ROWS) {
        const diff = Math.abs(row.footCm - parsedCm);
        if (diff < minDiff) {
          minDiff = diff;
          best = row;
        }
      }
      return best.eu;
    }
    if (tab === 'bottoms') {
      const match = BOTTOM_ROWS.find((r) => parsedCm >= r.waistCm[0] && parsedCm <= r.waistCm[1]);
      if (match) return match.size;
      let best = BOTTOM_ROWS[0];
      let minDiff = Math.abs((best.waistCm[0] + best.waistCm[1]) / 2 - parsedCm);
      for (const row of BOTTOM_ROWS) {
        const mid = (row.waistCm[0] + row.waistCm[1]) / 2;
        if (Math.abs(mid - parsedCm) < minDiff) {
          minDiff = Math.abs(mid - parsedCm);
          best = row;
        }
      }
      return best.size;
    }
    const match = TOP_ROWS.find((r) => parsedCm >= r.chestCm[0] && parsedCm <= r.chestCm[1]);
    if (match) return match.size;
    let best = TOP_ROWS[0];
    let minDiff = Math.abs((best.chestCm[0] + best.chestCm[1]) / 2 - parsedCm);
    for (const row of TOP_ROWS) {
      const mid = (row.chestCm[0] + row.chestCm[1]) / 2;
      if (Math.abs(mid - parsedCm) < minDiff) {
        minDiff = Math.abs(mid - parsedCm);
        best = row;
      }
    }
    return best.size;
  }, [parsedCm, tab]);

  if (!open) return null;

  const resolveProductSize = (rowKey: string): string | null => {
    if (product.sizes.includes(rowKey)) return rowKey;
    const alt = product.sizes.find(
      (s) => s.toLowerCase() === rowKey.toLowerCase() || s.includes(rowKey)
    );
    return alt ?? null;
  };

  const applyKey = pickedRowKey ?? recommendedKey;
  const matchedProductSize = applyKey ? resolveProductSize(applyKey) : null;

  const measureTips =
    tab === 'footwear'
      ? [
          {
            step: '1',
            title: 'Trace your foot',
            desc: 'Stand on a sheet of paper against a wall in the socks you plan to wear.',
          },
          {
            step: '2',
            title: 'Mark heel to longest toe',
            desc: `Measure the straight distance in ${unit === 'metric' ? 'centimeters (cm)' : 'inches (in)'}.`,
          },
          {
            step: '3',
            title: 'Between sizes?',
            desc: 'Choose the next size up for wider feet or extra winter sock room.',
          },
        ]
      : tab === 'bottoms'
      ? [
          {
            step: '1',
            title: 'Natural waist',
            desc: `Wrap a flexible tape around the narrowest point above your hips (${unit === 'metric' ? 'cm' : 'in'}).`,
          },
          {
            step: '2',
            title: 'Fullest hip',
            desc: 'Stand with feet together and measure around the widest part of your hips.',
          },
          {
            step: '3',
            title: 'Inside leg (Inseam)',
            desc: 'Measure from the top inner thigh straight down to your ankle bone.',
          },
        ]
      : [
          {
            step: '1',
            title: 'Chest / Bust',
            desc: `Keep the tape level under your arms across the fullest part of your chest (${unit === 'metric' ? 'cm' : 'in'}).`,
          },
          {
            step: '2',
            title: 'Shoulder width',
            desc: 'Measure straight across the upper back from shoulder seam to shoulder seam.',
          },
          {
            step: '3',
            title: 'Sleeve length',
            desc: 'With a slight bend in your elbow, measure from shoulder edge to wrist bone.',
          },
        ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1220]/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive size guide with metric and imperial conversions"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl border border-[#DDE2EA] shadow-2xl flex flex-col overflow-hidden animate-pop-in"
      >
        {/* Header */}
        <header className="px-5 py-4 bg-[#004C91] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#FFC220] text-[#1D2433] flex items-center justify-center shrink-0">
              <Ruler className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight truncate">
                Interactive Size Guide
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                Apparel &amp; Footwear charts with live Metric (cm) ↔ Imperial (in) conversion
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Tabs + Unit Toggle Bar */}
        <div className="px-5 py-3 bg-[#F8FAFD] border-b border-[#DDE2EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar" role="tablist" aria-label="Size chart category">
            {(
              [
                { id: 'tops', label: 'Apparel Tops', icon: Shirt },
                { id: 'bottoms', label: 'Bottoms', icon: Ruler },
                { id: 'footwear', label: 'Footwear', icon: Footprints },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchTab(item.id)}
                  className={`h-8 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0071CE] border-[#0071CE] text-white'
                      : 'bg-white border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Metric / Imperial Toggle */}
          <div
            className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#DDE2EA] shrink-0 self-start sm:self-auto"
            role="group"
            aria-label="Measurement unit"
          >
            <button
              type="button"
              onClick={() => handleToggleUnit('metric')}
              aria-pressed={unit === 'metric'}
              className={`h-7 px-3 rounded-full text-xs font-extrabold transition-colors ${
                unit === 'metric'
                  ? 'bg-[#1D2433] text-white'
                  : 'text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              Metric (cm)
            </button>
            <button
              type="button"
              onClick={() => handleToggleUnit('imperial')}
              aria-pressed={unit === 'imperial'}
              className={`h-7 px-3 rounded-full text-xs font-extrabold transition-colors ${
                unit === 'imperial'
                  ? 'bg-[#1D2433] text-white'
                  : 'text-[#5A6478] hover:text-[#1D2433]'
              }`}
            >
              Imperial (in)
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Live Interactive Converter Strip */}
          <div className="rounded-xl bg-[#EBF4FC] border border-[#CBE2F6] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <ArrowLeftRight className="w-4 h-4 text-[#0071CE] shrink-0" aria-hidden="true" />
              <label htmlFor="sg-converter" className="text-xs font-bold text-[#004C91]">
                {tab === 'footwear'
                  ? 'Your foot length:'
                  : tab === 'bottoms'
                  ? 'Your waist:'
                  : 'Your chest:'}
              </label>
              <div className="inline-flex items-center bg-white rounded-lg border border-[#0071CE]/30 px-2.5 h-8">
                <input
                  id="sg-converter"
                  type="number"
                  step="0.1"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="w-16 text-xs font-extrabold text-[#1D2433] focus:outline-none tabular-nums"
                />
                <span className="text-[11px] font-bold text-[#5A6478]">
                  {unit === 'metric' ? 'cm' : 'in'}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#5A6478]">=</span>
              <span className="text-xs font-extrabold text-[#1D2433] bg-white px-2.5 py-1 rounded-lg border border-[#DDE2EA] tabular-nums">
                {convertedPartnerValue}
              </span>
            </div>

            {recommendedKey && (
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0E7B3F] bg-[#E8F5EE] px-3 py-1.5 rounded-full border border-[#0E7B3F]/20 shrink-0">
                <Check className="w-3.5 h-3.5" />
                <span>
                  Closest match: {tab === 'footwear' ? `EU ${recommendedKey}` : recommendedKey}
                </span>
              </div>
            )}
          </div>

          {/* Interactive Size Chart Table */}
          <div className="rounded-xl border border-[#DDE2EA] overflow-x-auto">
            {tab === 'tops' && (
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F2F4F7] text-[#5A6478] uppercase tracking-wider text-[10px] font-extrabold">
                  <tr>
                    <th className="px-3.5 py-2.5">Size</th>
                    <th className="px-3.5 py-2.5">EU</th>
                    <th className="px-3.5 py-2.5">US / UK</th>
                    <th className="px-3.5 py-2.5">Chest</th>
                    <th className="px-3.5 py-2.5">Waist</th>
                    <th className="px-3.5 py-2.5">Shoulder</th>
                    <th className="px-3.5 py-2.5">Sleeve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {TOP_ROWS.map((row) => {
                    const isMatch = recommendedKey === row.size;
                    const isPicked = pickedRowKey === row.size;
                    const stockSize = resolveProductSize(row.size);
                    return (
                      <tr
                        key={row.size}
                        onClick={() => setPickedRowKey(row.size)}
                        className={`cursor-pointer transition-colors ${
                          isPicked
                            ? 'bg-[#EBF4FC] text-[#004C91] font-bold'
                            : isMatch
                            ? 'bg-[#E8F5EE]/70 hover:bg-[#E8F5EE]'
                            : 'hover:bg-[#F8FAFD]'
                        }`}
                      >
                        <td className="px-3.5 py-2.5 font-extrabold text-[#1D2433] whitespace-nowrap">
                          <span>{row.size}</span>
                          {isMatch && (
                            <span className="ml-1.5 text-[9px] font-extrabold uppercase bg-[#0E7B3F] text-white px-1.5 py-0.5 rounded">
                              Match
                            </span>
                          )}
                          {stockSize && getAvailableStock(product.id, stockSize) === 0 && (
                            <span className="ml-1.5 text-[9px] font-bold text-[#C81E1E]">Out</span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.eu}</td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.usUk}</td>
                        <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">{formatRange(row.chestCm, unit)}</td>
                        <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">{formatRange(row.waistCm, unit)}</td>
                        <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">{formatMeasure(row.shoulderCm, unit)}</td>
                        <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">{formatMeasure(row.sleeveCm, unit)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {tab === 'bottoms' && (
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F2F4F7] text-[#5A6478] uppercase tracking-wider text-[10px] font-extrabold">
                  <tr>
                    <th className="px-3.5 py-2.5">Size</th>
                    <th className="px-3.5 py-2.5">Waist (US)</th>
                    <th className="px-3.5 py-2.5">EU</th>
                    <th className="px-3.5 py-2.5">Waist</th>
                    <th className="px-3.5 py-2.5">Hip</th>
                    <th className="px-3.5 py-2.5">Inseam</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {BOTTOM_ROWS.map((row) => {
                    const isMatch = recommendedKey === row.size;
                    const isPicked = pickedRowKey === row.size;
                    return (
                      <tr
                        key={row.size}
                        onClick={() => setPickedRowKey(row.size)}
                        className={`cursor-pointer transition-colors ${
                          isPicked
                            ? 'bg-[#EBF4FC] text-[#004C91] font-bold'
                            : isMatch
                            ? 'bg-[#E8F5EE]/70 hover:bg-[#E8F5EE]'
                            : 'hover:bg-[#F8FAFD]'
                        }`}
                      >
                        <td className="px-3.5 py-2.5 font-extrabold text-[#1D2433] whitespace-nowrap">
                          <span>{row.size}</span>
                          {isMatch && (
                            <span className="ml-1.5 text-[9px] font-extrabold uppercase bg-[#0E7B3F] text-white px-1.5 py-0.5 rounded">
                              Match
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.waistLabel}</td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.eu}</td>
                        <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">{formatRange(row.waistCm, unit)}</td>
                        <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">{formatRange(row.hipCm, unit)}</td>
                        <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">{formatMeasure(row.inseamCm, unit)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {tab === 'footwear' && (
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F2F4F7] text-[#5A6478] uppercase tracking-wider text-[10px] font-extrabold">
                  <tr>
                    <th className="px-3.5 py-2.5">EU</th>
                    <th className="px-3.5 py-2.5">US Men</th>
                    <th className="px-3.5 py-2.5">US Women</th>
                    <th className="px-3.5 py-2.5">UK</th>
                    <th className="px-3.5 py-2.5">JP (cm)</th>
                    <th className="px-3.5 py-2.5">Foot Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {SHOE_ROWS.map((row) => {
                    const isMatch = recommendedKey === row.eu;
                    const isPicked = pickedRowKey === row.eu;
                    const stockSize = resolveProductSize(row.eu);
                    return (
                      <tr
                        key={row.eu}
                        onClick={() => setPickedRowKey(row.eu)}
                        className={`cursor-pointer transition-colors ${
                          isPicked
                            ? 'bg-[#EBF4FC] text-[#004C91] font-bold'
                            : isMatch
                            ? 'bg-[#E8F5EE]/70 hover:bg-[#E8F5EE]'
                            : 'hover:bg-[#F8FAFD]'
                        }`}
                      >
                        <td className="px-3.5 py-2.5 font-extrabold text-[#1D2433] whitespace-nowrap">
                          <span>EU {row.eu}</span>
                          {isMatch && (
                            <span className="ml-1.5 text-[9px] font-extrabold uppercase bg-[#0E7B3F] text-white px-1.5 py-0.5 rounded">
                              Match
                            </span>
                          )}
                          {stockSize && getAvailableStock(product.id, stockSize) === 0 && (
                            <span className="ml-1.5 text-[9px] font-bold text-[#C81E1E]">Out</span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.usMen}</td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.usWomen}</td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.uk}</td>
                        <td className="px-3.5 py-2.5 tabular-nums">{row.jp}</td>
                        <td className="px-3.5 py-2.5 tabular-nums font-bold text-[#0071CE] whitespace-nowrap">
                          {formatMeasure(row.footCm, unit)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* How to Measure Cards */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5A6478] mb-2.5">
              How to measure accurately
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {measureTips.map((tip) => (
                <div
                  key={tip.step}
                  className="rounded-xl bg-[#F8FAFD] border border-[#DDE2EA] p-3.5"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-5 h-5 rounded-full bg-[#0071CE] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                      {tip.step}
                    </span>
                    <span className="text-xs font-extrabold text-[#1D2433]">{tip.title}</span>
                  </div>
                  <p className="text-[11px] text-[#5A6478] leading-relaxed">{tip.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <footer className="px-5 py-3.5 border-t border-[#DDE2EA] bg-[#F8FAFD] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="text-xs text-[#5A6478]">
            Click any row to highlight · Showing measurements in{' '}
            <strong className="text-[#1D2433]">
              {unit === 'metric' ? 'Centimeters (cm)' : 'Inches (in)'}
            </strong>
          </div>
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-full border border-[#DDE2EA] bg-white text-xs font-bold text-[#1D2433] hover:bg-[#F2F4F7] transition-colors"
            >
              Close
            </button>
            {matchedProductSize && (
              <button
                type="button"
                onClick={() => {
                  onSelectSize(matchedProductSize);
                  onClose();
                }}
                className="h-9 px-5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply size {matchedProductSize}</span>
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
