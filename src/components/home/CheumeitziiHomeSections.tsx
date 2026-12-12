import React, { useState, useMemo } from 'react';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';
import { useShop } from '../../context/ShopContext.tsx';
import { SectionHeading } from '../common/SectionHeading.tsx';
import { FormattedText } from '../common/FormattedText.tsx';
import { stripRichFormatting } from '../../utils/richText.ts';
import { ProductCard } from '../common/ProductCard.tsx';
import { OptimizedImage } from '../common/OptimizedImage.tsx';
import {
  DIGITAL_STATIONERY_COLLECTION_SLUG,
  getVisibleStationeryCategories,
  isStationeryCollection,
  isStationeryProduct,
  isStationeryProductHiddenByCategory,
  normalizeStationerySlug,
} from '../../data/stationeryCatalog.ts';
import { resolveSearchFilterSettings } from '../../utils/searchFiltersConfig.ts';

type HomeShopTab = 'featured' | 'wallpapers' | 'stationery' | 'freebies';

export const FeaturedShopProductsSection: React.FC = () => {
  const { products, collections, navigateTo, settings } = useShop();
  const [activeTab, setActiveTab] = useState<HomeShopTab>('featured');

  const homeFilterCfg = useMemo(
    () => resolveSearchFilterSettings(settings?.searchFilterSettings).exploreAndHome,
    [settings?.searchFilterSettings]
  );

  const homeShopTabs = useMemo<{ id: HomeShopTab; label: string }[]>(
    () => [
      { id: 'featured', label: homeFilterCfg.homeTabFeaturedLabel },
      { id: 'wallpapers', label: homeFilterCfg.homeTabWallpapersLabel },
      { id: 'stationery', label: homeFilterCfg.homeTabStationeryLabel },
      { id: 'freebies', label: homeFilterCfg.homeTabFreebiesLabel },
    ],
    [homeFilterCfg]
  );

  const published = useMemo(
    () =>
      products.filter(
        (p) =>
          p.status !== 'draft' &&
          !isStationeryProductHiddenByCategory(p, settings?.stationeryCategoryVisibility)
      ),
    [products, settings?.stationeryCategoryVisibility]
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
    } else if (activeTab === 'stationery') {
      list = published.filter((p) => isStationeryProduct(p));
    } else if (activeTab === 'freebies') {
      list = published.filter((p) => p.isFree || p.price === 0);
    }
    return list.slice(0, 4);
  }, [published, activeTab]);

  // Display curated theme collections (excluding Free Wallpapers and Stationery)
  const homeWallpaperCollections = useMemo(() => {
    const hiddenSet = new Set(
      (settings?.searchFilterSettings?.wallpapers?.hiddenThemeSlugs || []).map((s) => s.toLowerCase())
    );
    return collections
      .filter(
        (c) =>
          !isStationeryCollection(c) &&
          c.collectionType !== 'stationery' &&
          c.status !== 'draft' &&
          c.slug.toLowerCase() !== 'free-wallpapers' &&
          c.id.toLowerCase() !== 'col-freebies' &&
          c.name.trim().toLowerCase() !== 'free wallpapers' &&
          !c.name.toLowerCase().includes('free wallpaper') &&
          !hiddenSet.has(c.slug.toLowerCase()) &&
          !hiddenSet.has(c.id.toLowerCase())
      )
      .slice(0, 4);
  }, [collections, settings?.searchFilterSettings?.wallpapers?.hiddenThemeSlugs]);

  const homeStationeryCollections = useMemo(() => {
    const fallbackCoverBySlug: Record<string, string> = {
      'digital-notes': '/src/assets/images/stationery_notes_journal_1794967640146.jpg',
      'digital-journals': '/src/assets/images/stationery_notes_journal_1794967640146.jpg',
      'calendars-schedules': '/src/assets/images/stationery_planner_calendar_1794967641000.jpg',
      'to-do-lists': '/src/assets/images/stationery_planner_calendar_1794967641000.jpg',
      'habit-mood-trackers': '/src/assets/images/stationery_trackers_budget_1794967641815.jpg',
      'digital-stickers': '/src/assets/images/stationery_digital_stickers_1794967641996.jpg',
      'budget-planners': '/src/assets/images/stationery_trackers_budget_1794967641815.jpg',
    };

    const visibleCats = getVisibleStationeryCategories(settings?.stationeryCategoryVisibility);
    const stationeryProds = published.filter((p) => isStationeryProduct(p));

    const categoryCards = visibleCats.map((cat) => {
      const catProds = stationeryProds.filter(
        (p) => normalizeStationerySlug(p.category) === cat.id
      );
      const customCol = collections.find(
        (c) => normalizeStationerySlug(c.slug) === cat.slug && c.status !== 'draft'
      );
      return {
        id: cat.id,
        slug: cat.slug,
        name: cat.label,
        coverImage:
          customCol?.coverImage ||
          catProds[0]?.images?.[0] ||
          fallbackCoverBySlug[cat.id] ||
          '/src/assets/images/stationery_notes_journal_1794967640146.jpg',
        productCount: catProds.length,
        isNew: Boolean(customCol?.isNew || catProds.some((p) => p.isNew)),
        isLimitedEdition: Boolean(customCol?.isLimitedEdition),
      };
    });

    const knownSlugs = new Set(categoryCards.map((c) => c.slug.toLowerCase()));
    const extraCustomStationery = collections
      .filter(
        (c) =>
          c.collectionType === 'stationery' &&
          c.status !== 'draft' &&
          c.slug.toLowerCase() !== DIGITAL_STATIONERY_COLLECTION_SLUG &&
          c.id.toLowerCase() !== 'col-digital-stationery' &&
          !knownSlugs.has(c.slug.toLowerCase())
      )
      .map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        coverImage:
          c.coverImage || '/src/assets/images/stationery_notes_journal_1794967640146.jpg',
        productCount:
          c.productCount ??
          stationeryProds.filter(
            (p) => p.collectionId === c.id || normalizeStationerySlug(p.category) === normalizeStationerySlug(c.slug)
          ).length,
        isNew: Boolean(c.isNew),
        isLimitedEdition: Boolean(c.isLimitedEdition),
      }));

    return [...categoryCards, ...extraCustomStationery].slice(0, 4);
  }, [published, collections, settings?.stationeryCategoryVisibility]);

  if (published.length === 0) return null;

  return (
    <section
      id="digital-shop"
      className="py-14 sm:py-18 bg-[#FFFDFB] border-b border-[#EAE1DA] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <SectionHeading
            as="h2"
            size="md"
            align="left"
            subtitle="Instant-download wallpapers, digital stationery, and curated bundles."
          >
            Digital Shop
          </SectionHeading>
        </div>

        {/* Clean Segmented Tabs for Quick Home Browsing */}
        {homeFilterCfg.showHomeShopTabs && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-2xl bg-[#FAF5F0] border border-[#EAE1DA] w-fit max-w-full">
            {homeShopTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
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
        )}

        {/* 4-Card Product Showcase */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* Wallpaper Collections Display (Moved from Collections landing) */}
        {homeWallpaperCollections.length > 0 && (
          <div className="pt-8 border-t border-[#EAE1DA] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#B04E45]">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Curated Theme Sets</span>
                </div>
                <h3 className="font-heading font-semibold text-xl sm:text-2xl text-[#26201F]">
                  Wallpaper Collections
                </h3>
                <p className="text-xs sm:text-sm text-[#7A6F6B]">
                  Explore complete matching aesthetic sets for desktop, phone, and tablet.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigateTo('collections')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B04E45] hover:text-[#913D36] transition-colors cursor-pointer self-start sm:self-end"
              >
                <span>Browse All Wallpapers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {homeWallpaperCollections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigateTo('collections', c.slug)}
                  className="group text-left bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] hover:border-[#D4CCC3] overflow-hidden hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#FAF5F0] relative">
                    <OptimizedImage
                      src={c.coverImage || '/src/assets/images/theme_mushroom_dreams_1794020165115.jpg'}
                      alt={stripRichFormatting(c.name)}
                      variant="thumb"
                      loading="eager"
                      fallbackWidth={640}
                      fallbackHeight={357}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                    />
                    {c.isNew && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-[#B04E45] text-white shadow-xs">
                        NEW
                      </span>
                    )}
                    {c.isLimitedEdition && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-[#26201F] text-white shadow-xs">
                        LIMITED
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 sm:p-4 flex items-center justify-between gap-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <h4 className="font-heading font-semibold text-sm sm:text-base text-[#26201F] group-hover:text-[#B04E45] transition-colors truncate">
                        <FormattedText text={c.name} inline disableLinks />
                      </h4>
                      <p className="text-[11px] sm:text-xs text-[#7A6F6B]">
                        {c.productCount ?? 0} {(c.productCount ?? 0) === 1 ? 'design' : 'designs'}
                      </p>
                    </div>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FAF5F0] group-hover:bg-[#FDF1EE] flex items-center justify-center shrink-0 transition-colors">
                      <ArrowRight className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#B04E45] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Digital Stationery Studio Collections Display */}
          </div>
        )}

        {homeStationeryCollections.length > 0 && (
          <div className="pt-8 border-t border-[#EAE1DA] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#B04E45]">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Desk &amp; iPad Goods</span>
                </div>
                <h3 className="font-heading font-semibold text-xl sm:text-2xl text-[#26201F]">
                  Digital Stationery
                </h3>
                <p className="text-xs sm:text-sm text-[#7A6F6B]">
                  Cozy digital notebooks, planners, checklists, and hand-drawn sticker sets.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigateTo('collections', DIGITAL_STATIONERY_COLLECTION_SLUG)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B04E45] hover:text-[#913D36] transition-colors cursor-pointer self-start sm:self-end"
              >
                <span>Browse All Stationery</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {homeStationeryCollections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigateTo('collections', c.slug)}
                  className="group text-left bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] hover:border-[#D4CCC3] overflow-hidden hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#FAF5F0] relative">
                    <OptimizedImage
                      src={c.coverImage}
                      alt={stripRichFormatting(c.name)}
                      variant="thumb"
                      loading="eager"
                      fallbackWidth={640}
                      fallbackHeight={478}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                    />
                    {c.isNew && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-[#B04E45] text-white shadow-xs">
                        NEW
                      </span>
                    )}
                    {c.isLimitedEdition && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-[#26201F] text-white shadow-xs">
                        LIMITED
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 sm:p-4 flex items-center justify-between gap-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <h4 className="font-heading font-semibold text-sm sm:text-base text-[#26201F] group-hover:text-[#B04E45] transition-colors truncate">
                        <FormattedText text={c.name} inline disableLinks />
                      </h4>
                      <p className="text-[11px] sm:text-xs text-[#7A6F6B]">
                        {c.productCount ?? 0} {(c.productCount ?? 0) === 1 ? 'design' : 'designs'}
                      </p>
                    </div>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FAF5F0] group-hover:bg-[#FDF1EE] flex items-center justify-center shrink-0 transition-colors">
                      <ArrowRight className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#B04E45] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export const CommissionsPreviewSection: React.FC = () => {
  const { commissionPackages, commissionSettings, navigateTo, formatPrice } = useShop();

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
                <OptimizedImage
                  src={pkg.sampleImages?.[0] || '/src/assets/images/commission_chibi_ych_1796613191819.jpg'}
                  alt={`${stripRichFormatting(pkg.title)} sample`}
                  variant="thumb"
                  loading="eager"
                  fallbackWidth={640}
                  fallbackHeight={640}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[#6E6863]">{pkg.turnaroundDays}</span>
                    <span className="font-semibold text-[#A64B3C] tabular-nums">
                      From {formatPrice(pkg.basePrice)}
                    </span>
                  </div>
                  <h3 className="font-heading font-semibold text-[15px] text-[#242120] group-hover:text-[#A64B3C] transition-colors">
                    <FormattedText text={pkg.title} inline disableLinks />
                  </h3>
                  <div className="text-xs text-[#6E6863] leading-relaxed">
                    <FormattedText text={pkg.subtitle || pkg.description} inline disableLinks />
                  </div>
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
