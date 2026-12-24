import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
  Zap,
} from 'lucide-react';
import { ASSETS, DEPARTMENTS, formatPrice } from '../data/catalog';
import { ActiveView, ProductCategory } from '../types/store';

interface HomePromoGridProps {
  onNavigate: (view: ActiveView) => void;
  onSelectCategory: (cat: ProductCategory) => void;
  onSelectProduct: (productId: string) => void;
}

interface HeroSlide {
  productId: string;
  badge: string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice: number;
  cta: string;
  image: string;
  objectClass: string;
  dark: boolean;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    productId: 'nova-pro-5g-phone',
    badge: 'Tech Rollback · Save $200',
    title: 'Nova Pro 5G Titanium Smartphone',
    subtitle: 'Triple 48MP pro camera, 120Hz OLED display & unlocked global 5G.',
    price: 799,
    originalPrice: 999,
    cta: 'Shop Phone',
    image: ASSETS.smartphonePro,
    objectClass: 'object-contain object-right p-4 md:p-6 bg-white',
    dark: false,
  },
  {
    productId: 'vectra-01-obsidian',
    badge: 'Season Rollback · Save $71',
    title: 'Vectra 01 Carbon Low-Top Sneaker',
    subtitle: 'Full-grain matte calfskin with carbon heel stabilizer & cushioned sole.',
    price: 189,
    originalPrice: 260,
    cta: 'Shop Sneaker',
    image: ASSETS.heroSneaker,
    objectClass: 'object-cover object-[76%_50%]',
    dark: true,
  },
  {
    productId: 'studio-one-headphones',
    badge: 'Audio Deal · Save $80',
    title: 'Studio One Wireless ANC Headphones',
    subtitle: '60-hour battery, Hi-Res spatial sound & plush memory-foam earcups.',
    price: 219,
    originalPrice: 299,
    cta: 'Shop Headphones',
    image: ASSETS.headphonesStudio,
    objectClass: 'object-contain object-right p-4 md:p-6 bg-white',
    dark: false,
  },
  {
    productId: 'alpine-down-puffer',
    badge: 'Winter Flash Deal · Save $70',
    title: 'Alpine Insulated Down Puffer Jacket',
    subtitle: '700-fill recycled down winter coat rated down to −10 °C with storm collar.',
    price: 179,
    originalPrice: 249,
    cta: 'Shop Puffer',
    image: ASSETS.pufferJacket,
    objectClass: 'object-contain object-right p-4 md:p-6 bg-white',
    dark: false,
  },
  {
    productId: 'commuter-leather-backpack',
    badge: 'Top Rated Bag · Save $70',
    title: 'Metro Leather Commuter Backpack',
    subtitle: 'Pebbled calfskin backpack with padded 16" laptop sleeve & trolley strap.',
    price: 199,
    originalPrice: 269,
    cta: 'Shop Backpack',
    image: ASSETS.leatherBackpack,
    objectClass: 'object-contain object-right p-4 md:p-6 bg-white',
    dark: false,
  },
  {
    productId: 'ridge-trail-runner',
    badge: 'New Rollback · Save $46',
    title: 'Ridge All-Terrain Trail Runner',
    subtitle: 'Breathable ripstop mesh with responsive EVA cushioning & rugged grip lugs.',
    price: 129,
    originalPrice: 175,
    cta: 'Shop Trail Runner',
    image: ASSETS.trailRunner,
    objectClass: 'object-contain object-right p-4 md:p-6 bg-white',
    dark: false,
  },
  {
    productId: 'chrono-01-titanium',
    badge: 'Watch Deal · Save $150',
    title: 'Chrono 40mm Brushed Titanium Watch',
    subtitle: 'Scratch-proof sapphire crystal, 50m water resistance & leather strap.',
    price: 399,
    originalPrice: 549,
    cta: 'Shop Watch',
    image: ASSETS.watchTitanium,
    objectClass: 'object-contain object-right p-4 md:p-6 bg-white',
    dark: false,
  },
];

function getFlashDropRemaining(): { hrs: string; mins: string; secs: string } {
  const now = new Date();
  // Rolling 12-hour flash sale cycle synced to clock time so timer always runs live
  const cycleMs = 12 * 60 * 60 * 1000;
  const elapsed = now.getTime() % cycleMs;
  const remaining = Math.max(0, cycleMs - elapsed);
  const totalSec = Math.floor(remaining / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return {
    hrs: String(hrs).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0'),
  };
}

export function HomePromoGrid({
  onNavigate,
  onSelectCategory,
  onSelectProduct,
}: HomePromoGridProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [countdown, setCountdown] = useState(() => getFlashDropRemaining());
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setCountdown(getFlashDropRemaining());
    }, 1000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const centerDelta = (rect.top + rect.height / 2 - vh / 2) / vh;
      const imgY = Math.max(-28, Math.min(28, centerDelta * -52));
      const copyY = Math.max(-12, Math.min(12, centerDelta * 18));
      el.style.setProperty('--hero-img-y', `${imgY.toFixed(2)}px`);
      el.style.setProperty('--hero-copy-y', `${copyY.toFixed(2)}px`);
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  useEffect(() => {
    if (carouselPaused) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveSlide((i) => (i + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const goPrev = () =>
    setActiveSlide((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setActiveSlide((i) => (i + 1) % HERO_SLIDES.length);

  const jumpToDailyDeals = () => {
    const el = document.getElementById('daily-deals');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onNavigate('deals');
    }
  };

  const slide = HERO_SLIDES[activeSlide];

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-6 pt-5 pb-6 space-y-6">
      {/* REAL-TIME FLASH SALE & ROLLBACK COUNTDOWN BANNER */}
      <section
        aria-label="Live flash sale countdown"
        className="rounded-2xl bg-[#004C91] text-white px-4 md:px-6 py-3.5 shadow-sm border border-[#003b73] flex flex-col md:flex-row md:items-center justify-between gap-3.5"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#FFC220] text-[#1D2433] flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 fill-[#1D2433]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider bg-[#C81E1E] text-white px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
                Live Now
              </span>
              <span className="font-display text-sm sm:text-base font-extrabold tracking-tight">
                Flash Sales &amp; Rollbacks — Up to 35% Off
              </span>
            </div>
            <p className="text-xs text-white/85 mt-0.5">
              Limited-time price drops across phones, bags, shoes &amp; home · Extra 10% off with code{' '}
              <strong className="text-[#FFC220]">SAVE10</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0 flex-wrap">
          <div className="flex items-center gap-1.5" aria-live="off" aria-label={`Ends in ${countdown.hrs} hours, ${countdown.mins} minutes, ${countdown.secs} seconds`}>
            <span className="text-[11px] font-bold text-white/80 mr-1 hidden sm:inline">
              Ends in
            </span>
            <div className="min-w-[44px] px-2 py-1.5 rounded-lg bg-[#0B2A4A] border border-white/15 text-center leading-none">
              <div className="font-display text-base sm:text-lg font-extrabold text-[#FFC220] tabular-nums">
                {countdown.hrs}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-0.5">
                hrs
              </div>
            </div>
            <span className="font-display text-lg font-extrabold text-[#FFC220]">:</span>
            <div className="min-w-[44px] px-2 py-1.5 rounded-lg bg-[#0B2A4A] border border-white/15 text-center leading-none">
              <div className="font-display text-base sm:text-lg font-extrabold text-[#FFC220] tabular-nums">
                {countdown.mins}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-0.5">
                min
              </div>
            </div>
            <span className="font-display text-lg font-extrabold text-[#FFC220]">:</span>
            <div className="min-w-[44px] px-2 py-1.5 rounded-lg bg-[#0B2A4A] border border-white/15 text-center leading-none">
              <div className="font-display text-base sm:text-lg font-extrabold text-[#FFC220] tabular-nums">
                {countdown.secs}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-0.5">
                sec
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={jumpToDailyDeals}
            className="h-9 px-4 rounded-full bg-[#FFC220] hover:bg-[#f5b400] text-[#1D2433] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <span>Shop Deals</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* WALMART-STYLE BENTO PROMO GRID */}
      <section aria-label="Featured promotions" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left stacked compact tiles */}
        <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-4">
          <button
            type="button"
            onClick={() => onSelectProduct('sovereign-01-chelsea')}
            className="group relative bg-[#F0F6FC] rounded-2xl border border-[#DDE2EA] p-4 text-left overflow-hidden flex flex-col justify-between min-h-[168px] hover:shadow-md transition-shadow"
          >
            <div className="relative z-10 max-w-[62%]">
              <span className="inline-block px-2 py-0.5 rounded-sm bg-[#0071CE] text-white text-[10px] font-bold uppercase tracking-wide">
                Rollback
              </span>
              <h3 className="mt-2 font-display text-base font-extrabold text-[#1D2433] leading-tight">
                Waterproof Chelsea Boots
              </h3>
              <p className="mt-1 text-xs font-bold text-[#0E7B3F]">
                Save $81 · Now $199
              </p>
              <span className="mt-2 inline-flex items-center text-xs font-bold text-[#0071CE] underline underline-offset-2">
                Shop now
              </span>
            </div>
            <img
              src={ASSETS.chelseaBoot}
              alt="Black leather Chelsea boot"
              className="absolute right-1 bottom-1 w-28 h-28 object-cover rounded-xl group-hover:scale-105 transition-transform duration-300"
            />
          </button>

          <button
            type="button"
            onClick={() => onSelectProduct('arc-01-tote')}
            className="group relative bg-[#FFF8E1] rounded-2xl border border-[#DDE2EA] p-4 text-left overflow-hidden flex flex-col justify-between min-h-[168px] hover:shadow-md transition-shadow"
          >
            <div className="relative z-10 max-w-[62%]">
              <span className="inline-block px-2 py-0.5 rounded-sm bg-[#FFC220] text-[#1D2433] text-[10px] font-bold uppercase tracking-wide">
                Best Seller
              </span>
              <h3 className="mt-2 font-display text-base font-extrabold text-[#1D2433] leading-tight">
                16&quot; Leather Work Tote
              </h3>
              <p className="mt-1 text-xs font-bold text-[#0E7B3F]">
                {formatPrice(179)}{' '}
                <span className="line-through text-[#5A6478] font-normal">$245</span>
              </p>
              <span className="mt-2 inline-flex items-center text-xs font-bold text-[#1D2433] underline underline-offset-2">
                Shop now
              </span>
            </div>
            <img
              src={ASSETS.toteLeather}
              alt="Black leather work tote bag"
              className="absolute right-1 bottom-1 w-28 h-28 object-cover rounded-xl group-hover:scale-105 transition-transform duration-300"
            />
          </button>
        </div>

        {/* Center FEATURED PRODUCTS CAROUSEL */}
        <div
          ref={heroRef}
          className={`hero-parallax-stage lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#DDE2EA] min-h-[320px] lg:min-h-[352px] flex flex-col justify-between p-6 md:p-8 transition-colors duration-300 ${
            slide.dark ? 'bg-[#111214] text-white' : 'bg-[#F8FAFD] text-[#1D2433]'
          }`}
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onFocus={() => setCarouselPaused(true)}
          onBlur={() => setCarouselPaused(false)}
          aria-roledescription="carousel"
          aria-label="Featured products carousel"
        >
          {/* Parallax Image Layer */}
          <div
            className={`absolute inset-0 pointer-events-none ${
              slide.dark ? 'hero-parallax-cover' : 'hero-parallax-contain bg-white'
            }`}
          >
            <img
              key={slide.productId}
              src={slide.image}
              alt={slide.title}
              className={`hero-img-enter w-full h-full ${slide.objectClass} ${
                slide.dark ? 'opacity-90' : 'opacity-100'
              }`}
            />
          </div>

          {/* Readability Scrim */}
          {slide.dark ? (
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/95 via-[#0B1220]/65 to-transparent pointer-events-none" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-r from-[#F8FAFD] via-[#F8FAFD]/92 sm:via-[#F8FAFD]/75 to-transparent pointer-events-none" />
          )}

          {/* Parallax + Cinematic Staggered Slide Copy */}
          <div
            key={`copy-${slide.productId}`}
            className="hero-parallax-copy relative z-10 max-w-[68%] sm:max-w-[58%]"
          >
            <span className="hero-fade-badge inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFC220] text-[#1D2433] text-[11px] font-extrabold uppercase tracking-wide">
              <Zap className="w-3.5 h-3.5 fill-current" />
              {slide.badge}
            </span>
            <h1 className="hero-fade-title mt-3 font-display text-2xl sm:text-3xl md:text-[34px] font-extrabold leading-[1.08] tracking-tight">
              {slide.title}
            </h1>
            <p
              className={`hero-fade-subtitle mt-2 text-xs sm:text-sm leading-relaxed ${
                slide.dark ? 'text-white/85' : 'text-[#5A6478]'
              }`}
            >
              {slide.subtitle}
            </p>

            <div className="hero-fade-price mt-3 flex items-baseline gap-2">
              <span className="font-display text-2xl md:text-3xl font-extrabold tabular-nums">
                {formatPrice(slide.price)}
              </span>
              <span
                className={`text-sm line-through tabular-nums ${
                  slide.dark ? 'text-white/60' : 'text-[#5A6478]'
                }`}
              >
                {formatPrice(slide.originalPrice)}
              </span>
              <span
                className={`text-xs font-extrabold tabular-nums ${
                  slide.dark ? 'text-[#86EFAC]' : 'text-[#0E7B3F]'
                }`}
              >
                Save {formatPrice(slide.originalPrice - slide.price)}
              </span>
            </div>

            <div className="hero-fade-cta mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectProduct(slide.productId)}
                className="h-10 px-5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs sm:text-sm font-extrabold transition-colors inline-flex items-center gap-1.5 shadow-sm"
              >
                <span>{slide.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('deals')}
                className={`h-10 px-4 rounded-full text-xs sm:text-sm font-bold transition-colors border ${
                  slide.dark
                    ? 'bg-white/10 hover:bg-white hover:text-[#1D2433] text-white border-white/30'
                    : 'bg-white hover:bg-[#F2F4F7] text-[#1D2433] border-[#DDE2EA]'
                }`}
              >
                All Deals
              </button>
            </div>
          </div>

          {/* Carousel Controls Row */}
          <div className="relative z-10 mt-6 flex items-center justify-between gap-3">
            {/* Dots */}
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose featured product">
              {HERO_SLIDES.map((s, idx) => {
                const active = idx === activeSlide;
                return (
                  <button
                    key={s.productId}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Slide ${idx + 1}: ${s.title}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      active
                        ? 'w-7 bg-[#0071CE]'
                        : slide.dark
                        ? 'w-2 bg-white/45 hover:bg-white/80'
                        : 'w-2 bg-[#1D2433]/25 hover:bg-[#1D2433]/55'
                    }`}
                  />
                );
              })}
              <span
                className={`ml-1.5 text-[11px] font-bold tabular-nums ${
                  slide.dark ? 'text-white/75' : 'text-[#5A6478]'
                }`}
              >
                {activeSlide + 1} / {HERO_SLIDES.length}
              </span>
            </div>

            {/* Prev / Next arrows */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous featured product"
                className="w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#1D2433] border border-[#DDE2EA] shadow-sm flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next featured product"
                className="w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#1D2433] border border-[#DDE2EA] shadow-sm flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>

        {/* Right stacked compact tiles */}
        <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-4">
          <button
            type="button"
            onClick={() => onSelectProduct('alpine-down-puffer')}
            className="group relative bg-[#F2F4F7] rounded-2xl border border-[#DDE2EA] p-4 text-left overflow-hidden flex flex-col justify-between min-h-[168px] hover:shadow-md transition-shadow"
          >
            <div className="relative z-10 max-w-[62%]">
              <span className="inline-block px-2 py-0.5 rounded-sm bg-[#C81E1E] text-white text-[10px] font-bold uppercase tracking-wide">
                Flash Deal
              </span>
              <h3 className="mt-2 font-display text-base font-extrabold text-[#1D2433] leading-tight">
                Down Puffer Jacket
              </h3>
              <p className="mt-1 text-xs font-bold text-[#0E7B3F]">
                Save $70 · Now $179
              </p>
              <span className="mt-2 inline-flex items-center text-xs font-bold text-[#0071CE] underline underline-offset-2">
                Shop now
              </span>
            </div>
            <img
              src={ASSETS.pufferJacket}
              alt="Matte black insulated down puffer jacket"
              className="absolute right-1 bottom-1 w-28 h-28 object-cover rounded-xl group-hover:scale-105 transition-transform duration-300"
            />
          </button>

          <button
            type="button"
            onClick={() => onSelectProduct('commuter-leather-backpack')}
            className="group relative bg-[#E8F5EE] rounded-2xl border border-[#DDE2EA] p-4 text-left overflow-hidden flex flex-col justify-between min-h-[168px] hover:shadow-md transition-shadow"
          >
            <div className="relative z-10 max-w-[62%]">
              <span className="inline-block px-2 py-0.5 rounded-sm bg-[#0E7B3F] text-white text-[10px] font-bold uppercase tracking-wide">
                New Deal
              </span>
              <h3 className="mt-2 font-display text-base font-extrabold text-[#1D2433] leading-tight">
                16&quot; Leather Backpack
              </h3>
              <p className="mt-1 text-xs font-bold text-[#0E7B3F]">
                Save $70 · Now $199
              </p>
              <span className="mt-2 inline-flex items-center text-xs font-bold text-[#0071CE] underline underline-offset-2">
                Shop now
              </span>
            </div>
            <img
              src={ASSETS.leatherBackpack}
              alt="Structured matte black leather commuter backpack"
              className="absolute right-1 bottom-1 w-28 h-28 object-cover rounded-xl group-hover:scale-105 transition-transform duration-300"
            />
          </button>
        </div>
      </section>

      {/* TRUST / SERVICE STRIP */}
      <section aria-label="Store benefits" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { icon: Truck, title: 'Free Next-Day Delivery', sub: 'On all orders over $100' },
          { icon: Store, title: 'Free Same-Day Pickup', sub: 'Ready in as little as 2 hours' },
          { icon: RotateCcw, title: 'Free 30-Day Returns', sub: 'Hassle-free prepaid labels' },
          { icon: ShieldCheck, title: '2-Year Warranty', sub: 'Guaranteed quality protection' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-3 flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-full bg-[#EBF4FC] text-[#0071CE] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#1D2433] truncate">{item.title}</div>
                <div className="text-[11px] text-[#5A6478] truncate">{item.sub}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* SHOP BY DEPARTMENT ROW */}
      <section aria-label="Shop by department">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-extrabold text-[#1D2433] tracking-tight">
            Shop by department
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('collection')}
            className="text-xs font-bold text-[#0071CE] hover:underline"
          >
            View all departments
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 md:gap-4">
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept.id}
              type="button"
              onClick={() => {
                if (dept.id === 'all') {
                  onNavigate('deals');
                } else {
                  onSelectCategory(dept.id);
                }
              }}
              className="group flex flex-col items-center text-center bg-white rounded-xl border border-[#DDE2EA] p-3 hover:border-[#0071CE] hover:shadow-sm transition-all"
            >
              <div
                className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border border-[#F2F4F7] mb-2.5 shrink-0"
                style={{ backgroundColor: dept.bg }}
              >
                <img
                  src={dept.img}
                  alt={dept.label}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="text-xs font-bold text-[#1D2433] group-hover:text-[#0071CE] leading-tight">
                {dept.label}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
