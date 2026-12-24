import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  getProductById,
  INITIAL_REVIEWS,
  PRODUCTS,
} from './data/catalog';
import {
  ActiveView,
  CartDrawerTab,
  CartItem,
  FulfillmentMethod,
  PlacedOrder,
  PriceDropAlert,
  Product,
  ProductCategory,
  ProductReview,
} from './types/store';
import { FitProfile, loadFitProfile, saveFitProfile } from './utils/fitProfile';
import { fetchTrendingLiveCatalog, searchLiveCatalog } from './utils/liveApi';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { CompareDrawer } from './components/CompareDrawer';
import { DailyDealsSection } from './components/DailyDealsSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePromoGrid } from './components/HomePromoGrid';
import { InfoModal, InfoModalType } from './components/InfoModal';
import { PriceDropModal } from './components/PriceDropModal';
import { ProductDetailView } from './components/ProductDetailView';
import { QuickViewModal } from './components/QuickViewModal';

const STORAGE_KEYS = {
  bag: 'noire_bag_v1',
  wishlist: 'noire_wishlist_v1',
  orders: 'noire_orders_v1',
  recent: 'noire_recent_v1',
  purchased: 'noire_purchased_stock_v1',
  reviews: 'noire_reviews_v1',
  compare: 'noire_compare_v1',
  priceAlerts: 'noire_price_alerts_v1',
  liveCache: 'noire_live_cache_v3',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('all');
  const [activeProductId, setActiveProductId] = useState<string>(PRODUCTS[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>('delivery');

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.bag, [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.wishlist, [])
  );
  const [orders, setOrders] = useState<PlacedOrder[]>(() =>
    readStorage<PlacedOrder[]>(STORAGE_KEYS.orders, [])
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.recent, [])
  );
  const [purchasedStock, setPurchasedStock] = useState<Record<string, number>>(() =>
    readStorage<Record<string, number>>(STORAGE_KEYS.purchased, {})
  );
  const [reviewsByProduct, setReviewsByProduct] = useState<Record<string, ProductReview[]>>(() => {
    const stored = readStorage<Record<string, ProductReview[]>>(
      STORAGE_KEYS.reviews,
      INITIAL_REVIEWS
    );
    return { ...INITIAL_REVIEWS, ...stored };
  });

  const initialFit = useMemo(() => loadFitProfile(), []);
  const [fitProfile, setFitProfile] = useState<FitProfile>(initialFit.profile);
  const [fitProfileSaved, setFitProfileSaved] = useState<boolean>(initialFit.saved);

  const [compareIds, setCompareIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.compare, [])
  );
  const [priceAlerts, setPriceAlerts] = useState<PriceDropAlert[]>(() =>
    readStorage<PriceDropAlert[]>(STORAGE_KEYS.priceAlerts, [])
  );
  const [liveProducts, setLiveProducts] = useState<Record<string, Product>>(() =>
    readStorage<Record<string, Product>>(STORAGE_KEYS.liveCache, {})
  );
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<CartDrawerTab>('bag');
  const [drawerInitialStep, setDrawerInitialStep] = useState<'bag' | 'checkout'>('bag');
  const [compareDrawerOpen, setCompareDrawerOpen] = useState(false);
  const [priceAlertModalOpen, setPriceAlertModalOpen] = useState(false);
  const [priceAlertProduct, setPriceAlertProduct] = useState<Product | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist to localStorage
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.bag, JSON.stringify(cartItems));
  }, [cartItems]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlistIds));
  }, [wishlistIds]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
  }, [orders]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recentlyViewedIds));
  }, [recentlyViewedIds]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.purchased, JSON.stringify(purchasedStock));
  }, [purchasedStock]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviewsByProduct));
  }, [reviewsByProduct]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.compare, JSON.stringify(compareIds));
  }, [compareIds]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.priceAlerts, JSON.stringify(priceAlerts));
  }, [priceAlerts]);
  useEffect(() => {
    try {
      // Keep cache compact (latest 120 live API items)
      const entries = Object.entries(liveProducts).slice(-120);
      window.localStorage.setItem(
        STORAGE_KEYS.liveCache,
        JSON.stringify(Object.fromEntries(entries))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [liveProducts]);

  // Preload diverse public API products on startup so shoppers can browse beyond fashion immediately
  useEffect(() => {
    let active = true;
    fetchTrendingLiveCatalog().then(({ products: apiProducts, reviews: apiReviews }) => {
      if (!active || apiProducts.length === 0) return;
      setLiveProducts((prev) => {
        const next = { ...prev };
        for (const p of apiProducts) {
          next[p.id] = p;
        }
        return next;
      });
      if (Object.keys(apiReviews).length > 0) {
        setReviewsByProduct((prev) => ({ ...apiReviews, ...prev }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Debounced real-time global API search (zero API key required)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setIsSearchingLive(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingLive(true);

    const timer = window.setTimeout(() => {
      searchLiveCatalog(q, controller.signal)
        .then(({ products: apiProducts, reviews: apiReviews }) => {
          if (controller.signal.aborted) return;
          if (apiProducts.length > 0) {
            setLiveProducts((prev) => {
              const next = { ...prev };
              for (const p of apiProducts) {
                next[p.id] = p;
              }
              return next;
            });
          }
          if (Object.keys(apiReviews).length > 0) {
            setReviewsByProduct((prev) => ({ ...apiReviews, ...prev }));
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsSearchingLive(false);
        });
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // Unified catalog prioritizing live Walmart results first, then curated + open public items
  const allProducts = useMemo(() => {
    const liveList = Object.values(liveProducts);
    if (liveList.length === 0) return PRODUCTS;
    const localIds = new Set(PRODUCTS.map((p) => p.id));
    const walmartItems = liveList.filter((p) => p.id.startsWith('wm-') && !localIds.has(p.id));
    const otherLiveItems = liveList.filter((p) => !p.id.startsWith('wm-') && !localIds.has(p.id));
    return [...walmartItems, ...PRODUCTS, ...otherLiveItems];
  }, [liveProducts]);

  const findProduct = useCallback(
    (productId: string): Product | undefined =>
      getProductById(productId) ?? liveProducts[productId],
    [liveProducts]
  );

  // Real-time cross-tab synchronization
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.bag) setCartItems(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.wishlist) setWishlistIds(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.orders) setOrders(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.purchased) setPurchasedStock(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.reviews) setReviewsByProduct(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.compare) setCompareIds(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.priceAlerts) setPriceAlerts(JSON.parse(e.newValue));
      } catch {
        // Ignore malformed cross-tab payloads
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleSaveFitProfile = useCallback(
    (next: FitProfile) => {
      setFitProfile(next);
      setFitProfileSaved(true);
      saveFitProfile(next);
      showToast('Personal fit profile saved across all products');
    },
    [showToast]
  );

  // Stock helpers
  const getAvailableStock = useCallback(
    (productId: string, size: string) => {
      const product = findProduct(productId);
      if (!product) return 0;
      const base = product.stockBySize[size] ?? 0;
      const sold = purchasedStock[`${productId}__${size}`] ?? 0;
      const inCart = cartItems
        .filter((i) => i.productId === productId && i.size === size)
        .reduce((sum, i) => sum + i.quantity, 0);
      return Math.max(0, base - sold - inCart);
    },
    [findProduct, purchasedStock, cartItems]
  );

  const getTotalAvailableStock = useCallback(
    (product: Product) =>
      product.sizes.reduce((sum, sz) => sum + getAvailableStock(product.id, sz), 0),
    [getAvailableStock]
  );

  const getProductCartQty = useCallback(
    (productId: string) =>
      cartItems
        .filter((i) => i.productId === productId)
        .reduce((sum, i) => sum + i.quantity, 0),
    [cartItems]
  );

  const getVariantCartQty = useCallback(
    (productId: string, size: string, colorway: string) => {
      const key = `${productId}__${size}__${colorway}`;
      return cartItems.find((i) => i.key === key)?.quantity ?? 0;
    },
    [cartItems]
  );

  // Navigation helpers
  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const handleNavigate = (view: ActiveView) => {
    setActiveView(view);
    if (view === 'home' || view === 'deals') {
      setSelectedCategory('all');
      setSearchQuery('');
    }
    scrollTop();
  };

  const handleSelectCategory = (cat: ProductCategory) => {
    setSelectedCategory(cat);
    setActiveView('collection');
    scrollTop();
  };

  const handleSelectProduct = (productId: string) => {
    setActiveProductId(productId);
    setActiveView('product');
    setRecentlyViewedIds((prev) =>
      [productId, ...prev.filter((id) => id !== productId)].slice(0, 8)
    );
    scrollTop();
  };

  const handleSubmitSearch = (q: string, cat: ProductCategory = 'all') => {
    setSearchQuery(q);
    setSelectedCategory(cat);
    setActiveView('collection');
    scrollTop();
  };

  // Cart & wishlist mutations
  const addVariantToCart = useCallback(
    (
      product: Product,
      size: string,
      colorway: string,
      qty = 1,
      openDrawer = false,
      checkout = false
    ) => {
      const avail = getAvailableStock(product.id, size);
      if (avail <= 0) {
        showToast(`${product.name} (${size}) is out of stock.`);
        return;
      }
      const addAmount = Math.min(avail, Math.max(1, qty));
      const key = `${product.id}__${size}__${colorway}`;
      setCartItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key
              ? { ...i, quantity: i.quantity + addAmount, fulfillment }
              : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            size,
            colorway,
            quantity: addAmount,
            fulfillment,
            media: product.primaryMedia,
          },
        ];
      });
      if (openDrawer) {
        setDrawerTab('bag');
        setDrawerInitialStep(checkout ? 'checkout' : 'bag');
        setDrawerOpen(true);
      } else {
        showToast(
          `Added ${addAmount > 1 ? `${addAmount}× ` : ''}${product.name.split('—')[0].trim()} (${size}) to cart`
        );
      }
    },
    [getAvailableStock, fulfillment, showToast]
  );

  const handleDecrementVariant = useCallback(
    (productId: string, size: string, colorway: string) => {
      const key = `${productId}__${size}__${colorway}`;
      setCartItems((prev) =>
        prev
          .map((i) => (i.key === key ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0)
      );
    },
    []
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      const firstAvailableSize = product.sizes.find(
        (sz) => getAvailableStock(product.id, sz) > 0
      );
      if (!firstAvailableSize) {
        showToast(`${product.name} is currently out of stock.`);
        return;
      }
      const defaultColor = product.colorways[0]?.name ?? 'Standard';
      addVariantToCart(product, firstAvailableSize, defaultColor, 1, false);
    },
    [getAvailableStock, addVariantToCart, showToast]
  );

  const handleQuickDecrement = useCallback((product: Product) => {
    setCartItems((prev) => {
      const idx = [...prev].reverse().findIndex((i) => i.productId === product.id);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      const target = prev[realIdx];
      if (target.quantity <= 1) {
        return prev.filter((_, i) => i !== realIdx);
      }
      return prev.map((item, i) =>
        i === realIdx ? { ...item, quantity: item.quantity - 1 } : item
      );
    });
  }, []);

  const handleBuyNow = (product: Product, size: string, colorway: string) => {
    const inCart = getVariantCartQty(product.id, size, colorway);
    if (inCart > 0) {
      setDrawerTab('bag');
      setDrawerInitialStep('checkout');
      setDrawerOpen(true);
    } else {
      addVariantToCart(product, size, colorway, 1, true, true);
    }
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) => {
      const item = prev.find((i) => i.key === key);
      if (!item) return prev;
      if (delta > 0 && getAvailableStock(item.productId, item.size) <= 0) return prev;
      return prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
    });
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((i) => i.key !== key));
  };

  const handleToggleWishlist = (product: Product) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(product.id);
      showToast(exists ? 'Removed from saved items' : 'Saved to your list');
      return exists ? prev.filter((id) => id !== product.id) : [product.id, ...prev];
    });
  };

  const handleToggleCompare = useCallback(
    (product: Product) => {
      setCompareIds((prev) => {
        if (prev.includes(product.id)) {
          showToast('Removed from comparison');
          return prev.filter((id) => id !== product.id);
        }
        if (prev.length >= 4) {
          showToast('You can compare up to 4 items at once');
          return prev;
        }
        showToast('Added to compare drawer');
        return [...prev, product.id];
      });
    },
    [showToast]
  );

  const handleRemoveCompare = useCallback((productId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareDrawerOpen(false);
  }, []);

  const handleOpenPriceAlert = useCallback((product: Product) => {
    setPriceAlertProduct(product);
    setPriceAlertModalOpen(true);
  }, []);

  const handleCreatePriceAlert = useCallback(
    (payload: Omit<PriceDropAlert, 'id' | 'createdAt'>) => {
      const newAlert: PriceDropAlert = {
        ...payload,
        id: `alert-${Date.now()}`,
        createdAt: Date.now(),
      };
      setPriceAlerts((prev) => {
        const deduped = prev.filter(
          (a) => !(a.productId === payload.productId && a.email === payload.email)
        );
        return [newAlert, ...deduped];
      });
      showToast('Price drop alert activated!');
    },
    [showToast]
  );

  const handleRemovePriceAlert = useCallback(
    (alertId: string) => {
      setPriceAlerts((prev) => prev.filter((a) => a.id !== alertId));
      showToast('Price alert removed');
    },
    [showToast]
  );

  const handleMoveWishlistToBag = (product: Product) => {
    handleQuickAdd(product);
    setWishlistIds((prev) => prev.filter((id) => id !== product.id));
    setDrawerTab('bag');
  };

  const handlePlaceOrder = (order: PlacedOrder) => {
    setOrders((prev) => [order, ...prev]);
    setPurchasedStock((prev) => {
      const next = { ...prev };
      order.items.forEach((item) => {
        const k = `${item.productId}__${item.size}`;
        next[k] = (next[k] ?? 0) + item.quantity;
      });
      return next;
    });
    setCartItems([]);
  };

  const handleSubmitReview = (
    productId: string,
    review: Omit<ProductReview, 'id' | 'date' | 'verified'>
  ) => {
    const newRev: ProductReview = {
      ...review,
      id: `rev-${Date.now()}`,
      date: 'Just now',
      verified: true,
      helpfulCount: 0,
    };
    setReviewsByProduct((prev) => ({
      ...prev,
      [productId]: [newRev, ...(prev[productId] ?? [])],
    }));
    showToast('Your review was posted!');
  };

  const handleUpvoteReview = (productId: string, reviewId: string) => {
    setReviewsByProduct((prev) => ({
      ...prev,
      [productId]: (prev[productId] ?? []).map((rev) =>
        rev.id === reviewId
          ? { ...rev, helpfulCount: (rev.helpfulCount ?? 0) + 1 }
          : rev
      ),
    }));
  };

  // Derived totals
  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cartItems]
  );
  const dealProducts = useMemo(
    () => allProducts.filter((p) => p.isDeal || Boolean(p.originalPrice)),
    [allProducts]
  );
  const activeProduct = findProduct(activeProductId) ?? PRODUCTS[0];

  const comparedProducts = useMemo(
    () =>
      compareIds
        .map((id) => findProduct(id))
        .filter((p): p is Product => Boolean(p)),
    [compareIds, findProduct]
  );

  const categoryHeading =
    activeView === 'deals'
      ? 'Flash Deals & Rollbacks'
      : selectedCategory === 'all'
      ? searchQuery
        ? 'Search results'
        : `All products (${allProducts.length})`
      : selectedCategory === 'watches'
      ? 'Watches & Smartwatches'
      : selectedCategory === 'electronics'
      ? 'Electronics, Phones & Tech'
      : selectedCategory === 'home'
      ? 'Home & Kitchen'
      : allProducts.find((p) => p.category === selectedCategory)?.categoryLabel ?? 'Products';

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F4F7] text-[#1D2433]">
      <Header
        activeView={activeView}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        wishlistCount={wishlistIds.length}
        ordersCount={orders.length}
        alertsCount={priceAlerts.length}
        allProducts={allProducts}
        isSearchingLive={isSearchingLive}
        searchQuery={searchQuery}
        fulfillment={fulfillment}
        onChangeFulfillment={setFulfillment}
        onChangeSearch={setSearchQuery}
        onSubmitSearch={handleSubmitSearch}
        onNavigate={handleNavigate}
        onSelectCategory={handleSelectCategory}
        onSelectProduct={handleSelectProduct}
        onQuickAdd={handleQuickAdd}
        onOpenBag={() => {
          setDrawerTab('bag');
          setDrawerInitialStep('bag');
          setDrawerOpen(true);
        }}
        onOpenWishlist={() => {
          setDrawerTab('wishlist');
          setDrawerOpen(true);
        }}
        onOpenOrders={() => {
          setDrawerTab('orders');
          setDrawerOpen(true);
        }}
        onOpenAlerts={() => {
          setPriceAlertProduct(null);
          setPriceAlertModalOpen(true);
        }}
        onOpenInfo={(type) => setInfoModal(type)}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <>
            <HomePromoGrid
              onNavigate={handleNavigate}
              onSelectCategory={handleSelectCategory}
              onSelectProduct={handleSelectProduct}
            />
            <DailyDealsSection
              dealProducts={dealProducts}
              getProductCartQty={getProductCartQty}
              getTotalAvailableStock={getTotalAvailableStock}
              wishlistIds={wishlistIds}
              compareIds={compareIds}
              onSelectProduct={handleSelectProduct}
              onQuickView={setQuickViewProduct}
              onQuickAdd={handleQuickAdd}
              onQuickDecrement={handleQuickDecrement}
              onToggleWishlist={handleToggleWishlist}
              onToggleCompare={handleToggleCompare}
              onViewAllDeals={() => handleNavigate('deals')}
            />
            <CatalogSection
              products={allProducts}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              isSearchingLive={isSearchingLive}
              heading="Shop all items"
              subheading={`Fast delivery, free pickup, and everyday low prices across ${allProducts.length} store & live catalog items`}
              wishlistIds={wishlistIds}
              compareIds={compareIds}
              getProductCartQty={getProductCartQty}
              getTotalAvailableStock={getTotalAvailableStock}
              onSelectCategory={handleSelectCategory}
              onClearSearch={() => setSearchQuery('')}
              onSelectProduct={handleSelectProduct}
              onQuickView={setQuickViewProduct}
              onQuickAdd={handleQuickAdd}
              onQuickDecrement={handleQuickDecrement}
              onToggleWishlist={handleToggleWishlist}
              onToggleCompare={handleToggleCompare}
            />
          </>
        )}

        {(activeView === 'collection' || activeView === 'deals') && (
          <CatalogSection
            products={allProducts}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            isSearchingLive={isSearchingLive}
            dealsOnlyMode={activeView === 'deals'}
            heading={categoryHeading}
            subheading={
              activeView === 'deals'
                ? 'Limited-time Rollbacks and Flash Deals — extra 10% off with code SAVE10'
                : 'Search store + live global products by department, price, rating, or stock'
            }
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            getProductCartQty={getProductCartQty}
            getTotalAvailableStock={getTotalAvailableStock}
            onSelectCategory={setSelectedCategory}
            onClearSearch={() => setSearchQuery('')}
            onSelectProduct={handleSelectProduct}
            onQuickView={setQuickViewProduct}
            onQuickAdd={handleQuickAdd}
            onQuickDecrement={handleQuickDecrement}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {activeView === 'product' && (
          <ProductDetailView
            product={activeProduct}
            allProducts={allProducts}
            reviews={reviewsByProduct[activeProduct.id] ?? []}
            recentlyViewedIds={recentlyViewedIds}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            hasPriceAlert={priceAlerts.some((a) => a.productId === activeProduct.id)}
            fulfillment={fulfillment}
            fitProfile={fitProfile}
            fitProfileSaved={fitProfileSaved}
            onSaveFitProfile={handleSaveFitProfile}
            onChangeFulfillment={setFulfillment}
            getAvailableStock={getAvailableStock}
            getVariantCartQty={getVariantCartQty}
            getProductCartQty={getProductCartQty}
            getTotalAvailableStock={getTotalAvailableStock}
            onAddToCart={(prod, size, color, qty = 1) =>
              addVariantToCart(prod, size, color, qty, false)
            }
            onDecrementVariant={handleDecrementVariant}
            onBuyNow={handleBuyNow}
            onQuickAdd={handleQuickAdd}
            onQuickDecrement={handleQuickDecrement}
            onQuickView={setQuickViewProduct}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
            onOpenPriceAlert={handleOpenPriceAlert}
            onSubmitReview={handleSubmitReview}
            onUpvoteReview={handleUpvoteReview}
            onSelectCategory={handleSelectCategory}
            onSelectProduct={handleSelectProduct}
            onBackHome={() => handleNavigate('home')}
          />
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onSelectCategory={handleSelectCategory}
        onOpenOrders={() => {
          setDrawerTab('orders');
          setDrawerOpen(true);
        }}
        onOpenWishlist={() => {
          setDrawerTab('wishlist');
          setDrawerOpen(true);
        }}
        onOpenInfo={(type) => setInfoModal(type)}
      />

      <CartDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        initialStep={drawerInitialStep}
        fulfillment={fulfillment}
        onChangeTab={setDrawerTab}
        items={cartItems}
        wishlistIds={wishlistIds}
        orders={orders}
        findProduct={findProduct}
        getAvailableStock={getAvailableStock}
        onClose={() => {
          setDrawerOpen(false);
          setDrawerInitialStep('bag');
        }}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onMoveWishlistToBag={handleMoveWishlistToBag}
        onRemoveWishlist={handleToggleWishlist}
        onPlaceOrder={handlePlaceOrder}
        onSelectProduct={handleSelectProduct}
      />

      <QuickViewModal
        product={quickViewProduct}
        isWishlisted={quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false}
        isCompared={quickViewProduct ? compareIds.includes(quickViewProduct.id) : false}
        getAvailableStock={getAvailableStock}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(prod, sz, clr) => addVariantToCart(prod, sz, clr, 1, false)}
        onToggleWishlist={handleToggleWishlist}
        onToggleCompare={handleToggleCompare}
        onOpenPriceAlert={handleOpenPriceAlert}
        onOpenFullPage={handleSelectProduct}
      />

      <CompareDrawer
        open={compareDrawerOpen}
        products={comparedProducts}
        onOpen={() => setCompareDrawerOpen(true)}
        onClose={() => setCompareDrawerOpen(false)}
        onRemove={handleRemoveCompare}
        onClearAll={handleClearCompare}
        onAddToCart={(prod, sz, clr) => addVariantToCart(prod, sz, clr, 1, false)}
        onSelectProduct={handleSelectProduct}
        getTotalAvailableStock={getTotalAvailableStock}
        offsetForMobileBuyBar={activeView === 'product'}
      />

      <PriceDropModal
        open={priceAlertModalOpen}
        product={priceAlertProduct}
        alerts={priceAlerts}
        onClose={() => setPriceAlertModalOpen(false)}
        onCreateAlert={handleCreatePriceAlert}
        onRemoveAlert={handleRemovePriceAlert}
        onSelectProduct={handleSelectProduct}
      />

      <InfoModal type={infoModal} onClose={() => setInfoModal(null)} />

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#1D2433] text-white text-xs font-bold shadow-xl flex items-center gap-2 animate-pop-in"
        >
          <CheckCircle2 className="w-4 h-4 text-[#FFC220] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
