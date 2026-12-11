import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import type { 
  Product, 
  CarouselSlide, 
  Collection, 
  WebsiteSettings, 
  CartItem, 
  DiscountCode, 
  UserAccount,
  Order,
  ThemeBundle,
  PortfolioArtwork,
  CommissionPackage,
  CommissionSettings,
  CommissionQueueEntry,
  SiteAnnouncement,
} from '../types/index.ts';
import { 
  initialSettings, 
  initialCarouselSlides, 
  initialProducts, 
  initialCollections,
  initialBundles,
  initialDiscountCodes,
  initialArtworks,
  initialCommissionPackages,
  initialCommissionSettings,
  initialCommissionQueue,
  initialAnnouncements,
} from '../data/initialData.ts';
import { downloadWallpaperFile } from '../utils/downloadHelper.ts';
import { parseJsonResponse } from '../utils/apiClient.ts';
import { supabase, isSupabaseConfigured } from '../lib/supabase.ts';
import { clearLegacyOrderCache } from '../utils/orderCache.ts';
import {
  CURRENCY_STORAGE_KEY,
  convertUsdAmount,
  formatPriceFromUsd,
  normalizeCurrencyCode,
  type SupportedCurrencyCode,
} from '../utils/currency.ts';
import { stripRichFormatting } from '../utils/richText.ts';

export interface GoogleSignInResult {
  success: boolean;
  error?: string;
  cancelled?: boolean;
  completedInPopup?: boolean;
}

export interface AuthActionResult {
  success: boolean;
  error?: string;
  needsEmailVerification?: boolean;
  pendingEmail?: string;
}

interface ShopContextType {
  products: Product[];
  collections: Collection[];
  bundles: ThemeBundle[];
  carouselSlides: CarouselSlide[];
  settings: WebsiteSettings | null;
  loading: boolean;
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  discount: number;
  appliedDiscount: DiscountCode | null;
  total: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyDiscount: (code: string) => Promise<{ success: boolean; message: string }>;
  removeDiscount: () => void;
  user: UserAccount | null;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<AuthActionResult>;
  resendVerificationEmail: (email: string) => Promise<AuthActionResult>;
  sendPasswordResetEmail: (email: string) => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<GoogleSignInResult>;
  logout: () => Promise<void>;
  oauthError: string | null;
  clearOAuthError: () => void;
  activeView: string;
  viewParam: string | null;
  navigateTo: (view: string, param?: string | null) => void;
  refreshData: () => Promise<void>;
  applyUpdatedSettings: (nextSettings: WebsiteSettings) => void;
  latestOrder: Order | null;
  setLatestOrder: (order: Order | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  downloadFreebie: (product: Product) => void;
  liveToast: string | null;
  setLiveToast: (toast: string | null) => void;
  cancelledCheckoutToken: string | null;
  clearCancelledCheckoutNotice: () => void;
  paypalReturnOrderId: string | null;
  clearPaypalReturnOrderId: () => void;
  artworks: PortfolioArtwork[];
  commissionPackages: CommissionPackage[];
  commissionQueue: CommissionQueueEntry[];
  commissionSettings: CommissionSettings;
  announcements: SiteAnnouncement[];
  currency: SupportedCurrencyCode;
  setCurrency: (nextCurrency: SupportedCurrencyCode | string) => void;
  convertUsd: (usdAmount: number) => number;
  formatPrice: (usdAmount: number, includeCode?: boolean) => string;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [collections, setCollections] = useState<Collection[]>(initialCollections);
  const [bundles, setBundles] = useState<ThemeBundle[]>(initialBundles);
  const [carouselSlides, setCarouselSlides] = useState<CarouselSlide[]>(initialCarouselSlides);
  const [settings, setSettings] = useState<WebsiteSettings | null>(initialSettings);
  const [artworks, setArtworks] = useState<PortfolioArtwork[]>(initialArtworks);
  const [commissionPackages, setCommissionPackages] = useState<CommissionPackage[]>(initialCommissionPackages);
  const [commissionQueue, setCommissionQueue] = useState<CommissionQueueEntry[]>(initialCommissionQueue);
  const [commissionSettings, setCommissionSettings] = useState<CommissionSettings>(initialCommissionSettings);
  const [announcements, setAnnouncements] = useState<SiteAnnouncement[]>(initialAnnouncements);
  const [loading, setLoading] = useState(false);
  const [liveToast, setLiveToast] = useState<string | null>(null);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const clearOAuthError = () => setOauthError(null);
  const lastSyncedSessionKeyRef = useRef<string | null>(null);
  const inFlightSyncRef = useRef<Map<string, Promise<UserAccount | null>>>(new Map());

  // Display currency preference persisted to localStorage
  const [currency, setCurrencyState] = useState<SupportedCurrencyCode>(() => {
    try {
      return normalizeCurrencyCode(localStorage.getItem(CURRENCY_STORAGE_KEY));
    } catch {
      return 'USD';
    }
  });

  const setCurrency = useCallback((nextCurrency: SupportedCurrencyCode | string) => {
    const normalized = normalizeCurrencyCode(nextCurrency);
    setCurrencyState(normalized);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const phpExchangeRate = settings?.paymentProviders?.phpExchangeRate;

  const convertUsd = useCallback(
    (usdAmount: number) => convertUsdAmount(usdAmount, currency, phpExchangeRate),
    [currency, phpExchangeRate]
  );

  const formatPrice = useCallback(
    (usdAmount: number, includeCode = false) =>
      formatPriceFromUsd(usdAmount, currency, { includeCode, phpExchangeRate }),
    [currency, phpExchangeRate]
  );

  // Cart state persisted to localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('sleepyshroom_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [appliedDiscount, setAppliedDiscount] = useState<DiscountCode | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [latestOrder, setLatestOrderState] = useState<Order | null>(null);

  const recordLocalRedeemedCode = useCallback((code?: string | null) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return;
    try {
      const raw = localStorage.getItem('sleepyshroom_redeemed_codes');
      const arr = raw ? (JSON.parse(raw) as string[]) : [];
      const next = Array.isArray(arr)
        ? Array.from(new Set([...arr.map(c => String(c).trim().toUpperCase()), cleanCode]))
        : [cleanCode];
      localStorage.setItem('sleepyshroom_redeemed_codes', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLatestOrder = useCallback((ord: Order | null) => {
    setLatestOrderState(ord);
    if (ord?.discountCode) {
      const st = String(ord.paymentStatus || '').toLowerCase();
      if (st === 'paid' || st === 'completed') {
        recordLocalRedeemedCode(ord.discountCode);
      }
    }
  }, [recordLocalRedeemedCode]);

  // User auth state persisted to localStorage
  const [user, setUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem('sleepyshroom_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [cancelledCheckoutToken, setCancelledCheckoutToken] = useState<string | null>(null);
  const clearCancelledCheckoutNotice = () => setCancelledCheckoutToken(null);
  const [paypalReturnOrderId, setPaypalReturnOrderId] = useState<string | null>(null);
  const clearPaypalReturnOrderId = () => setPaypalReturnOrderId(null);
  const isCheckoutReturnRef = useRef(false);

  // Navigation state (SPA routing via hash or internal state)
  const [activeView, setActiveView] = useState<string>('home');
  const [viewParam, setViewParam] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Clear legacy localStorage order caches and handle PayPal redirect query parameters on mount
  useEffect(() => {
    clearLegacyOrderCache();

    const searchParams = new URLSearchParams(window.location.search);
    const checkoutStatus = String(searchParams.get('checkout_status') || '').toLowerCase();
    const orderTokenParam = String(searchParams.get('order') || '').trim();
    const paypalTokenParam = String(searchParams.get('token') || '').trim();

    if (checkoutStatus === 'success' && orderTokenParam) {
      isCheckoutReturnRef.current = true;
      if (paypalTokenParam) {
        setPaypalReturnOrderId(paypalTokenParam);
        try {
          sessionStorage.setItem(
            `sleepyshroom_paypal_return_${orderTokenParam}`,
            paypalTokenParam
          );
        } catch {
          // Ignore storage errors
        }
      }
      const targetHash = `#confirmation/${encodeURIComponent(orderTokenParam)}`;
      try {
        window.history.replaceState(null, '', `${window.location.pathname}${targetHash}`);
      } catch {
        window.location.hash = targetHash;
      }
      setActiveView('confirmation');
      setViewParam(orderTokenParam);
    } else if (checkoutStatus === 'cancelled') {
      isCheckoutReturnRef.current = true;
      setCancelledCheckoutToken(orderTokenParam);
      try {
        window.history.replaceState(null, '', `${window.location.pathname}#checkout`);
      } catch {
        window.location.hash = '#checkout';
      }
      setActiveView('checkout');
      setViewParam(null);
    }

    const handleHashChange = () => {
      let hash = window.location.hash.replace(/^#\/?/, '');
      if (
        hash.startsWith('access_token=') ||
        hash.startsWith('error=') ||
        hash.includes('refresh_token=') ||
        hash.includes('error_description=')
      ) {
        return;
      }

      // If no hash present, inspect path name (e.g. /wallpaper-collections, /collections/digital-stationery, /faq)
      if (!hash) {
        const rawPath = window.location.pathname.replace(/^\//, '').replace(/\/$/, '');
        if (
          rawPath &&
          rawPath !== 'index.html' &&
          !rawPath.startsWith('auth/') &&
          !rawPath.startsWith('api/')
        ) {
          hash = rawPath;
        }
      }

      if (!hash) {
        setActiveView('home');
        setViewParam(null);
        return;
      }

      const parts = hash.split('/');
      let view = (parts[0] || 'home').toLowerCase();
      let param = parts[1] ? decodeURIComponent(parts[1]) : null;

      if (view === 'collection' || view === 'wallpaper-collections') {
        view = 'collections';
      }
      if (view === 'collections' && param?.toLowerCase() === 'wallpaper-collections') {
        param = null;
      }
      if (view === 'collections' && !param && window.location.search) {
        const qs = new URLSearchParams(window.location.search);
        if (!qs.has('checkout_status')) {
          param = window.location.search.slice(1);
        }
      }
      if (view === 'shop') {
        if (param?.toLowerCase() === 'freebies') {
          view = 'collections';
          param = 'free=true';
        } else {
          view = 'home';
          param = null;
        }
      }
      if (view === 'explore') view = 'about';
      if (view === 'services') view = 'commissions';
      if (view === 'faqs') view = 'faq';

      // Unified Policy routing & hash cleanup
      let cleanHash = hash.replace(/^#+/, '');
      if (cleanHash.startsWith('policy')) {
        view = 'policy';
        let sub = cleanHash.replace(/^policy[\/#]*/, '').replace(/^#+/, '').trim().toLowerCase();
        if (sub === 'privacy' || sub === 'privacy-policy') param = 'privacy-policy';
        else if (sub === 'terms' || sub === 'shop-terms' || sub === 'digital-shop-terms' || sub === 'terms-and-conditions' || sub === 'terms-of-service') param = 'digital-shop-terms';
        else if (sub === 'commission' || sub === 'commissions' || sub === 'commission-terms' || sub === 'commission-tos') param = 'commission-terms';
        else if (sub === 'refund' || !sub) param = 'refund';
        else param = sub;

        setActiveView('policy');
        setViewParam(param);
        return;
      }

      if (view === 'privacy' || view === 'privacy-policy') {
        view = 'policy';
        param = 'privacy-policy';
        try {
          window.history.replaceState(null, '', '/#policy/privacy-policy');
        } catch {
          window.location.hash = '#policy/privacy-policy';
        }
      }
      if (view === 'terms' || view === 'terms-of-service' || view === 'shop-terms' || view === 'digital-shop-terms') {
        view = 'policy';
        param = 'digital-shop-terms';
        try {
          window.history.replaceState(null, '', '/#policy/digital-shop-terms');
        } catch {
          window.location.hash = '#policy/digital-shop-terms';
        }
      }
      if (view === 'commission-terms' || view === 'commission-tos') {
        view = 'policy';
        param = 'commission-terms';
        try {
          window.history.replaceState(null, '', '/#policy/commission-terms');
        } catch {
          window.location.hash = '#policy/commission-terms';
        }
      }

      setActiveView(view);
      setViewParam(param);
    };

    if (!isCheckoutReturnRef.current) {
      handleHashChange();
    }
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  const navigateTo = (view: string, param: string | null = null) => {
    if (view === 'shop') {
      if (param?.toLowerCase() === 'freebies') {
        view = 'collections';
        param = 'free=true';
      } else {
        view = 'home';
        param = null;
      }
    }
    if (view === 'privacy' || view === 'privacy-policy') {
      view = 'policy';
      param = 'privacy-policy';
    }
    if (
      view === 'terms' ||
      view === 'terms-of-service' ||
      view === 'shop-terms' ||
      view === 'digital-shop-terms' ||
      view === 'terms-and-conditions'
    ) {
      view = 'policy';
      param = 'digital-shop-terms';
    }
    if (view === 'commission-terms' || view === 'commission-tos') {
      view = 'policy';
      param = 'commission-terms';
    }

    if (view === 'policy') {
      let sub = (param || 'refund').replace(/^#+/, '').trim().toLowerCase();
      if (sub === 'privacy' || sub === 'privacy-policy') sub = 'privacy-policy';
      else if (
        sub === 'terms' ||
        sub === 'shop-terms' ||
        sub === 'digital-shop-terms' ||
        sub === 'terms-and-conditions' ||
        sub === 'terms-of-service'
      )
        sub = 'digital-shop-terms';
      else if (
        sub === 'commission' ||
        sub === 'commissions' ||
        sub === 'commission-terms' ||
        sub === 'commission-tos'
      )
        sub = 'commission-terms';
      else if (sub === 'refund' || !sub) sub = 'refund';

      setActiveView('policy');
      setViewParam(sub);
      const targetHash = `#policy/${encodeURIComponent(sub)}`;
      if (window.location.pathname !== '/' && window.location.pathname !== '') {
        try {
          window.history.pushState(null, '', `/${targetHash}`);
        } catch {
          window.location.hash = targetHash;
        }
      } else {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const normalizedParam =
      view === 'collections' && param?.toLowerCase() === 'wallpaper-collections' ? null : param;

    setActiveView(view);
    setViewParam(normalizedParam);

    // Use clean /wallpaper-collections and /collections/:slug URLs consistently
    if (view === 'collections') {
      let targetPath = '/wallpaper-collections';
      if (normalizedParam && !normalizedParam.includes('=')) {
        targetPath = `/collections/${encodeURIComponent(normalizedParam)}`;
      } else if (normalizedParam && normalizedParam.includes('=')) {
        targetPath = `/wallpaper-collections?${normalizedParam}`;
      }
      try {
        window.history.pushState(null, '', targetPath);
      } catch {
        window.location.hash = normalizedParam
          ? `#wallpaper-collections/${encodeURIComponent(normalizedParam)}`
          : '#wallpaper-collections';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const hash =
      view === 'home' && !normalizedParam
        ? ''
        : normalizedParam
        ? `#${view}/${encodeURIComponent(normalizedParam)}`
        : `#${view}`;
    if (window.location.pathname !== '/' && window.location.pathname !== '') {
      try {
        window.history.pushState(null, '', hash ? `/${hash}` : '/');
      } catch {
        window.location.hash = hash;
      }
    } else if (hash) {
      window.location.hash = hash;
    } else {
      try {
        window.history.pushState(null, '', '/');
      } catch {
        window.location.hash = '';
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sleepyshroom_cart', JSON.stringify(cart));
    } catch (e) {
      console.error(e);
    }
  }, [cart]);

  // Sync user to localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('sleepyshroom_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('sleepyshroom_user');
      }
    } catch (e) {
      console.error(e);
    }
  }, [user]);

  // Apply newly saved settings immediately to storefront footer/checkout state
  const applyUpdatedSettings = (nextSettings: WebsiteSettings) => {
    if (!nextSettings) return;
    setSettings(prev => ({
      ...(prev || initialSettings),
      ...nextSettings,
      stationeryCategoryVisibility:
        nextSettings.stationeryCategoryVisibility ??
        prev?.stationeryCategoryVisibility ??
        initialSettings.stationeryCategoryVisibility,
      searchFilterSettings:
        nextSettings.searchFilterSettings ??
        prev?.searchFilterSettings ??
        initialSettings.searchFilterSettings,
      socialMedia: nextSettings.socialMedia ?? prev?.socialMedia ?? initialSettings.socialMedia,
      paymentProviders: {
        ...(prev?.paymentProviders || initialSettings.paymentProviders),
        ...(nextSettings.paymentProviders || {}),
      },
    }));
  };

  // Fetch initial data
  const refreshData = async () => {
    try {
      const bust = `t=${Date.now()}`;
      const [contentRes, prodsRes, colsRes, bundlesRes, artworksRes, commissionsRes] = await Promise.all([
        fetch(`/api/content?${bust}`, { cache: 'no-store' }),
        fetch(`/api/products?includeDrafts=false&${bust}`, { cache: 'no-store' }),
        fetch(`/api/collections?${bust}`, { cache: 'no-store' }),
        fetch(`/api/bundles?${bust}`, { cache: 'no-store' }),
        fetch(`/api/artworks?${bust}`, { cache: 'no-store' }),
        fetch(`/api/commissions?${bust}`, { cache: 'no-store' }),
      ]);

      const [contentParsed, prodsParsed, colsParsed, bundlesParsed, artworksParsed, commissionsParsed] =
        await Promise.all([
          parseJsonResponse(contentRes),
          parseJsonResponse(prodsRes),
          parseJsonResponse(colsRes),
          parseJsonResponse(bundlesRes),
          parseJsonResponse(artworksRes),
          parseJsonResponse(commissionsRes),
        ]);

      if (contentParsed.ok && contentParsed.isJson && contentParsed.data) {
        if (contentParsed.data.settings) {
          const incoming = contentParsed.data.settings;
          const cleanStoreName =
            !incoming.storeName || /^sleepyshroom$/i.test(incoming.storeName.trim())
              ? 'Cheumeitzii'
              : incoming.storeName;
          const cleanBrandIntro =
            !incoming.brandIntroText || /sleepyshroom is a little digital corner/i.test(incoming.brandIntroText)
              ? initialSettings.brandIntroText
              : incoming.brandIntroText;
          const cleanSeo = incoming.seo
            ? {
                ...incoming.seo,
                siteUrl:
                  !incoming.seo.siteUrl || /sleepyshroom\.vercel\.app/i.test(incoming.seo.siteUrl)
                    ? 'https://cheumeitzii.vercel.app'
                    : incoming.seo.siteUrl,
              }
            : undefined;
          setSettings(prev => ({
            ...(prev || initialSettings),
            ...incoming,
            storeName: cleanStoreName,
            brandIntroText: cleanBrandIntro,
            stationeryCategoryVisibility:
              incoming.stationeryCategoryVisibility ??
              prev?.stationeryCategoryVisibility ??
              initialSettings.stationeryCategoryVisibility,
            searchFilterSettings:
              incoming.searchFilterSettings ??
              prev?.searchFilterSettings ??
              initialSettings.searchFilterSettings,
            ...(cleanSeo ? { seo: cleanSeo } : {}),
            socialMedia:
              incoming.socialMedia ??
              prev?.socialMedia ??
              initialSettings.socialMedia,
          }));
          if (incoming.commissionSettings) {
            setCommissionSettings(prev => ({
              ...prev,
              ...incoming.commissionSettings,
            }));
          }
          if (Array.isArray(incoming.announcements)) {
            setAnnouncements(incoming.announcements);
          }
        }
        if (Array.isArray(contentParsed.data.carouselSlides) && contentParsed.data.carouselSlides.length > 0) {
          setCarouselSlides(contentParsed.data.carouselSlides);
        }
      }
      if (prodsParsed.ok && prodsParsed.isJson && Array.isArray(prodsParsed.data) && prodsParsed.data.length > 0) {
        setProducts(prodsParsed.data);
      }
      if (colsParsed.ok && colsParsed.isJson && Array.isArray(colsParsed.data) && colsParsed.data.length > 0) {
        setCollections(colsParsed.data);
      }
      if (bundlesParsed.ok && bundlesParsed.isJson && Array.isArray(bundlesParsed.data) && bundlesParsed.data.length > 0) {
        setBundles(bundlesParsed.data);
      }
      if (artworksParsed.ok && artworksParsed.isJson && Array.isArray(artworksParsed.data) && artworksParsed.data.length > 0) {
        setArtworks(artworksParsed.data);
      }
      if (commissionsParsed.ok && commissionsParsed.isJson && commissionsParsed.data) {
        if (Array.isArray(commissionsParsed.data.packages) && commissionsParsed.data.packages.length > 0) {
          setCommissionPackages(commissionsParsed.data.packages);
        }
        if (Array.isArray(commissionsParsed.data.queue)) {
          setCommissionQueue(commissionsParsed.data.queue);
        }
        if (commissionsParsed.data.availability) {
          setCommissionSettings(prev => ({
            ...prev,
            ...commissionsParsed.data.availability,
          }));
        }
        if (Array.isArray(commissionsParsed.data.announcements)) {
          setAnnouncements(commissionsParsed.data.announcements);
        }
      }
    } catch {
      // Running statically - initial state is already loaded!
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Cart actions (with bundle/child deduplication so digital buyers are never double-charged)
  const addToCart = (product: Product, quantity = 1, openDrawer = true) => {
    setCart(prev => {
      // Check if an existing bundle in cart already includes this product
      const coveringBundle = prev.find(
        item =>
          item.product.isBundle &&
          Array.isArray(item.product.bundleProductIds) &&
          item.product.bundleProductIds.includes(product.id)
      );
      if (coveringBundle) {
        setLiveToast(`Already included in "${stripRichFormatting(coveringBundle.product.title)}" in your bag!`);
        setTimeout(() => setLiveToast(null), 4000);
        return prev;
      }

      let filtered = prev;
      // If adding a bundle, strip individual child items already covered by that bundle
      if (product.isBundle && Array.isArray(product.bundleProductIds) && product.bundleProductIds.length > 0) {
        const coveredSet = new Set(product.bundleProductIds);
        const removedCount = prev.filter(item => coveredSet.has(item.product.id)).length;
        filtered = prev.filter(item => !coveredSet.has(item.product.id));
        if (removedCount > 0) {
          setLiveToast(`Replaced ${removedCount} overlapping item(s) with the Complete Bundle so you save more!`);
          setTimeout(() => setLiveToast(null), 4500);
        }
      }

      const existing = filtered.find(item => item.product.id === product.id);
      if (existing) {
        // Digital items are single-license per product; keep quantity at 1 to prevent accidental double charging
        return filtered;
      }
      return [...filtered, { product, quantity: Math.max(1, Math.min(1, quantity)) }];
    });
    if (openDrawer) {
      setIsCartOpen(true);
    } else {
      setIsCartOpen(false);
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedDiscount(null);
    setDiscountAmount(0);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = Number(cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0).toFixed(2));

  // Recalculate discount if cart changes
  useEffect(() => {
    if (appliedDiscount) {
      if (subtotal < appliedDiscount.minSpend) {
        setAppliedDiscount(null);
        setDiscountAmount(0);
      } else if (appliedDiscount.type === 'percentage') {
        const disc = (subtotal * appliedDiscount.value) / 100;
        setDiscountAmount(Number(disc.toFixed(2)));
      } else {
        const disc = Math.min(subtotal, appliedDiscount.value);
        setDiscountAmount(Number(disc.toFixed(2)));
      }
    } else {
      setDiscountAmount(0);
    }
  }, [subtotal, appliedDiscount]);

  const applyDiscount = async (code: string) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) {
      return { success: false, message: 'Please enter a promo code.' };
    }

    const validateLocally = () => {
      try {
        const raw = localStorage.getItem('sleepyshroom_redeemed_codes');
        const arr = raw ? (JSON.parse(raw) as string[]) : [];
        if (Array.isArray(arr) && arr.map(c => String(c).toUpperCase()).includes(cleanCode)) {
          return {
            success: false,
            message: `Promo code "${cleanCode}" is single-use and has already been redeemed.`,
          };
        }
      } catch {
        // Ignore storage errors
      }
      const match = initialDiscountCodes.find(
        d => d.code.toUpperCase() === cleanCode && d.active
      );
      if (!match) {
        return { success: false, message: 'Invalid or expired promo code.' };
      }
      if (subtotal < match.minSpend) {
        return {
          success: false,
          message: `Minimum spend of ${formatPrice(match.minSpend, true)} required for ${match.code}.`,
        };
      }
      const rawDisc =
        match.type === 'percentage'
          ? (subtotal * match.value) / 100
          : Math.min(subtotal, match.value);
      const calcDisc = Number(Math.max(0, Math.min(subtotal, rawDisc)).toFixed(2));
      setAppliedDiscount(match);
      setDiscountAmount(calcDisc);
      return {
        success: true,
        message:
          match.type === 'percentage'
            ? `${match.value}% off applied!`
            : `${formatPrice(match.value, true)} off applied!`,
      };
    };

    try {
      const res = await fetch('/api/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          subtotal,
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });
      const parsed = await parseJsonResponse(res);
      if (!parsed.isJson) {
        return validateLocally();
      }
      const data = parsed.data;
      if (parsed.ok && data?.valid) {
        setAppliedDiscount({
          code: data.discountCode,
          type: data.type,
          value: data.value,
          minSpend: Number(data.minSpend ?? 0),
          active: true,
          singleUse: data.singleUse !== false,
        });
        setDiscountAmount(Number(data.discountAmount ?? 0));
        return { success: true, message: data.message || 'Promo code applied!' };
      }
      if (data?.alreadyUsed) {
        if (appliedDiscount?.code?.toUpperCase() === cleanCode) {
          setAppliedDiscount(null);
          setDiscountAmount(0);
        }
        recordLocalRedeemedCode(cleanCode);
      }
      return { success: false, message: data?.message || 'Invalid promo code.' };
    } catch {
      return validateLocally();
    }
  };

  const removeDiscount = () => {
    setAppliedDiscount(null);
    setDiscountAmount(0);
  };

  const total = Number(Math.max(0, subtotal - discountAmount).toFixed(2));

  // Sync authenticated Supabase user (Email/Password or Google) into public.profiles
  const syncSupabaseUser = async (supaUser: SupabaseUser): Promise<UserAccount | null> => {
    const email = supaUser.email?.trim();
    if (!email) return null;

    const meta = supaUser.user_metadata || {};
    const metaName =
      (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta.name === 'string' && meta.name.trim()) ||
      (typeof meta.display_name === 'string' && meta.display_name.trim()) ||
      email.split('@')[0] ||
      'Cozy Friend';
    const avatarUrl =
      (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
      (typeof meta.picture === 'string' && meta.picture.trim()) ||
      undefined;
    const isOwnerEmail =
      email.toLowerCase() === 'shop.sleepyshroom@gmail.com' ||
      email.toLowerCase() === 'angelmusniosida376@gmail.com';
    const provider =
      (typeof supaUser.app_metadata?.provider === 'string' && supaUser.app_metadata.provider) ||
      'email';

    let resolvedName =
      isOwnerEmail && metaName === email.split('@')[0] ? 'Cheumeitzii Owner' : metaName;
    let resolvedRole: 'admin' | 'customer' = isOwnerEmail ? 'admin' : 'customer';
    let resolvedCreatedAt = supaUser.created_at || new Date().toISOString();

    if (supabase) {
      try {
        const { data: existingProfile, error: selectError } = await supabase
          .from('profiles')
          .select('id, email, display_name, role, created_at')
          .eq('id', supaUser.id)
          .maybeSingle();

        if (!selectError && existingProfile) {
          if (typeof existingProfile.display_name === 'string' && existingProfile.display_name.trim()) {
            resolvedName = existingProfile.display_name.trim();
          } else if (metaName) {
            await supabase
              .from('profiles')
              .update({ display_name: metaName })
              .eq('id', supaUser.id);
          }

          if (existingProfile.role === 'admin' || isOwnerEmail) {
            resolvedRole = 'admin';
          }
          if (existingProfile.created_at) {
            resolvedCreatedAt = existingProfile.created_at;
          }
        } else if (!selectError && !existingProfile) {
          const targetRole: 'admin' | 'customer' = isOwnerEmail ? 'admin' : 'customer';
          const { data: upsertedProfile, error: upsertError } = await supabase
            .from('profiles')
            .upsert(
              {
                id: supaUser.id,
                email,
                display_name: resolvedName,
                role: targetRole,
              },
              { onConflict: 'id', ignoreDuplicates: true }
            )
            .select('id, email, display_name, role, created_at')
            .maybeSingle();

          if (!upsertError && upsertedProfile) {
            if (typeof upsertedProfile.display_name === 'string' && upsertedProfile.display_name.trim()) {
              resolvedName = upsertedProfile.display_name.trim();
            }
            if (upsertedProfile.role === 'admin' || isOwnerEmail) {
              resolvedRole = 'admin';
            }
            if (upsertedProfile.created_at) {
              resolvedCreatedAt = upsertedProfile.created_at;
            }
          } else if (upsertError) {
            console.warn('Could not sync public.profiles row:', upsertError.message);
          }
        } else if (selectError) {
          console.warn('Could not read public.profiles row:', selectError.message);
        }
      } catch (err) {
        console.warn('Profile sync warning:', err);
      }
    }

    const syncedUser: UserAccount = {
      id: supaUser.id,
      name: resolvedName,
      email,
      createdAt: resolvedCreatedAt,
      isAdmin: resolvedRole === 'admin',
      role: resolvedRole,
      avatarUrl,
      authProvider: provider,
    };

    setUser(syncedUser);
    return syncedUser;
  };

  // Single-flight deduplication across onAuthStateChange, getSession, and popup callback
  const syncSessionUser = (sessionUser: SupabaseUser, accessToken: string): Promise<UserAccount | null> => {
    const sessionKey = `${sessionUser.id}:${accessToken}`;
    const existingPromise = inFlightSyncRef.current.get(sessionKey);
    if (existingPromise) {
      return existingPromise;
    }
    if (lastSyncedSessionKeyRef.current === sessionKey && user?.id === sessionUser.id) {
      return Promise.resolve(user);
    }

    lastSyncedSessionKeyRef.current = sessionKey;
    setOauthError(null);

    const promise = syncSupabaseUser(sessionUser).finally(() => {
      inFlightSyncRef.current.delete(sessionKey);
    });
    inFlightSyncRef.current.set(sessionKey, promise);
    return promise;
  };

  // Listen to Supabase Auth callbacks & persistent session changes
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const rawHash = window.location.hash.replace(/^#\/?/, '');
    const hashParams = new URLSearchParams(rawHash.includes('=') ? rawHash : '');

    const urlError =
      searchParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error_description') ||
      hashParams.get('error');

    const navigateToAccountClean = () => {
      setActiveView('account');
      setViewParam(null);
      try {
        window.history.replaceState(null, '', `${window.location.pathname}#account`);
      } catch {
        window.location.hash = '#account';
      }
    };

    if (urlError) {
      const readable = urlError.replace(/\+/g, ' ');
      setOauthError(readable);
      navigateToAccountClean();
    }

    const hadAuthCallbackParams =
      searchParams.has('code') ||
      searchParams.get('type') === 'signup' ||
      searchParams.get('type') === 'email' ||
      searchParams.get('type') === 'recovery' ||
      rawHash.startsWith('access_token=') ||
      rawHash.includes('refresh_token=');

    if (!supabase) {
      setUser(null);
      return;
    }

    const client = supabase;
    let isMounted = true;
    let handledPostAuthRedirect = false;

    const completePostAuthNavigation = (isSignInEvent: boolean) => {
      if (handledPostAuthRedirect) return;

      let shouldOpenAccount = false;
      try {
        shouldOpenAccount = sessionStorage.getItem('sleepyshroom_post_auth_view') === 'account';
        sessionStorage.removeItem('sleepyshroom_post_auth_view');
      } catch {
        // Ignore storage errors
      }

      const currentSearch = new URLSearchParams(window.location.search);
      const currentHash = window.location.hash.replace(/^#\/?/, '');
      const hasUrlTokens =
        currentSearch.has('code') ||
        currentSearch.has('state') ||
        currentHash.startsWith('access_token=') ||
        currentHash.includes('refresh_token=');

      if (isCheckoutReturnRef.current && !hadAuthCallbackParams && !hasUrlTokens) {
        return;
      }

      if (shouldOpenAccount || hadAuthCallbackParams || hasUrlTokens || isSignInEvent) {
        handledPostAuthRedirect = true;
        navigateToAccountClean();
      }
    };

    const handleSessionDetected = (sessionUser: SupabaseUser, accessToken: string, isSignInEvent: boolean) => {
      void syncSessionUser(sessionUser, accessToken).then(() => {
        if (isMounted) {
          completePostAuthNavigation(isSignInEvent);
        }
      });
    };

    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;

      if (event === 'SIGNED_OUT') {
        lastSyncedSessionKeyRef.current = null;
        handledPostAuthRedirect = false;
        setUser(null);
        return;
      }

      if (session?.user) {
        handleSessionDetected(session.user, session.access_token || '', event === 'SIGNED_IN');
      } else if (event === 'INITIAL_SESSION') {
        const hasImplicitTokens =
          Boolean(hashParams.get('access_token') && hashParams.get('refresh_token'));
        if (!hasImplicitTokens && !searchParams.has('code')) {
          setUser(null);
        }
      }
    });

    const hydrateAuthSession = async () => {
      try {
        const initRes = await client.auth.initialize();
        if (!isMounted) return;

        // Recover implicit-grant hash fragments if Supabase returned tokens instead of a PKCE ?code=
        const implicitAccessToken = hashParams.get('access_token');
        const implicitRefreshToken = hashParams.get('refresh_token');
        if (implicitAccessToken && implicitRefreshToken) {
          const { data: implicitData, error: implicitErr } = await client.auth.setSession({
            access_token: implicitAccessToken,
            refresh_token: implicitRefreshToken,
          });
          if (!isMounted) return;
          if (implicitData.session?.user) {
            await syncSessionUser(implicitData.session.user, implicitData.session.access_token || '');
            if (isMounted) {
              completePostAuthNavigation(true);
            }
            return;
          }
          if (implicitErr && !urlError) {
            setOauthError(implicitErr.message || 'Unable to verify Google authentication session.');
            navigateToAccountClean();
            return;
          }
        }

        if (initRes?.error && !urlError) {
          setOauthError(initRes.error.message || 'Unable to complete authentication.');
          if (hadAuthCallbackParams) {
            navigateToAccountClean();
          }
          setUser(null);
          return;
        }

        const { data, error } = await client.auth.getSession();
        if (!isMounted) return;

        if (error && !urlError) {
          setOauthError(error.message || 'Unable to verify authentication session.');
          if (hadAuthCallbackParams) {
            navigateToAccountClean();
          }
          return;
        }

        if (data.session?.user) {
          await syncSessionUser(data.session.user, data.session.access_token || '');
          if (isMounted) {
            completePostAuthNavigation(false);
          }
          return;
        }

        // If ?code= was returned from OAuth/email verification but no PKCE verifier existed in storage
        if (searchParams.has('code') && !urlError) {
          setOauthError(
            'Your sign-in verification session expired or browser storage was cleared. Please try signing in with Google again.'
          );
          navigateToAccountClean();
          setUser(null);
          return;
        }

        if (!urlError) {
          setUser(null);
        }
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Auth initialization error:', err);
        if (!urlError && hadAuthCallbackParams) {
          setOauthError(err?.message || 'Unable to complete sign-in.');
          navigateToAccountClean();
        }
      }
    };

    void hydrateAuthSession();

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Email & Password Sign Up via Supabase Auth
  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    setOauthError(null);

    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error:
          'Authentication requires Supabase configuration (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
      };
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      return { success: false, error: 'Please enter your name.' };
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: trimmedName,
            name: trimmedName,
            display_name: trimmedName,
          },
        },
      });

      if (error) {
        console.error('Supabase signUp error:', error);
        const msg = error.message || 'Could not create your account.';
        const lower = msg.toLowerCase();

        if (error.code === 'user_already_exists' || lower.includes('already registered')) {
          return {
            success: false,
            error: 'An account with this email already exists. Please sign in instead.',
          };
        }
        if (error.code === 'over_email_send_rate_limit' || error.status === 429) {
          return {
            success: false,
            error: 'Too many verification emails were requested. Please wait a few minutes and try again.',
          };
        }
        return { success: false, error: msg };
      }

      // Supabase returns identities: [] when signing up with an already-existing confirmed email
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          success: false,
          error:
            'An account with this email already exists. Please switch to Sign In or use Continue with Google.',
        };
      }

      if (data.session && data.user) {
        await syncSupabaseUser(data.user);
        navigateTo('account');
        return { success: true };
      }

      if (data.user && !data.session) {
        return {
          success: true,
          needsEmailVerification: true,
          pendingEmail: trimmedEmail,
        };
      }

      return { success: false, error: 'Could not complete registration. Please try again.' };
    } catch (err: any) {
      console.error('Unexpected signUp error:', err);
      return {
        success: false,
        error: err?.message || 'An unexpected error occurred during registration.',
      };
    }
  };

  // Email & Password Login via Supabase Auth
  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    setOauthError(null);

    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error:
          'Authentication requires Supabase configuration (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
      };
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (!password) {
      return { success: false, error: 'Please enter your password.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        console.error('Supabase signInWithPassword error:', error);
        const msg = error.message || 'Sign in failed.';
        const lower = msg.toLowerCase();

        if (error.code === 'email_not_confirmed' || lower.includes('email not confirmed')) {
          return {
            success: false,
            needsEmailVerification: true,
            pendingEmail: trimmedEmail,
            error:
              'Please verify your email before signing in. Check your inbox for the confirmation link or resend it below.',
          };
        }
        if (error.code === 'invalid_credentials' || lower.includes('invalid login credentials')) {
          return {
            success: false,
            error:
              'Invalid email or password. If you signed up using Google, click "Continue with Google" below.',
          };
        }
        return { success: false, error: msg };
      }

      if (data.session && data.user) {
        await syncSupabaseUser(data.user);
        navigateTo('account');
        return { success: true };
      }

      return { success: false, error: 'Unable to establish a sign-in session.' };
    } catch (err: any) {
      console.error('Unexpected signInWithPassword error:', err);
      return {
        success: false,
        error: err?.message || 'An unexpected error occurred during sign in.',
      };
    }
  };

  const resendVerificationEmail = async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Supabase authentication is not configured.',
      };
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return { success: false, error: 'Please enter your email address.' };
    }

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: trimmedEmail,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) {
        return { success: false, error: error.message || 'Could not resend verification email.' };
      }
      return { success: true, pendingEmail: trimmedEmail };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not resend verification email.' };
    }
  };

  const sendPasswordResetEmail = async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Supabase authentication is not configured.',
      };
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      return { success: false, error: 'Please enter your email address above first.' };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: window.location.origin,
      });
      if (error) {
        return { success: false, error: error.message || 'Could not send reset email.' };
      }
      return { success: true, pendingEmail: trimmedEmail };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not send reset email.' };
    }
  };

  // Google OAuth 2.0 via Supabase Auth
  const signInWithGoogle = async (): Promise<GoogleSignInResult> => {
    setOauthError(null);

    if (!isSupabaseConfigured || !supabase) {
      const msg =
        'Google Sign-In requires Supabase client configuration. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
      setOauthError(msg);
      return { success: false, error: msg };
    }

    const client = supabase;

    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      inIframe = true;
    }

    try {
      try {
        sessionStorage.setItem('sleepyshroom_post_auth_view', 'account');
      } catch {
        // Ignore storage errors
      }

      // Embedded iframe context (e.g., AI Studio preview): Google forbids rendering inside iframes (X-Frame-Options: DENY).
      // Open a popup directly from the click gesture -> navigate directly to Supabase/Google auth URL -> receive callback via postMessage.
      if (inIframe) {
        const width = 520;
        const height = 660;
        const screenLeft = typeof window.screenLeft === 'number' ? window.screenLeft : window.screenX || 0;
        const screenTop = typeof window.screenTop === 'number' ? window.screenTop : window.screenY || 0;
        const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 1000;
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 800;
        const left = Math.max(0, Math.round(screenLeft + (viewportWidth - width) / 2));
        const top = Math.max(0, Math.round(screenTop + (viewportHeight - height) / 2));

        const popup = window.open(
          'about:blank',
          'sleepyshroom_google_oauth',
          `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
        );

        if (!popup) {
          try {
            sessionStorage.removeItem('sleepyshroom_post_auth_view');
          } catch {
            // Ignore
          }
          const msg =
            'Your browser blocked the Google Sign-In popup. Please allow popups for this site and click "Continue with Google" again.';
          setOauthError(msg);
          return { success: false, error: msg };
        }

        try {
          popup.document.write(
            '<!doctype html><html><head><title>Connecting to Google...</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FFFCF7;color:#292929;font-family:system-ui,sans-serif;"><p style="font-size:14px;font-weight:600;">Connecting to Google...</p></body></html>'
          );
          popup.document.close();
        } catch {
          // Ignore popup document restrictions
        }

        const callbackUrl = `${window.location.origin}/auth/callback`;
        const { data, error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: callbackUrl,
            skipBrowserRedirect: true,
            queryParams: {
              prompt: 'select_account',
            },
          },
        });

        if (error || !data?.url) {
          try {
            popup.close();
          } catch {
            // Ignore
          }
          try {
            sessionStorage.removeItem('sleepyshroom_post_auth_view');
          } catch {
            // Ignore
          }
          const msg = error?.message || 'Unable to start Google Sign-In.';
          setOauthError(msg);
          return { success: false, error: msg };
        }

        return await new Promise<GoogleSignInResult>(resolve => {
          let settled = false;
          let closePollId: number | null = null;
          let graceTimerId: number | null = null;
          let ceilingTimerId: number | null = null;

          const cleanup = () => {
            window.removeEventListener('message', handlePopupMessage);
            if (closePollId !== null) window.clearInterval(closePollId);
            if (graceTimerId !== null) window.clearTimeout(graceTimerId);
            if (ceilingTimerId !== null) window.clearTimeout(ceilingTimerId);
          };

          const finish = (res: GoogleSignInResult) => {
            if (settled) return;
            settled = true;
            cleanup();
            try {
              sessionStorage.removeItem('sleepyshroom_post_auth_view');
            } catch {
              // Ignore
            }
            resolve(res);
          };

          const handlePopupMessage = (event: MessageEvent) => {
            if (event.data?.type !== 'SLEEPYSHROOM_OAUTH_CALLBACK') {
              return;
            }
            const isTrustedSource =
              event.source === popup ||
              event.origin === window.location.origin ||
              event.origin.endsWith('.run.app') ||
              event.origin.includes('localhost');
            if (!isTrustedSource) {
              return;
            }

            cleanup();
            try {
              if (!popup.closed) popup.close();
            } catch {
              // Ignore
            }

            void (async () => {
              try {
                const rawSearch = typeof event.data.search === 'string' ? event.data.search : '';
                const rawHash = typeof event.data.hash === 'string' ? event.data.hash.replace(/^#\/?/, '') : '';
                const cbSearch = new URLSearchParams(rawSearch);
                const cbHash = new URLSearchParams(rawHash.includes('=') ? rawHash : '');

                const cbError =
                  cbSearch.get('error_description') ||
                  cbSearch.get('error') ||
                  cbHash.get('error_description') ||
                  cbHash.get('error');
                if (cbError) {
                  const readable = cbError.replace(/\+/g, ' ');
                  setOauthError(readable);
                  finish({ success: false, error: readable });
                  return;
                }

                const code = cbSearch.get('code');
                const flowId = cbSearch.get('flow_id') || undefined;
                if (code) {
                  const { data: exchangeData, error: exchangeError } =
                    await client.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
                  if (exchangeError) {
                    const msg = exchangeError.message || 'Unable to verify Google login session.';
                    setOauthError(msg);
                    finish({ success: false, error: msg });
                    return;
                  }
                  if (exchangeData?.session?.user) {
                    await syncSessionUser(
                      exchangeData.session.user,
                      exchangeData.session.access_token || ''
                    );
                    navigateTo('account');
                    finish({ success: true, completedInPopup: true });
                    return;
                  }
                }

                const accessToken = cbHash.get('access_token');
                const refreshToken = cbHash.get('refresh_token');
                if (accessToken && refreshToken) {
                  const { data: sessionData, error: sessionErr } = await client.auth.setSession({
                    access_token: accessToken,
                    refresh_token: refreshToken,
                  });
                  if (sessionErr) {
                    const msg = sessionErr.message || 'Unable to establish Google login session.';
                    setOauthError(msg);
                    finish({ success: false, error: msg });
                    return;
                  }
                  if (sessionData?.session?.user) {
                    await syncSessionUser(
                      sessionData.session.user,
                      sessionData.session.access_token || ''
                    );
                    navigateTo('account');
                    finish({ success: true, completedInPopup: true });
                    return;
                  }
                }

                const fallbackMsg =
                  'Google sign-in returned without credentials. Please ensure this site URL is allowlisted in Supabase Redirect URLs.';
                setOauthError(fallbackMsg);
                finish({ success: false, error: fallbackMsg });
              } catch (callbackErr: any) {
                const msg = callbackErr?.message || 'An error occurred while completing Google Sign-In.';
                setOauthError(msg);
                finish({ success: false, error: msg });
              }
            })();
          };

          window.addEventListener('message', handlePopupMessage);

          closePollId = window.setInterval(() => {
            try {
              if (popup.closed && graceTimerId === null) {
                graceTimerId = window.setTimeout(() => {
                  finish({ success: false, cancelled: true });
                }, 1200);
              }
            } catch {
              // Ignore cross-origin window.closed checks if blocked transiently
            }
          }, 400);

          ceilingTimerId = window.setTimeout(() => {
            finish({
              success: false,
              error: 'Google Sign-In timed out. Please try again.',
            });
          }, 180000);

          popup.location.replace(data.url);
        });
      }

      // Standard top-level browser redirect flow (e.g., deployed Vercel website)
      const { data, error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        try {
          sessionStorage.removeItem('sleepyshroom_post_auth_view');
        } catch {
          // Ignore
        }
        const msg = error.message || 'Unable to start Google Sign-In.';
        setOauthError(msg);
        return { success: false, error: msg };
      }

      if (!data?.url) {
        const msg = 'No Google authentication redirect URL was returned.';
        setOauthError(msg);
        return { success: false, error: msg };
      }

      return { success: true };
    } catch (err: any) {
      try {
        sessionStorage.removeItem('sleepyshroom_post_auth_view');
      } catch {
        // Ignore
      }
      const msg = err?.message || 'An error occurred while connecting to Google.';
      setOauthError(msg);
      return { success: false, error: msg };
    }
  };

  const logout = async () => {
    lastSyncedSessionKeyRef.current = null;
    inFlightSyncRef.current.clear();
    setUser(null);
    setOauthError(null);
    try {
      localStorage.removeItem('sleepyshroom_user');
    } catch {
      // Ignore
    }
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Supabase sign-out error:', err);
      }
    }
  };

  const downloadFreebie = async (product: Product) => {
    if (!product.isFree && Number(product.price) > 0) {
      return;
    }
    try {
      // 1. Download real wallpaper / archive file directly for genuinely free items
      const imageSrc =
        product.downloadUrl ||
        product.images[0] ||
        `/wallpapers/${product.downloadFileName.replace(/\.zip$/i, '.jpg')}`;
      await downloadWallpaperFile(imageSrc, product.downloadFileName);

      // 2. Notify backend if available (non-blocking)
      fetch(`/api/free-download/${product.id}`).catch(() => {});

      // 3. Optimistically update local download count and live activity indicator
      setProducts(prev => prev.map(p => {
        if (p.id === product.id) {
          return {
            ...p,
            downloadCount: (p.downloadCount || 0) + 1,
            recentDownloadTime: 'just now',
          };
        }
        return p;
      }));

      // 4. Show live notification toast
      setLiveToast(`🎉 Freebie downloaded! "${stripRichFormatting(product.title)}" has started downloading.`);
      setTimeout(() => setLiveToast(null), 5000);
    } catch (e) {
      console.error('Freebie download error:', e);
    }
  };

  // Periodic gentle live social proof simulation
  useEffect(() => {
    const liveEvents = [
      { text: 'Someone in Kyoto just downloaded Little Clover Nap · 1m ago', prodId: 'prod-free-1' },
      { text: 'Someone in Seattle purchased Sleepy Garden Sanctuary · 3m ago', prodId: 'prod-desktop-1' },
      { text: 'Someone in London downloaded Acorn Lantern Lullaby · just now', prodId: 'prod-free-2' },
      { text: 'Someone in Melbourne purchased Midnight Firefly Forest · 2m ago', prodId: 'prod-mobile-1' },
      { text: 'Someone in Portland purchased Mushroom Dreams Slumber · 4m ago', prodId: 'prod-desktop-3' },
    ];

    let index = 0;
    const interval = setInterval(() => {
      // Gently update recentDownloadTime and increment count on product to show live proof
      const event = liveEvents[index % liveEvents.length];
      index++;

      setProducts(prev => prev.map(p => {
        if (p.id === event.prodId) {
          return {
            ...p,
            downloadCount: (p.downloadCount || 0) + 1,
            recentDownloadTime: 'just now',
          };
        }
        return p;
      }));

      // Subtle live toast for visitors
      setLiveToast(event.text);
      setTimeout(() => setLiveToast(null), 4500);
    }, 24000);

    return () => clearInterval(interval);
  }, []);

  return (
    <ShopContext.Provider
      value={{
        products,
        collections,
        bundles,
        carouselSlides,
        settings,
        loading,
        cart,
        cartCount,
        subtotal,
        discount: discountAmount,
        appliedDiscount,
        total,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        applyDiscount,
        removeDiscount,
        user,
        signInWithEmail,
        signUpWithEmail,
        resendVerificationEmail,
        sendPasswordResetEmail,
        signInWithGoogle,
        logout,
        oauthError,
        clearOAuthError,
        activeView,
        viewParam,
        navigateTo,
        refreshData,
        applyUpdatedSettings,
        latestOrder,
        setLatestOrder,
        searchQuery,
        setSearchQuery,
        downloadFreebie,
        liveToast,
        setLiveToast,
        cancelledCheckoutToken,
        clearCancelledCheckoutNotice,
        paypalReturnOrderId,
        clearPaypalReturnOrderId,
        artworks,
        commissionPackages,
        commissionQueue,
        commissionSettings,
        announcements,
        currency,
        setCurrency,
        convertUsd,
        formatPrice,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};
