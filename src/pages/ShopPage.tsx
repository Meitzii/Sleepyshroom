import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
  BookOpen,
  ArrowRight,
  FileCheck,
  Search,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { ProductCard } from '../components/common/ProductCard.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import {
  DIGITAL_STATIONERY_COLLECTION_SLUG,
  isStationeryCollection,
  isStationeryProduct,
} from '../data/stationeryCatalog.ts';

type ShopCategoryTab =
  | 'all'
  | 'desktop'
  | 'mobile'
  | 'tablet'
  | 'digital-illustration'
  | 'printable-art'
  | 'seasonal'
  | 'bundles'
  | 'freebies'
  | 'stationery';

const SHOP_CATEGORIES: { id: ShopCategoryTab; label: string }[] = [
  { id: 'all', label: 'All Products' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'tablet', label: 'Tablet' },
  { id: 'digital-illustration', label: 'Illustrations' },
  { id: 'printable-art', label: 'Printable Art' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'bundles', label: 'Bundles' },
  { id: 'freebies', label: 'Freebies ($0)' },
  { id: 'stationery', label: 'Stationery' },
];

export const ShopPage: React.FC = () => {
  const { products, collections, bundles, viewParam, navigateTo, addToCart } = useShop();

  const [activeCategory, setActiveCategory] = useState<ShopCategoryTab>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'paid' | 'free'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'price-low' | 'price-high'>('newest');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!viewParam) {
      setActiveCategory('all');
      return;
    }
    const lower = viewParam.toLowerCase();
    if (SHOP_CATEGORIES.some((c) => c.id === lower)) {
      setActiveCategory(lower as ShopCategoryTab);
    } else if (lower.includes('cat=')) {
      const qs = new URLSearchParams(viewParam);
      const cat = (qs.get('cat') || 'all').toLowerCase();
      if (SHOP_CATEGORIES.some((c) => c.id === cat)) {
        setActiveCategory(cat as ShopCategoryTab);
      }
    }
  }, [viewParam]);

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status !== 'draft'),
    [products]
  );

  const seasonalCollections = useMemo(
    () =>
      collections.filter(
        (c) =>
          !isStationeryCollection(c) &&
          (c.isLimitedEdition ||
            c.isNew ||
            /autumn|spring|holiday|winter|summer|season/i.test(`${c.name} ${c.theme || ''} ${c.description || ''}`))
      ),
    [collections]
  );

  const publishedBundles = useMemo(
    () => bundles.filter((b) => b.status !== 'draft'),
    [bundles]
  );

  const featuredProducts = useMemo(
    () => publishedProducts.filter((p) => p.featured).slice(0, 4),
    [publishedProducts]
  );

  const filteredProducts = useMemo(() => {
    let list = [...publishedProducts];

    if (activeCategory === 'desktop') {
      list = list.filter(
        (p) =>
          p.deviceTypes?.includes('desktop') &&
          p.productType !== 'digital-illustration' &&
          p.productType !== 'printable-art'
      );
    } else if (activeCategory === 'mobile') {
      list = list.filter((p) => p.deviceTypes?.includes('mobile'));
    } else if (activeCategory === 'tablet') {
      list = list.filter((p) => p.deviceTypes?.includes('tablet'));
    } else if (activeCategory === 'digital-illustration') {
      list = list.filter(
        (p) =>
          p.category === 'digital-illustration' ||
          p.productType === 'digital-illustration' ||
          /illustration|print/i.test(`${p.collection} ${p.title}`)
      );
    } else if (activeCategory === 'printable-art') {
      list = list.filter(
        (p) =>
          p.category === 'printable-art' ||
          p.productType === 'printable-art' ||
          /printable/i.test(`${p.collection} ${p.title} ${p.description}`)
      );
    } else if (activeCategory === 'seasonal') {
      const seasonalNames = new Set(seasonalCollections.map((c) => c.name.toLowerCase()));
      list = list.filter(
        (p) =>
          p.category === 'seasonal' ||
          seasonalNames.has(String(p.collection || '').toLowerCase()) ||
          /autumn|cozy autumn|holiday|seasonal|winter/i.test(`${p.theme} ${p.collection} ${p.title}`)
      );
    } else if (activeCategory === 'bundles') {
      list = list.filter((p) => p.isBundle || p.category === 'bundle' || p.productType === 'bundle');
    } else if (activeCategory === 'freebies') {
      list = list.filter((p) => p.isFree || p.price === 0);
    } else if (activeCategory === 'stationery') {
      list = list.filter((p) => isStationeryProduct(p));
    }

    if (priceFilter === 'free') {
      list = list.filter((p) => p.isFree || p.price === 0);
    } else if (priceFilter === 'paid') {
      list = list.filter((p) => !p.isFree && Number(p.price) > 0);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.theme.toLowerCase().includes(q) ||
          p.collection.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price-low') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-high') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'popular') list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    else list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return list;
  }, [publishedProducts, activeCategory, priceFilter, sortBy, searchTerm, seasonalCollections]);

  const handleAddBundleToCart = (bundle: (typeof publishedBundles)[number]) => {
    addToCart({
      id: bundle.id,
      title: bundle.title,
      slug: bundle.slug,
      description: bundle.description,
      price: bundle.bundlePrice,
      compareAtPrice: bundle.originalPrice,
      theme: bundle.collectionName,
      collection: bundle.collectionName,
      category: 'bundle',
      productType: 'bundle',
      deviceTypes: ['desktop', 'mobile', 'tablet'],
      resolutions: ['Complete Multi-Device Set'],
      fileFormat: 'ZIP Archive · 300 DPI PNGs',
      fileSize: '45 MB',
      whatsIncluded: bundle.includedItems,
      images: [bundle.previewImage],
      featured: Boolean(bundle.featured),
      isNew: false,
      popularity: 99,
      status: 'published',
      createdAt: bundle.createdAt,
      downloadFileName: `${bundle.slug}.zip`,
      isBundle: true,
      bundleProductIds: bundle.productIds,
      bundleSavingsPercent: bundle.savingsPercent,
    });
  };

  return (
    <div className="bg-[#FFFDFB] min-h-screen">
      {/* Cozy Studio Shop Header */}
      <section className="border-b border-[#EAE1DA] chm-paper-surface py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B04E45]">
              Cheumeitzii Digital Shop · Mei ♡
            </p>
            <SectionHeading as="h1" size="lg" align="left">
              Wallpapers, Illustrations, Printable Art &amp; Stationery
            </SectionHeading>
            <p className="text-sm sm:text-[15px] text-[#5C5350] leading-relaxed">
              Instant high-resolution digital downloads delivered right after checkout—with both
              complimentary freebies and curated releases.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('collections', DIGITAL_STATIONERY_COLLECTION_SLUG)}
              className="px-4 py-2.5 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] hover:border-[#B04E45] text-xs font-semibold text-[#26201F] hover:text-[#B04E45] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#B04E45]" />
              <span>Stationery Studio</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('digital-shop-terms')}
              className="px-4 py-2.5 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] hover:border-[#B04E45] text-xs font-semibold text-[#26201F] hover:text-[#B04E45] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <FileCheck className="w-3.5 h-3.5 text-[#B04E45]" />
              <span>Shop Terms</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Category Switcher + Search/Filter Toolbar */}
        <div className="space-y-4">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F3F0] overflow-x-auto no-scrollbar max-w-full">
            {SHOP_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FFFFFF] text-[#242120] shadow-xs'
                      : 'text-[#6E6863] hover:text-[#242120]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#EAE6E1]">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6E6863] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter by title or theme..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#F6F4F1] border border-[#EAE6E1] rounded-lg text-[#242120] placeholder-[#6E6863] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                />
              </div>

              <div className="inline-flex p-0.5 rounded-lg bg-[#F5F3F0] text-xs font-semibold">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'paid', label: 'Paid' },
                    { id: 'free', label: 'Free ($0)' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPriceFilter(mode.id)}
                    className={`px-3 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                      priceFilter === mode.id
                        ? 'bg-[#FFFFFF] text-[#242120] shadow-2xs'
                        : 'text-[#6E6863] hover:text-[#242120]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-4 text-xs">
              <span className="font-medium text-[#6E6863] tabular-nums">
                <strong className="text-[#242120] font-semibold">{filteredProducts.length}</strong> items
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort digital products"
                className="font-semibold text-[#242120] bg-[#F6F4F1] border border-[#EAE6E1] rounded-lg px-3 py-1.5 cursor-pointer"
              >
                <option value="newest">Newly Released</option>
                <option value="popular">Most Downloaded</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Dedicated Theme Bundles Grid when viewing All or Bundles */}
        {(activeCategory === 'bundles' || (activeCategory === 'all' && priceFilter === 'all' && !searchTerm)) &&
          publishedBundles.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A64B3C]">
                    Save up to 40%
                  </span>
                  <SectionHeading as="h2" size="md" align="left">
                    Digital Bundles
                  </SectionHeading>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('collections')}
                  className="text-xs font-semibold text-[#A64B3C] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>Theme Collections</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {publishedBundles.map((bundle) => (
                  <div
                    key={bundle.id}
                    className="bg-[#FFFFFF] rounded-2xl border border-[#EAE6E1] overflow-hidden flex flex-col justify-between hover:border-[#D4CCC3] hover:shadow-sm transition-all"
                  >
                    <div>
                      <div className="aspect-16/10 bg-[#F7F5F2] overflow-hidden">
                        <img
                          src={bundle.previewImage}
                          alt={bundle.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-medium">
                          <span className="text-[#A64B3C] font-semibold">
                            Save {bundle.savingsPercent}%
                          </span>
                          <span className="text-[#6E6863]">{bundle.collectionName}</span>
                        </div>
                        <h3 className="font-heading font-semibold text-base text-[#242120]">
                          {bundle.title}
                        </h3>
                        <p className="text-xs text-[#6E6863] line-clamp-2">
                          {bundle.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-3 border-t border-[#F2EFEA] flex items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-semibold text-[#A64B3C] tabular-nums">
                          ${Number(bundle.bundlePrice).toFixed(2)}
                        </span>
                        <span className="text-xs text-[#8D8680] line-through tabular-nums">
                          ${Number(bundle.originalPrice).toFixed(2)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddBundleToCart(bundle)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFFFF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add Bundle</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

        {/* Featured Releases Highlight when in All view */}
        {activeCategory === 'all' && priceFilter === 'all' && !searchTerm && featuredProducts.length > 0 && (
          <section className="space-y-5">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A64B3C]">
                Curated Highlights
              </span>
              <SectionHeading as="h2" size="md" align="left">
                Featured &amp; Newly Released
              </SectionHeading>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((prod) => (
                <ProductCard key={`feat-${prod.id}`} product={prod} />
              ))}
            </div>
          </section>
        )}

        {/* Main Filtered Catalog */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <SectionHeading as="h2" size="md" align="left">
              {SHOP_CATEGORIES.find((c) => c.id === activeCategory)?.label || 'All Products'}
            </SectionHeading>
            {(activeCategory !== 'all' || priceFilter !== 'all' || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setPriceFilter('all');
                  setSearchTerm('');
                }}
                className="text-xs font-semibold text-[#A64B3C] hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          ) : (
            <div className="bg-[#F7F5F2] rounded-2xl p-10 text-center border border-[#EAE6E1] max-w-lg mx-auto space-y-3">
              <p className="font-heading font-semibold text-base text-[#242120]">
                No digital products match this filter yet
              </p>
              <p className="text-xs text-[#6E6863]">
                Try resetting filters or explore Wallpaper Collections and Digital Stationery.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setPriceFilter('all');
                  setSearchTerm('');
                }}
                className="px-5 py-2 rounded-xl bg-[#A64B3C] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
              >
                Browse All Shop Items
              </button>
            </div>
          )}
        </section>

        {/* Shop Policy Integration Footer */}
        <section className="rounded-2xl bg-[#F7F5F2] border border-[#EAE6E1] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#242120]">
              <FileCheck className="w-4 h-4 text-[#A64B3C]" />
              <span>Digital Shop Terms, Usage Rights &amp; Instant Delivery</span>
            </div>
            <p className="text-xs text-[#6E6863] max-w-2xl">
              All Digital Shop items are digital downloads for personal use (no physical shipping). Custom art commissions operate separately under Commissions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('digital-shop-terms')}
              className="px-4 py-2 rounded-xl bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFFFF] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Digital Shop Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => navigateTo('faq')}
              className="px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#EAE6E1] hover:border-[#A64B3C] text-xs font-semibold text-[#242120] cursor-pointer whitespace-nowrap"
            >
              Shop FAQ
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
