import { FormEvent, useState } from 'react';
import { Check, Mail, Sparkles } from 'lucide-react';
import { ActiveView, ProductCategory } from '../types/store';
import { InfoModalType } from './InfoModal';

interface FooterProps {
  onNavigate: (view: ActiveView) => void;
  onSelectCategory: (cat: ProductCategory) => void;
  onOpenOrders: () => void;
  onOpenWishlist: () => void;
  onOpenInfo: (type: Exclude<InfoModalType, null>) => void;
}

export function Footer({
  onNavigate,
  onSelectCategory,
  onOpenOrders,
  onOpenWishlist,
  onOpenInfo,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="mt-16 text-white">
      {/* Light feedback / deal alert bar */}
      <div className="bg-[#EBF4FC] text-[#1D2433] border-t border-[#DDE2EA]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="text-center md:text-left">
            <h2 className="font-display text-lg font-extrabold tracking-tight text-[#1D2433]">
              Get Flash Deals &amp; Rollbacks straight to your inbox
            </h2>
            <p className="text-sm text-[#5A6478] mt-0.5">
              Sign up for weekly price drops, early restock alerts, and code{' '}
              <span className="font-bold text-[#0071CE]">SAVE10</span>.
            </p>
          </div>

          {subscribed ? (
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E8F5EE] text-[#0E7B3F] text-sm font-bold border border-[#0E7B3F]/20">
              <Check className="w-4 h-4" />
              <span>You&apos;re subscribed to weekly Rollback alerts</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex w-full md:w-auto max-w-md items-center gap-2"
            >
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-[#5A6478] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Email address for deal alerts"
                  className="w-full h-10 pl-10 pr-4 rounded-full bg-white border border-[#DDE2EA] text-sm text-[#1D2433] placeholder:text-[#5A6478] focus:outline-none focus:ring-2 focus:ring-[#0071CE]"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-sm font-bold transition-colors shrink-0"
              >
                Sign up
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Main Walmart-style Deep Retail Blue Footer */}
      <div className="bg-[#004C91]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
            <div className="col-span-2 md:col-span-1">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="inline-flex items-center gap-1.5 font-display text-2xl font-extrabold tracking-tight text-white"
              >
                <span>KAYVORA</span>
                <Sparkles className="w-5 h-5 text-[#FFC220] fill-[#FFC220]" aria-hidden="true" />
              </button>
              <p className="mt-3 text-xs leading-relaxed text-white/80 max-w-xs">
                Everyday low prices on footwear, outerwear, apparel, travel bags, watches, and eyewear — with free delivery over $100 and free same-day pickup.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-wider mb-3">
                Departments
              </h3>
              <ul className="space-y-2 text-xs text-white/85">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('deals')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Flash Deals &amp; Rollbacks
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('electronics')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Electronics &amp; Phones
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('home')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Home &amp; Kitchen
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('footwear')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Footwear
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('outerwear')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Outerwear
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('apparel')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Apparel &amp; Knitwear
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('bags')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Bags &amp; Travel
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('accessories')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Watches &amp; Eyewear
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-wider mb-3">
                My Account
              </h3>
              <ul className="space-y-2 text-xs text-white/85">
                <li>
                  <button
                    type="button"
                    onClick={onOpenOrders}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Track Orders
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenWishlist}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Saved Items
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('collection')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Browse All Products
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-wider mb-3">
                Customer Service
              </h3>
              <ul className="space-y-2 text-xs text-white/85">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('shipping')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Shipping &amp; Returns
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('support')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Help Center
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('privacy')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('terms')}
                    className="hover:text-[#FFC220] hover:underline transition-colors"
                  >
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
            <span>© {new Date().getFullYear()} KAYVORA Retail. All rights reserved.</span>
            <span>Prices shown in USD ($) · Live Walmart listings where available · Free delivery $100+</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
