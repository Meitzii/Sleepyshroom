import type {
  CustomSearchFilterTag,
  SearchFilterSettings,
  Product,
} from '../types/index.ts';
import { stripRichFormatting } from './richText.ts';

export const DEFAULT_SEARCH_FILTER_SETTINGS: SearchFilterSettings = {
  wallpapers: {
    sidebarTitle: 'Search Filter',
    showSearchBar: true,
    searchPlaceholder: 'Search themes, icons, bundles...',
    showLandingCardsWhenIdle: true,
    showDeviceBar: true,
    allScreensLabel: 'All Screens',
    showDesktopFilter: true,
    desktopLabel: 'Desktop',
    showPhoneFilter: true,
    phoneLabel: 'Phone',
    showTabletFilter: true,
    tabletLabel: 'Tablet',
    showIconsFilter: true,
    iconsLabel: 'Icons',
    iconsSidebarLabel: 'Icons (All Themes)',
    showBundlesFilter: true,
    bundlesLabel: 'Bundles',
    showFreebiesFilter: true,
    freebiesLabel: 'Freebies',
    showThemesGroup: true,
    themesGroupTitle: 'Themes & Collections',
    allThemesLabel: 'All Themes',
    hiddenThemeSlugs: [],
    customTags: [],
    showIconsBundlesGroup: true,
    iconsBundlesGroupTitle: 'Icons & Bundles',
    showPriceFilter: true,
    priceFilterLabel: 'Max Price',
    showSortDropdown: true,
    defaultSort: 'newest',
  },
  stationery: {
    sidebarTitle: 'Refine Catalog',
    showSearchBar: true,
    searchPlaceholder: 'Search planners, notebooks, stickers...',
    showCategoryBar: true,
    allItemsLabel: 'All Items',
    showThemesGroup: true,
    themesGroupTitle: 'Themes',
    allThemesLabel: 'All Themes',
    hiddenThemes: [],
    customTags: [],
    showPriceFilter: true,
    priceFilterLabel: 'Max Price',
    showSortDropdown: true,
    defaultSort: 'newest',
  },
  collectionDetail: {
    sidebarTitle: 'Filter Collection',
    showSearchBar: true,
    searchPlaceholder: 'Search inside collection...',
    showCategoryBar: true,
    showHighlightsGroup: true,
    highlightsGroupTitle: 'Highlights & Offers',
    showOnSaleToggle: true,
    onSaleLabel: 'On Sale Only',
    showBundlesToggle: true,
    bundlesOnlyLabel: 'Theme Bundles Only',
    showProductTypeGroup: true,
    productTypeGroupTitle: 'Product Type',
    showPriceFilter: true,
    priceFilterLabel: 'Maximum Price',
    showSortDropdown: true,
    defaultSort: 'featured',
  },
  exploreAndHome: {
    showHomeShopTabs: true,
    homeTabFeaturedLabel: 'Featured',
    homeTabWallpapersLabel: 'Wallpapers',
    homeTabStationeryLabel: 'Stationery',
    homeTabFreebiesLabel: 'Freebies',
    showExploreSearchBar: true,
    exploreSearchPlaceholder: 'Search illustrations, characters, mediums...',
    showExploreCategoryTabs: true,
    hiddenExploreCategories: [],
    exploreCategoryLabels: {
      all: 'All Works',
      featured: 'Featured',
      'digital-illustration': 'Digital Illustrations',
      'character-illustration': 'Character Art',
      chibi: 'Chibi',
      'themed-gallery': 'Themed Galleries',
    },
  },
};

function sanitizeCustomTags(raw: unknown): CustomSearchFilterTag[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CustomSearchFilterTag[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CustomSearchFilterTag>;
    const id = String(rec.id || '').trim() || `tag-${out.length + 1}`;
    const label = String(rec.label || '').trim().slice(0, 60);
    const matchQuery = String(rec.matchQuery || label).trim().slice(0, 120);
    if (!label || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      label,
      matchQuery: matchQuery || label,
      enabled: rec.enabled !== false,
    });
  }
  return out;
}

function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  );
}

export function resolveSearchFilterSettings(
  raw?: Partial<SearchFilterSettings> | null
): SearchFilterSettings {
  const src = raw && typeof raw === 'object' ? raw : {};
  const w: Partial<SearchFilterSettings['wallpapers']> =
    src.wallpapers && typeof src.wallpapers === 'object' ? src.wallpapers : {};
  const s: Partial<SearchFilterSettings['stationery']> =
    src.stationery && typeof src.stationery === 'object' ? src.stationery : {};
  const c: Partial<SearchFilterSettings['collectionDetail']> =
    src.collectionDetail && typeof src.collectionDetail === 'object' ? src.collectionDetail : {};
  const e: Partial<SearchFilterSettings['exploreAndHome']> =
    src.exploreAndHome && typeof src.exploreAndHome === 'object' ? src.exploreAndHome : {};

  return {
    wallpapers: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers,
      ...w,
      sidebarTitle: String(w.sidebarTitle || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.sidebarTitle).trim(),
      searchPlaceholder: String(
        w.searchPlaceholder || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.searchPlaceholder
      ).trim(),
      allScreensLabel: String(
        w.allScreensLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.allScreensLabel
      ).trim(),
      desktopLabel: String(w.desktopLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.desktopLabel).trim(),
      phoneLabel: String(w.phoneLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.phoneLabel).trim(),
      tabletLabel: String(w.tabletLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.tabletLabel).trim(),
      iconsLabel: String(w.iconsLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.iconsLabel).trim(),
      iconsSidebarLabel: String(
        w.iconsSidebarLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.iconsSidebarLabel
      ).trim(),
      bundlesLabel: String(w.bundlesLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.bundlesLabel).trim(),
      freebiesLabel: String(w.freebiesLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.freebiesLabel).trim(),
      themesGroupTitle: String(
        w.themesGroupTitle || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.themesGroupTitle
      ).trim(),
      allThemesLabel: String(
        w.allThemesLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.allThemesLabel
      ).trim(),
      iconsBundlesGroupTitle: String(
        w.iconsBundlesGroupTitle || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.iconsBundlesGroupTitle
      ).trim(),
      priceFilterLabel: String(
        w.priceFilterLabel || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers.priceFilterLabel
      ).trim(),
      hiddenThemeSlugs: sanitizeStringArray(w.hiddenThemeSlugs),
      customTags: sanitizeCustomTags(w.customTags),
    },
    stationery: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.stationery,
      ...s,
      sidebarTitle: String(s.sidebarTitle || DEFAULT_SEARCH_FILTER_SETTINGS.stationery.sidebarTitle).trim(),
      searchPlaceholder: String(
        s.searchPlaceholder || DEFAULT_SEARCH_FILTER_SETTINGS.stationery.searchPlaceholder
      ).trim(),
      allItemsLabel: String(
        s.allItemsLabel || DEFAULT_SEARCH_FILTER_SETTINGS.stationery.allItemsLabel
      ).trim(),
      themesGroupTitle: String(
        s.themesGroupTitle || DEFAULT_SEARCH_FILTER_SETTINGS.stationery.themesGroupTitle
      ).trim(),
      allThemesLabel: String(
        s.allThemesLabel || DEFAULT_SEARCH_FILTER_SETTINGS.stationery.allThemesLabel
      ).trim(),
      priceFilterLabel: String(
        s.priceFilterLabel || DEFAULT_SEARCH_FILTER_SETTINGS.stationery.priceFilterLabel
      ).trim(),
      hiddenThemes: sanitizeStringArray(s.hiddenThemes),
      customTags: sanitizeCustomTags(s.customTags),
    },
    collectionDetail: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail,
      ...c,
      sidebarTitle: String(
        c.sidebarTitle || DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail.sidebarTitle
      ).trim(),
      searchPlaceholder: String(
        c.searchPlaceholder || DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail.searchPlaceholder
      ).trim(),
      highlightsGroupTitle: String(
        c.highlightsGroupTitle ||
          DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail.highlightsGroupTitle
      ).trim(),
      onSaleLabel: String(
        c.onSaleLabel || DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail.onSaleLabel
      ).trim(),
      bundlesOnlyLabel: String(
        c.bundlesOnlyLabel || DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail.bundlesOnlyLabel
      ).trim(),
      productTypeGroupTitle: String(
        c.productTypeGroupTitle ||
          DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail.productTypeGroupTitle
      ).trim(),
      priceFilterLabel: String(
        c.priceFilterLabel || DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail.priceFilterLabel
      ).trim(),
    },
    exploreAndHome: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome,
      ...e,
      homeTabFeaturedLabel: String(
        e.homeTabFeaturedLabel ||
          DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome.homeTabFeaturedLabel
      ).trim(),
      homeTabWallpapersLabel: String(
        e.homeTabWallpapersLabel ||
          DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome.homeTabWallpapersLabel
      ).trim(),
      homeTabStationeryLabel: String(
        e.homeTabStationeryLabel ||
          DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome.homeTabStationeryLabel
      ).trim(),
      homeTabFreebiesLabel: String(
        e.homeTabFreebiesLabel ||
          DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome.homeTabFreebiesLabel
      ).trim(),
      exploreSearchPlaceholder: String(
        e.exploreSearchPlaceholder ||
          DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome.exploreSearchPlaceholder
      ).trim(),
      hiddenExploreCategories: sanitizeStringArray(e.hiddenExploreCategories),
      exploreCategoryLabels: {
        ...DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome.exploreCategoryLabels,
        ...(e.exploreCategoryLabels && typeof e.exploreCategoryLabels === 'object'
          ? e.exploreCategoryLabels
          : {}),
      },
    },
  };
}

export function matchesCustomSearchTag(product: Product, tag: CustomSearchFilterTag): boolean {
  const keywords = String(tag.matchQuery || tag.label || '')
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  if (keywords.length === 0) return true;

  const haystack = [
    product.title,
    stripRichFormatting(product.title),
    product.subtitle || '',
    stripRichFormatting(product.subtitle || ''),
    product.description,
    stripRichFormatting(product.description),
    product.theme,
    product.collection,
    String(product.category || ''),
    String(product.productType || ''),
    product.fileFormat || '',
    ...(product.resolutions || []),
    ...(product.whatsIncluded || []),
    ...(product.deviceTypes || []),
  ]
    .join(' ')
    .toLowerCase();

  return keywords.some((kw) => haystack.includes(kw));
}
