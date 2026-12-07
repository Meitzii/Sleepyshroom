import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import {
  DIGITAL_STATIONERY_COLLECTION_SLUG,
  isStationeryCollection,
  isStationeryProduct,
} from '../data/stationeryCatalog.ts';

export const ShopPage: React.FC = () => {
  const { navigateTo, products, collections } = useShop();

  const studioMetrics = useMemo(() => {
    const published = products.filter((p) => p.status !== 'draft');
    const stationeryItems = published.filter((p) => isStationeryProduct(p));
    const wallpaperItems = published.filter((p) => !isStationeryProduct(p));
    const wallpaperThemes = collections.filter((c) => !isStationeryCollection(c));
    const freeCount = published.filter((p) => p.isFree || p.price === 0).length;

    return {
      wallpaperItemCount: wallpaperItems.length,
      wallpaperThemeCount: wallpaperThemes.length,
      stationeryItemCount: stationeryItems.length,
      freeCount,
    };
  }, [products, collections]);

  return (
    <div className="bg-[#FFFDFB] min-h-[76vh]">
      {/* Editorial Studio Header */}
      <section className="chm-paper-surface border-b border-[#EAE1DA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3.5 max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#B04E45]">
                Art Studio · Mei ♡
              </p>
              <h1 className="font-section-serif italic font-medium text-4xl sm:text-5xl text-[#26201F] tracking-[-0.02em] leading-[1.06] text-balance">
                Cheumeitzii Digital Shop
              </h1>
              <p className="text-sm sm:text-[15px] text-[#5C5350] leading-relaxed max-w-xl">
                Curated digital creations drawn in soft pastel warmth—crafted for your everyday
                screens, iPad planners, and quiet desk rituals. Choose a studio doorway below to
                begin browsing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#7A6F6B] font-medium shrink-0">
              <span className="tabular-nums text-[#26201F] font-semibold">
                {studioMetrics.wallpaperThemeCount || 4} wallpaper themes
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#26201F] font-semibold">
                {studioMetrics.stationeryItemCount} stationery goods
              </span>
              <span aria-hidden="true">·</span>
              <span>Instant download</span>
            </div>
          </div>
        </div>
      </section>

      {/* Two Curated Collection Portals */}
      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-stretch">
            {/* Portal 01: Wallpaper Collections */}
            <button
              type="button"
              onClick={() => navigateTo('collections')}
              className="group text-left bg-[#FFFFFF] rounded-3xl border border-[#EAE1DA] hover:border-[#B04E45]/55 shadow-2xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B04E45]"
            >
              {/* Artwork Showcase Frame */}
              <div className="relative aspect-16/10 w-full overflow-hidden bg-linear-to-br from-[#FAF5F0] to-[#FDF1EE]">
                <img
                  src="/src/assets/images/hero_mushroom_cottage_1794020164209.jpg"
                  alt="Cheumeitzii cozy mushroom cottage desktop and mobile wallpaper illustration"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#26201F]/35 via-transparent to-transparent pointer-events-none"
                />
                <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs font-medium text-[#FFFDFB]">
                  <span className="tracking-[0.08em] uppercase drop-shadow-xs">
                    01 · Screen Worlds
                  </span>
                  <span className="tabular-nums opacity-95 drop-shadow-xs">
                    {studioMetrics.wallpaperItemCount} designs
                  </span>
                </div>
              </div>

              {/* Editorial Card Copy */}
              <div className="p-7 sm:p-9 flex-1 flex flex-col justify-between gap-7">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[#7A6F6B] font-medium">
                    <span>Desktop 6K</span>
                    <span aria-hidden="true">·</span>
                    <span>Mobile</span>
                    <span aria-hidden="true">·</span>
                    <span>Tablet</span>
                    <span aria-hidden="true">·</span>
                    <span>Theme Bundles</span>
                  </div>

                  <h2 className="font-section-serif italic font-semibold text-3xl sm:text-[34px] text-[#26201F] group-hover:text-[#B04E45] transition-colors leading-[1.15]">
                    Wallpaper Collections
                  </h2>

                  <p className="text-sm text-[#5C5350] leading-relaxed">
                    Matching multi-device artwork series, hand-drawn icon sets, seasonal drops, and
                    value theme bundles sized for crisp Retina and mobile lock screens.
                  </p>
                </div>

                <div className="pt-5 border-t border-[#EAE1DA] flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B04E45] group-hover:bg-[#913D36] text-[#FFFFFF] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0">
                    <span>Wallpaper Collections</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                  <span className="text-xs text-[#7A6F6B] font-medium hidden sm:inline whitespace-nowrap">
                    4K / 6K lossless PNG
                  </span>
                </div>
              </div>
            </button>

            {/* Portal 02: Stationery Studio */}
            <button
              type="button"
              onClick={() => navigateTo('collections', DIGITAL_STATIONERY_COLLECTION_SLUG)}
              className="group text-left bg-[#FFFFFF] rounded-3xl border border-[#EAE1DA] hover:border-[#B04E45]/55 shadow-2xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B04E45]"
            >
              {/* Artwork Showcase Frame */}
              <div className="relative aspect-16/10 w-full overflow-hidden bg-linear-to-br from-[#FCF5E8] to-[#FAF5F0]">
                <img
                  src="/src/assets/images/stationery_homepage_feature_1794968172632.jpg"
                  alt="Cheumeitzii Digital Stationery Studio flatlay of journals, planners, and stickers"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#26201F]/35 via-transparent to-transparent pointer-events-none"
                />
                <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs font-medium text-[#FFFDFB]">
                  <span className="tracking-[0.08em] uppercase drop-shadow-xs">
                    02 · Desk &amp; iPad Goods
                  </span>
                  <span className="tabular-nums opacity-95 drop-shadow-xs">
                    {studioMetrics.stationeryItemCount} items
                  </span>
                </div>
              </div>

              {/* Editorial Card Copy */}
              <div className="p-7 sm:p-9 flex-1 flex flex-col justify-between gap-7">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[#7A6F6B] font-medium">
                    <span>Notes &amp; Journals</span>
                    <span aria-hidden="true">·</span>
                    <span>Planners</span>
                    <span aria-hidden="true">·</span>
                    <span>Trackers</span>
                    <span aria-hidden="true">·</span>
                    <span>Stickers</span>
                  </div>

                  <h2 className="font-section-serif italic font-semibold text-3xl sm:text-[34px] text-[#26201F] group-hover:text-[#B04E45] transition-colors leading-[1.15]">
                    Stationery Studio
                  </h2>

                  <p className="text-sm text-[#5C5350] leading-relaxed">
                    Hyperlinked digital notebooks, daily calendars, mood &amp; habit trackers,
                    budget sheets, and pre-cropped sticker books for GoodNotes and print.
                  </p>
                </div>

                <div className="pt-5 border-t border-[#EAE1DA] flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B04E45] group-hover:bg-[#913D36] text-[#FFFFFF] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0">
                    <span>Stationery Studio</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                  <span className="text-xs text-[#7A6F6B] font-medium hidden sm:inline whitespace-nowrap">
                    PDF &amp; transparent PNG
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Quiet Studio Note & Policy Navigation Strip */}
          <div className="pt-6 border-t border-[#EAE1DA] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#7A6F6B]">
            <p className="font-medium">
              All purchases include instant download access, email receipt backup, and personal use
              licensing.
            </p>
            <div className="flex flex-wrap items-center gap-4 shrink-0 font-semibold">
              {studioMetrics.freeCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigateTo('collections', 'free=true')}
                  className="text-[#B04E45] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Free Downloads ({studioMetrics.freeCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('digital-shop-terms')}
                className="text-[#5C5350] hover:text-[#B04E45] hover:underline cursor-pointer whitespace-nowrap"
              >
                Digital Shop Terms
              </button>
              <button
                type="button"
                onClick={() => navigateTo('policy', 'refund')}
                className="text-[#5C5350] hover:text-[#B04E45] hover:underline cursor-pointer whitespace-nowrap"
              >
                Return &amp; Refund Policy
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
