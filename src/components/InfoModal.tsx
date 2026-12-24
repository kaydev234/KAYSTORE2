import { useEffect } from 'react';
import { X } from 'lucide-react';

export type InfoModalType = 'shipping' | 'privacy' | 'terms' | 'support' | null;

interface InfoModalProps {
  type: InfoModalType;
  onClose: () => void;
}

const CONTENT: Record<
  Exclude<InfoModalType, null>,
  { eyebrow: string; title: string; sections: Array<{ heading: string; body: string }> }
> = {
  shipping: {
    eyebrow: 'Delivery & Pickup',
    title: 'Shipping & Returns',
    sections: [
      {
        heading: 'Fast Next-Day Delivery',
        body: 'Orders placed before 18:00 ship the same business day via tracked express courier. Free delivery applies automatically on orders over $100 or anytime with promo code FREESHIP.',
      },
      {
        heading: 'Free Same-Day Pickup',
        body: 'Select Pickup in the top bar or on any product page to reserve items for pickup in as little as 2 hours at no extra cost.',
      },
      {
        heading: 'Free 30-Day Returns',
        body: 'Unworn items in original packaging can be returned or exchanged within 30 days of delivery. Contact Customer Support for an instant prepaid return label.',
      },
    ],
  },
  privacy: {
    eyebrow: 'Data Protection',
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'How We Use Your Info',
        body: 'KAYVORA collects only the information needed to fulfill orders, process returns, track deliveries, and send deal alerts if you opt in.',
      },
      {
        heading: 'Local Browser Storage',
        body: 'Your shopping cart, saved list, recently viewed products, reviews, and order history stay synced across tabs in your browser for a fast, seamless shopping experience.',
      },
      {
        heading: 'Your Controls',
        body: 'You can clear your saved preferences or request deletion of your order record at any time through our Customer Support team.',
      },
    ],
  },
  terms: {
    eyebrow: 'Store Policies',
    title: 'Terms of Service',
    sections: [
      {
        heading: 'Rollbacks & Live Stock',
        body: 'Rollback and Flash Deal pricing applies while inventory lasts. Item quantities displayed on product pages reflect live availability.',
      },
      {
        heading: '2-Year Quality Warranty',
        body: 'All footwear, outerwear, watches, eyewear, and travel bags include a 2-year warranty covering manufacturing defects and hardware failure.',
      },
      {
        heading: 'Pricing & Promo Codes',
        body: 'All prices are displayed in US Dollars ($) matching live Walmart pricing for Walmart catalog items. One promo code (such as SAVE10, KAYVORA10, or FREESHIP) may be applied per order.',
      },
    ],
  },
  support: {
    eyebrow: 'Help Center',
    title: 'Customer Support',
    sections: [
      {
        heading: 'Contact Our Team',
        body: 'Our support specialists are available Monday through Saturday, 09:00–19:00 CET at support@kayvora.com for order help, exchanges, and sizing questions.',
      },
      {
        heading: 'Size & Fit Help',
        body: 'Use the interactive Size & Fit Advisor button on any product page to calculate your exact fit using metric or imperial measurements.',
      },
      {
        heading: 'Warranty & Replacements',
        body: 'Missing an accessory, need a replacement lace, or want to file a warranty claim? Reach out with your order number for a fast replacement.',
      },
    ],
  },
};

export function InfoModal({ type, onClose }: InfoModalProps) {
  useEffect(() => {
    if (!type) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [type, onClose]);

  if (!type) return null;
  const data = CONTENT[type];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
    >
      <div
        className="absolute inset-0 bg-[#1D2433]/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl bg-white text-[#1D2433] rounded-2xl border border-[#DDE2EA] shadow-2xl max-h-[85vh] flex flex-col overflow-hidden animate-pop-in">
        <div className="px-6 py-5 bg-[#0071CE] text-white flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#FFC220] font-bold mb-0.5">
              {data.eyebrow}
            </div>
            <h2
              id="info-modal-title"
              className="font-display text-2xl font-extrabold tracking-tight"
            >
              {data.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#004C91] transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 bg-[#F2F4F7]">
          {data.sections.map((section) => (
            <div key={section.heading} className="bg-white rounded-xl border border-[#DDE2EA] p-4">
              <h3 className="font-display text-sm font-extrabold text-[#1D2433]">
                {section.heading}
              </h3>
              <p className="mt-1.5 text-xs text-[#5A6478] leading-relaxed">
                {section.body}
              </p>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-[#DDE2EA] bg-white flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-6 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
