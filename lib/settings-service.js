import {
  resolveSupabaseServerConfig,
  readJsonBody,
  verifyAdminRequest,
} from './contact-service.js';
import {
  DEFAULT_PAYMENT_PROVIDERS,
  DEFAULT_PRIVACY_POLICY,
  DEFAULT_TERMS_OF_SERVICE,
  resolveStationeryCategoryVisibility,
  readLocalStoreRaw,
  writeLocalStoreRaw,
  isServerlessReadOnlyEnv,
} from './shop-data.js';
import {
  DEFAULT_DIGITAL_SHOP_TERMS,
  DEFAULT_COMMISSION_TERMS,
  DEFAULT_COMMISSION_SETTINGS,
  DEFAULT_ANNOUNCEMENTS,
} from './portfolio-commissions-data.js';

export const SOCIAL_PLATFORM_LABELS = {
  pinterest: 'Pinterest',
  instagram: 'Instagram',
  linktree: 'Linktree',
  kofi: 'Ko-fi',
  tiktok: 'TikTok',
  facebook: 'Facebook',
};

export const DEFAULT_SOCIAL_MEDIA = {
  pinterest: { enabled: true, url: 'https://ph.pinterest.com/FreecafeDecals/' },
  instagram: { enabled: true, url: 'https://www.instagram.com/meitzii.art' },
  linktree: { enabled: true, url: 'https://linktr.ee/Cheumeitzii' },
  kofi: { enabled: true, url: 'https://ko-fi.com/cheumeitzii' },
  tiktok: { enabled: false, url: '' },
  facebook: { enabled: false, url: '' },
};

export function isValidSocialHttpUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const protocolOk = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    const hostOk = Boolean(parsed.hostname && parsed.hostname.includes('.'));
    return protocolOk && hostOk;
  } catch {
    return false;
  }
}

export function sanitizeSocialMedia(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const result = {};
  for (const key of Object.keys(SOCIAL_PLATFORM_LABELS)) {
    const entry = src[key];
    if (entry && typeof entry === 'object') {
      const cleanUrl = typeof entry.url === 'string' ? entry.url.trim() : '';
      result[key] = {
        enabled: Boolean(entry.enabled),
        url: cleanUrl && isValidSocialHttpUrl(cleanUrl) ? cleanUrl : '',
      };
    } else {
      result[key] = { ...DEFAULT_SOCIAL_MEDIA[key] };
    }
  }
  return result;
}

function sanitizeQrImageValue(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (clean.startsWith('/uploads/') || clean.startsWith('/images/')) return clean.slice(0, 500);
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
    return clean.length <= 750000 ? clean : '';
  }
  if (isValidSocialHttpUrl(clean)) return clean.slice(0, 1000);
  return '';
}

function sanitizeQrPayloadValue(raw) {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, '')
    .trim()
    .slice(0, 2000);
}

export function sanitizePaymentProviders(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const parsedRate = Number(src.phpExchangeRate);
  const safeRate =
    Number.isFinite(parsedRate) && parsedRate >= 20 && parsedRate <= 150
      ? Number(parsedRate.toFixed(2))
      : DEFAULT_PAYMENT_PROVIDERS.phpExchangeRate || 56.5;

  return {
    paypalEnabled: src.paypalEnabled !== false,
    paypalAllowCards: src.paypalAllowCards !== false,
    testMode: Boolean(src.testMode),
    // Google Pay via PayPal is unsupported for Philippines (PH) merchant accounts
    googlePayEnabled: false,
    googlePayMerchantId: '',
    googlePayMerchantName: String(src.googlePayMerchantName || 'Cheumeitzii').trim().slice(0, 80) || 'Cheumeitzii',
    gcashEnabled: src.gcashEnabled !== false,
    gcashQrImage: sanitizeQrImageValue(src.gcashQrImage),
    gcashQrPayload: sanitizeQrPayloadValue(src.gcashQrPayload),
    gcashAccountName: String(src.gcashAccountName || '').trim().slice(0, 100),
    gcashAccountNumber: String(src.gcashAccountNumber || '').trim().slice(0, 40),
    gcashInstructions:
      String(src.gcashInstructions || DEFAULT_PAYMENT_PROVIDERS.gcashInstructions || '').trim().slice(0, 400),
    mayaEnabled: src.mayaEnabled !== false,
    mayaQrImage: sanitizeQrImageValue(src.mayaQrImage),
    mayaQrPayload: sanitizeQrPayloadValue(src.mayaQrPayload),
    mayaAccountName: String(src.mayaAccountName || '').trim().slice(0, 100),
    mayaAccountNumber: String(src.mayaAccountNumber || '').trim().slice(0, 40),
    mayaInstructions:
      String(src.mayaInstructions || DEFAULT_PAYMENT_PROVIDERS.mayaInstructions || '').trim().slice(0, 400),
    phpExchangeRate: safeRate,
  };
}

export function validateSocialMediaInput(rawSocial) {
  if (!rawSocial || typeof rawSocial !== 'object') return null;
  for (const [key, label] of Object.entries(SOCIAL_PLATFORM_LABELS)) {
    const entry = rawSocial[key];
    if (entry && typeof entry === 'object' && typeof entry.url === 'string') {
      const trimmedUrl = entry.url.trim();
      if (trimmedUrl && !isValidSocialHttpUrl(trimmedUrl)) {
        return `Please enter a valid http:// or https:// URL for ${label}.`;
      }
    }
  }
  return null;
}

export function validatePaymentProvidersInput(rawProviders) {
  if (!rawProviders || typeof rawProviders !== 'object') return null;
  if (rawProviders.phpExchangeRate !== undefined) {
    const rate = Number(rawProviders.phpExchangeRate);
    if (!Number.isFinite(rate) || rate < 20 || rate > 150) {
      return 'Please enter a valid USD to PHP exchange rate between 20 and 150.';
    }
  }
  for (const [field, label] of [
    ['gcashQrImage', 'GCash QR Code'],
    ['mayaQrImage', 'Maya QR Code'],
  ]) {
    const val = String(rawProviders[field] || '').trim();
    if (val && !sanitizeQrImageValue(val)) {
      return `Please upload a valid image file (PNG/JPG/WebP) or http(s) URL for ${label}.`;
    }
  }
  return null;
}

export const DEFAULT_SEARCH_FILTER_SETTINGS = {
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

export const DEFAULT_ABOUT_PORTFOLIO_SETTINGS = {
  sectionTitle: 'Creative Portfolio',
  categories: [
    {
      id: 'illustrations',
      name: 'Illustrations',
      visible: true,
      sortOrder: 1,
      items: [
        {
          id: 'abp-ill-1',
          title: 'Clover Meadow Sketchbook Afternoon',
          imageUrl: '/src/assets/images/portfolio_character_meadow_1796613191770.jpg',
          sortOrder: 1,
        },
        {
          id: 'abp-ill-2',
          title: 'Twilight Camellia Portrait',
          imageUrl: '/src/assets/images/commission_custom_icon_1796613192656.jpg',
          sortOrder: 2,
        },
        {
          id: 'abp-ill-3',
          title: 'Goodnight Crescent Chibi',
          imageUrl: '/src/assets/images/commission_chibi_ych_1796613191819.jpg',
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'gfx',
      name: 'GFX',
      visible: true,
      sortOrder: 2,
      items: [
        {
          id: 'abp-gfx-1',
          title: 'Strawberry Milk Bear Hoodie GFX',
          imageUrl: '/src/assets/images/commission_roblox_gfx_1796613192999.jpg',
          sortOrder: 1,
        },
        {
          id: 'abp-gfx-2',
          title: 'Starlit Mushroom Studio Render',
          imageUrl: '/src/assets/images/theme_mushroom_dreams_1794020165115.jpg',
          sortOrder: 2,
        },
      ],
    },
    {
      id: 'graphic-design',
      name: 'Graphic Design',
      visible: true,
      sortOrder: 3,
      items: [
        {
          id: 'abp-gd-1',
          title: 'Cozy Desk Stationery Suite',
          imageUrl: '/src/assets/images/stationery_homepage_feature_1794968172632.jpg',
          sortOrder: 1,
        },
        {
          id: 'abp-gd-2',
          title: 'Pastel Botanical Journal Layout',
          imageUrl: '/src/assets/images/stationery_notes_journal_1794967640146.jpg',
          sortOrder: 2,
        },
        {
          id: 'abp-gd-3',
          title: 'Soft Meadow Sticker Sheet',
          imageUrl: '/src/assets/images/stationery_digital_stickers_1794967641996.jpg',
          sortOrder: 3,
        },
      ],
    },
  ],
};

function sanitizeCustomTags(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const id = String(item.id || '').trim().slice(0, 64) || `tag-${out.length + 1}`;
    const label = String(item.label || '').trim().slice(0, 60);
    const matchQuery = String(item.matchQuery || label).trim().slice(0, 120);
    if (!label || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      label,
      matchQuery: matchQuery || label,
      enabled: item.enabled !== false,
    });
  }
  return out.slice(0, 40);
}

function sanitizeStrList(raw) {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map((v) => String(v || '').trim().slice(0, 100))
        .filter(Boolean)
    )
  ).slice(0, 100);
}

function cleanStr(val, fallback, maxLen = 80) {
  const trimmed = String(val ?? '').trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

/**
 * @param {any} raw
 * @param {any} [fallback]
 */
export function sanitizeSearchFilterSettings(raw, fallback = null) {
  const base = fallback && typeof fallback === 'object' ? fallback : DEFAULT_SEARCH_FILTER_SETTINGS;
  const src = raw && typeof raw === 'object' ? raw : {};

  const bw = base.wallpapers || DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers;
  const bs = base.stationery || DEFAULT_SEARCH_FILTER_SETTINGS.stationery;
  const bc = base.collectionDetail || DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail;
  const be = base.exploreAndHome || DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome;

  const rw = src.wallpapers && typeof src.wallpapers === 'object' ? src.wallpapers : {};
  const rs = src.stationery && typeof src.stationery === 'object' ? src.stationery : {};
  const rc = src.collectionDetail && typeof src.collectionDetail === 'object' ? src.collectionDetail : {};
  const re = src.exploreAndHome && typeof src.exploreAndHome === 'object' ? src.exploreAndHome : {};

  const allowedWallpaperSorts = new Set(['newest', 'popularity', 'price-low', 'price-high']);
  const allowedStationerySorts = new Set(['newest', 'best-selling', 'price-low', 'price-high']);
  const allowedCollectionSorts = new Set(['featured', 'newest', 'best-selling', 'price-low', 'price-high']);

  const wSort = String(rw.defaultSort ?? bw.defaultSort ?? 'newest');
  const sSort = String(rs.defaultSort ?? bs.defaultSort ?? 'newest');
  const cSort = String(rc.defaultSort ?? bc.defaultSort ?? 'featured');

  const rawExploreLabels =
    re.exploreCategoryLabels && typeof re.exploreCategoryLabels === 'object'
      ? re.exploreCategoryLabels
      : be.exploreCategoryLabels || {};
  const safeExploreLabels = { ...DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome.exploreCategoryLabels };
  for (const key of Object.keys(safeExploreLabels)) {
    safeExploreLabels[key] = cleanStr(rawExploreLabels[key], safeExploreLabels[key], 60);
  }

  return {
    wallpapers: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.wallpapers,
      ...bw,
      ...rw,
      sidebarTitle: cleanStr(rw.sidebarTitle ?? bw.sidebarTitle, 'Search Filter', 60),
      searchPlaceholder: cleanStr(rw.searchPlaceholder ?? bw.searchPlaceholder, 'Search themes, icons, bundles...', 100),
      showSearchBar: (rw.showSearchBar ?? bw.showSearchBar) !== false,
      showLandingCardsWhenIdle: (rw.showLandingCardsWhenIdle ?? bw.showLandingCardsWhenIdle) !== false,
      showDeviceBar: (rw.showDeviceBar ?? bw.showDeviceBar) !== false,
      allScreensLabel: cleanStr(rw.allScreensLabel ?? bw.allScreensLabel, 'All Screens', 40),
      showDesktopFilter: (rw.showDesktopFilter ?? bw.showDesktopFilter) !== false,
      desktopLabel: cleanStr(rw.desktopLabel ?? bw.desktopLabel, 'Desktop', 40),
      showPhoneFilter: (rw.showPhoneFilter ?? bw.showPhoneFilter) !== false,
      phoneLabel: cleanStr(rw.phoneLabel ?? bw.phoneLabel, 'Phone', 40),
      showTabletFilter: (rw.showTabletFilter ?? bw.showTabletFilter) !== false,
      tabletLabel: cleanStr(rw.tabletLabel ?? bw.tabletLabel, 'Tablet', 40),
      showIconsFilter: (rw.showIconsFilter ?? bw.showIconsFilter) !== false,
      iconsLabel: cleanStr(rw.iconsLabel ?? bw.iconsLabel, 'Icons', 40),
      iconsSidebarLabel: cleanStr(rw.iconsSidebarLabel ?? bw.iconsSidebarLabel, 'Icons (All Themes)', 50),
      showBundlesFilter: (rw.showBundlesFilter ?? bw.showBundlesFilter) !== false,
      bundlesLabel: cleanStr(rw.bundlesLabel ?? bw.bundlesLabel, 'Bundles', 40),
      showFreebiesFilter: (rw.showFreebiesFilter ?? bw.showFreebiesFilter) !== false,
      freebiesLabel: cleanStr(rw.freebiesLabel ?? bw.freebiesLabel, 'Freebies', 40),
      showThemesGroup: (rw.showThemesGroup ?? bw.showThemesGroup) !== false,
      themesGroupTitle: cleanStr(rw.themesGroupTitle ?? bw.themesGroupTitle, 'Themes & Collections', 60),
      allThemesLabel: cleanStr(rw.allThemesLabel ?? bw.allThemesLabel, 'All Themes', 50),
      hiddenThemeSlugs: sanitizeStrList(rw.hiddenThemeSlugs ?? bw.hiddenThemeSlugs),
      customTags: sanitizeCustomTags(rw.customTags ?? bw.customTags),
      showIconsBundlesGroup: (rw.showIconsBundlesGroup ?? bw.showIconsBundlesGroup) !== false,
      iconsBundlesGroupTitle: cleanStr(rw.iconsBundlesGroupTitle ?? bw.iconsBundlesGroupTitle, 'Icons & Bundles', 60),
      showPriceFilter: (rw.showPriceFilter ?? bw.showPriceFilter) !== false,
      priceFilterLabel: cleanStr(rw.priceFilterLabel ?? bw.priceFilterLabel, 'Max Price', 50),
      showSortDropdown: (rw.showSortDropdown ?? bw.showSortDropdown) !== false,
      defaultSort: allowedWallpaperSorts.has(wSort) ? wSort : 'newest',
    },
    stationery: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.stationery,
      ...bs,
      ...rs,
      sidebarTitle: cleanStr(rs.sidebarTitle ?? bs.sidebarTitle, 'Refine Catalog', 60),
      showSearchBar: (rs.showSearchBar ?? bs.showSearchBar) !== false,
      searchPlaceholder: cleanStr(rs.searchPlaceholder ?? bs.searchPlaceholder, 'Search planners, notebooks, stickers...', 100),
      showCategoryBar: (rs.showCategoryBar ?? bs.showCategoryBar) !== false,
      allItemsLabel: cleanStr(rs.allItemsLabel ?? bs.allItemsLabel, 'All Items', 40),
      showThemesGroup: (rs.showThemesGroup ?? bs.showThemesGroup) !== false,
      themesGroupTitle: cleanStr(rs.themesGroupTitle ?? bs.themesGroupTitle, 'Themes', 60),
      allThemesLabel: cleanStr(rs.allThemesLabel ?? bs.allThemesLabel, 'All Themes', 50),
      hiddenThemes: sanitizeStrList(rs.hiddenThemes ?? bs.hiddenThemes),
      customTags: sanitizeCustomTags(rs.customTags ?? bs.customTags),
      showPriceFilter: (rs.showPriceFilter ?? bs.showPriceFilter) !== false,
      priceFilterLabel: cleanStr(rs.priceFilterLabel ?? bs.priceFilterLabel, 'Max Price', 50),
      showSortDropdown: (rs.showSortDropdown ?? bs.showSortDropdown) !== false,
      defaultSort: allowedStationerySorts.has(sSort) ? sSort : 'newest',
    },
    collectionDetail: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.collectionDetail,
      ...bc,
      ...rc,
      sidebarTitle: cleanStr(rc.sidebarTitle ?? bc.sidebarTitle, 'Filter Collection', 60),
      showSearchBar: (rc.showSearchBar ?? bc.showSearchBar) !== false,
      searchPlaceholder: cleanStr(rc.searchPlaceholder ?? bc.searchPlaceholder, 'Search inside collection...', 100),
      showCategoryBar: (rc.showCategoryBar ?? bc.showCategoryBar) !== false,
      showHighlightsGroup: (rc.showHighlightsGroup ?? bc.showHighlightsGroup) !== false,
      highlightsGroupTitle: cleanStr(rc.highlightsGroupTitle ?? bc.highlightsGroupTitle, 'Highlights & Offers', 60),
      showOnSaleToggle: (rc.showOnSaleToggle ?? bc.showOnSaleToggle) !== false,
      onSaleLabel: cleanStr(rc.onSaleLabel ?? bc.onSaleLabel, 'On Sale Only', 50),
      showBundlesToggle: (rc.showBundlesToggle ?? bc.showBundlesToggle) !== false,
      bundlesOnlyLabel: cleanStr(rc.bundlesOnlyLabel ?? bc.bundlesOnlyLabel, 'Theme Bundles Only', 50),
      showProductTypeGroup: (rc.showProductTypeGroup ?? bc.showProductTypeGroup) !== false,
      productTypeGroupTitle: cleanStr(rc.productTypeGroupTitle ?? bc.productTypeGroupTitle, 'Product Type', 50),
      showPriceFilter: (rc.showPriceFilter ?? bc.showPriceFilter) !== false,
      priceFilterLabel: cleanStr(rc.priceFilterLabel ?? bc.priceFilterLabel, 'Maximum Price', 50),
      showSortDropdown: (rc.showSortDropdown ?? bc.showSortDropdown) !== false,
      defaultSort: allowedCollectionSorts.has(cSort) ? cSort : 'featured',
    },
    exploreAndHome: {
      ...DEFAULT_SEARCH_FILTER_SETTINGS.exploreAndHome,
      ...be,
      ...re,
      showHomeShopTabs: (re.showHomeShopTabs ?? be.showHomeShopTabs) !== false,
      homeTabFeaturedLabel: cleanStr(re.homeTabFeaturedLabel ?? be.homeTabFeaturedLabel, 'Featured', 40),
      homeTabWallpapersLabel: cleanStr(re.homeTabWallpapersLabel ?? be.homeTabWallpapersLabel, 'Wallpapers', 40),
      homeTabStationeryLabel: cleanStr(re.homeTabStationeryLabel ?? be.homeTabStationeryLabel, 'Stationery', 40),
      homeTabFreebiesLabel: cleanStr(re.homeTabFreebiesLabel ?? be.homeTabFreebiesLabel, 'Freebies', 40),
      showExploreSearchBar: (re.showExploreSearchBar ?? be.showExploreSearchBar) !== false,
      exploreSearchPlaceholder: cleanStr(
        re.exploreSearchPlaceholder ?? be.exploreSearchPlaceholder,
        'Search illustrations, characters, mediums...',
        100
      ),
      showExploreCategoryTabs: (re.showExploreCategoryTabs ?? be.showExploreCategoryTabs) !== false,
      hiddenExploreCategories: sanitizeStrList(re.hiddenExploreCategories ?? be.hiddenExploreCategories),
      exploreCategoryLabels: safeExploreLabels,
    },
  };
}

function sanitizePortfolioItemImage(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (
    clean.startsWith('/uploads/') ||
    clean.startsWith('/images/') ||
    clean.startsWith('/src/assets/images/') ||
    clean.startsWith('/assets/')
  ) {
    return clean.slice(0, 500);
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
    return clean.length <= 1500000 ? clean : '';
  }
  if (isValidSocialHttpUrl(clean)) return clean.slice(0, 1000);
  return '';
}

export function sanitizeAboutPortfolioSettings(raw, fallback = null) {
  const base =
    fallback && typeof fallback === 'object' && Array.isArray(fallback.categories) && fallback.categories.length > 0
      ? fallback
      : DEFAULT_ABOUT_PORTFOLIO_SETTINGS;

  if (!raw || typeof raw !== 'object') {
    return {
      sectionTitle: cleanStr(base.sectionTitle, 'Creative Portfolio', 80),
      categories: base.categories.map((cat, cIdx) => ({
        id: cleanStr(cat.id, `cat-${cIdx + 1}`, 60),
        name: cleanStr(cat.name, `Category ${cIdx + 1}`, 60),
        visible: cat.visible !== false,
        sortOrder: cIdx + 1,
        items: (Array.isArray(cat.items) ? cat.items : []).map((it, iIdx) => ({
          id: cleanStr(it.id, `item-${iIdx + 1}`, 64),
          title: cleanStr(it.title, 'Untitled Piece', 120),
          imageUrl: sanitizePortfolioItemImage(it.imageUrl),
          sortOrder: iIdx + 1,
        })),
      })),
    };
  }

  const rawCategories = Array.isArray(raw.categories) && raw.categories.length > 0
    ? raw.categories
    : base.categories;

  const seenCatIds = new Set();
  const categories = [];

  rawCategories.forEach((cat, cIdx) => {
    if (!cat || typeof cat !== 'object') return;
    const rawId = cleanStr(cat.id, `cat-${cIdx + 1}`, 60);
    const id = seenCatIds.has(rawId) ? `${rawId}-${cIdx + 1}` : rawId;
    seenCatIds.add(id);

    const rawItems = Array.isArray(cat.items) ? cat.items : [];
    const seenItemIds = new Set();
    const items = [];

    rawItems.forEach((it, iIdx) => {
      if (!it || typeof it !== 'object') return;
      const rawItemId = cleanStr(it.id, `${id}-item-${iIdx + 1}`, 64);
      const itemId = seenItemIds.has(rawItemId) ? `${rawItemId}-${iIdx + 1}` : rawItemId;
      seenItemIds.add(itemId);

      items.push({
        id: itemId,
        title: cleanStr(it.title, 'Untitled Piece', 120),
        imageUrl: sanitizePortfolioItemImage(it.imageUrl),
        sortOrder: Number.isFinite(Number(it.sortOrder)) ? Number(it.sortOrder) : iIdx + 1,
      });
    });

    items.sort((a, b) => a.sortOrder - b.sortOrder);

    categories.push({
      id,
      name: cleanStr(cat.name, `Category ${cIdx + 1}`, 60),
      visible: cat.visible !== false,
      sortOrder: Number.isFinite(Number(cat.sortOrder)) ? Number(cat.sortOrder) : cIdx + 1,
      items: items.slice(0, 60).map((it, idx) => ({ ...it, sortOrder: idx + 1 })),
    });
  });

  categories.sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    sectionTitle: cleanStr(raw.sectionTitle ?? base.sectionTitle, 'Creative Portfolio', 80),
    categories: categories.slice(0, 15).map((c, idx) => ({ ...c, sortOrder: idx + 1 })),
  };
}

/**
 * @param {any} rawSettings
 * @param {any} [fallbackSettings]
 */
export function mergeWithDefaultSettings(rawSettings, fallbackSettings = null) {
  const localRaw = readLocalStoreRaw();
  const baseSettings = fallbackSettings || localRaw?.settings || {};
  const merged = {
    storeName: 'Cheumeitzii',
    tagline: 'Cozy worlds, dreamy illustrations & digital treasures by Mei ♡',
    contactEmail: 'shop.sleepyshroom@gmail.com',
    adminNotificationEmails: 'shop.sleepyshroom@gmail.com, angelmusniosida376@gmail.com',
    currency: 'USD',
    currencySymbol: '$',
    ...baseSettings,
    ...(rawSettings || {}),
    stationeryCategoryVisibility: resolveStationeryCategoryVisibility(
      (rawSettings && rawSettings.stationeryCategoryVisibility) ||
        baseSettings.stationeryCategoryVisibility
    ),
    searchFilterSettings: sanitizeSearchFilterSettings(
      rawSettings && rawSettings.searchFilterSettings,
      baseSettings.searchFilterSettings
    ),
    aboutPortfolio: sanitizeAboutPortfolioSettings(
      rawSettings && rawSettings.aboutPortfolio,
      baseSettings.aboutPortfolio
    ),
    seo: {
      ...(baseSettings.seo || {}),
      ...((rawSettings && rawSettings.seo) || {}),
    },
    socialMedia: sanitizeSocialMedia(
      (rawSettings && rawSettings.socialMedia) || baseSettings.socialMedia || DEFAULT_SOCIAL_MEDIA
    ),
    paymentProviders: sanitizePaymentProviders(
      (rawSettings && rawSettings.paymentProviders) ||
        baseSettings.paymentProviders ||
        DEFAULT_PAYMENT_PROVIDERS
    ),
    privacyPolicy: (rawSettings && rawSettings.privacyPolicy) || baseSettings.privacyPolicy || DEFAULT_PRIVACY_POLICY,
    termsOfService:
      (rawSettings && rawSettings.termsOfService) || baseSettings.termsOfService || DEFAULT_TERMS_OF_SERVICE,
    digitalShopTerms:
      (rawSettings && rawSettings.digitalShopTerms) ||
      baseSettings.digitalShopTerms ||
      DEFAULT_DIGITAL_SHOP_TERMS,
    commissionTermsOfService:
      (rawSettings && rawSettings.commissionTermsOfService) ||
      baseSettings.commissionTermsOfService ||
      DEFAULT_COMMISSION_TERMS,
    commissionSettings: {
      ...DEFAULT_COMMISSION_SETTINGS,
      ...(baseSettings.commissionSettings || {}),
      ...((rawSettings && rawSettings.commissionSettings) || {}),
    },
    announcements:
      Array.isArray(rawSettings?.announcements) && rawSettings.announcements.length > 0
        ? rawSettings.announcements
        : Array.isArray(baseSettings.announcements) && baseSettings.announcements.length > 0
          ? baseSettings.announcements
          : DEFAULT_ANNOUNCEMENTS,
    redeemedDiscountCodes: {
      ...(baseSettings.redeemedDiscountCodes && typeof baseSettings.redeemedDiscountCodes === 'object'
        ? baseSettings.redeemedDiscountCodes
        : {}),
      ...(rawSettings &&
      rawSettings.redeemedDiscountCodes &&
      typeof rawSettings.redeemedDiscountCodes === 'object'
        ? rawSettings.redeemedDiscountCodes
        : {}),
    },
  };
  if (!merged.storeName || /^sleepyshroom$/i.test(String(merged.storeName).trim())) {
    merged.storeName = 'Cheumeitzii';
  }
  if (!merged.tagline || /^Little screens, sweeter dreams\.?$/i.test(String(merged.tagline).trim())) {
    merged.tagline = 'Cozy worlds, dreamy illustrations & digital treasures by Mei ♡';
  }
  if (!merged.seo.siteUrl || /sleepyshroom\.vercel\.app/i.test(String(merged.seo.siteUrl))) {
    merged.seo.siteUrl = 'https://cheumeitzii.vercel.app';
  }
  if (
    merged.paymentProviders &&
    /^sleepyshroom$/i.test(String(merged.paymentProviders.googlePayMerchantName || '').trim())
  ) {
    merged.paymentProviders.googlePayMerchantName = 'Cheumeitzii';
  }
  return merged;
}

export async function fetchSupabaseSettings() {
  const cfg = resolveSupabaseServerConfig();
  if (!cfg.configured) return null;

  const key = cfg.serviceRoleKey || cfg.anonKey;
  try {
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/site_settings?id=eq.default&select=settings_json&limit=1`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json().catch(() => []);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (row && row.settings_json && typeof row.settings_json === 'object') {
      return row.settings_json;
    }
  } catch {
    // Table may not exist yet; fall back seamlessly to local/store defaults
  }
  return null;
}

/**
 * @param {any} settingsObj
 * @param {any} [authOverride]
 */
export async function upsertSupabaseSettings(settingsObj, authOverride = null) {
  const cfg = authOverride?.cfg || resolveSupabaseServerConfig();
  if (!cfg.configured) return { saved: false, skipped: true, reason: 'supabase_unconfigured' };

  const apiKey = authOverride?.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
  const authToken = authOverride?.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;

  try {
    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/site_settings?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({
        id: 'default',
        settings_json: settingsObj,
        updated_at: new Date().toISOString(),
      }),
    });

    if (res.ok) {
      return { saved: true, statusCode: 200 };
    }

    const errPayload = await res.json().catch(() => null);
    const errCode = String(errPayload?.code || '');
    const errMsg = String(errPayload?.message || errPayload?.error || `HTTP ${res.status}`);

    if (
      res.status === 404 ||
      errCode === 'PGRST205' ||
      errCode === '42P01' ||
      /site_settings/i.test(errMsg) && /not found|does not exist|schema cache/i.test(errMsg)
    ) {
      return {
        saved: false,
        statusCode: 503,
        needsTableSetup: true,
        reason: 'missing_table',
        error:
          'The public.site_settings table has not been created in Supabase yet. Run the 20261117_site_settings.sql migration in Supabase SQL Editor so settings save across refreshes.',
      };
    }

    if (res.status === 401 || res.status === 403 || errCode === '42501') {
      return {
        saved: false,
        statusCode: 403,
        reason: 'rls_denied',
        error:
          'Supabase blocked saving settings (RLS permission denied or missing SUPABASE_SERVICE_ROLE_KEY). Ensure your account has admin role in public.profiles or set SUPABASE_SERVICE_ROLE_KEY in Vercel env vars.',
      };
    }

    return {
      saved: false,
      statusCode: res.status || 502,
      reason: 'supabase_error',
      error: `Could not save settings to Supabase: ${errMsg}`,
    };
  } catch (err) {
    return {
      saved: false,
      statusCode: 502,
      reason: 'request_failed',
      error: err?.message || 'Network error while saving settings to Supabase.',
    };
  }
}

export async function handleGetPublicContent() {
  const localRaw = readLocalStoreRaw();
  const supaSettings = await fetchSupabaseSettings();
  const fullSettings = mergeWithDefaultSettings(supaSettings, localRaw?.settings);
  const { adminNotificationEmails: _omitAdminEmails, ...settings } = fullSettings;
  const slides = Array.isArray(localRaw?.carouselSlides)
    ? localRaw.carouselSlides
        .filter((s) => s && s.status === 'published' && s.visible !== false)
        .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    : [];

  return {
    status: 200,
    body: {
      settings,
      carouselSlides: slides,
    },
  };
}

export async function handleAdminSaveSettings(req) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status, body: { success: false, error: admin.error } };
  }

  const body = await readJsonBody(req);
  const validationError =
    validateSocialMediaInput(body?.socialMedia) ||
    validatePaymentProvidersInput(body?.paymentProviders);
  if (validationError) {
    return { status: 400, body: { success: false, error: validationError } };
  }

  const localRaw = readLocalStoreRaw();
  const supaCurrent = await fetchSupabaseSettings();
  const currentMerged = mergeWithDefaultSettings(supaCurrent, localRaw?.settings);
  const nextSettings = mergeWithDefaultSettings(body, currentMerged);

  const localWritten =
    !isServerlessReadOnlyEnv() && localRaw && typeof localRaw === 'object'
      ? (() => {
          localRaw.settings = nextSettings;
          return writeLocalStoreRaw(localRaw);
        })()
      : false;

  const supaResult = await upsertSupabaseSettings(nextSettings, admin);
  if (!supaResult.saved && !supaResult.skipped) {
    // On Vercel (or whenever Supabase is active), never fake success if Supabase rejected the write
    if (isServerlessReadOnlyEnv() || !localWritten || admin?.cfg?.configured) {
      return {
        status: supaResult.statusCode || 503,
        body: {
          success: false,
          needsTableSetup: Boolean(supaResult.needsTableSetup),
          error:
            supaResult.error ||
            'Unable to persist settings to Supabase database.',
        },
      };
    }
  }

  return {
    status: 200,
    body: {
      success: true,
      settings: nextSettings,
      persistedToSupabase: Boolean(supaResult.saved),
    },
  };
}
