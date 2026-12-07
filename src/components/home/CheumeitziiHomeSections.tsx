import React, { useState, useMemo } from 'react';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';
import { useShop } from '../../context/ShopContext.tsx';
import { SectionHeading } from '../common/SectionHeading.tsx';
import { ProductCard } from '../common/ProductCard.tsx';
import { ProtectedArtworkPreview } from '../common/ProtectedArtworkPreview.tsx';
import {
  DIGITAL_STATIONERY_COLLECTION_SLUG,
  isStationeryProduct,
} from '../../data/stationeryCatalog.ts';

type HomeShopTab = 'featured' | 'wallpapers' | 'illustrations' | 'stationery' | 'freebies';

const HOME_SHOP_TABS: { id: HomeShopTab; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'wallpapers', label: 'Wallpapers' },
  { id: 'illustrations', label: 'Illustrations & Prints' },
  { id: 'stationery', label: 'Stationery' },
  { id: 'freebies', label: 'Freebies' },
];

export const FeaturedArtworkSection: React.FC = () => {
  const { artworks, navigateTo } = useShop();
  const featured = artworks.filter((a) => a.featured).slice(0, 4);
  const displayList = featured.length > 0 ? featured : artworks.slice(0, 4);

  if (displayList.length === 0) return null;

  return (
    <section className="py-14 sm:py-18 bg-[#FFFDFB] border-b border-[#EAE1DA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <SectionHeading
            as="h2"
            size="md"
            align="left"
            subtitle="Original character art, cozy chibi scenes, and seasonal studies from Cheumeitzii."
          >
            Selected Works
          </SectionHeading>

          <button
            type="button"
            onClick={() => navigateTo('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B04E45] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Explore Portfolio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayList.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => navigateTo('explore')}
              className="group text-left cursor-pointer flex flex-col gap-3"
            >
              <div className="relative aspect-4/5 w-full rounded-2xl overflow-hidden bg-[#FAF5F0] border border-[#EAE1DA]">
                <ProtectedArtworkPreview
                  src={art.imageUrl}
                  alt={art.title}
                  watermarkOpacity={0.16}
                  showWatermark={true}
                  containerClassName="w-full h-full"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                />
              </div>
              <div className="space-y-0.5 px-0.5">
                <p className="text-[11px] font-medium text-[#6E6863]">
                  {art.collectionName || art.category.replace('-', ' ')} · {art.yearLabel}
                </p>
                <h3 className="font-heading font-semibold text-[15px] text-[#242120] group-hover:text-[#A64B3C] transition-colors line-clamp-1">
                  {art.title}
                </h3>
                <p className="text-xs text-[#6E6863] line-clamp-1">{art.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export const FeaturedShopProductsSection: React.FC = () => {
  const { products, navigateTo } = useShop();
  const [activeTab, setActiveTab] = useState<HomeShopTab>('featured');

  const published = useMemo(
    () => products.filter((p) => p.status !== 'draft'),
    [products]
  );

  const visibleProducts = useMemo(() => {
    let list = published;
    if (activeTab === 'featured') {
      const feat = published.filter((p) => p.featured || p.isNew);
      list = feat.length > 0 ? feat : published;
    } else if (activeTab === 'wallpapers') {
      list = published.filter(
        (p) =>
          !isStationeryProduct(p) &&
          p.productType !== 'digital-illustration' &&
          p.productType !== 'printable-art' &&
          !p.isFree &&
          p.price > 0
      );
    } else if (activeTab === 'illustrations') {
      list = published.filter(
        (p) =>
          p.productType === 'digital-illustration' ||
          p.productType === 'printable-art' ||
          p.category === 'digital-illustration' ||
          p.category === 'printable-art'
      );
    } else if (activeTab === 'stationery') {
      list = published.filter((p) => isStationeryProduct(p));
    } else if (activeTab === 'freebies') {
      list = published.filter((p) => p.isFree || p.price === 0);
    }
    return list.slice(0, 4);
  }, [published, activeTab]);

  if (published.length === 0) return null;

  return (
    <section className="py-14 sm:py-18 bg-[#FFFDFB] border-b border-[#EAE1DA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <SectionHeading
            as="h2"
            size="md"
            align="left"
            subtitle="Instant-download wallpapers, digital illustrations, printable art, and stationery."
          >
            Digital Shop
          </SectionHeading>

          <button
            type="button"
            onClick={() => navigateTo('shop')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B04E45] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Browse All Shop Items</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Segmented Tabs for Quick Home Browsing */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-2xl bg-[#FAF5F0] border border-[#EAE1DA] w-fit max-w-full">
          {HOME_SHOP_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#FFFFFF] text-[#26201F] shadow-xs'
                    : 'text-[#7A6F6B] hover:text-[#26201F]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 4-Card Product Showcase */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* Compact Curated Shortcuts to Theme Collections & Stationery Studio */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <button
            type="button"
            onClick={() => navigateTo('collections')}
            className="group text-left p-6 rounded-2xl bg-[#FAF5F0] hover:bg-[#FDF1EE]/80 border border-[#EAE1DA] flex items-center justify-between gap-4 transition-colors cursor-pointer"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#B04E45]">
                <Layers className="w-3.5 h-3.5" />
                <span>Curated Collections</span>
              </div>
              <h3 className="font-heading font-semibold text-base text-[#26201F]">
                Wallpaper Theme Sets &amp; Bundles
              </h3>
              <p className="text-xs text-[#7A6F6B]">
                Matching desktop, mobile &amp; tablet series—save when bundling a theme.
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#7A6F6B] group-hover:text-[#B04E45] group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigateTo('collections', DIGITAL_STATIONERY_COLLECTION_SLUG)}
            className="group text-left p-6 rounded-2xl bg-[#FAF5F0] hover:bg-[#FCF5E8] border border-[#EAE1DA] flex items-center justify-between gap-4 transition-colors cursor-pointer"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#B04E45]">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Desk &amp; iPad Goods</span>
              </div>
              <h3 className="font-heading font-semibold text-base text-[#26201F]">
                Digital Stationery Studio
              </h3>
              <p className="text-xs text-[#7A6F6B]">
                Planners, cozy digital notebooks, sticker sheets &amp; printable journaling templates.
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#7A6F6B] group-hover:text-[#B04E45] group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
};

export const CommissionsPreviewSection: React.FC = () => {
  const { commissionPackages, commissionSettings, navigateTo } = useShop();

  const statusMeta =
    commissionSettings?.availabilityStatus === 'open'
      ? `Open · ${commissionSettings.openSlots} slots available`
      : commissionSettings?.availabilityStatus === 'waitlist'
        ? 'Waitlist open'
        : 'Currently closed';

  return (
    <section className="py-14 sm:py-18 chm-paper-surface border-b border-[#EAE1DA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-block text-xs font-semibold text-[#B04E45]">
              {statusMeta}
            </span>
            <SectionHeading
              as="h2"
              size="md"
              align="left"
              subtitle="Personalized Chibi Icon YCH, Custom Chibi Icons, Icon Illustrations, and Glossy Roblox GFX—managed independently from the shop."
            >
              Custom Commissions
            </SectionHeading>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('commissions', 'queue')}
              className="px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#FDF1EE] text-[#26201F] border border-[#EAE1DA] text-xs font-semibold rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
            >
              View Queue
            </button>
            <button
              type="button"
              onClick={() => navigateTo('commissions')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#B04E45] hover:bg-[#913D36] text-[#FFFFFF] text-xs font-semibold rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Request a Commission</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {commissionPackages.slice(0, 4).map((pkg) => (
            <button
              key={pkg.id}
              type="button"
              onClick={() => navigateTo('commissions')}
              className="group text-left bg-[#FFFFFF] rounded-2xl border border-[#EAE6E1] hover:border-[#D4CCC3] overflow-hidden hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col"
            >
              <div className="aspect-square w-full overflow-hidden bg-[#F7F5F2]">
                <img
                  src={pkg.sampleImages?.[0] || '/src/assets/images/commission_chibi_ych_1796613191819.jpg'}
                  alt={`${pkg.title} sample`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[#6E6863]">{pkg.turnaroundDays}</span>
                    <span className="font-semibold text-[#A64B3C] tabular-nums">
                      From ${pkg.basePrice}
                    </span>
                  </div>
                  <h3 className="font-heading font-semibold text-[15px] text-[#242120] group-hover:text-[#A64B3C] transition-colors">
                    {pkg.title}
                  </h3>
                  <p className="text-xs text-[#6E6863] line-clamp-2">
                    {pkg.subtitle || pkg.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export const LatestAnnouncementsSection: React.FC = () => {
  const { announcements, navigateTo } = useShop();

  if (!announcements || announcements.length === 0) return null;

  return (
    <section className="py-14 sm:py-16 bg-[#FFFDFB] border-b border-[#EAE1DA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <SectionHeading as="h2" size="md" align="left">
          Studio Notes &amp; Releases
        </SectionHeading>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {announcements.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="bg-[#FFFFFF] rounded-2xl p-6 border border-[#EAE6E1] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                  <span className="text-[#A64B3C] font-semibold">{item.tag}</span>
                  <span className="text-[#6E6863] tabular-nums">{item.dateLabel}</span>
                </div>
                <h3 className="font-heading font-semibold text-base text-[#242120]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5A5450] leading-relaxed">
                  {item.summary}
                </p>
              </div>

              {item.ctaLabel && item.targetView && (
                <div>
                  <button
                    type="button"
                    onClick={() => navigateTo(item.targetView)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A64B3C] hover:underline cursor-pointer"
                  >
                    <span>{item.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
