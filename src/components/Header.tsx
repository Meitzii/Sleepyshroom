import React, { useState, useRef, useEffect } from 'react';
import { Menu, Search, ShoppingBag, User, X, ArrowRight, Globe, ChevronDown, Check } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { CheumeitziiLogoIcon } from './common/Icons.tsx';
import { OptimizedImage } from './common/OptimizedImage.tsx';
import { SUPPORTED_CURRENCIES } from '../utils/currency.ts';
import { isStationeryProductHiddenByCategory } from '../data/stationeryCatalog.ts';

interface HeaderProps {
  onOpenMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMenu }) => {
  const {
    cartCount,
    setIsCartOpen,
    navigateTo,
    activeView,
    products,
    settings,
    user,
    currency,
    setCurrency,
    formatPrice,
  } = useShop();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const currencyMenuRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = searchInput.toLowerCase().trim();

  const searchResults =
    normalizedQuery.length > 1
      ? products
          .filter((p) => {
            if (isStationeryProductHiddenByCategory(p, settings?.stationeryCategoryVisibility)) {
              return false;
            }
            return (
              p.title.toLowerCase().includes(normalizedQuery) ||
              p.theme.toLowerCase().includes(normalizedQuery) ||
              p.collection.toLowerCase().includes(normalizedQuery) ||
              String(p.category || '').toLowerCase().includes(normalizedQuery) ||
              String(p.productType || '').toLowerCase().includes(normalizedQuery) ||
              p.deviceTypes.some((d) => d.toLowerCase().includes(normalizedQuery))
            );
          })
          .slice(0, 4)
      : [];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setIsFocused(false);
        setSearchOpen(false);
      }
      if (currencyMenuRef.current && !currencyMenuRef.current.contains(target)) {
        setCurrencyOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFocused(false);
        setSearchOpen(false);
        setCurrencyOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectProduct = (slug: string) => {
    setIsFocused(false);
    setSearchInput('');
    setSearchOpen(false);
    navigateTo('product', slug);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setIsFocused(false);
      setSearchOpen(false);
      navigateTo('collections', `search=${encodeURIComponent(searchInput.trim())}`);
    }
  };

  return (
    <header
      ref={searchContainerRef}
      className="sticky top-0 z-40 bg-[#FFFDFB]/94 backdrop-blur-md border-b border-[#EAE1DA] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Navigation Menu Drawer Trigger + Cheumeitzii Studio Mark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 rounded-xl text-[#26201F] hover:bg-[#FAF5F0] transition-colors focus-visible:ring-2 focus-visible:ring-[#B04E45] cursor-pointer"
          >
            <Menu className="w-5 h-5 stroke-[1.75]" />
          </button>

          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="group flex items-center gap-2.5 text-left transition-transform active:scale-98 cursor-pointer shrink-0"
          >
            <CheumeitziiLogoIcon
              size={32}
              className="transition-transform duration-300 group-hover:-rotate-6 shrink-0"
            />
            <span className="font-section-serif italic font-semibold text-[24px] sm:text-[27px] text-[#26201F] tracking-[-0.02em] leading-none whitespace-nowrap">
              Welcome!
            </span>
          </button>
        </div>

        {/* Zone 3: Currency Switcher, Search, Account & Cart */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div ref={currencyMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setCurrencyOpen((prev) => !prev)}
              aria-label={`Change display currency (currently ${currency})`}
              aria-expanded={currencyOpen}
              aria-haspopup="listbox"
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#B04E45] ${
                currencyOpen
                  ? 'bg-[#FDF1EE] border-[#E7C6BF] text-[#B04E45]'
                  : 'bg-[#FAF5F0] border-[#EAE1DA] text-[#26201F] hover:border-[#D8C9BE]'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-[#7A6F6B] shrink-0" />
              <span className="tabular-nums">{currency}</span>
              <ChevronDown
                className={`w-3 h-3 text-[#7A6F6B] transition-transform duration-150 ${
                  currencyOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {currencyOpen && (
              <div
                role="listbox"
                aria-label="Select display currency"
                className="absolute right-0 mt-2 w-60 max-h-80 overflow-y-auto bg-[#FFFDFB] rounded-2xl shadow-lg border border-[#EAE1DA] p-1.5 z-50"
              >
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7A6F6B] border-b border-[#F4ECE5]">
                  Display Currency
                </div>
                <div className="py-1 space-y-0.5">
                  {SUPPORTED_CURRENCIES.map((opt) => {
                    const selected = opt.code === currency;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setCurrency(opt.code);
                          setCurrencyOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#FDF1EE] text-[#B04E45] font-semibold'
                            : 'text-[#26201F] hover:bg-[#FAF5F0] font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-7 font-bold tabular-nums shrink-0">{opt.code}</span>
                          <span className="text-[#7A6F6B] truncate">
                            {opt.symbol} · {opt.name}
                          </span>
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#B04E45] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setCurrencyOpen(false);
              setSearchOpen((prev) => !prev);
              setIsFocused(true);
            }}
            aria-label="Toggle search"
            aria-expanded={searchOpen}
            className={`p-2.5 rounded-xl transition-colors focus-visible:ring-2 focus-visible:ring-[#B04E45] cursor-pointer ${
              searchOpen
                ? 'bg-[#FDF1EE] text-[#B04E45]'
                : 'text-[#26201F] hover:bg-[#FAF5F0]'
            }`}
          >
            <Search className="w-[18px] h-[18px] stroke-[1.75]" />
          </button>

          <button
            type="button"
            onClick={() => navigateTo('account')}
            aria-label={user ? `Account (${user.name})` : 'Sign in or view account'}
            className={`relative p-2.5 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-[#A64B3C] cursor-pointer ${
              activeView === 'account' || activeView === 'admin'
                ? 'bg-[#F6F4F1] text-[#A64B3C]'
                : 'text-[#242120] hover:bg-[#F6F4F1]'
            }`}
          >
            <User className="w-[18px] h-[18px] stroke-[1.75]" />
            {user && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-600 border border-white"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label="View shopping cart"
            className="relative p-2.5 -mr-1.5 rounded-lg text-[#242120] hover:bg-[#F6F4F1] transition-colors focus-visible:ring-2 focus-visible:ring-[#A64B3C] cursor-pointer"
          >
            <ShoppingBag className="w-[18px] h-[18px] stroke-[1.75]" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[17px] h-[17px] px-1 bg-[#A64B3C] text-[#FFFFFF] text-[10px] font-bold tabular-nums rounded-full">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar & Autocomplete */}
      {searchOpen && (
        <div className="border-t border-[#EAE6E1] bg-[#FFFFFF] px-4 sm:px-6 lg:px-8 py-3">
          <div className="max-w-xl mx-auto relative">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#6E6863] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search wallpapers, stationery, or digital bundles..."
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setIsFocused(true);
                }}
                onFocus={() => setIsFocused(true)}
                autoFocus
                className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-[#F6F4F1] border border-[#EAE6E1] rounded-xl text-[#242120] font-medium placeholder-[#6E6863] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF] transition-all"
              />
              <button
                type="button"
                onClick={() => {
                  if (searchInput) {
                    setSearchInput('');
                  } else {
                    setSearchOpen(false);
                    setIsFocused(false);
                  }
                }}
                aria-label={searchInput ? 'Clear search text' : 'Close search bar'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6E6863] hover:text-[#242120] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            {isFocused && normalizedQuery.length > 1 && (
              <div className="mt-2 w-full bg-[#FFFFFF] rounded-2xl shadow-lg border border-[#EAE6E1] p-2 z-50 overflow-hidden">
                {searchResults.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6E6863] border-b border-[#F2EFEA]">
                      Digital Shop
                    </div>
                    <div className="py-1">
                      {searchResults.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => handleSelectProduct(prod.slug)}
                          className="w-full flex items-center gap-3 p-2 text-left rounded-xl hover:bg-[#F6F4F1] transition-colors group cursor-pointer"
                        >
                          <OptimizedImage
                            src={prod.images[0]}
                            alt={prod.title}
                            variant="thumb"
                            loading="eager"
                            width={40}
                            height={40}
                            className="w-10 h-10 object-cover rounded-lg shrink-0 border border-[#EAE6E1]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#242120] truncate group-hover:text-[#A64B3C]">
                              {prod.title}
                            </p>
                            <p className="text-[11px] text-[#6E6863] truncate">
                              <span>{prod.theme}</span> ·{' '}
                              <span className="font-semibold text-[#A64B3C] tabular-nums">
                                {prod.isFree || prod.price === 0 ? 'FREE' : formatPrice(prod.price)}
                              </span>
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#6E6863] group-hover:text-[#A64B3C] group-hover:translate-x-0.5 transition-all" />
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {searchResults.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full mt-1 pt-2 pb-1 border-t border-[#F2EFEA] text-center text-xs font-semibold text-[#A64B3C] hover:underline cursor-pointer"
                  >
                    Search all Shop items for &ldquo;{searchInput}&rdquo;
                  </button>
                ) : (
                  <div className="py-6 px-4 text-center">
                    <p className="text-xs font-semibold text-[#242120]">No matching items found</p>
                    <p className="text-[11px] text-[#6E6863] mt-1">
                      Try searching &ldquo;chibi&rdquo;, &ldquo;clover&rdquo;, &ldquo;stationery&rdquo;, &ldquo;desktop&rdquo;, or &ldquo;printable&rdquo;
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
