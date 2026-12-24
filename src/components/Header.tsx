import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Clock,
  Globe,
  Grid,
  Heart,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  X,
} from 'lucide-react';
import { DEPARTMENTS, formatPrice, getSavings, PRODUCTS } from '../data/catalog';
import {
  ActiveView,
  FulfillmentMethod,
  Product,
  ProductCategory,
} from '../types/store';
import {
  matchesCategory,
  searchProducts,
  splitHighlightParts,
  TRENDING_SEARCHES,
} from '../utils/search';
import { StarRating } from './StarRating';

interface HeaderProps {
  activeView: ActiveView;
  cartCount: number;
  cartSubtotal: number;
  wishlistCount: number;
  ordersCount: number;
  alertsCount?: number;
  allProducts?: Product[];
  isSearchingLive?: boolean;
  searchQuery: string;
  fulfillment: FulfillmentMethod;
  onChangeFulfillment: (method: FulfillmentMethod) => void;
  onChangeSearch: (q: string) => void;
  onSubmitSearch: (q: string, category?: ProductCategory) => void;
  onNavigate: (view: ActiveView) => void;
  onSelectCategory: (cat: ProductCategory) => void;
  onSelectProduct: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onOpenBag: () => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
  onOpenAlerts?: () => void;
  onOpenInfo: (type: 'shipping' | 'support') => void;
}

const RECENT_SEARCHES_KEY = 'noire_recent_searches_v1';

function loadRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const parts = splitHighlightParts(text, query);
  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark
            key={`${idx}-${part.text}`}
            className="bg-[#FFF3C4] text-[#1D2433] rounded-[2px] px-0.5 font-extrabold"
          >
            {part.text}
          </mark>
        ) : (
          <span key={`${idx}-${part.text}`}>{part.text}</span>
        )
      )}
    </>
  );
}

export function Header({
  activeView,
  cartCount,
  cartSubtotal,
  wishlistCount,
  ordersCount,
  alertsCount = 0,
  allProducts = PRODUCTS,
  isSearchingLive = false,
  searchQuery,
  fulfillment,
  onChangeFulfillment,
  onChangeSearch,
  onSubmitSearch,
  onNavigate,
  onSelectCategory,
  onSelectProduct,
  onQuickAdd,
  onOpenBag,
  onOpenWishlist,
  onOpenOrders,
  onOpenAlerts,
  onOpenInfo,
}: HeaderProps) {
  const [deptOpen, setDeptOpen] = useState(false);
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [dropdownCat, setDropdownCat] = useState<ProductCategory>('all');
  const [activeIdx, setActiveIdx] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [postalCity, setPostalCity] = useState('Milan, 20121');
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [voiceSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));

  const deptRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const fulfillRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voiceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
    } catch {
      // Ignore quota error
    }
  }, [recentSearches]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (deptRef.current && !deptRef.current.contains(e.target as Node)) {
        setDeptOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (fulfillRef.current && !fulfillRef.current.contains(e.target as Node)) {
        setFulfillOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Keyboard shortcut Cmd/Ctrl+K or "/" focuses predictive search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setDeptOpen(false);
        setFulfillOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Full ranked predictive search across local store + live global API products
  const allQueryHits = useMemo(
    () => (searchQuery.trim() ? searchProducts(allProducts, searchQuery, 'all') : []),
    [allProducts, searchQuery]
  );

  // Category counts inside dropdown (supports virtual departments like Watches)
  const deptCounts = useMemo(() => {
    const counts: Partial<Record<ProductCategory, number>> = { all: allQueryHits.length };
    for (const dept of DEPARTMENTS) {
      if (dept.id === 'all') continue;
      const n = allQueryHits.filter((h) => matchesCategory(h.product, dept.id)).length;
      if (n > 0) counts[dept.id] = n;
    }
    return counts;
  }, [allQueryHits]);

  const visibleHits = useMemo(() => {
    const filtered =
      dropdownCat === 'all'
        ? allQueryHits
        : allQueryHits.filter((h) => matchesCategory(h.product, dropdownCat));
    return filtered.slice(0, 7);
  }, [allQueryHits, dropdownCat]);

  useEffect(() => {
    setActiveIdx(-1);
  }, [searchQuery, dropdownCat]);

  // Reset category pill if query changes and has 0 hits in that dept
  useEffect(() => {
    if (dropdownCat !== 'all' && !deptCounts[dropdownCat]) {
      setDropdownCat('all');
    }
  }, [deptCounts, dropdownCat]);

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) =>
      [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 5)
    );
  };

  const removeRecentSearch = (term: string) => {
    setRecentSearches((prev) =>
      prev.filter((t) => t.toLowerCase() !== term.toLowerCase())
    );
  };

  const commitSearch = (term: string, cat: ProductCategory = 'all') => {
    recordSearch(term);
    setSearchFocused(false);
    onChangeSearch(term);
    onSubmitSearch(term, cat);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (activeIdx >= 0 && visibleHits[activeIdx]) {
      recordSearch(searchQuery);
      setSearchFocused(false);
      onSelectProduct(visibleHits[activeIdx].product.id);
      return;
    }
    commitSearch(searchQuery, dropdownCat);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchFocused || visibleHits.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1 >= visibleHits.length ? 0 : i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i <= 0 ? visibleHits.length - 1 : i - 1));
    }
  };

  // Cleanup active voice session on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (voiceTimerRef.current) window.clearTimeout(voiceTimerRef.current);
    };
  }, []);

  const showTempVoiceMessage = (msg: string) => {
    setVoiceMessage(msg);
    if (voiceTimerRef.current) window.clearTimeout(voiceTimerRef.current);
    voiceTimerRef.current = window.setTimeout(() => setVoiceMessage(null), 3500);
  };

  const stopVoiceSearch = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already stopped errors
    }
    setIsListening(false);
  };

  const toggleVoiceSearch = () => {
    if (isListening) {
      stopVoiceSearch();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showTempVoiceMessage('Voice search is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;
      recognitionRef.current = recognition;

      let finalTranscript = '';

      recognition.onstart = () => {
        setVoiceMessage(null);
        setIsListening(true);
        setSearchFocused(true);
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalTranscript += piece;
          } else {
            interim += piece;
          }
        }
        const liveText = (finalTranscript + interim).trim();
        if (liveText) {
          onChangeSearch(liveText);
        }
        if (finalTranscript.trim()) {
          const clean = finalTranscript.trim();
          recordSearch(clean);
          onChangeSearch(clean);
          onSubmitSearch(clean, dropdownCat);
          setSearchFocused(false);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showTempVoiceMessage('Microphone permission denied. Allow mic access to use voice search.');
        } else if (event.error === 'no-speech') {
          showTempVoiceMessage('No speech detected. Tap the mic and try again.');
        } else if (event.error !== 'aborted') {
          showTempVoiceMessage('Voice search interrupted. Please try again.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      showTempVoiceMessage('Unable to start microphone right now.');
    }
  };

  const showDropdown = searchFocused;
  const hasQuery = searchQuery.trim().length > 0;

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* PRIMARY RETAIL BLUE BAR */}
      <div className="bg-[#0071CE] text-white">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 h-16 md:h-[72px] flex items-center gap-3 md:gap-5">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 font-display text-xl md:text-2xl font-extrabold tracking-tight text-white hover:bg-[#004C91]/60 px-2.5 py-2 rounded-full transition-colors shrink-0"
            aria-label="KAYVORA Home"
          >
            <span>KAYVORA</span>
            <Sparkles className="w-5 h-5 text-[#FFC220] fill-[#FFC220]" aria-hidden="true" />
          </button>

          {/* Departments Dropdown */}
          <div ref={deptRef} className="relative hidden md:block shrink-0">
            <button
              type="button"
              onClick={() => setDeptOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-sm font-semibold hover:bg-[#004C91]/70 transition-colors whitespace-nowrap"
              aria-expanded={deptOpen}
            >
              <Grid className="w-4 h-4" />
              <span>Departments</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {deptOpen && (
              <div className="absolute left-0 mt-2 w-64 bg-white text-[#1D2433] rounded-xl shadow-xl border border-[#DDE2EA] py-2 z-50 animate-pop-in">
                <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#5A6478]">
                  Shop by Department
                </div>
                {DEPARTMENTS.map((dept) => (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => {
                      setDeptOpen(false);
                      if (dept.id === 'all') {
                        onNavigate('deals');
                      } else {
                        onSelectCategory(dept.id);
                      }
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium hover:bg-[#F2F4F7] hover:text-[#0071CE] flex items-center gap-3 transition-colors"
                  >
                    <img
                      src={dept.img}
                      alt=""
                      className="w-8 h-8 rounded object-cover border border-[#DDE2EA]"
                      style={{ backgroundColor: dept.bg }}
                    />
                    <span>{dept.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* REAL-TIME PREDICTIVE SEARCH WIDGET */}
          <div ref={searchRef} className="flex-1 min-w-0 relative">
            <form onSubmit={handleFormSubmit} className="relative flex items-center">
              <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-expanded={showDropdown}
                aria-controls="predictive-search-panel"
                aria-autocomplete="list"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={handleInputKeyDown}
                onChange={(e) => {
                  setSearchFocused(true);
                  onChangeSearch(e.target.value);
                }}
                placeholder={
                  isListening
                    ? 'Listening… speak a product name'
                    : 'Search ANY product (phones, perfume, sofa, food, shoes, laptops...)'
                }
                aria-label="Search everything at KAYVORA"
                className={`w-full h-10 md:h-11 pl-4 md:pl-5 pr-28 md:pr-32 rounded-full bg-white text-[#1D2433] placeholder:text-[#5A6478] text-sm font-medium shadow-inner focus:outline-none focus:ring-2 ${
                  isListening ? 'ring-2 ring-[#C81E1E]' : 'focus:ring-[#FFC220]'
                }`}
              />
              {isSearchingLive && !isListening && (
                <Loader2
                  className="w-4 h-4 text-[#0071CE] animate-spin absolute right-[82px] pointer-events-none"
                  aria-label="Searching live catalog"
                />
              )}
              {!hasQuery && !isSearchingLive && !isListening && (
                <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded bg-[#F2F4F7] border border-[#DDE2EA] text-[10px] font-bold text-[#5A6478] absolute right-[82px] pointer-events-none">
                  /
                </kbd>
              )}
              {hasQuery && !isListening && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeSearch('');
                    setDropdownCat('all');
                    inputRef.current?.focus();
                  }}
                  className="absolute right-[78px] p-1.5 text-[#5A6478] hover:text-[#1D2433]"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {/* Web Speech API Voice Search Button */}
              <button
                type="button"
                onClick={toggleVoiceSearch}
                aria-label={isListening ? 'Stop voice search' : 'Search by voice'}
                aria-pressed={isListening}
                aria-disabled={!voiceSupported}
                title={
                  !voiceSupported
                    ? 'Voice search unavailable in this browser'
                    : isListening
                    ? 'Listening… click to stop'
                    : 'Search by voice'
                }
                className={`absolute right-10 md:right-11 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  isListening
                    ? 'bg-[#C81E1E] text-white ring-4 ring-[#C81E1E]/25 animate-pulse'
                    : voiceSupported
                    ? 'text-[#0071CE] hover:bg-[#EBF4FC]'
                    : 'text-[#94A3B8] hover:bg-[#F2F4F7]'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1 w-8 h-8 md:w-9 md:h-9 rounded-full bg-[#FFC220] text-[#1D2433] flex items-center justify-center hover:bg-[#f5b400] transition-colors"
              >
                <Search className="w-4 h-4 stroke-[2.5]" />
              </button>
            </form>

            {/* Live Voice Listening / Status Pill */}
            {(isListening || voiceMessage) && (
              <div
                role="status"
                aria-live="polite"
                className={`absolute left-3 right-3 sm:left-auto sm:right-0 sm:min-w-[280px] -bottom-10 z-[60] px-3 py-1.5 rounded-full shadow-lg text-xs font-bold flex items-center justify-between gap-2 ${
                  isListening
                    ? 'bg-[#C81E1E] text-white'
                    : 'bg-[#1D2433] text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  {isListening ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0" />
                      <span>Listening… say &ldquo;phone&rdquo;, &ldquo;coffee&rdquo;, &ldquo;sneakers&rdquo;</span>
                    </>
                  ) : (
                    <span>{voiceMessage}</span>
                  )}
                </span>
                {isListening ? (
                  <button
                    type="button"
                    onClick={stopVoiceSearch}
                    className="underline text-[11px] shrink-0"
                  >
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setVoiceMessage(null)}
                    aria-label="Dismiss voice status"
                    className="p-0.5 hover:opacity-80 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Predictive Dropdown Panel */}
            {showDropdown && (
              <div
                id="predictive-search-panel"
                className="absolute inset-x-0 mt-2 bg-white text-[#1D2433] rounded-2xl shadow-2xl border border-[#DDE2EA] overflow-hidden z-50 animate-pop-in max-h-[75vh] flex flex-col"
              >
                {!hasQuery ? (
                  <div className="p-4 space-y-4 overflow-y-auto">
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#5A6478]">
                            <Clock className="w-3.5 h-3.5" />
                            Recent searches
                          </span>
                          <button
                            type="button"
                            onClick={() => setRecentSearches([])}
                            className="text-[11px] font-bold text-[#0071CE] hover:underline"
                          >
                            Clear
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {recentSearches.map((term) => (
                            <div
                              key={term}
                              className="inline-flex items-center h-7 pl-3 pr-1 rounded-full bg-[#F2F4F7] hover:bg-[#EBF4FC] border border-[#DDE2EA] text-xs font-semibold text-[#1D2433] transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onChangeSearch(term);
                                  commitSearch(term);
                                }}
                                className="hover:text-[#0071CE] mr-1"
                              >
                                {term}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRecentSearch(term)}
                                aria-label={`Remove "${term}" from recent searches`}
                                className="w-5 h-5 rounded-full hover:bg-black/10 flex items-center justify-center text-[#5A6478]"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#5A6478] mb-2">
                        <TrendingUp className="w-3.5 h-3.5 text-[#0071CE]" />
                        Trending now
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {TRENDING_SEARCHES.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              recordSearch(term);
                              onChangeSearch(term);
                              setSearchFocused(true);
                              inputRef.current?.focus();
                            }}
                            className="h-7 px-3 rounded-full border border-[#DDE2EA] hover:border-[#0071CE] hover:bg-[#EBF4FC] text-xs font-semibold text-[#1D2433] transition-colors"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F2F4F7]">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A6478] mb-2">
                        Browse departments
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                        {DEPARTMENTS.map((dept) => (
                          <button
                            key={dept.id}
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              if (dept.id === 'all') onNavigate('deals');
                              else onSelectCategory(dept.id);
                            }}
                            className="flex flex-col items-center p-2 rounded-lg hover:bg-[#F2F4F7] transition-colors text-center"
                          >
                            <img
                              src={dept.img}
                              alt=""
                              className="w-10 h-10 rounded-full object-cover border border-[#DDE2EA] mb-1"
                              style={{ backgroundColor: dept.bg }}
                            />
                            <span className="text-[11px] font-bold text-[#1D2433] leading-tight">
                              {dept.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : allQueryHits.length === 0 ? (
                  <div className="p-6 text-center space-y-3">
                    {isSearchingLive ? (
                      <div className="flex flex-col items-center gap-2 py-2">
                        <Loader2 className="w-5 h-5 text-[#0071CE] animate-spin" />
                        <div className="text-sm font-bold text-[#1D2433]">
                          Searching live catalog for &ldquo;{searchQuery}&rdquo;...
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="text-sm font-bold text-[#1D2433]">
                          No products matched &ldquo;{searchQuery}&rdquo;
                        </div>
                        <p className="text-xs text-[#5A6478]">
                          Try searching for phones, laptops, perfume, sofa, groceries, shoes, or watches:
                        </p>
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {TRENDING_SEARCHES.slice(0, 6).map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => {
                                onChangeSearch(term);
                                inputRef.current?.focus();
                              }}
                              className="h-7 px-3 rounded-full bg-[#EBF4FC] text-[#0071CE] text-xs font-bold hover:bg-[#0071CE] hover:text-white transition-colors"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Live Category Filter Pills inside Dropdown */}
                    <div className="px-3.5 py-2.5 bg-[#F2F4F7] border-b border-[#DDE2EA] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        <button
                          type="button"
                          onClick={() => setDropdownCat('all')}
                          className={`h-6 px-2.5 rounded-full text-[11px] font-bold shrink-0 transition-colors ${
                            dropdownCat === 'all'
                              ? 'bg-[#0071CE] text-white'
                              : 'bg-white border border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE]'
                          }`}
                        >
                          All ({allQueryHits.length})
                        </button>
                        {DEPARTMENTS.filter((d) => d.id !== 'all' && (deptCounts[d.id] ?? 0) > 0).map(
                          (dept) => (
                            <button
                              key={dept.id}
                              type="button"
                              onClick={() => setDropdownCat(dept.id)}
                              className={`h-6 px-2.5 rounded-full text-[11px] font-bold shrink-0 transition-colors ${
                                dropdownCat === dept.id
                                  ? 'bg-[#0071CE] text-white'
                                  : 'bg-white border border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE]'
                              }`}
                            >
                              {dept.label} ({deptCounts[dept.id]})
                            </button>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => commitSearch(searchQuery, dropdownCat)}
                        className="text-xs font-extrabold text-[#0071CE] hover:underline whitespace-nowrap"
                      >
                        View all {dropdownCat === 'all' ? allQueryHits.length : deptCounts[dropdownCat] ?? 0} →
                      </button>
                    </div>

                    {/* Ranked Live Product Hits */}
                    <ul className="divide-y divide-[#F2F4F7] overflow-y-auto" role="listbox">
                      {visibleHits.map(({ product, matchedFields }, idx) => {
                        const isActive = idx === activeIdx;
                        const savings = getSavings(product);
                        return (
                          <li
                            key={product.id}
                            role="option"
                            aria-selected={isActive}
                            className={`flex items-center gap-3 px-4 py-2.5 transition-colors ${
                              isActive ? 'bg-[#EBF4FC]' : 'hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                recordSearch(searchQuery);
                                setSearchFocused(false);
                                onSelectProduct(product.id);
                              }}
                              className="flex-1 min-w-0 flex items-center gap-3 text-left"
                            >
                              <img
                                src={product.primaryMedia.src}
                                alt=""
                                decoding="async"
                                className="w-12 h-12 rounded-lg object-contain p-0.5 border border-[#DDE2EA] shrink-0"
                                style={{ backgroundColor: product.primaryMedia.bgTone || '#FFFFFF' }}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-bold text-[#1D2433] truncate">
                                  <HighlightedText text={product.name} query={searchQuery} />
                                </div>
                                <div className="mt-0.5 flex items-center flex-wrap gap-2 text-[11px] text-[#5A6478]">
                                  <span className="font-semibold text-[#0071CE]">
                                    <HighlightedText text={product.categoryLabel} query={searchQuery} />
                                  </span>
                                  <span>·</span>
                                  <StarRating
                                    rating={product.rating}
                                    reviewCount={product.reviewCount}
                                    size="sm"
                                  />
                                  {matchedFields.length > 0 && (
                                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-[#F2F4F7] text-[10px] font-bold text-[#5A6478]">
                                      {matchedFields[0]}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0 pr-1">
                                <div className="text-sm font-extrabold text-[#1D2433] tabular-nums">
                                  {formatPrice(product.price)}
                                </div>
                                {savings > 0 && (
                                  <div className="text-[10px] font-bold text-[#0E7B3F] tabular-nums">
                                    Save {formatPrice(savings)}
                                  </div>
                                )}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                recordSearch(searchQuery);
                                onQuickAdd(product);
                              }}
                              aria-label={`Quick add ${product.name} to cart`}
                              className="h-7 px-2.5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                            >
                              <Plus className="w-3 h-3 stroke-[2.5]" />
                              <span className="hidden sm:inline">Add</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="px-4 py-2 bg-[#F9FAFB] border-t border-[#DDE2EA] text-[11px] text-[#5A6478] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        {isSearchingLive ? (
                          <Loader2 className="w-3 h-3 text-[#0071CE] animate-spin" />
                        ) : (
                          <Globe className="w-3 h-3 text-[#0071CE]" />
                        )}
                        {isSearchingLive
                          ? 'Fetching more live results...'
                          : 'Store + live global catalog'}
                      </span>
                      <span className="tabular-nums font-semibold">
                        {allProducts.length} products available
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right Retail Action Cluster */}
          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            {onOpenAlerts && (
              <button
                type="button"
                onClick={onOpenAlerts}
                className="hidden sm:inline-flex flex-col items-center justify-center px-2.5 py-1.5 rounded-full hover:bg-[#004C91]/70 transition-colors"
                aria-label={`Price drop alerts (${alertsCount})`}
              >
                <div className="flex items-center gap-1">
                  <Bell className="w-4 h-4" />
                  <span className="text-xs font-bold tabular-nums">{alertsCount}</span>
                </div>
                <span className="text-[11px] font-medium leading-tight opacity-95">Alerts</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenWishlist}
              className="hidden sm:inline-flex flex-col items-center justify-center px-3 py-1.5 rounded-full hover:bg-[#004C91]/70 transition-colors"
              aria-label={`Saved items (${wishlistCount})`}
            >
              <div className="flex items-center gap-1">
                <Heart className="w-4 h-4" />
                <span className="text-xs font-bold tabular-nums">{wishlistCount}</span>
              </div>
              <span className="text-[11px] font-medium leading-tight opacity-95">Saved</span>
            </button>

            <button
              type="button"
              onClick={onOpenOrders}
              className="hidden lg:inline-flex flex-col items-center justify-center px-3 py-1.5 rounded-full hover:bg-[#004C91]/70 transition-colors"
              aria-label={`My Orders (${ordersCount})`}
            >
              <div className="flex items-center gap-1">
                <Package className="w-4 h-4" />
                <span className="text-xs font-bold tabular-nums">{ordersCount}</span>
              </div>
              <span className="text-[11px] font-medium leading-tight opacity-95">Orders</span>
            </button>

            {/* Cart Button */}
            <button
              type="button"
              onClick={onOpenBag}
              className="inline-flex flex-col items-center justify-center px-3 py-1.5 rounded-full hover:bg-[#004C91]/70 transition-colors relative"
              aria-label={`Shopping cart with ${cartCount} items totaling ${formatPrice(cartSubtotal)}`}
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5" />
                <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FFC220] text-[#1D2433] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              </div>
              <span className="text-[11px] font-bold tabular-nums leading-tight mt-0.5">
                {formatPrice(cartSubtotal)}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* SECONDARY SUB-NAV BAR */}
      <div className="bg-white border-b border-[#DDE2EA] text-[#1D2433]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 h-11 flex items-center justify-between gap-4">
          {/* Fulfillment Toggle */}
          <div ref={fulfillRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setFulfillOpen((o) => !o)}
              className="inline-flex items-center gap-2 text-xs font-semibold hover:text-[#0071CE] py-1.5 px-2 -ml-2 rounded-md hover:bg-[#F2F4F7] transition-colors whitespace-nowrap"
            >
              {fulfillment === 'delivery' ? (
                <Truck className="w-3.5 h-3.5 text-[#0071CE]" />
              ) : (
                <Store className="w-3.5 h-3.5 text-[#0071CE]" />
              )}
              <span>
                {fulfillment === 'delivery' ? 'Delivery' : 'Pickup'} ·{' '}
                <span className="font-normal text-[#5A6478]">{postalCity}</span>
              </span>
              <ChevronDown className="w-3 h-3 text-[#5A6478]" />
            </button>

            {fulfillOpen && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-[#DDE2EA] p-4 z-50 animate-pop-in">
                <div className="text-xs font-bold text-[#1D2433] mb-3">
                  How do you want your items?
                </div>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => onChangeFulfillment('delivery')}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      fulfillment === 'delivery'
                        ? 'border-[#0071CE] bg-[#0071CE]/5 text-[#0071CE]'
                        : 'border-[#DDE2EA] hover:border-[#1D2433]'
                    }`}
                  >
                    <Truck className="w-4 h-4 mb-1" />
                    <div className="text-xs font-bold">Delivery</div>
                    <div className="text-[11px] text-[#5A6478]">Free over $100</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeFulfillment('pickup')}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      fulfillment === 'pickup'
                        ? 'border-[#0071CE] bg-[#0071CE]/5 text-[#0071CE]'
                        : 'border-[#DDE2EA] hover:border-[#1D2433]'
                    }`}
                  >
                    <Store className="w-4 h-4 mb-1" />
                    <div className="text-xs font-bold">Pickup</div>
                    <div className="text-[11px] text-[#5A6478]">Ready today</div>
                  </button>
                </div>
                <label className="block text-[11px] font-semibold text-[#5A6478] mb-1">
                  City / Postal Code
                </label>
                <div className="flex items-center gap-2 border border-[#DDE2EA] rounded-lg px-2.5 py-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#5A6478] shrink-0" />
                  <input
                    type="text"
                    value={postalCity}
                    onChange={(e) => setPostalCity(e.target.value)}
                    className="w-full text-xs text-[#1D2433] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Horizontal Quick Department Links */}
          <nav
            aria-label="Quick categories"
            className="flex items-center gap-5 text-xs font-semibold overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => onNavigate('deals')}
              className={`whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors ${
                activeView === 'deals' ? 'text-[#0071CE]' : 'text-[#C81E1E]'
              }`}
            >
              Flash Deals &amp; Rollbacks
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('electronics')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Electronics
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('home')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Home &amp; Kitchen
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('footwear')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Footwear
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('outerwear')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Outerwear
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('apparel')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Apparel
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('bags')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Bags
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('watches')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Watches
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('accessories')}
              className="whitespace-nowrap shrink-0 hover:text-[#0071CE] transition-colors"
            >
              Accessories
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('shipping')}
              className="hidden xl:inline whitespace-nowrap shrink-0 text-[#5A6478] hover:text-[#0071CE] transition-colors"
            >
              Shipping &amp; Returns
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('support')}
              className="hidden xl:inline whitespace-nowrap shrink-0 text-[#5A6478] hover:text-[#0071CE] transition-colors"
            >
              Help
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
