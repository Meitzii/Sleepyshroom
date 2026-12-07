import React, { useState, useRef, useEffect } from 'react';
import { Menu, Search, ShoppingBag, User, X, ArrowRight, Palette } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { CheumeitziiLogoIcon } from './common/Icons.tsx';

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
    artworks,
    user,
  } = useShop();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = searchInput.toLowerCase().trim();

  const searchResults =
    normalizedQuery.length > 1
      ? products
          .filter((p) => {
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

  const artworkMatches =
    normalizedQuery.length > 1
      ? artworks
          .filter(
            (art) =>
              art.title.toLowerCase().includes(normalizedQuery) ||
              art.caption.toLowerCase().includes(normalizedQuery) ||
              art.category.toLowerCase().includes(normalizedQuery) ||
              art.collectionName.toLowerCase().includes(normalizedQuery) ||
              art.medium.toLowerCase().includes(normalizedQuery)
          )
          .slice(0, 2)
      : [];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFocused(false);
        setSearchOpen(false);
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

  const navItems: { id: string; label: string; isActive: boolean }[] = [
    { id: 'home', label: 'Home', isActive: activeView === 'home' },
    { id: 'explore', label: 'Explore', isActive: activeView === 'explore' },
    {
      id: 'shop',
      label: 'Shop',
      isActive: activeView === 'shop' || activeView === 'collections' || activeView === 'product',
    },
    {
      id: 'commissions',
      label: 'Commissions',
      isActive: activeView === 'commissions' || activeView === 'commission-terms',
    },
    { id: 'about', label: 'About', isActive: activeView === 'about' },
  ];

  return (
    <header
      ref={searchContainerRef}
      className="sticky top-0 z-40 bg-[#FFFDFB]/94 backdrop-blur-md border-b border-[#EAE1DA] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Mobile Menu Trigger + Cheumeitzii Studio Mark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="md:hidden p-2 -ml-2 rounded-xl text-[#26201F] hover:bg-[#FAF5F0] transition-colors focus-visible:ring-2 focus-visible:ring-[#B04E45] cursor-pointer"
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
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-section-serif italic font-semibold text-[25px] sm:text-[28px] text-[#26201F] tracking-[-0.02em] leading-none whitespace-nowrap">
                Cheumeitzii
              </span>
              <span className="hidden lg:inline-block font-signature text-base text-[#B04E45] leading-none">
                by Mei ♡
              </span>
            </div>
          </button>
        </div>

        {/* Zone 2: Minimal Single-Line Navigation */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-2 lg:gap-5">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`px-2.5 py-2 text-[13px] font-semibold tracking-wide transition-colors cursor-pointer relative whitespace-nowrap ${
                item.isActive
                  ? 'text-[#B04E45]'
                  : 'text-[#5C5350] hover:text-[#26201F]'
              }`}
            >
              <span>{item.label}</span>
              {item.isActive && (
                <span className="absolute left-2.5 right-2.5 bottom-0.5 h-[2px] rounded-full bg-[#B04E45]" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Compact Search, Account & Cart */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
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
                placeholder="Search wallpapers, illustrations, printables, stationery, or artworks..."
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
                          <img
                            src={prod.images[0]}
                            alt={prod.title}
                            className="w-10 h-10 object-cover rounded-lg shrink-0 border border-[#EAE6E1]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#242120] truncate group-hover:text-[#A64B3C]">
                              {prod.title}
                            </p>
                            <p className="text-[11px] text-[#6E6863] truncate">
                              <span>{prod.theme}</span> ·{' '}
                              <span className="font-semibold text-[#A64B3C] tabular-nums">
                                {prod.isFree || prod.price === 0 ? 'FREE' : `$${prod.price.toFixed(2)}`}
                              </span>
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#6E6863] group-hover:text-[#A64B3C] group-hover:translate-x-0.5 transition-all" />
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {artworkMatches.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6E6863] border-y border-[#F2EFEA] mt-1">
                      Portfolio Artworks
                    </div>
                    <div className="py-1">
                      {artworkMatches.map((art) => (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => {
                            setIsFocused(false);
                            setSearchInput('');
                            setSearchOpen(false);
                            navigateTo('explore');
                          }}
                          className="w-full flex items-center gap-3 p-2 text-left rounded-xl hover:bg-[#F6F4F1] transition-colors group cursor-pointer"
                        >
                          <img
                            src={art.imageUrl}
                            alt={art.title}
                            className="w-10 h-10 object-cover rounded-lg shrink-0 border border-[#EAE6E1]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#242120] truncate group-hover:text-[#A64B3C]">
                              {art.title}
                            </p>
                            <p className="text-[11px] text-[#6E6863] truncate flex items-center gap-1">
                              <Palette className="w-3 h-3 text-[#A64B3C]" />
                              <span>Portfolio Gallery</span>
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#6E6863] group-hover:text-[#A64B3C]" />
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {searchResults.length > 0 || artworkMatches.length > 0 ? (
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
