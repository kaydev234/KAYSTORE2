import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  GitCompareArrows,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { formatPrice, getSavings } from '../data/catalog';
import { Product } from '../types/store';
import { StarRating } from './StarRating';
import { StudioMedia } from './StudioMedia';

interface CompareDrawerProps {
  open: boolean;
  products: Product[];
  onOpen: () => void;
  onClose: () => void;
  onRemove: (productId: string) => void;
  onClearAll: () => void;
  onAddToCart: (product: Product, size: string, colorway: string) => void;
  onSelectProduct: (productId: string) => void;
  getTotalAvailableStock: (product: Product) => number;
  offsetForMobileBuyBar?: boolean;
}

export function CompareDrawer({
  open,
  products,
  onOpen,
  onClose,
  onRemove,
  onClearAll,
  onAddToCart,
  onSelectProduct,
  getTotalAvailableStock,
  offsetForMobileBuyBar = false,
}: CompareDrawerProps) {
  // Interactive color preview per product inside the comparison grid
  const [selectedColorById, setSelectedColorById] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const lowestPrice = useMemo(() => {
    if (products.length < 2) return null;
    return Math.min(...products.map((p) => p.price));
  }, [products]);

  const highestRating = useMemo(() => {
    if (products.length < 2) return null;
    return Math.max(...products.map((p) => p.rating));
  }, [products]);

  // Union of all custom specification keys across compared products
  const mergedSpecLabels = useMemo(() => {
    const labels: string[] = [];
    for (const p of products) {
      for (const spec of p.specs) {
        if (!labels.includes(spec.label)) {
          labels.push(spec.label);
        }
      }
    }
    return labels;
  }, [products]);

  if (products.length === 0) return null;

  return (
    <>
      {/* Persistent bottom comparison tray */}
      {!open && (
        <div
          className={`fixed inset-x-0 z-30 flex justify-center px-3 pointer-events-none ${
            offsetForMobileBuyBar ? 'bottom-[74px] lg:bottom-4' : 'bottom-4'
          }`}
          role="region"
          aria-label="Product comparison tray"
        >
          <div className="pointer-events-auto bg-[#1D2433] text-white rounded-2xl shadow-2xl border border-white/15 px-3.5 py-2.5 flex items-center gap-3 max-w-full">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-full bg-[#0071CE] flex items-center justify-center">
                <GitCompareArrows className="w-4 h-4 text-white" />
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-extrabold">Compare items</div>
                <div className="text-[11px] text-white/75 tabular-nums">
                  {products.length} / 4 selected
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {products.map((product) => {
                const idx = selectedColorById[product.id] ?? 0;
                const color = product.colorways[idx] ?? product.colorways[0];
                return (
                  <div
                    key={product.id}
                    className="relative w-10 h-10 rounded-lg bg-white overflow-hidden border border-white/25 shrink-0 group"
                  >
                    <StudioMedia
                      media={
                        color?.imageMode === 'secondary'
                          ? product.secondaryMedia
                          : product.primaryMedia
                      }
                      tint={color?.tint}
                      grayscale={color?.imageMode === 'obsidian-tint'}
                      className="w-full h-full"
                    />
                    <button
                      type="button"
                      onClick={() => onRemove(product.id)}
                      aria-label={`Remove ${product.name} from compare`}
                      className="absolute inset-0 bg-[#1D2433]/65 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0 pl-1">
              <button
                type="button"
                onClick={onClearAll}
                className="text-[11px] font-bold text-white/75 hover:text-white px-2 py-1"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onOpen}
                className="h-9 px-4 rounded-full bg-[#FFC220] hover:bg-[#f5b400] text-[#1D2433] text-xs font-extrabold whitespace-nowrap transition-colors"
              >
                Compare ({products.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Side-by-Side Comparison Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-side product comparison"
        >
          <div
            className="absolute inset-0 bg-[#1D2433]/65 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-6xl max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl border border-[#DDE2EA] shadow-2xl flex flex-col overflow-hidden animate-pop-in">
            {/* Header */}
            <div className="px-5 py-4 bg-[#0071CE] text-white flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <GitCompareArrows className="w-5 h-5 text-[#FFC220]" />
                <div>
                  <h2 className="font-display text-lg font-extrabold leading-tight">
                    Compare products side by side
                  </h2>
                  <p className="text-xs text-white/85">
                    Comparing {products.length} {products.length === 1 ? 'item' : 'items'} (up to 4) — test colors &amp; specs directly
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear all</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close comparison drawer"
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Comparison Table */}
            <div className="overflow-auto flex-1">
              <table className="w-full border-collapse min-w-[640px] text-left">
                <thead className="sticky top-0 z-10 bg-white border-b border-[#DDE2EA]">
                  <tr>
                    <th className="w-44 p-4 align-top bg-[#F9FAFB] border-r border-[#DDE2EA] text-xs font-extrabold uppercase tracking-wider text-[#5A6478]">
                      Product
                    </th>
                    {products.map((product) => {
                      const idx = selectedColorById[product.id] ?? 0;
                      const activeColor = product.colorways[idx] ?? product.colorways[0];
                      const isBestPrice =
                        lowestPrice !== null && product.price === lowestPrice;
                      const isTopRated =
                        highestRating !== null && product.rating === highestRating;
                      const totalStock = getTotalAvailableStock(product);
                      const savings = getSavings(product);

                      return (
                        <th
                          key={product.id}
                          className="p-4 align-top font-normal border-r last:border-r-0 border-[#DDE2EA] w-60 bg-white"
                        >
                          <div className="flex items-start justify-between gap-2 mb-2 min-h-[20px]">
                            <div className="flex flex-wrap gap-1">
                              {isBestPrice && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#E8F5EE] text-[#0E7B3F] text-[10px] font-extrabold">
                                  <Tag className="w-3 h-3" />
                                  Lowest Price
                                </span>
                              )}
                              {isTopRated && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#FFF8E1] text-[#8A5A00] text-[10px] font-extrabold">
                                  <Award className="w-3 h-3" />
                                  Top Rated
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(product.id)}
                              aria-label={`Remove ${product.name}`}
                              className="p-1 rounded-full text-[#5A6478] hover:bg-[#F2F4F7] hover:text-[#C81E1E]"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(product.id);
                            }}
                            className="block w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#F9FAFB] border border-[#DDE2EA] mb-2.5"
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
                            />
                          </button>

                          {/* Interactive Color Swatches */}
                          {product.colorways.length > 1 && (
                            <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                              {product.colorways.map((c, cIdx) => (
                                <button
                                  key={c.name}
                                  type="button"
                                  title={c.name}
                                  aria-label={`Preview ${c.name} for ${product.name}`}
                                  onClick={() =>
                                    setSelectedColorById((prev) => ({
                                      ...prev,
                                      [product.id]: cIdx,
                                    }))
                                  }
                                  className={`w-4 h-4 rounded-full border transition-transform ${
                                    idx === cIdx
                                      ? 'border-[#0071CE] ring-2 ring-[#0071CE]/30 scale-110'
                                      : 'border-black/20 hover:scale-110'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                />
                              ))}
                              <span className="text-[10px] font-semibold text-[#5A6478] ml-0.5 truncate max-w-[100px]">
                                {activeColor.name}
                              </span>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(product.id);
                            }}
                            className="text-left text-xs font-extrabold text-[#1D2433] hover:text-[#0071CE] hover:underline line-clamp-2 leading-snug mb-2"
                          >
                            {product.name}
                          </button>

                          <div className="flex items-baseline flex-wrap gap-1.5 mb-2.5">
                            <span className="font-display text-lg font-extrabold text-[#1D2433] tabular-nums">
                              {formatPrice(product.price)}
                            </span>
                            {product.originalPrice && (
                              <span className="text-xs text-[#5A6478] line-through tabular-nums">
                                {formatPrice(product.originalPrice)}
                              </span>
                            )}
                            {savings > 0 && (
                              <span className="text-[10px] font-bold text-[#0E7B3F] tabular-nums">
                                Save {formatPrice(savings)}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={totalStock <= 0}
                            onClick={() => {
                              const sz = product.sizes[0];
                              onAddToCart(product, sz, activeColor.name);
                            }}
                            className={`w-full h-9 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                              totalStock > 0
                                ? 'bg-[#0071CE] hover:bg-[#004C91] text-white'
                                : 'bg-[#F2F4F7] text-[#5A6478] cursor-not-allowed'
                            }`}
                          >
                            {totalStock > 0 ? (
                              <>
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                <span>Add to cart</span>
                              </>
                            ) : (
                              'Out of stock'
                            )}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#DDE2EA] text-xs">
                  <CompareRow label="Customer Rating">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA]">
                        <StarRating rating={p.rating} reviewCount={p.reviewCount} />
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Department">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] font-semibold text-[#1D2433]">
                        {p.categoryLabel}
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Brand / SKU">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] text-[#1D2433]">
                        <div className="font-semibold">{p.brand ?? 'NOIRÉ'}</div>
                        <div className="text-[11px] text-[#5A6478] tabular-nums">{p.sku}</div>
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Deal Status">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA]">
                        {p.dealTag ? (
                          <span className="inline-block px-2 py-0.5 rounded-sm bg-[#EBF4FC] text-[#004C91] text-[11px] font-bold">
                            {p.dealTag}
                          </span>
                        ) : (
                          <span className="text-[#5A6478]">Everyday Low Price</span>
                        )}
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Availability">
                    {products.map((p) => {
                      const stock = getTotalAvailableStock(p);
                      return (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA]">
                          {stock > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[#0E7B3F] font-bold tabular-nums">
                              <Check className="w-3.5 h-3.5" />
                              In stock ({stock})
                            </span>
                          ) : (
                            <span className="text-[#C81E1E] font-bold">Out of stock</span>
                          )}
                        </td>
                      );
                    })}
                  </CompareRow>

                  <CompareRow label="Shipping & Pickup">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] space-y-0.5">
                        <div className="text-[#0E7B3F] font-semibold">{p.deliveryText}</div>
                        <div className="text-[#5A6478]">{p.pickupText}</div>
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Available Colors">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA]">
                        <div className="flex flex-wrap gap-1.5">
                          {p.colorways.map((c) => (
                            <span
                              key={c.name}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F2F4F7] text-[10px] font-semibold text-[#1D2433]"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/20"
                                style={{ backgroundColor: c.hex }}
                              />
                              {c.name}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Sizes / Options">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] font-medium text-[#1D2433]">
                        {p.sizes.join(', ')}
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Material / Build">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] text-[#1D2433]">
                        {p.material}
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Weight">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] font-semibold text-[#1D2433] tabular-nums">
                        {p.weight}
                      </td>
                    ))}
                  </CompareRow>

                  <CompareRow label="Origin / Warranty">
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] text-[#1D2433]">
                        {p.origin}
                      </td>
                    ))}
                  </CompareRow>

                  {/* Dynamic merged specifications */}
                  {mergedSpecLabels.map((specLabel) => (
                    <CompareRow key={specLabel} label={specLabel}>
                      {products.map((p) => {
                        const hit = p.specs.find((s) => s.label === specLabel);
                        return (
                          <td
                            key={p.id}
                            className="p-3.5 border-r last:border-r-0 border-[#DDE2EA] text-[#1D2433]"
                          >
                            {hit ? hit.value : <span className="text-[#5A6478]/60">—</span>}
                          </td>
                        );
                      })}
                    </CompareRow>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CompareRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <tr className="hover:bg-[#F9FAFB]/70 transition-colors">
      <th className="p-3.5 bg-[#F9FAFB] border-r border-[#DDE2EA] text-xs font-bold text-[#5A6478] align-top">
        {label}
      </th>
      {children}
    </tr>
  );
}
