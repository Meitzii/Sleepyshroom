import React, { useState, useMemo, useEffect } from 'react';
import {
  Filter,
  SlidersHorizontal,
  Monitor,
  Smartphone,
  Tablet,
  Package,
  Grid2x2,
  Search,
  X,
  Check,
  ArrowRight,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { ProductCard } from '../components/common/ProductCard.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { stripRichFormatting } from '../utils/richText.ts';
import {
  isProductBundleItem,
  isProductIconPackItem,
  mergeProductsWithThemeBundles,
} from '../utils/bundleProduct.ts';
import {
  matchesCustomSearchTag,
  resolveSearchFilterSettings,
} from '../utils/searchFiltersConfig.ts';
import {
  isStationeryCollection,
  isStationeryProduct,
  isStationeryProductHiddenByCategory,
} from '../data/stationeryCatalog.ts';

interface UniformThemeOption {
  id: string;
  name: string;
  slug: string;
  theme?: string;
  isFreeCollection: boolean;
}

export const CollectionsPage: React.FC = () => {
  const { products, collections, bundles, viewParam, navigateTo, formatPrice, settings } = useShop();

  // Parse viewParam (e.g. "device=desktop", "theme=Sleepy+Garden", "type=bundle", "search=autumn")
  const initialParams = useMemo(() => {
    const params: {
      device?: string;
      theme?: string;
      collection?: string;
      type?: string;
      search?: string;
      free?: string;
    } = {};
    if (viewParam) {
      const searchParams = new URLSearchParams(viewParam);
      if (searchParams.get('device')) params.device = searchParams.get('device')!;
      if (searchParams.get('theme')) params.theme = searchParams.get('theme')!;
      if (searchParams.get('collection')) params.collection = searchParams.get('collection')!;
      if (searchParams.get('type')) params.type = searchParams.get('type')!;
      if (searchParams.get('search')) params.search = searchParams.get('search')!;
      if (searchParams.get('free')) params.free = searchParams.get('free')!;
    }
    return params;
  }, [viewParam]);

  const filterCfg = useMemo(
    () => resolveSearchFilterSettings(settings?.searchFilterSettings).wallpapers,
    [settings?.searchFilterSettings]
  );

  const [selectedDevice, setSelectedDevice] = useState<string>(initialParams.device || 'all');
  const [selectedType, setSelectedType] = useState<'all' | 'icon_pack' | 'bundle'>(() => {
    if (initialParams.type === 'icon_pack' || initialParams.type === 'bundle') {
      return initialParams.type;
    }
    return 'all';
  });
  const [selectedTheme, setSelectedTheme] = useState<string>(initialParams.theme || 'all');
  const [selectedCollection, setSelectedCollection] = useState<string>(initialParams.collection || 'all');
  const [selectedCustomTagId, setSelectedCustomTagId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>(filterCfg.defaultSort || 'newest');
  const [userChangedSort, setUserChangedSort] = useState(false);
  const [searchFilter, setSearchFilter] = useState<string>(initialParams.search || '');
  const [onlyFree, setOnlyFree] = useState<boolean>(
    initialParams.free === 'true' || initialParams.collection === 'Free Wallpapers'
  );
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    if (!userChangedSort) {
      setSortBy(filterCfg.defaultSort || 'newest');
    }
  }, [filterCfg.defaultSort, userChangedSort]);

  // Sync when viewParam changes externally
  useEffect(() => {
    setSelectedDevice(initialParams.device || 'all');
    setSelectedType(
      initialParams.type === 'icon_pack' || initialParams.type === 'bundle'
        ? initialParams.type
        : 'all'
    );
    setSelectedTheme(initialParams.theme || 'all');
    setSelectedCollection(initialParams.collection || 'all');
    setSelectedCustomTagId(null);
    setSearchFilter(initialParams.search || '');
    setOnlyFree(initialParams.free === 'true' || initialParams.collection === 'Free Wallpapers');
  }, [initialParams]);

  // Merge products with published ThemeBundles (e.g. Complete Minimalist Collection, etc.)
  const mergedCatalogProducts = useMemo(() => {
    return mergeProductsWithThemeBundles(products, bundles);
  }, [products, bundles]);

  // Keep Wallpaper Collections strictly separate from Digital Stationery products (allow cross-search if user searches)
  const wallpaperProducts = useMemo(() => {
    if (searchFilter.trim()) {
      return mergedCatalogProducts.filter(
        (p) => !isStationeryProductHiddenByCategory(p, settings?.stationeryCategoryVisibility)
      );
    }
    return mergedCatalogProducts.filter((p) => !isStationeryProduct(p));
  }, [mergedCatalogProducts, searchFilter, settings?.stationeryCategoryVisibility]);

  const priceCeiling = useMemo(() => {
    const highest = mergedCatalogProducts
      .filter((p) => !isStationeryProduct(p))
      .reduce((max, p) => Math.max(max, Math.ceil(Number(p.price || 0))), 10);
    return Math.max(10, highest);
  }, [mergedCatalogProducts]);

  const [customMaxPrice, setCustomMaxPrice] = useState<number | null>(null);
  const maxPrice = customMaxPrice !== null ? Math.min(customMaxPrice, priceCeiling) : priceCeiling;

  const wallpaperCollections = useMemo(() => {
    return collections.filter((c) => !isStationeryCollection(c));
  }, [collections]);

  // Uniform Theme/Collection options matching the top Wallpaper Collections + always including Free Wallpapers (respecting hiddenThemeSlugs)
  const themeOptions: UniformThemeOption[] = useMemo(() => {
    const hiddenSet = new Set(filterCfg.hiddenThemeSlugs.map((s) => s.toLowerCase()));
    const opts: UniformThemeOption[] = wallpaperCollections
      .filter(
        (c) =>
          !hiddenSet.has(c.slug.toLowerCase()) &&
          !hiddenSet.has(c.id.toLowerCase())
      )
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        theme: c.theme,
        isFreeCollection:
          c.slug.toLowerCase() === 'free-wallpapers' ||
          c.id.toLowerCase() === 'col-freebies' ||
          c.name.trim().toLowerCase() === 'free wallpapers',
      }));

    if (
      !hiddenSet.has('free-wallpapers') &&
      !hiddenSet.has('col-freebies') &&
      !opts.some((opt) => opt.isFreeCollection)
    ) {
      opts.push({
        id: 'col-freebies',
        name: 'Free Wallpapers',
        slug: 'free-wallpapers',
        theme: 'Freebies',
        isFreeCollection: true,
      });
    }

    return opts;
  }, [wallpaperCollections, filterCfg.hiddenThemeSlugs]);

  const activeCustomTags = useMemo(
    () => filterCfg.customTags.filter((tag) => tag.enabled !== false),
    [filterCfg.customTags]
  );

  const selectedCustomTag = useMemo(
    () => activeCustomTags.find((tag) => tag.id === selectedCustomTagId) || null,
    [activeCustomTags, selectedCustomTagId]
  );

  const matchedSelectedThemeOption = useMemo(() => {
    if (selectedTheme === 'all') return null;
    const norm = selectedTheme.trim().toLowerCase();
    return (
      themeOptions.find(
        (opt) =>
          opt.id.toLowerCase() === norm ||
          opt.name.toLowerCase() === norm ||
          opt.slug.toLowerCase() === norm ||
          (opt.theme && opt.theme.toLowerCase() === norm)
      ) || null
    );
  }, [selectedTheme, themeOptions]);

  // Filtered and sorted products (updates in real time on every change)
  const filteredProducts = useMemo(() => {
    let list = [...wallpaperProducts];

    // Device filter
    if (selectedDevice !== 'all') {
      list = list.filter((p) => p.deviceTypes.includes(selectedDevice as any));
    }

    // Type filter: Icons (all icons across themes) or Bundles (all bundle-tagged products & bundles)
    if (selectedType === 'icon_pack') {
      list = list.filter((p) => isProductIconPackItem(p));
    } else if (selectedType === 'bundle') {
      list = list.filter((p) => isProductBundleItem(p));
    }

    // Uniform Collection / Theme filter
    if (selectedTheme !== 'all') {
      if (matchedSelectedThemeOption) {
        const opt = matchedSelectedThemeOption;
        if (opt.isFreeCollection) {
          list = list.filter(
            (p) =>
              Boolean(p.isFree) ||
              Number(p.price) === 0 ||
              p.collectionId === opt.id ||
              p.collection.toLowerCase() === opt.name.toLowerCase()
          );
        } else {
          list = list.filter(
            (p) =>
              p.collectionId === opt.id ||
              p.collection.toLowerCase() === opt.name.toLowerCase() ||
              p.theme.toLowerCase() === opt.name.toLowerCase() ||
              (opt.theme ? p.theme.toLowerCase() === opt.theme.toLowerCase() : false)
          );
        }
      } else {
        const qTheme = selectedTheme.trim().toLowerCase();
        list = list.filter(
          (p) =>
            p.theme.toLowerCase() === qTheme ||
            p.collection.toLowerCase() === qTheme
        );
      }
    }

    // Collection query param filter (if navigated via ?collection=...)
    if (selectedCollection !== 'all') {
      const colNorm = selectedCollection.trim().toLowerCase();
      if (colNorm === 'free wallpapers' || colNorm === 'free-wallpapers') {
        list = list.filter(
          (p) =>
            Boolean(p.isFree) ||
            Number(p.price) === 0 ||
            p.collection.toLowerCase() === colNorm
        );
      } else {
        list = list.filter(
          (p) =>
            p.collection.toLowerCase() === colNorm ||
            p.theme.toLowerCase() === colNorm
        );
      }
    }

    // Custom admin filter tag
    if (selectedCustomTag) {
      list = list.filter((p) => matchesCustomSearchTag(p, selectedCustomTag));
    }

    // Freebie filter
    if (onlyFree) {
      list = list.filter((p) => p.isFree || Number(p.price) === 0);
    }

    // Price filter
    list = list.filter((p) => Number(p.price) <= maxPrice);

    // Real-time search filter
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          stripRichFormatting(p.title).toLowerCase().includes(q) ||
          (p.subtitle || '').toLowerCase().includes(q) ||
          stripRichFormatting(p.subtitle || '').toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          stripRichFormatting(p.description).toLowerCase().includes(q) ||
          p.theme.toLowerCase().includes(q) ||
          p.collection.toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sortBy === 'price-low') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'popularity') {
      list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return list;
  }, [
    wallpaperProducts,
    selectedDevice,
    selectedType,
    selectedTheme,
    matchedSelectedThemeOption,
    selectedCollection,
    selectedCustomTag,
    maxPrice,
    searchFilter,
    sortBy,
    onlyFree,
  ]);

  const handleSearchChange = (value: string) => {
    setSearchFilter(value);
    if (!value.trim() && window.location.search.includes('search=')) {
      try {
        const sp = new URLSearchParams(window.location.search);
        sp.delete('search');
        const nextQs = sp.toString();
        window.history.replaceState(
          null,
          '',
          nextQs ? `/wallpaper-collections?${nextQs}` : '/wallpaper-collections'
        );
      } catch {
        // Ignore history errors
      }
    }
  };

  const handleSelectThemeOption = (optName: string) => {
    setSelectedTheme(optName);
    setSelectedCollection('all');
    if (optName === 'all') {
      setSelectedCustomTagId(null);
    }
  };

  const clearFilters = () => {
    setSelectedDevice('all');
    setSelectedType('all');
    setSelectedTheme('all');
    setSelectedCollection('all');
    setSelectedCustomTagId(null);
    setOnlyFree(false);
    setSearchFilter('');
    setCustomMaxPrice(null);
    setUserChangedSort(false);
    setSortBy(filterCfg.defaultSort || 'newest');
    if (window.location.search) {
      try {
        window.history.replaceState(null, '', '/wallpaper-collections');
      } catch {
        // Ignore history errors
      }
    }
  };

  const hasActiveFilters =
    selectedDevice !== 'all' ||
    selectedType !== 'all' ||
    selectedTheme !== 'all' ||
    selectedCollection !== 'all' ||
    selectedCustomTag !== null ||
    searchFilter.trim() !== '' ||
    (customMaxPrice !== null && maxPrice < priceCeiling) ||
    onlyFree;

  const isThemeOptionActive = (opt: UniformThemeOption) => {
    if (selectedTheme === 'all') return false;
    return matchedSelectedThemeOption?.id === opt.id;
  };

  const resultUnitLabel =
    selectedType === 'bundle'
      ? filteredProducts.length === 1
        ? 'bundle'
        : 'bundles'
      : selectedType === 'icon_pack'
      ? filteredProducts.length === 1
        ? 'icon pack'
        : 'icon packs'
      : filteredProducts.length === 1
      ? 'item'
      : 'items';

  return (
    <div className="py-8 sm:py-12 bg-[#FFFFFF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <SectionHeading as="h1" size="lg">
            {selectedType === 'bundle'
              ? 'Bundles'
              : selectedType === 'icon_pack'
              ? 'Icons'
              : onlyFree
              ? 'Free Wallpapers'
              : selectedDevice === 'desktop'
              ? 'Desktop Themes'
              : selectedDevice === 'mobile'
              ? 'Mobile Wallpapers'
              : selectedDevice === 'tablet'
              ? 'Tablet Wallpapers'
              : matchedSelectedThemeOption
              ? matchedSelectedThemeOption.name
              : 'Wallpaper Collections'}
          </SectionHeading>
        </div>

        {/* Dedicated Theme Collection Landing Cards (automatically returns whenever search & filters are cleared) */}
        {filterCfg.showLandingCardsWhenIdle && !hasActiveFilters && wallpaperCollections.length > 0 && (
          <div className="mb-12">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {wallpaperCollections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigateTo('collections', c.slug)}
                  className="group text-left bg-[#FFFFFF] rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-md transition-all cursor-pointer flex flex-col"
                >
                  <div className="aspect-16/10 w-full overflow-hidden bg-neutral-100 relative">
                    <img
                      src={c.coverImage}
                      alt={stripRichFormatting(c.name)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {c.isNew && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#A64B3C] text-[#FFFFFF] text-[10px] font-extrabold">
                        NEW
                      </span>
                    )}
                    {c.isLimitedEdition && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#292929] text-[#FFFFFF] text-[10px] font-extrabold">
                        LIMITED
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-xs sm:text-sm text-[#292929] group-hover:text-[#A64B3C] truncate">
                        {c.name}
                      </p>
                      <p className="text-[11px] text-[#777777] font-semibold">
                        {c.productCount ?? 0} designs
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#A64B3C] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Device & Format Segmented Control Filter Bar */}
        {filterCfg.showDeviceBar && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            <button
              type="button"
              onClick={() => {
                setSelectedDevice('all');
                setSelectedType('all');
                setOnlyFree(false);
              }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                selectedDevice === 'all' && selectedType === 'all' && !onlyFree
                  ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                  : 'bg-[#FCF3E2] text-[#292929] hover:bg-[#EADCC8] border border-[#EADCC8]'
              }`}
            >
              {filterCfg.allScreensLabel}
            </button>
            {filterCfg.showDesktopFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDevice('desktop');
                  setSelectedType('all');
                  setOnlyFree(false);
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedDevice === 'desktop' && selectedType === 'all' && !onlyFree
                    ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                    : 'bg-[#FCF3E2] text-[#292929] hover:bg-[#EADCC8] border border-[#EADCC8]'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>{filterCfg.desktopLabel}</span>
              </button>
            )}
            {filterCfg.showPhoneFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDevice('mobile');
                  setSelectedType('all');
                  setOnlyFree(false);
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedDevice === 'mobile' && selectedType === 'all' && !onlyFree
                    ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                    : 'bg-[#FCF3E2] text-[#292929] hover:bg-[#EADCC8] border border-[#EADCC8]'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>{filterCfg.phoneLabel}</span>
              </button>
            )}
            {filterCfg.showTabletFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDevice('tablet');
                  setSelectedType('all');
                  setOnlyFree(false);
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedDevice === 'tablet' && selectedType === 'all' && !onlyFree
                    ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                    : 'bg-[#FCF3E2] text-[#292929] hover:bg-[#EADCC8] border border-[#EADCC8]'
                }`}
              >
                <Tablet className="w-4 h-4" />
                <span>{filterCfg.tabletLabel}</span>
              </button>
            )}
            {filterCfg.showIconsFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedType((prev) => (prev === 'icon_pack' ? 'all' : 'icon_pack'));
                  setSelectedDevice('all');
                  setOnlyFree(false);
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedType === 'icon_pack'
                    ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                    : 'bg-[#FCF3E2] text-[#292929] hover:bg-[#EADCC8] border border-[#EADCC8]'
                }`}
              >
                <Grid2x2 className="w-4 h-4" />
                <span>{filterCfg.iconsLabel}</span>
              </button>
            )}
            {filterCfg.showBundlesFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedType((prev) => (prev === 'bundle' ? 'all' : 'bundle'));
                  setSelectedDevice('all');
                  setOnlyFree(false);
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedType === 'bundle'
                    ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                    : 'bg-[#FCF3E2] text-[#292929] hover:bg-[#EADCC8] border border-[#EADCC8]'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>{filterCfg.bundlesLabel}</span>
              </button>
            )}
            {filterCfg.showFreebiesFilter && (
              <button
                type="button"
                onClick={() => {
                  setOnlyFree((prev) => !prev);
                  setSelectedType('all');
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  onlyFree
                    ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs ring-2 ring-[#A64B3C]/40'
                    : 'bg-[#FCF3E2] text-[#A64B3C] border-2 border-[#EADCC8] hover:bg-[#EADCC8]/40'
                }`}
              >
                <span>🎁 {filterCfg.freebiesLabel} ({formatPrice(0)})</span>
              </button>
            )}
          </div>
        )}

        {/* Toolbar: Result count + Mobile filter toggle + Sorting */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 py-3 px-4 bg-[#FFFFFF] rounded-2xl border border-neutral-200 mb-8">
          <div className="flex items-center justify-between sm:justify-start gap-4">
            <span className="text-xs font-bold text-[#777777]">
              Showing <span className="font-extrabold text-[#292929] tabular-nums">{filteredProducts.length}</span>{' '}
              {resultUnitLabel}
            </span>

            {/* Mobile Filter trigger */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
              className="md:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#292929] bg-neutral-100 cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
          </div>

          {/* Clear Active Filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-[#A64B3C] hover:underline font-bold self-start sm:self-auto cursor-pointer"
            >
              Clear all filters
            </button>
          )}

          {/* Sort By Dropdown */}
          {filterCfg.showSortDropdown && (
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <label htmlFor="sort-select" className="text-xs text-[#777777] font-bold shrink-0">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => {
                  setUserChangedSort(true);
                  setSortBy(e.target.value);
                }}
                className="text-xs font-bold text-[#292929] bg-transparent border-0 focus:ring-0 cursor-pointer p-1"
              >
                <option value="newest">Newest Releases</option>
                <option value="popularity">Most Popular</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          )}
        </div>

        {/* Main Content Grid: Sidebar Search & Filters + Products */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Search Filter Container */}
          <aside className={`md:col-span-3 space-y-6 ${mobileFilterOpen ? 'block' : 'hidden md:block'}`}>
            <div className="bg-[#FFFFFF] rounded-3xl p-5 border border-neutral-200 space-y-5">
              <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#292929] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#A64B3C]" />
                  <span>{filterCfg.sidebarTitle}</span>
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-[11px] font-bold text-[#A64B3C] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Real-Time Search Box */}
              {filterCfg.showSearchBar && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={filterCfg.searchPlaceholder}
                    aria-label="Search wallpaper themes, icons, and bundles"
                    className="w-full pl-8 pr-8 py-2 text-xs bg-[#FFFCF7] border border-[#EADCC8] rounded-xl text-[#292929] font-medium placeholder-[#777777] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C]"
                  />
                  {searchFilter && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange('')}
                      aria-label="Clear search query"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#292929] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Uniform Themes / Collections Filter (Synced 1:1 with Wallpaper Collections above + Free Wallpapers) */}
              {filterCfg.showThemesGroup && (
                <div>
                  <h3 className="text-xs font-bold text-[#292929] mb-2.5">
                    {filterCfg.themesGroupTitle}
                  </h3>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectThemeOption('all')}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                        selectedTheme === 'all'
                          ? 'bg-[#FFFCF7] text-[#292929] border border-[#EADCC8]'
                          : 'text-[#777777] hover:bg-[#FFFCF7]/60'
                      }`}
                    >
                      <span>{filterCfg.allThemesLabel}</span>
                      {selectedTheme === 'all' && (
                        <Check className="w-3.5 h-3.5 text-[#A64B3C]" />
                      )}
                    </button>

                    {themeOptions.map((opt) => {
                      const active = isThemeOptionActive(opt);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectThemeOption(opt.name)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'bg-[#FFFCF7] text-[#292929] border border-[#EADCC8]'
                              : 'text-[#777777] hover:bg-[#FFFCF7]/60'
                          }`}
                        >
                          <span className="truncate">{opt.name}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#A64B3C] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Custom Filter Tags configured by Admin */}
              {activeCustomTags.length > 0 && (
                <div className="border-t border-[#EADCC8] pt-4">
                  <h3 className="text-xs font-bold text-[#292929] mb-2.5">
                    Curated Filters
                  </h3>
                  <div className="space-y-1.5">
                    {activeCustomTags.map((tag) => {
                      const active = selectedCustomTagId === tag.id;
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() =>
                            setSelectedCustomTagId((prev) => (prev === tag.id ? null : tag.id))
                          }
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'bg-[#FFFCF7] text-[#292929] border border-[#EADCC8]'
                              : 'text-[#777777] hover:bg-[#FFFCF7]/60'
                          }`}
                        >
                          <span className="truncate">{tag.label}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#A64B3C] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Icons & Bundles Cross-Theme Filter */}
              {filterCfg.showIconsBundlesGroup &&
                (filterCfg.showIconsFilter || filterCfg.showBundlesFilter) && (
                  <div className="border-t border-[#EADCC8] pt-4">
                    <h3 className="text-xs font-bold text-[#292929] mb-2.5">
                      {filterCfg.iconsBundlesGroupTitle}
                    </h3>
                    <div className="space-y-1.5">
                      {filterCfg.showIconsFilter && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedType((prev) =>
                              prev === 'icon_pack' ? 'all' : 'icon_pack'
                            );
                            setSelectedDevice('all');
                            setOnlyFree(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                            selectedType === 'icon_pack'
                              ? 'bg-[#FFFCF7] text-[#292929] border border-[#EADCC8]'
                              : 'text-[#777777] hover:bg-[#FFFCF7]/60'
                          }`}
                        >
                          <span>{filterCfg.iconsSidebarLabel}</span>
                          {selectedType === 'icon_pack' && (
                            <Check className="w-3.5 h-3.5 text-[#A64B3C]" />
                          )}
                        </button>
                      )}

                      {filterCfg.showBundlesFilter && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedType((prev) => (prev === 'bundle' ? 'all' : 'bundle'));
                            setSelectedDevice('all');
                            setOnlyFree(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                            selectedType === 'bundle'
                              ? 'bg-[#FFFCF7] text-[#292929] border border-[#EADCC8]'
                              : 'text-[#777777] hover:bg-[#FFFCF7]/60'
                          }`}
                        >
                          <span>{filterCfg.bundlesLabel}</span>
                          {selectedType === 'bundle' && (
                            <Check className="w-3.5 h-3.5 text-[#A64B3C]" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {/* Price Filter */}
              {filterCfg.showPriceFilter && (
                <div className="border-t border-[#EADCC8] pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-[#292929]">
                      {filterCfg.priceFilterLabel}
                    </h3>
                    <span className="text-xs font-bold text-[#A64B3C] tabular-nums tracking-tight">
                      {formatPrice(maxPrice)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max={priceCeiling}
                    step="0.5"
                    value={maxPrice}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setCustomMaxPrice(next >= priceCeiling ? null : next);
                    }}
                    className="w-full accent-[#A64B3C] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[#777777] font-bold mt-1">
                    <span>{formatPrice(2)}</span>
                    <span>{formatPrice(priceCeiling)}</span>
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Product Grid Container */}
          <main className="md:col-span-9">
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    orientation={selectedDevice === 'desktop' ? 'landscape' : 'auto'}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-[#FCF3E2] rounded-3xl p-12 text-center border border-[#EADCC8] max-w-md mx-auto">
                <p className="text-3xl mb-3">🍄</p>
                <h3 className="font-heading font-bold text-lg text-[#292929] mb-1">
                  No matching items found
                </h3>
                <p className="text-xs text-[#777777] font-medium mb-5">
                  Try adjusting or resetting your filter criteria to discover more cozy designs.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-5 py-2.5 bg-[#A64B3C] text-[#FFFCF7] rounded-xl text-xs font-bold hover:bg-[#8E3E30] transition-all cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
