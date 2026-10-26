import React, { useState, useEffect, useRef } from 'react';
import { ExternalLink, Zap, Sparkles, Building2, ShoppingBag, Palette, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AdBannerProps {
  position?: 'bottom' | 'inline' | 'sidebar';
}

const ADS = [
  {
    id: 'solar',
    category: 'solar',
    categoryLabel: 'Energy & Tech',
    title: '⚡ Switch to Solar & Cut Electricity Bill by up to 80%',
    desc: 'Government-approved On-Grid Net-Metering solar systems for homes & plazas. Free site quotation.',
    tag: 'Sponsored Partner',
    cta: 'Get Solar Quote',
    link: '#solar',
    badge: 'Solar Green Energy',
    accent: 'from-amber-500/15 via-amber-500/5 to-transparent border-amber-300 dark:border-amber-700/60',
    iconColor: 'bg-amber-500 text-white',
    badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60',
    btnColor: 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-white',
  },
  {
    id: 'fashion-decor',
    category: 'fashion',
    categoryLabel: 'Fashion & Home',
    title: '👗 Trending Pret, Lawn & Aesthetic Home Decor Mega Sale',
    desc: 'Exclusive season clearance on designer stitched collections, curtains, wall art & modern home styling.',
    tag: 'Trending Deals',
    cta: 'Shop Collection',
    link: '#fashion',
    badge: 'Women Style & Decor',
    accent: 'from-rose-500/15 via-pink-500/5 to-transparent border-rose-300 dark:border-rose-700/60',
    iconColor: 'bg-gradient-to-tr from-rose-500 to-pink-500 text-white',
    badgeColor: 'text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60',
    btnColor: 'bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white',
  },
  {
    id: 'inverter',
    category: 'appliances',
    categoryLabel: 'Smart Living',
    title: '❄️ Heavy Inverter ACs & Appliances (Up to 65% Bill Saving)',
    desc: 'Dual inverter technology drastically cuts peak-hour electrical consumption. 10-year compressor warranty.',
    tag: 'Energy Saver',
    cta: 'View Inverter Deals',
    link: '#inverter',
    badge: 'Eco Smart Home',
    accent: 'from-emerald-500/15 via-emerald-500/5 to-transparent border-emerald-300 dark:border-emerald-700/60',
    iconColor: 'bg-emerald-600 text-white',
    badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60',
    btnColor: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white',
  },
  {
    id: 'plaza',
    category: 'business',
    categoryLabel: 'Shop & Plaza',
    title: '🏢 Manage 20+ Sub-Meters with 1-Tap WhatsApp Slips',
    desc: 'Plaza owner or landlord? Calculate tenant unit splits automatically and export monthly Excel sheets.',
    tag: 'Plaza & Shops',
    cta: 'Explore Plaza Hub',
    link: '#upgrade',
    badge: 'Commercial Pro',
    accent: 'from-blue-500/15 via-indigo-500/5 to-transparent border-blue-300 dark:border-blue-700/60',
    iconColor: 'bg-blue-600 text-white',
    badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950/60',
    btnColor: 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white',
  },
];

export const AdBanner: React.FC<AdBannerProps> = ({ position = 'bottom' }) => {
  const { user, setIsUpgradeModalOpen, setCurrentView } = useApp();
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [isAdFilled, setIsAdFilled] = useState(false);
  const adRef = useRef<HTMLModElement | null>(null);

  // If user is already on Business/Plaza Pro tier, NEVER show any ads!
  if (user?.plan === 'business') {
    return null;
  }

  const rawClientId = import.meta.env.VITE_GOOGLE_ADSENSE_CLIENT_ID || 'ca-pub-9586319553013301';
  const clientId = rawClientId.startsWith('ca-pub-') ? rawClientId : `ca-pub-${rawClientId}`;
  const slotId = import.meta.env.VITE_GOOGLE_ADSENSE_SLOT_ID || '1518815315';
  const hasRealAdSense = Boolean(clientId && clientId.startsWith('ca-pub-') && clientId !== 'ca-pub-XXXXXXXXXXXXXXXX' && slotId);

  useEffect(() => {
    if (!hasRealAdSense || !adRef.current) return;

    try {
      const adsbygoogle = (window as unknown as { adsbygoogle?: Array<Record<string, unknown>> }).adsbygoogle || [];
      adsbygoogle.push({});
      (window as unknown as { adsbygoogle?: Array<Record<string, unknown>> }).adsbygoogle = adsbygoogle;
    } catch {
      // Ad blocker or script error
    }

    // Monitor for actual filled ad status from Google AdSense
    const el = adRef.current;
    const observer = new MutationObserver(() => {
      const status = el.getAttribute('data-ad-status');
      if (status === 'filled') {
        setIsAdFilled(true);
      } else if (status === 'unfilled') {
        setIsAdFilled(false);
      }
    });

    observer.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] });

    return () => {
      observer.disconnect();
    };
  }, [hasRealAdSense, position]);

  const ad = ADS[currentAdIndex];

  const handleAction = (e: React.MouseEvent) => {
    e.preventDefault();
    if (ad.id === 'plaza' || ad.link === '#upgrade') {
      setCurrentView('business');
    } else {
      setCurrentAdIndex((prev) => (prev + 1) % ADS.length);
    }
  };

  if (position === 'sidebar') {
    return (
      <div className="mx-2.5 my-2">
        {/* Real Google AdSense Unit (only shown when Google actually fills with real ad creative) */}
        {hasRealAdSense && (
          <div className={isAdFilled ? 'block mb-2 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800' : 'hidden'}>
            <ins
              ref={adRef}
              className="adsbygoogle"
              style={{ display: 'block', width: '100%', minHeight: '120px' }}
              data-ad-client={clientId}
              data-ad-slot={slotId}
              data-ad-format="auto"
              data-full-width-responsive="true"
            />
          </div>
        )}

        {/* Beautiful, colourful fallback card (ALWAYS visible until Google account review is completed and ad is filled) */}
        {!isAdFilled && (
          <div className={`p-3 rounded-xl border bg-gradient-to-br ${ad.accent} shadow-sm text-xs relative overflow-hidden transition-all duration-300`}>
            <div className="flex items-center justify-between text-[10px] mb-1.5">
              <span className={`font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${ad.badgeColor}`}>
                {ad.tag}
              </span>
              <button
                onClick={() => setIsUpgradeModalOpen(true)}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
              >
                Ad-Free Pro
              </button>
            </div>
            <p className="font-bold text-zinc-900 dark:text-white line-clamp-2 text-xs mb-2 leading-relaxed">
              {ad.title}
            </p>
            <button
              onClick={handleAction}
              className={`w-full flex items-center justify-center gap-1.5 py-1.5 ${ad.btnColor} font-bold rounded-lg text-xs shadow-xs transition cursor-pointer active:scale-95`}
            >
              <span>{ad.cta}</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] px-3 py-2 transition-all">
      {/* Real Google AdSense Unit (only shown when Google actually fills with real ad creative) */}
      {hasRealAdSense && (
        <div className={isAdFilled ? 'max-w-4xl mx-auto mb-2 overflow-hidden flex items-center justify-center' : 'hidden'}>
          <ins
            ref={adRef}
            className="adsbygoogle"
            style={{ display: 'block', width: '100%', minHeight: '60px' }}
            data-ad-client={clientId}
            data-ad-slot={slotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      )}

      {/* Beautiful, colourful fallback card (ALWAYS visible until Google account review is completed and ad is filled) */}
      {!isAdFilled && (
        <div className={`max-w-4xl mx-auto rounded-xl border bg-gradient-to-r ${ad.accent} p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs relative`}>
          <div className="flex items-start gap-2.5 min-w-0">
            <div className={`p-2 ${ad.iconColor} rounded-xl shrink-0 mt-0.5 sm:mt-0 shadow-sm transition-transform hover:scale-105`}>
              {ad.id === 'solar' ? (
                <Zap className="w-4 h-4" />
              ) : ad.id === 'plaza' ? (
                <Building2 className="w-4 h-4" />
              ) : ad.id === 'fashion-decor' ? (
                <ShoppingBag className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${ad.badgeColor}`}>
                  {ad.tag}
                </span>
                <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                  {ad.badge}
                </span>
                <button
                  onClick={() => setCurrentAdIndex((prev) => (prev + 1) % ADS.length)}
                  className="text-[10px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 underline cursor-pointer inline-flex items-center gap-1"
                  title="Next personalized deal"
                >
                  <Palette className="w-2.5 h-2.5" /> Next Deal
                </button>
              </div>
              <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                {ad.title}
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 line-clamp-1">
                {ad.desc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              onClick={() => setIsUpgradeModalOpen(true)}
              className="text-[10px] font-semibold text-zinc-500 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
              title="Upgrade to Plaza Pro for 100% Ad-Free experience"
            >
              Remove Ads
            </button>
            <button
              onClick={handleAction}
              className={`flex items-center gap-1.5 ${ad.btnColor} font-bold px-3 py-1.5 rounded-lg text-xs shadow-xs transition cursor-pointer active:scale-95`}
            >
              <span>{ad.cta}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
