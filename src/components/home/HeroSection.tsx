import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useShop } from '../../context/ShopContext.tsx';
import { OptimizedImage } from '../common/OptimizedImage.tsx';

export const HeroSection: React.FC = () => {
  const { navigateTo, commissionSettings, settings } = useShop();

  const defaultHeroImage = '/src/assets/images/cheumeitzii_hero_studio_1796613191897.jpg';
  const heroImageSrc = settings?.heroImage?.trim() || defaultHeroImage;

  const statusLabel =
    commissionSettings?.availabilityStatus === 'open'
      ? `Commissions open · ${commissionSettings.openSlots} slots`
      : commissionSettings?.availabilityStatus === 'waitlist'
        ? 'Commission waitlist open'
        : 'Commissions closed';

  return (
    <section className="chm-paper-surface border-b border-[#EAE1DA] py-10 sm:py-16 lg:py-20 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          {/* Editorial Copy & Clear Navigation Entry Points */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#B04E45]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Art Studio · Mei ♡</span>
            </div>

            <div className="space-y-4">
              <h1 className="font-section-serif font-medium text-4xl sm:text-5xl lg:text-[54px] text-[#26201F] tracking-[-0.02em] leading-[1.06] text-balance">
                Welcome to my little shop!
              </h1>
              <p className="text-[15px] sm:text-base text-[#5C5350] font-normal leading-relaxed max-w-lg">
                A little shop filled with cozy wallpapers, stationery, and illustrations
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  const shopSection = document.getElementById('digital-shop');
                  if (shopSection) {
                    shopSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#B04E45] hover:bg-[#913D36] active:scale-98 text-[#FFFFFF] text-sm font-semibold rounded-2xl transition-all cursor-pointer whitespace-nowrap shadow-xs"
              >
                <span>Browse Shop</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigateTo('commissions')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#FFFFFF] hover:bg-[#FCF5E8] text-[#26201F] border border-[#EAE1DA] text-sm font-semibold rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Services</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('about')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#FFFFFF] hover:bg-[#FDF1EE] text-[#26201F] border border-[#EAE1DA] text-sm font-semibold rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>About</span>
              </button>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#7A6F6B]">
              <button
                type="button"
                onClick={() => navigateTo('commissions')}
                className="text-[#B04E45] font-semibold hover:underline cursor-pointer"
              >
                {statusLabel}
              </button>
            </div>
          </div>

          {/* Gentle Framed Studio Showcase Artwork */}
          <div className="lg:col-span-6">
            <div className="p-2.5 bg-[#FFFFFF] rounded-3xl border border-[#EAE1DA] shadow-sm">
              <div className="rounded-2xl overflow-hidden bg-[#FAF5F0] aspect-16/10">
                <OptimizedImage
                  src={heroImageSrc}
                  alt="Cheumeitzii cozy desk studio illustration by Mei.tzii"
                  variant="hero"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  fallbackWidth={1280}
                  fallbackHeight={714}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.src.includes('cheumeitzii_hero_studio_1796613191897')) {
                      img.src = defaultHeroImage;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
