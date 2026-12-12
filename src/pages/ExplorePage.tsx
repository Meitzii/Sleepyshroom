import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  X,
  ArrowRight,
  ExternalLink,
  Maximize2,
  BookOpen,
  Search,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { SocialPlatformIcon } from '../components/common/Icons.tsx';
import { ProtectedArtworkPreview } from '../components/common/ProtectedArtworkPreview.tsx';
import { OptimizedImage } from '../components/common/OptimizedImage.tsx';
import { getVisibleSocialPlatforms } from '../utils/socialMedia.ts';
import { resolveSearchFilterSettings } from '../utils/searchFiltersConfig.ts';
import type { ArtworkCategory, PortfolioArtwork } from '../types/index.ts';

const ARTWORK_FILTERS: { id: ArtworkCategory; label: string }[] = [
  { id: 'all', label: 'All Works' },
  { id: 'featured', label: 'Featured' },
  { id: 'digital-illustration', label: 'Digital Illustrations' },
  { id: 'character-illustration', label: 'Character Art' },
  { id: 'chibi', label: 'Chibi' },
  { id: 'themed-gallery', label: 'Themed Galleries' },
];

export const ExplorePage: React.FC = () => {
  const { artworks, settings, navigateTo, viewParam } = useShop();
  const [selectedCategory, setSelectedCategory] = useState<ArtworkCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lightboxArtwork, setLightboxArtwork] = useState<PortfolioArtwork | null>(null);

  const visibleSocials = getVisibleSocialPlatforms(settings);
  const exploreCfg = useMemo(
    () => resolveSearchFilterSettings(settings?.searchFilterSettings).exploreAndHome,
    [settings?.searchFilterSettings]
  );

  const visibleArtworkFilters = useMemo(() => {
    const hidden = new Set(exploreCfg.hiddenExploreCategories);
    return ARTWORK_FILTERS.filter((f) => !hidden.has(f.id)).map((f) => ({
      ...f,
      label: exploreCfg.exploreCategoryLabels[f.id] || f.label,
    }));
  }, [exploreCfg]);

  useEffect(() => {
    if (viewParam) {
      const lower = viewParam.toLowerCase();
      if (ARTWORK_FILTERS.some((f) => f.id === lower)) {
        setSelectedCategory(lower as ArtworkCategory);
      }
    }
  }, [viewParam]);

  useEffect(() => {
    if (!lightboxArtwork) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxArtwork(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxArtwork]);

  const filteredArtworks = useMemo(() => {
    let published = artworks.filter((a) => a.status !== 'draft');
    if (selectedCategory === 'featured') {
      published = published.filter((a) => a.featured || a.category === 'featured');
    } else if (selectedCategory !== 'all') {
      published = published.filter((a) => a.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      published = published.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.caption || '').toLowerCase().includes(q) ||
          (a.description || '').toLowerCase().includes(q) ||
          (a.collectionName || '').toLowerCase().includes(q) ||
          (a.medium || '').toLowerCase().includes(q)
      );
    }
    return published;
  }, [artworks, selectedCategory, searchQuery]);

  const categoryLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const f of ARTWORK_FILTERS) {
      map[f.id] = exploreCfg.exploreCategoryLabels[f.id] || f.label;
    }
    return map;
  }, [exploreCfg.exploreCategoryLabels]);

  return (
    <div className="bg-[#FFFDFB] min-h-screen">
      {/* Editorial Portfolio Header */}
      <section className="border-b border-[#EAE1DA] chm-paper-surface py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B04E45]">
                Explore · Art Portfolio
              </p>
              <SectionHeading as="h1" size="lg" align="left">
                Original Illustrations &amp; Cozy Worlds by Cheumeitzii
              </SectionHeading>
              <p className="text-sm sm:text-[15px] text-[#5C5350] leading-relaxed max-w-2xl">
                Hi, I&apos;m <span className="font-signature text-lg text-[#B04E45]">Mei (Mei.tzii ♡)</span>—an
                independent digital illustrator crafting dreamy characters, playful chibis, and calm
                storybook scenes that bring warmth to everyday spaces.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-2">
                {visibleSocials.map((platform) => (
                  <a
                    key={platform.key}
                    href={platform.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] hover:border-[#B04E45] text-xs font-semibold text-[#26201F] hover:text-[#B04E45] transition-colors whitespace-nowrap"
                  >
                    <SocialPlatformIcon platform={platform.key} size={14} className="text-[#B04E45]" />
                    <span>{platform.label}</span>
                    <ExternalLink className="w-3 h-3 opacity-55" />
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => navigateTo('about')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] hover:border-[#B04E45] text-xs font-semibold text-[#26201F] hover:text-[#B04E45] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#B04E45]" />
                  <span>About the Artist</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="p-2 bg-[#FFFFFF] rounded-3xl border border-[#EAE1DA] shadow-xs">
                <div className="rounded-2xl overflow-hidden bg-[#FAF5F0] aspect-4/3">
                  <OptimizedImage
                    src="/src/assets/images/cheumeitzii_hero_studio_1796613191897.jpg"
                    alt="Cheumeitzii Illustration Desk"
                    variant="hero"
                    loading="eager"
                    fetchPriority="high"
                    fallbackWidth={1280}
                    fallbackHeight={714}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Filter Track & Uncluttered Artwork Grid */}
      <section className="py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {exploreCfg.showExploreCategoryTabs && visibleArtworkFilters.length > 0 && (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F3F0] overflow-x-auto no-scrollbar max-w-full">
                  {visibleArtworkFilters.map((filter) => {
                    const active = selectedCategory === filter.id;
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        onClick={() => setSelectedCategory(filter.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#FFFFFF] text-[#242120] shadow-xs'
                            : 'text-[#6E6863] hover:text-[#242120]'
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {exploreCfg.showExploreSearchBar && (
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#6E6863] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={exploreCfg.exploreSearchPlaceholder}
                    aria-label="Search portfolio artworks"
                    className="w-full pl-8 pr-8 py-2 text-xs bg-[#FFFFFF] border border-[#EAE1DA] rounded-xl text-[#242120] placeholder-[#7A6F6B] focus:outline-none focus:ring-2 focus:ring-[#B04E45]/25 focus:border-[#B04E45]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear portfolio search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E6863] hover:text-[#242120] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <span className="text-xs font-medium text-[#6E6863] tabular-nums shrink-0">
              <strong className="text-[#242120] font-semibold">{filteredArtworks.length}</strong> works
            </span>
          </div>

          {filteredArtworks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
              {filteredArtworks.map((art) => (
                <article
                  key={art.id}
                  onClick={() => setLightboxArtwork(art)}
                  className="group flex flex-col gap-3 cursor-pointer"
                >
                  <div className="relative aspect-4/3 rounded-2xl bg-[#F7F5F2] border border-[#EAE6E1] overflow-hidden">
                    <ProtectedArtworkPreview
                      src={art.imageUrl}
                      alt={art.title}
                      watermarkOpacity={0.16}
                      showWatermark={true}
                      containerClassName="relative w-full h-full overflow-hidden select-none"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                    />
                    <div className="absolute inset-0 bg-[#242120]/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="px-3.5 py-2 rounded-xl bg-[#FFFFFF]/95 text-[#242120] text-xs font-semibold shadow-sm inline-flex items-center gap-1.5">
                        <Maximize2 className="w-3.5 h-3.5 text-[#A64B3C]" />
                        <span>View Artwork</span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 px-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#6E6863]">
                      <span className="text-[#A64B3C] truncate">
                        {art.collectionName || 'Original Gallery'}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {categoryLabelMap[art.category] || 'Illustration'} · {art.yearLabel}
                      </span>
                    </div>
                    <h2 className="font-heading font-semibold text-base text-[#242120] group-hover:text-[#A64B3C] transition-colors">
                      {art.title}
                    </h2>
                    <p className="text-xs text-[#6E6863] leading-relaxed line-clamp-2">
                      {art.caption || art.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-[#F7F5F2] rounded-2xl p-12 text-center border border-[#EAE6E1] max-w-md mx-auto space-y-3">
              <Sparkles className="w-6 h-6 text-[#A64B3C] mx-auto" />
              <h3 className="font-heading font-semibold text-base text-[#242120]">
                No artworks in this category yet
              </h3>
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="px-5 py-2 bg-[#A64B3C] text-[#FFFFFF] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Show All Works
              </button>
            </div>
          )}

          {/* Clean Bridge to Shop & Commissions */}
          <div className="pt-8 border-t border-[#EAE6E1] grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 sm:p-7 rounded-2xl bg-[#F7F5F2] border border-[#EAE6E1] flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A64B3C]">
                  Digital Goods
                </span>
                <SectionHeading as="h3" size="sm" align="left">
                  Shop Wallpapers, Prints &amp; Stationery
                </SectionHeading>
                <p className="text-xs sm:text-sm text-[#5A5450]">
                  Bring Cheumeitzii artwork to your desktop, phone, tablet, or digital notebook.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('shop')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFFFF] rounded-xl text-xs font-semibold transition-colors w-fit cursor-pointer"
              >
                <span>Visit Digital Shop</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl bg-[#FFFFFF] border border-[#EAE6E1] flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A64B3C]">
                  Custom Illustrations
                </span>
                <SectionHeading as="h3" size="sm" align="left">
                  Order a Personalized Commission
                </SectionHeading>
                <p className="text-xs sm:text-sm text-[#5A5450]">
                  Request a Chibi Icon YCH, Custom Chibi, Icon Illustration, or Glossy Roblox GFX.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('commissions')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#242120] hover:bg-[#A64B3C] text-[#FFFFFF] rounded-xl text-xs font-semibold transition-colors w-fit cursor-pointer"
              >
                <span>Explore Commissions</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxArtwork && (
        <div
          className="fixed inset-0 z-50 bg-[#242120]/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setLightboxArtwork(null)}
        >
          <div
            className="bg-[#FFFFFF] rounded-2xl border border-[#EAE6E1] max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl grid grid-cols-1 lg:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lg:col-span-7 bg-[#F7F5F2] flex items-center justify-center p-4 sm:p-6">
              <ProtectedArtworkPreview
                src={lightboxArtwork.imageUrl}
                alt={lightboxArtwork.title}
                variant="hero"
                fetchPriority="high"
                watermarkOpacity={0.18}
                showWatermark={true}
                containerClassName="relative max-h-[72vh] w-full flex items-center justify-center select-none"
                className="max-h-[70vh] w-auto max-w-full rounded-xl object-contain shadow-xs"
              />
            </div>

            <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A64B3C]">
                      {lightboxArtwork.collectionName || 'Cheumeitzii Portfolio'}
                    </span>
                    <h2 className="font-heading font-semibold text-xl text-[#242120] mt-1">
                      {lightboxArtwork.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxArtwork(null)}
                    aria-label="Close artwork preview"
                    className="p-2 rounded-lg bg-[#F6F4F1] hover:bg-[#EAE6E1] text-[#242120] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {lightboxArtwork.caption && (
                  <p className="text-xs font-medium text-[#242120] italic">
                    &ldquo;{lightboxArtwork.caption}&rdquo;
                  </p>
                )}

                <p className="text-xs sm:text-sm text-[#5A5450] leading-relaxed">
                  {lightboxArtwork.description}
                </p>

                <div className="pt-3 border-t border-[#F2EFEA] space-y-2 text-xs text-[#6E6863]">
                  <div className="flex justify-between">
                    <span>Category</span>
                    <span className="font-semibold text-[#242120]">
                      {categoryLabelMap[lightboxArtwork.category] || lightboxArtwork.category}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Medium</span>
                    <span className="font-semibold text-[#242120]">{lightboxArtwork.medium}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Year</span>
                    <span className="font-semibold text-[#242120] tabular-nums">{lightboxArtwork.yearLabel}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#F2EFEA] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLightboxArtwork(null);
                    navigateTo('commissions');
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFFFF] text-xs font-semibold cursor-pointer text-center"
                >
                  Request Similar Art
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxArtwork(null);
                    navigateTo('shop');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#F6F4F1] hover:bg-[#EAE6E1] text-[#242120] text-xs font-semibold cursor-pointer"
                >
                  Browse Shop
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
